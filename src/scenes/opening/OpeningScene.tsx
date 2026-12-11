import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { CylinderGeometry, MathUtils, PlaneGeometry, Vector3, type Group, type Mesh } from 'three'
import { audio } from '../../lib/audio'
import { setCursorLabel } from '../../lib/cursor'
import { env } from '../../lib/env'
import { Bottle } from '../../models/Bottle'
import { GlassMaterial, useGlassGeometry } from '../../models/Glass'
import { useLabels } from '../../models/labels'
import { getLenis } from '../../scroll/smooth'
import { stage } from '../../scroll/store'
import { cursorLight } from '../../stage/CursorLight'
import { Dust } from '../Dust'
import { SceneGroup, isVisible, span } from '../common'
import { Droplets, type DropletsHandle } from './Droplets'
import { makeShaftMaterial, makeStreamMaterial, makeWineMaterial } from './materials'
import { GLASS_H, MOUTH_LOCAL, openingCamera, openingState, pour } from './state'

const TAU = Math.PI * 2
const interactive = !env.isMobile && !env.reducedMotion

/**
 * Apertura continua (hero + vertido): la botella se puede girar con el mouse; con el
 * scroll sube, se inclina y sirve la copa. Al final la cámara cae sobre el vino.
 */
export function OpeningScene() {
  const labels = useLabels()
  const g = useGlassGeometry(GLASS_H, 0.3)
  const camera = useThree((s) => s.camera)
  const size = useThree((s) => s.size)

  const bottleTilt = useRef<Group>(null)
  const bottleSpin = useRef<Group>(null)
  const glassRef = useRef<Group>(null)
  const streamRef = useRef<Mesh>(null)
  const shaftRef = useRef<Mesh>(null)
  const drops = useRef<DropletsHandle>(null)

  const wineMat = useMemo(makeWineMaterial, [])
  const streamMat = useMemo(makeStreamMaterial, [])
  const shaftMat = useMemo(() => makeShaftMaterial(), [])
  const streamGeo = useMemo(() => new CylinderGeometry(1, 1, 1, 18, 90, true), [])
  const shaftGeo = useMemo(() => new PlaneGeometry(2.4, 11), [])

  const drag = useRef({ active: false, x: 0, t: 0, spin: 0, vel: 0 })
  const sm = useRef({ px: 0, py: 0, lean: 0 })
  const wob = useRef({ x: 0, z: 0, vx: 0, vz: 0, prevX: 0, prevVel: 0, prevRz: 0, prevPy: 0 })
  const click = useRef({ t: 99, hop: 0 })
  const v = useMemo(() => ({ c: new Vector3(), p0: new Vector3(), p1: new Vector3(), p2: new Vector3(), n: new Vector3(), tmp: new Vector3() }), [])

  // Arrastre de la botella: velocidad angular con inercia.
  useEffect(() => {
    if (!interactive) return
    const move = (e: PointerEvent) => {
      const d = drag.current
      if (!d.active) return
      const now = performance.now()
      const dx = e.clientX - d.x
      const dts = Math.max(1, now - d.t) / 1000
      d.spin += dx * 0.012
      d.vel = MathUtils.lerp(d.vel, (dx * 0.012) / dts, 0.5)
      d.x = e.clientX
      d.t = now
    }
    const up = () => {
      if (!drag.current.active) return
      drag.current.active = false
      document.documentElement.classList.remove('is-grabbing')
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', up)
    return () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', up)
    }
  }, [])

  const onBottleDown = (e: ThreeEvent<PointerEvent>) => {
    if (!interactive || stage.active !== 'hero') return
    e.stopPropagation()
    e.nativeEvent.preventDefault()
    const d = drag.current
    d.active = true
    d.x = e.nativeEvent.clientX
    d.t = performance.now()
    d.vel = 0
    document.documentElement.classList.add('is-grabbing')
  }
  const onGlassClick = (e: ThreeEvent<MouseEvent>) => {
    if (!interactive) return
    e.stopPropagation()
    click.current.t = 0
    click.current.hop = 1
    audio.clink(0.9 + Math.random() * 0.2)
  }

  useFrame((state, rawDt) => {
    if (!isVisible('hero', 'pour')) {
      if (pour.flow) audio.setPour(0, 0)
      pour.flow = 0
      return
    }
    const dt = Math.min(rawDt, 1 / 30)
    const t = state.clock.elapsedTime
    const h = stage.progress.hero
    const p = stage.progress.pour
    const aspect = size.width / size.height
    const narrow = aspect < 1.2 ? MathUtils.clamp(1.25 / aspect - 1, 0, 1.7) : 0
    const s = openingState(h, p, narrow)
    const S = sm.current
    S.px = MathUtils.damp(S.px, interactive ? stage.pointer.x : 0, 3, dt)
    S.py = MathUtils.damp(S.py, interactive ? stage.pointer.y : 0, 3, dt)
    const dive = span(p, 0.8, 1)
    const calm = 1 - span(p, 0, 0.15)

    // — Botella —
    const bt = bottleTilt.current!
    const lenisVel = getLenis()?.velocity ?? 0
    S.lean = MathUtils.damp(S.lean, MathUtils.clamp(lenisVel * 0.004, -0.14, 0.14) * calm, 4, dt)
    bt.position.set(s.bottle.pos[0], s.bottle.pos[1] + Math.sin(t * 0.9) * 0.03 * calm, s.bottle.pos[2])
    bt.rotation.set(S.lean, 0, s.bottle.rz)
    const d = drag.current
    if (!d.active) {
      d.spin += d.vel * dt
      d.vel *= Math.exp(-dt * 2.2)
    }
    if (p > 0.01) {
      // Al servir, la etiqueta vuelve al frente.
      d.spin = MathUtils.damp(d.spin, Math.round(d.spin / TAU) * TAU, 3.5, dt)
      d.vel *= Math.exp(-dt * 8)
    }
    const sp = bottleSpin.current!
    sp.rotation.y = MathUtils.damp(sp.rotation.y, s.bottle.spinY + d.spin + S.px * 0.4 * calm, d.active ? 25 : 5, dt)
    sp.rotation.x = MathUtils.damp(sp.rotation.x, -S.py * 0.12 * calm, 4, dt)

    // — Copa —
    const gl = glassRef.current!
    const C = click.current
    C.t += dt
    C.hop = MathUtils.damp(C.hop, 0, 6, dt)
    const sway = 1 - dive
    gl.position.set(s.glass.pos[0] + S.px * 0.07 * sway, s.glass.pos[1] + Math.sin(C.t * 22) * C.hop * 0.02, s.glass.pos[2])
    gl.rotation.set(S.py * 0.04 * sway, s.glass.ry, -S.px * 0.06 * sway)
    gl.updateMatrixWorld()

    // Oleaje: resorte amortiguado excitado por la aceleración y el giro de la copa.
    const W = wob.current
    const vel = (gl.position.x - W.prevX) / dt
    const acc = (vel - W.prevVel) / dt
    const ang = (gl.rotation.z - W.prevRz) / dt
    const pyv = (S.py - W.prevPy) / dt
    W.prevX = gl.position.x
    W.prevVel = vel
    W.prevRz = gl.rotation.z
    W.prevPy = S.py
    const kick = C.t < 0.05 ? 1 : 0
    W.vx += (-70 * W.x - 3.4 * W.vx - MathUtils.clamp(acc, -40, 40) * 0.02 + ang * 1.1) * dt
    W.vz += (-70 * W.z - 3.4 * W.vz + pyv * 0.08 + kick * 1.6) * dt
    W.vx += Math.sin(t * 9.1) * s.flow * 0.08 * dt * 60 * 0.02
    W.x = MathUtils.clamp(W.x + W.vx * dt, -0.3, 0.3)
    W.z = MathUtils.clamp(W.z + W.vz * dt, -0.3, 0.3)

    // — Nivel del vino —
    const lvlLocal = s.fill > 0.001 ? g.bottomY + (g.innerTop - g.bottomY) * s.fill : g.bottomY - 0.05
    v.c.set(0, lvlLocal, 0)
    gl.localToWorld(v.c)
    v.n.set(W.x, 1, W.z).normalize()
    const u = wineMat.uniforms
    u.uC.value.copy(v.c)
    u.uN.value.copy(v.n)
    u.uR.value = g.radiusAt(lvlLocal)
    u.uTime.value = t
    u.uFlow.value = s.flow
    u.uClick.value.set(v.c.x, v.c.y, v.c.z, C.t)
    u.uCursor.value.copy(cursorLight.pos)
    u.uCursorOn.value = cursorLight.on

    // — Chorro —
    const st = streamRef.current!
    st.visible = s.head > s.tail && s.head > 0
    bt.updateMatrixWorld()
    v.p0.set(0, MOUTH_LOCAL - 0.015, 0)
    bt.localToWorld(v.p0)
    const rz = s.bottle.rz
    v.tmp.set(-Math.sin(rz), Math.cos(rz), 0)
    v.p1.copy(v.p0).addScaledVector(v.tmp, 0.09)
    v.p1.y -= 0.06
    v.p2.set(v.c.x + 0.11, v.c.y, v.c.z + 0.02)
    const su = streamMat.uniforms
    su.uP0.value.copy(v.p0)
    su.uP1.value.copy(v.p1)
    su.uP2.value.copy(v.p2)
    su.uHead.value = s.head
    su.uTail.value = s.tail
    su.uTime.value = t
    u.uImpact.value.copy(v.p2)
    u.uDrop.value.set(v.p2.x, v.p2.y, v.p2.z, p > 0.745 ? ((p - 0.745) / 0.255) * 2.3 : 99)
    drops.current?.step(dt, v.p2, s.flow > 0.3 && s.head >= 1 ? 85 * s.flow : 0, v.c.y)

    // — Haz de luz —
    shaftMat.uniforms.uTime.value = t
    shaftMat.uniforms.uOpacity.value = 0.2 * (1 - span(p, 0.75, 0.9))
    if (shaftRef.current) shaftRef.current.visible = p < 0.92

    // — Cámara —
    const cam = openingCamera(h, p, v.c.y, narrow)
    const par = (1 - dive) * (interactive ? 1 : 0)
    camera.position.set(cam.pos[0] + S.px * 0.14 * par, cam.pos[1] + S.py * 0.09 * par, cam.pos[2])
    camera.lookAt(cam.target[0], cam.target[1], cam.target[2])

    // — Audio y estado compartido —
    pour.flow = s.flow
    pour.fill = s.fill
    audio.setPour(s.flow, s.fill / 0.4)
  })

  return (
    <SceneGroup id={['hero', 'pour']}>
      <ambientLight intensity={0.035} />
      <spotLight position={[-6, 0.6, 2.2]} angle={0.32} penumbra={0.9} intensity={190} color="#f2d7ae" />
      <spotLight position={[3.5, 3.2, -4]} angle={0.45} penumbra={1} intensity={110} color="#B89B6A" />
      <spotLight position={[-1.5, 6, 1.5]} angle={0.35} penumbra={1} intensity={70} color="#fff1dc" />

      <mesh ref={shaftRef} geometry={shaftGeo} material={shaftMat} position={[-1.7, 2.2, -1.6]} rotation={[0, 0.25, -0.42]} />

      <group ref={bottleTilt}>
        <group
          ref={bottleSpin}
          onPointerDown={onBottleDown}
          onPointerOver={() => interactive && stage.active === 'hero' && setCursorLabel('Girá')}
          onPointerOut={() => setCursorLabel('')}
        >
          <Bottle label={labels?.malbec} />
        </group>
      </group>

      <group ref={glassRef} position={[0, -5, 0]}>
        <mesh
          geometry={g.glass}
          renderOrder={2}
          onClick={onGlassClick}
          onPointerOver={() => interactive && setCursorLabel('Brindá')}
          onPointerOut={() => setCursorLabel('')}
        >
          <GlassMaterial />
        </mesh>
        <mesh geometry={g.bowl} material={wineMat} renderOrder={1} />
      </group>

      <mesh ref={streamRef} geometry={streamGeo} material={streamMat} frustumCulled={false} visible={false} />
      <Droplets ref={drops} />
      <Dust count={env.isMobile ? 140 : 480} />
    </SceneGroup>
  )
}
