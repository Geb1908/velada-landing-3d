/**
 * Uvas flotando de fondo en el cierre (three.js, se carga aparte cuando el cierre se acerca).
 *
 * - Caen lento y giran, en un volumen con profundidad; al salir por abajo vuelven a entrar por arriba.
 *   Una corriente suave las desvía, así el chorro nunca se ve repetido.
 * - Piel con textura procedural: pruina (el polvillo azulado, mate) con zonas frotadas brillantes,
 *   ombligo y cicatriz del pedicelo; translucidez rojiza en el borde (la luz atraviesa la piel).
 * - Profundidad de campo: solo las del plano medio quedan nítidas (como en la referencia).
 * - El cursor empuja todo lo que queda bajo él, a cualquier profundidad (distancia al rayo del
 *   cursor), y lleva una luz cálida que ilumina las uvas cercanas. Un clic suma un racimo.
 */
import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js'
import { BokehPass } from 'three/examples/jsm/postprocessing/BokehPass.js'
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js'

export interface FieldOptions {
  canvas: HTMLCanvasElement
  count: number
  mobile: boolean
  reducedMotion: boolean
  onTap?: (strength: number, pan: number) => void
}

const MAX = 320
const CAM_Z = 10
const FOV = 30
const Z_NEAR = 2.2 // las más cercanas (muy desenfocadas)
const Z_FAR = -5
const CELL = 0.4
const BG = 0x0e0b0a

// ── Textura de la piel ──────────────────────────────────────────────────────────────
function noise2(w: number, h: number, scale: number, seed: number) {
  // Ruido de valor con interpolación suave, que se repite en x (la textura envuelve la esfera).
  const gw = Math.max(2, Math.round(w / scale))
  const gh = Math.max(2, Math.round(h / scale))
  let s = seed
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647)
  const g = new Float32Array(gw * (gh + 1)).map(rnd)
  const out = new Float32Array(w * h)
  for (let y = 0; y < h; y++) {
    const fy = (y / h) * gh
    const y0 = Math.floor(fy)
    const ty = fy - y0
    const sy = ty * ty * (3 - 2 * ty)
    for (let x = 0; x < w; x++) {
      const fx = (x / w) * gw
      const x0 = Math.floor(fx)
      const tx = fx - x0
      const sx = tx * tx * (3 - 2 * tx)
      const x1 = (x0 + 1) % gw
      const a = g[y0 * gw + x0] + (g[y0 * gw + x1] - g[y0 * gw + x0]) * sx
      const b = g[(y0 + 1) * gw + x0] + (g[(y0 + 1) * gw + x1] - g[(y0 + 1) * gw + x0]) * sx
      out[y * w + x] = a + (b - a) * sy
    }
  }
  return out
}

function skinTextures() {
  const W = 512
  const H = 256
  const n1 = noise2(W, H, 64, 7)
  const n2 = noise2(W, H, 22, 11)
  const n3 = noise2(W, H, 6, 23)
  const col = document.createElement('canvas')
  col.width = W
  col.height = H
  const rough = document.createElement('canvas')
  rough.width = W
  rough.height = H
  const ci = col.getContext('2d')!.createImageData(W, H)
  const ri = rough.getContext('2d')!.createImageData(W, H)
  for (let y = 0; y < H; y++) {
    const v = y / (H - 1) // 0 = arriba (pedicelo), 1 = abajo (ombligo)
    for (let x = 0; x < W; x++) {
      const i = y * W + x
      // Pruina: manchas grandes + detalle; frotada en algunas zonas (brillo).
      const f = n1[i] * 0.55 + n2[i] * 0.3 + n3[i] * 0.15
      const bloom = Math.min(1, Math.max(0, (f - 0.36) / 0.22))
      const speck = n3[i] > 0.82 ? 0.25 : 0
      let r = 20 + bloom * 30 + speck * 22
      let g = 12 + bloom * 32 + speck * 22
      let b = 30 + bloom * 52 + speck * 30
      let rr = 75 + bloom * 130
      // Cicatriz del pedicelo (arriba) y ombligo (abajo).
      if (v < 0.05) {
        const k = 1 - v / 0.05
        r += (78 - r) * k
        g += (52 - g) * k
        b += (38 - b) * k
        rr += (215 - rr) * k
      }
      if (v > 0.965) {
        const k = (v - 0.965) / 0.035
        r *= 1 - k * 0.7
        g *= 1 - k * 0.7
        b *= 1 - k * 0.7
        rr += (230 - rr) * k
      }
      const j = i * 4
      ci.data[j] = r
      ci.data[j + 1] = g
      ci.data[j + 2] = b
      ci.data[j + 3] = 255
      ri.data[j] = ri.data[j + 1] = ri.data[j + 2] = rr
      ri.data[j + 3] = 255
    }
  }
  col.getContext('2d')!.putImageData(ci, 0, 0)
  rough.getContext('2d')!.putImageData(ri, 0, 0)
  const map = new THREE.CanvasTexture(col)
  map.colorSpace = THREE.SRGBColorSpace
  map.wrapS = THREE.RepeatWrapping
  map.anisotropy = 4
  const roughMap = new THREE.CanvasTexture(rough)
  roughMap.wrapS = THREE.RepeatWrapping
  return { map, roughMap }
}

