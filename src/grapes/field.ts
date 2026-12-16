/**
 * Uvas con física, en three.js (se carga aparte, solo cuando el cierre se acerca).
 *
 * - Granos instanciados con material físico: piel oscura con "pruina" (el polvillo azulado
 *   de la uva, hecho con sheen), un poco de barniz y reflejos de un entorno de estudio.
 * - Física propia, liviana: Verlet con subpasos, choques esfera-esfera con grilla espacial,
 *   piso con fricción y paredes al borde de la vista. Ruedan: la rotación sale del desplazamiento.
 * - El cursor es una esfera que empuja (con su velocidad). Un clic deja caer un racimo más.
 */
import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'

export interface FieldOptions {
  canvas: HTMLCanvasElement
  count: number
  mobile: boolean
  reducedMotion: boolean
  onTap?: (strength: number, pan: number) => void
}

const G = -9.8
const MAX = 420

export class GrapeField {
  private renderer: THREE.WebGLRenderer
  private scene = new THREE.Scene()
  private camera = new THREE.PerspectiveCamera(28, 1, 0.1, 100)
  private mesh: THREE.InstancedMesh
  private n = 0
  private live = 0
  private p = new Float32Array(MAX * 3)
  private o = new Float32Array(MAX * 3)
  private r = new Float32Array(MAX)
  private q: THREE.Quaternion[] = []
  private scale = new Float32Array(MAX * 3)
  private halfW = 4
  private halfD = 1.3
  private top = 6
  private mouse = new THREE.Vector3(99, 99, 0)
  private mousePrev = new THREE.Vector3(99, 99, 0)
  private mouseOn = false
  private ray = new THREE.Raycaster()
  private plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0)
  private started = false
  private lastTap = 0
  private tmpM = new THREE.Matrix4()
  private tmpQ = new THREE.Quaternion()
  private tmpV = new THREE.Vector3()
  private tmpS = new THREE.Vector3()
  private axis = new THREE.Vector3()
  private grid = new Map<number, number[]>()
  private opts: FieldOptions

  constructor(opts: FieldOptions) {
    this.opts = opts
    const r = new THREE.WebGLRenderer({ canvas: opts.canvas, antialias: true, alpha: true, powerPreference: 'high-performance' })
    r.setPixelRatio(Math.min(window.devicePixelRatio || 1, opts.mobile ? 1.5 : 1.75))
    r.toneMapping = THREE.ACESFilmicToneMapping
    r.toneMappingExposure = 1.05
    r.outputColorSpace = THREE.SRGBColorSpace
    r.shadowMap.enabled = true
    r.shadowMap.type = THREE.PCFSoftShadowMap
    this.renderer = r

    const pm = new THREE.PMREMGenerator(r)
    this.scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture
    this.scene.environmentIntensity = 0.45
    pm.dispose()

    // Luz rasante cálida (como la del estudio de la botella) y un contraluz frío.
    const key = new THREE.DirectionalLight(0xffe2c0, 3.4)
    key.position.set(-5, 8, 6)
    key.castShadow = true
    key.shadow.mapSize.set(opts.mobile ? 1024 : 2048, opts.mobile ? 1024 : 2048)
    const sc = key.shadow.camera
    sc.left = -9
    sc.right = 9
    sc.top = 6
    sc.bottom = -2
    sc.near = 1
    sc.far = 25
    key.shadow.radius = 4
    key.shadow.bias = -0.0004
    key.shadow.normalBias = 0.03
    this.scene.add(key)
    const rim = new THREE.DirectionalLight(0xb8c6ff, 2.6)
    rim.position.set(4, 4, -6)
    this.scene.add(rim)
    // Pozo de luz cálida sobre la pila (como el estudio de la botella).
    const pool = new THREE.SpotLight(0xffd2a0, 26, 30, 0.6, 0.9, 1.6)
    pool.position.set(1.5, 9, 4)
    pool.target.position.set(0, 0, 0)
    this.scene.add(pool, pool.target)
    this.scene.add(new THREE.HemisphereLight(0x6a5560, 0x140c0e, 0.25))

    // Piso: solo recibe sombras (el fondo es el de la página).
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 20), new THREE.ShadowMaterial({ opacity: 0.4 }))
    floor.rotation.x = -Math.PI / 2
    floor.receiveShadow = true
    this.scene.add(floor)

    // Grano: esfera apenas ovalada.
    const geo = new THREE.SphereGeometry(1, opts.mobile ? 20 : 28, opts.mobile ? 14 : 20)
    const mat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      roughness: 0.5,
      metalness: 0,
      clearcoat: 0.35,
      clearcoatRoughness: 0.22,
      sheen: 1,
      sheenColor: new THREE.Color(0x56607e),
      sheenRoughness: 0.75,
    })
    this.mesh = new THREE.InstancedMesh(geo, mat, MAX)
    this.mesh.castShadow = true
    this.mesh.receiveShadow = true
    // Los granos se mueven por toda la escena: el volumen calculado al inicio no sirve para descartar.
    this.mesh.frustumCulled = false
    this.mesh.count = 0
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
    this.scene.add(this.mesh)

    const c = new THREE.Color()
    for (let i = 0; i < MAX; i++) {
      this.q.push(new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.random() * 6, Math.random() * 6, Math.random() * 6)))
      // Malbec: negro azulado, algunos más violáceos y unos pocos rojizos (sin terminar de madurar).
      const t = Math.random()
      if (t < 0.05) c.setHSL(0.97, 0.5, 0.13)
      else if (t < 0.25) c.setHSL(0.8, 0.42, 0.06)
      else c.setHSL(0.68 + Math.random() * 0.06, 0.4, 0.035 + Math.random() * 0.03)
      this.mesh.setColorAt(i, c)
      const rad = (0.13 + Math.random() * 0.035) * (opts.mobile ? 0.68 : 1)
      this.r[i] = rad
      this.scale[i * 3] = rad
      this.scale[i * 3 + 1] = rad * (1.06 + Math.random() * 0.08)
      this.scale[i * 3 + 2] = rad
    }
    this.n = Math.min(MAX, opts.count)
    this.resize(opts.canvas.clientWidth, opts.canvas.clientHeight)
    // Antes de caer, los granos esperan arriba, fuera de cuadro.
    for (let i = 0; i < this.n; i++) this.place(i, (Math.random() * 2 - 1) * this.halfW * 0.92, this.top + 1 + Math.random() * 9)
    this.live = this.n
    this.mesh.count = this.n
    if (opts.reducedMotion) {
      // Sin animación: la pila ya formada.
      this.started = true
      for (let k = 0; k < 700; k++) this.step(1 / 60)
    }
    this.sync()
  }

  private place(i: number, x: number, y: number) {
    const z = (Math.random() * 2 - 1) * this.halfD * 0.8
    const j = i * 3
    this.p[j] = this.o[j] = x
    this.p[j + 1] = this.o[j + 1] = y
    this.p[j + 2] = this.o[j + 2] = z
    // Velocidad inicial leve (cada grano cae distinto).
    this.o[j] -= (Math.random() - 0.5) * 0.02
  }

  resize(w: number, h: number) {
    if (!w || !h) return
    this.renderer.setSize(w, h, false)
    this.camera.aspect = w / h
    // Cámara alta, mirando hacia abajo: la pila se ve con volumen, en el tercio inferior.
    this.camera.position.set(0, 4.4, 11)
    this.camera.lookAt(0, 1.9, 0)
    this.camera.updateProjectionMatrix()
    // Paredes: donde los bordes de la vista cortan el piso; techo: el borde superior en z = 0.
    const at = (nx: number, ny: number, plane: THREE.Plane) => {
      this.ray.setFromCamera(new THREE.Vector2(nx, ny), this.camera)
      return this.ray.ray.intersectPlane(plane, new THREE.Vector3())
    }
    const floorP = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.3)
    const edge = at(1, -0.75, floorP)
    this.halfW = edge ? Math.abs(edge.x) * 0.97 : 4
    const topHit = at(0, 1, this.plane)
    this.top = (topHit ? topHit.y : 6) + 0.6
  }

  /** Empieza la lluvia de uvas (la primera vez que el cierre entra en pantalla). */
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
    const hit = this.ray.ray.intersectPlane(this.plane, this.tmpV)
    if (!hit) return
    if (!this.mouseOn) this.mousePrev.copy(hit)
    this.mouse.copy(hit)
    this.mouseOn = true
  }

  /** Un racimo más: 18 granos que caen donde se hizo clic. */
  drop(x: number) {
    const el = this.opts.canvas
    const ndc = new THREE.Vector2((x / el.clientWidth) * 2 - 1, 0.6)
    this.ray.setFromCamera(ndc, this.camera)
    const hit = this.ray.ray.intersectPlane(this.plane, this.tmpV)
    const cx = hit ? hit.x : 0
    for (let k = 0; k < 18; k++) {
      let i: number
      if (this.live < MAX) i = this.live++
      else {
        // Reutiliza los más viejos.
        i = Math.floor(Math.random() * MAX)
      }
      this.place(i, cx + (Math.random() - 0.5) * 0.7, this.top + Math.random() * 1.6)
    }
    this.mesh.count = this.live
  }

  private step(dt: number) {
    if (!this.started) return
    const S = 3
    const h = dt / S
    const { p, o, r } = this
    const n = this.live
    const mvx = this.mouseOn ? (this.mouse.x - this.mousePrev.x) / dt : 0
    const mvy = this.mouseOn ? (this.mouse.y - this.mousePrev.y) / dt : 0
    let maxImpact = 0
    let impactX = 0
    for (let s = 0; s < S; s++) {
      // Integración.
      for (let i = 0; i < n; i++) {
        const j = i * 3
        let vx = (p[j] - o[j]) * 0.998
        let vy = (p[j + 1] - o[j + 1]) * 0.998
        let vz = (p[j + 2] - o[j + 2]) * 0.998
        const sp = Math.hypot(vx, vy, vz)
        const lim = 0.5
        if (sp > lim) {
          vx *= lim / sp
          vy *= lim / sp
          vz *= lim / sp
        }
        o[j] = p[j]
        o[j + 1] = p[j + 1]
        o[j + 2] = p[j + 2]
        p[j] += vx
        p[j + 1] += vy + G * h * h
        p[j + 2] += vz
      }
      // Restricciones (dos pasadas).
      for (let it = 0; it < 2; it++) {
        this.buildGrid(n)
        for (let i = 0; i < n; i++) {
          const j = i * 3
          const ri = r[i]
          const cx = Math.floor(p[j] / 0.32)
          const cy = Math.floor(p[j + 1] / 0.32)
          for (let gx = cx - 1; gx <= cx + 1; gx++)
            for (let gy = cy - 1; gy <= cy + 1; gy++) {
              const cell = this.grid.get(gx * 73856093 + gy * 19349663)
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
          // Cursor: esfera que empuja y transmite su velocidad.
          if (this.mouseOn) {
            const dx = p[j] - this.mouse.x
            const dy = p[j + 1] - this.mouse.y
            const dz = p[j + 2]
            const R = 0.5 + ri
            const d2 = dx * dx + dy * dy + dz * dz * 0.25
            if (d2 < R * R && d2 > 1e-9) {
              const d = Math.sqrt(d2)
              const k = (R - d) / d
              p[j] += dx * k
              p[j + 1] += dy * k
              o[j] -= mvx * h * 0.35
              o[j + 1] -= mvy * h * 0.35
            }
          }
          // Piso (con fricción) y paredes.
          if (p[j + 1] < ri) {
            const vy = p[j + 1] - o[j + 1]
            if (-vy / h > maxImpact) {
              maxImpact = -vy / h
              impactX = p[j]
            }
            p[j + 1] = ri
            o[j + 1] = p[j + 1] + vy * 0.25 // rebote chico
            o[j] += (p[j] - o[j]) * 0.06
            o[j + 2] += (p[j + 2] - o[j + 2]) * 0.06
          }
          if (p[j] < -this.halfW + ri) p[j] = -this.halfW + ri
          if (p[j] > this.halfW - ri) p[j] = this.halfW - ri
          if (p[j + 2] < -this.halfD) p[j + 2] = -this.halfD
          if (p[j + 2] > this.halfD) p[j + 2] = this.halfD
        }
      }
    }
    this.mousePrev.copy(this.mouse)
    // Sonido: el golpe más fuerte del frame (como mucho cada 70 ms).
    const now = performance.now()
    if (maxImpact > 1.2 && now - this.lastTap > 70) {
      this.lastTap = now
      this.opts.onTap?.(Math.min(1, (maxImpact - 1.2) / 6), impactX / this.halfW)
    }
  }

  private buildGrid(n: number) {
    this.grid.clear()
    const p = this.p
    for (let i = 0; i < n; i++) {
      const key = Math.floor(p[i * 3] / 0.32) * 73856093 + Math.floor(p[i * 3 + 1] / 0.32) * 19349663
      const cell = this.grid.get(key)
      if (cell) cell.push(i)
      else this.grid.set(key, [i])
    }
  }

  /** Posiciones → matrices. Rotan al rodar: eje ⟂ al desplazamiento, ángulo = distancia / radio. */
  private sync() {
    const { p, o } = this
    for (let i = 0; i < this.live; i++) {
      const j = i * 3
      const dx = p[j] - o[j]
      const dz = p[j + 2] - o[j + 2]
      const dist = Math.hypot(dx, dz)
      if (dist > 1e-5) {
        this.axis.set(dz, 0, -dx).normalize()
        this.tmpQ.setFromAxisAngle(this.axis, dist / this.r[i])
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

  frame(dt: number) {
    if (!this.opts.reducedMotion) {
      this.step(Math.min(dt, 1 / 30))
      this.sync()
    }
    this.renderer.render(this.scene, this.camera)
  }

  dispose() {
    this.mesh.geometry.dispose()
    ;(this.mesh.material as THREE.Material).dispose()
    this.scene.environment?.dispose()
    this.renderer.dispose()
  }
}