// ── Campo ───────────────────────────────────────────────────────────────────────────
export class GrapeField {
  private renderer: THREE.WebGLRenderer
  private composer: EffectComposer | null = null
  private bokeh: BokehPass | null = null
  private scene = new THREE.Scene()
  private camera = new THREE.PerspectiveCamera(FOV, 1, 0.5, 40)
  private mesh: THREE.InstancedMesh
  private n = 0
  private p = new Float32Array(MAX * 3)
  private o = new Float32Array(MAX * 3)
  private r = new Float32Array(MAX)
  private w = new Float32Array(MAX * 3) // velocidad angular
  private q: THREE.Quaternion[] = []
  private scale = new Float32Array(MAX * 3)
  private tanH = Math.tan(((FOV / 2) * Math.PI) / 180)
  private aspect = 1.6
  private ray = new THREE.Raycaster()
  private rayO = new THREE.Vector3()
  private rayD = new THREE.Vector3()
  private mouse = new THREE.Vector2(0, 0) // en el plano z = 0
  private mousePrev = new THREE.Vector2(0, 0)
  private mouseOn = false
  private light: THREE.PointLight
  private lightPos = new THREE.Vector3(1.2, 0.6, 2)
  private lightAmt = 0.35
  private started = false
  private time = 0
  private lastTap = 0
  private next = 0
  private grid = new Map<number, number[]>()
  private tmpM = new THREE.Matrix4()
  private tmpQ = new THREE.Quaternion()
  private tmpV = new THREE.Vector3()
  private tmpS = new THREE.Vector3()
  private axis = new THREE.Vector3()
  private opts: FieldOptions

  constructor(opts: FieldOptions) {
    this.opts = opts
    const r = new THREE.WebGLRenderer({ canvas: opts.canvas, antialias: !opts.mobile, powerPreference: 'high-performance' })
    r.setPixelRatio(Math.min(window.devicePixelRatio || 1, opts.mobile ? 1.5 : 1.5))
    r.toneMapping = THREE.ACESFilmicToneMapping
    r.toneMappingExposure = 0.95
    r.outputColorSpace = THREE.SRGBColorSpace
    this.renderer = r
    this.scene.background = new THREE.Color(BG)
    this.camera.position.set(0, 0, CAM_Z)
    this.camera.lookAt(0, 0, 0)

    const pm = new THREE.PMREMGenerator(r)
    this.scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture
    this.scene.environmentIntensity = 0.16
    pm.dispose()

    // Luz cenital cálida, contraluz rojizo (dibuja el borde de cada grano contra el negro)
    // y la luz del cursor.
    const key = new THREE.DirectionalLight(0xffd9b0, 1.1)
    key.position.set(-3, 6, 4)
    const back = new THREE.DirectionalLight(0xd9925f, 0.85)
    back.position.set(2, 2, -6)
    const fill = new THREE.HemisphereLight(0x3a3050, 0x0a0608, 0.35)
    this.light = new THREE.PointLight(0xffc08a, 0, 7, 1.6)
    this.light.position.copy(this.lightPos)
    this.scene.add(key, back, fill, this.light)

    const { map, roughMap } = skinTextures()
    const seg = opts.mobile ? 22 : 32
    const geo = new THREE.SphereGeometry(1, seg, Math.round(seg * 0.75))
    const mat = new THREE.MeshPhysicalMaterial({
      map,
      roughnessMap: roughMap,
      roughness: 1,
      metalness: 0,
      clearcoat: 0.25,
      clearcoatRoughness: 0.35,
      sheen: 0.4,
      sheenColor: new THREE.Color(0x5b6384),
      sheenRoughness: 0.6,
    })
    // Translucidez: la luz que atraviesa la piel tiñe de vino el borde del grano.
    mat.onBeforeCompile = (sh) => {
      sh.fragmentShader = sh.fragmentShader.replace(
        '#include <opaque_fragment>',
        `{
          float fres = pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 3.5);
          outgoingLight += vec3(0.30, 0.02, 0.09) * fres * 0.12;
        }
        #include <opaque_fragment>`,
      )
    }
    this.mesh = new THREE.InstancedMesh(geo, mat, MAX)
    this.mesh.frustumCulled = false
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
    this.scene.add(this.mesh)

    const c = new THREE.Color()
    for (let i = 0; i < MAX; i++) {
      this.q.push(new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.random() * 6, Math.random() * 6, Math.random() * 6)))
      // Tinte por grano: casi todos iguales, algunos más violáceos y unos pocos rojizos (sin madurar).
      const t = Math.random()
      if (t < 0.05) c.setRGB(1.8, 0.65, 0.7)
      else if (t < 0.25) c.setRGB(1.1, 0.8, 1.0)
      else c.setRGB(0.8 + Math.random() * 0.25, 0.8 + Math.random() * 0.2, 0.85 + Math.random() * 0.2)
      this.mesh.setColorAt(i, c)
      const rad = (0.14 + Math.random() * 0.05) * (opts.mobile ? 0.82 : 1)
      this.r[i] = rad
      this.scale[i * 3] = rad
      this.scale[i * 3 + 1] = rad * (1.05 + Math.random() * 0.1)
      this.scale[i * 3 + 2] = rad
      this.w[i * 3] = (Math.random() - 0.5) * 0.8
      this.w[i * 3 + 1] = (Math.random() - 0.5) * 0.8
      this.w[i * 3 + 2] = (Math.random() - 0.5) * 0.8
    }
    this.n = Math.min(MAX, opts.count)
    this.mesh.count = this.n

    // Profundidad de campo (escritorio).
    if (!opts.mobile && !opts.reducedMotion) {
      this.composer = new EffectComposer(r)
      this.composer.addPass(new RenderPass(this.scene, this.camera))
      this.bokeh = new BokehPass(this.scene, this.camera, { focus: CAM_Z - 0.3, aperture: 0.006, maxblur: 0.011 })
      this.composer.addPass(this.bokeh)
      this.composer.addPass(new OutputPass())
    }

    this.resize(opts.canvas.clientWidth, opts.canvas.clientHeight)
    // Repartidas en todo el volumen: el chorro ya está cayendo cuando se llega al cierre.
    for (let i = 0; i < this.n; i++) this.spawn(i, this.halfH(0) * (Math.random() * 2.4 - 1.2))
    if (opts.reducedMotion) this.started = false
    this.sync()
  }

  private halfH(z: number) {
    return (CAM_Z - z) * this.tanH
  }
  private halfW(z: number) {
    return this.halfH(z) * this.aspect
  }

  /** Ubica un grano a la altura y (con x y z al azar), con una velocidad inicial leve. */
  private spawn(i: number, y: number, x?: number, z?: number) {
    const j = i * 3
    const zz = z ?? Z_FAR + Math.pow(Math.random(), 0.8) * (Z_NEAR - Z_FAR)
    // Un chorro: franja que se mece lento a la derecha del centro (el texto vive a la izquierda);
    // unas pocas sueltas por todo el ancho.
    const hw = this.halfW(zz)
    const band = hw * (0.4 + Math.sin(this.time * 0.08) * 0.08)
    const xx =
      x ?? (Math.random() < 0.8 ? band + (Math.random() + Math.random() - 1) * hw * 0.42 : (Math.random() * 2 - 1) * hw * 1.05)
    this.p[j] = xx
    this.p[j + 1] = y
    this.p[j + 2] = zz
    this.o[j] = xx - (Math.random() - 0.5) * 0.004
    this.o[j + 1] = y + 0.006 + Math.random() * 0.01
    this.o[j + 2] = zz
  }

  resize(w: number, h: number) {
    if (!w || !h) return
    this.renderer.setSize(w, h, false)
    this.composer?.setSize(w, h)
    this.aspect = w / h
    this.camera.aspect = this.aspect
    this.camera.updateProjectionMatrix()
    if (this.opts.reducedMotion) this.render()
  }

  start() {
    this.started = true
  }

  /** Cursor en px del canvas (o null si salió). */
  pointer(x: number | null, y: number | null) {
    if (x === null || y === null) {
      this.mouseOn = false
      return
    }
    const el = this.opts.canvas
    const ndc = new THREE.Vector2((x / el.clientWidth) * 2 - 1, -(y / el.clientHeight) * 2 + 1)
    this.ray.setFromCamera(ndc, this.camera)
    this.rayO.copy(this.ray.ray.origin)
    this.rayD.copy(this.ray.ray.direction)
    const t = -this.rayO.z / this.rayD.z
    const mx = this.rayO.x + this.rayD.x * t
    const my = this.rayO.y + this.rayD.y * t
    if (!this.mouseOn) this.mousePrev.set(mx, my)
    this.mouse.set(mx, my)
    this.mouseOn = true
  }

  /** Un racimo más: 16 granos que entran por arriba, sobre el cursor. */
  drop(x: number) {
    const el = this.opts.canvas
    const cx = ((x / el.clientWidth) * 2 - 1) * this.halfW(0)
    const top = this.halfH(0) + 0.4
    for (let k = 0; k < 16; k++) {
      const i = this.next
      this.next = (this.next + 1) % this.n
      this.spawn(i, top + Math.random() * 0.9, cx + (Math.random() - 0.5) * 0.55, (Math.random() - 0.5) * 0.6)
      this.o[i * 3 + 1] = this.p[i * 3 + 1] + 0.02
    }
  }

  private step(dt: number) {
    const S = 2
    const h = dt / S
    const { p, o, r, w } = this
    const n = this.n
    this.time += dt
    const tm = this.time
    const mvx = this.mouseOn ? (this.mouse.x - this.mousePrev.x) / dt : 0
    const mvy = this.mouseOn ? (this.mouse.y - this.mousePrev.y) / dt : 0
    const mspeed = Math.hypot(mvx, mvy)
    let hit = 0
    let hitX = 0
    const g = -1.25 // caída lenta, como suspendidas
    for (let s = 0; s < S; s++) {
      for (let i = 0; i < n; i++) {
        const j = i * 3
        const x = p[j]
        const y = p[j + 1]
        const z = p[j + 2]
        // Corriente suave (desvía el chorro; cambia lento con el tiempo).
        const fx = Math.sin(y * 0.55 + z * 0.4 + tm * 0.21) * 0.35 + Math.sin(y * 1.3 - tm * 0.13) * 0.12
        const fz = Math.cos(x * 0.45 + tm * 0.17) * 0.18
        let vx = (x - o[j]) * 0.985 + fx * h * h
        let vy = (y - o[j + 1]) * 0.985 + g * h * h
        let vz = (z - o[j + 2]) * 0.985 + fz * h * h
        const sp = Math.hypot(vx, vy, vz)
        const lim = 0.09
        if (sp > lim) {
          vx *= lim / sp
          vy *= lim / sp
          vz *= lim / sp
        }
        o[j] = x
        o[j + 1] = y
        o[j + 2] = z
        p[j] = x + vx
        p[j + 1] = y + vy
        p[j + 2] = z + vz
      }
      for (let it = 0; it < 2; it++) {
        this.buildGrid(n)
        for (let i = 0; i < n; i++) {
          const j = i * 3
          const ri = r[i]
          const cx = Math.floor(p[j] / CELL)
          const cy = Math.floor(p[j + 1] / CELL)
          const cz = Math.floor(p[j + 2] / CELL)
          for (let gx = cx - 1; gx <= cx + 1; gx++)
            for (let gy = cy - 1; gy <= cy + 1; gy++)
              for (let gz = cz - 1; gz <= cz + 1; gz++) {
                const cell = this.grid.get(gx * 73856093 + gy * 19349663 + gz * 83492791)
                if (!cell) continue
                for (const k of cell) {
                  if (k <= i) continue
                  const l = k * 3
                  const dx = p[l] - p[j]
                  const dy = p[l + 1] - p[j + 1]
                  const dz = p[l + 2] - p[j + 2]
                  const d2 = dx * dx + dy * dy + dz * dz
                  const rr = ri + r[k]
                  if (d2 >= rr * rr || d2 < 1e-9) continue
                  const d = Math.sqrt(d2)
                  const push = ((rr - d) / d) * 0.5
                  p[j] -= dx * push
                  p[j + 1] -= dy * push
                  p[j + 2] -= dz * push
                  p[l] += dx * push
                  p[l + 1] += dy * push
                  p[l + 2] += dz * push
                }
              }
          // Cursor: empuja lo que está cerca del rayo (a cualquier profundidad), con su velocidad.
          if (this.mouseOn && it === 0) {
            const ox = p[j] - this.rayO.x
            const oy = p[j + 1] - this.rayO.y
            const oz = p[j + 2] - this.rayO.z
            const along = ox * this.rayD.x + oy * this.rayD.y + oz * this.rayD.z
            const px = ox - this.rayD.x * along
            const py = oy - this.rayD.y * along
            const pz = oz - this.rayD.z * along
            const depth = along / CAM_Z
            const R = (0.62 + mspeed * 0.04) * depth + ri
            const d2 = px * px + py * py + pz * pz
            if (d2 < R * R && d2 > 1e-9) {
              const d = Math.sqrt(d2)
              const k = ((R - d) / d) * 0.35
              p[j] += px * k
              p[j + 1] += py * k
              p[j + 2] += pz * k
              o[j] -= mvx * depth * h * 0.3
              o[j + 1] -= mvy * depth * h * 0.3
              // Giro al ser empujada.
              w[j] += (Math.random() - 0.5) * mspeed * 0.4
              w[j + 2] += (Math.random() - 0.5) * mspeed * 0.4
              if (mspeed > hit) {
                hit = mspeed
                hitX = p[j]
              }
            }
          }
        }
      }
    }
    // Reciclado: las que salen por abajo (o se alejan mucho de costado) vuelven a entrar por arriba.
    for (let i = 0; i < n; i++) {
      const j = i * 3
      const z = p[j + 2]
      if (p[j + 1] < -this.halfH(z) - 0.6 || Math.abs(p[j]) > this.halfW(z) * 1.4 || z > Z_NEAR + 1 || z < Z_FAR - 1.5)
        this.spawn(i, this.halfH(Math.min(z, Z_NEAR)) + 0.4 + Math.random() * 1.2)
    }
    // El giro vuelve de a poco a su ritmo lento.
    for (let i = 0; i < n * 3; i++) w[i] *= 0.992
    this.mousePrev.copy(this.mouse)
    const now = performance.now()
    if (hit > 2 && now - this.lastTap > 90) {
      this.lastTap = now
      this.opts.onTap?.(Math.min(1, (hit - 2) / 14), hitX / this.halfW(0))
    }
  }

  private buildGrid(n: number) {
    this.grid.clear()
    const p = this.p
    for (let i = 0; i < n; i++) {
      const key =
        Math.floor(p[i * 3] / CELL) * 73856093 + Math.floor(p[i * 3 + 1] / CELL) * 19349663 + Math.floor(p[i * 3 + 2] / CELL) * 83492791
      const cell = this.grid.get(key)
      if (cell) cell.push(i)
      else this.grid.set(key, [i])
    }
  }

  private sync(dt = 0) {
    const { p, w } = this
    for (let i = 0; i < this.n; i++) {
      const j = i * 3
      if (dt > 0) {
        this.axis.set(w[j] + 0.0001, w[j + 1], w[j + 2])
        const ang = this.axis.length() * dt
        this.axis.normalize()
        this.tmpQ.setFromAxisAngle(this.axis, ang)
        this.q[i].premultiply(this.tmpQ)
      }
      this.tmpV.set(p[j], p[j + 1], p[j + 2])
      this.tmpS.set(this.scale[j], this.scale[j + 1], this.scale[j + 2])
      this.tmpM.compose(this.tmpV, this.q[i], this.tmpS)
      this.mesh.setMatrixAt(i, this.tmpM)
    }
    this.mesh.instanceMatrix.needsUpdate = true
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true
  }

  private render() {
    if (this.composer) this.composer.render()
    else this.renderer.render(this.scene, this.camera)
  }

  frame(dt: number) {
    dt = Math.min(dt, 1 / 30)
    // Luz del cursor: sigue al mouse (suavizada) y se apaga a un brillo bajo cuando no está.
    const k = 1 - Math.exp(-dt * 6)
    const tx = this.mouseOn ? this.mouse.x : this.halfW(0) * 0.35
    const ty = this.mouseOn ? this.mouse.y + 0.3 : this.halfH(0) * 0.2
    this.lightPos.x += (tx - this.lightPos.x) * k
    this.lightPos.y += (ty - this.lightPos.y) * k
    this.lightAmt += ((this.mouseOn ? 1 : 0.4) - this.lightAmt) * k
    this.light.position.set(this.lightPos.x, this.lightPos.y, 2.2)
    this.light.intensity = 22 * this.lightAmt
    if (this.started && !this.opts.reducedMotion) {
      this.step(dt)
      this.sync(dt)
    }
    this.render()
  }

  dispose() {
    this.mesh.geometry.dispose()
    const m = this.mesh.material as THREE.MeshPhysicalMaterial
    m.map?.dispose()
    m.roughnessMap?.dispose()
    m.dispose()
    this.scene.environment?.dispose()
    this.composer?.dispose()
    this.renderer.dispose()
  }
}
