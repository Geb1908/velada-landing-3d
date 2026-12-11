import { forwardRef, useImperativeHandle, useLayoutEffect, useMemo, useRef } from 'react'
import { Matrix4, Quaternion, Vector3, type InstancedMesh } from 'three'

export interface DropletsHandle {
  /** Avanza la simulación. spawnRate en gotas/s desde `at`; level = altura de la superficie. */
  step(dt: number, at: Vector3, spawnRate: number, level: number): void
}

const MAX = 70
const G = -4.2

/** Salpicadura: gotas que saltan del punto de impacto y vuelven al vino. */
export const Droplets = forwardRef<DropletsHandle>(function Droplets(_, ref) {
  const mesh = useRef<InstancedMesh>(null)
  const sim = useMemo(
    () => ({
      p: new Float32Array(MAX * 3),
      v: new Float32Array(MAX * 3),
      r: new Float32Array(MAX),
      life: new Float32Array(MAX),
      acc: 0,
      next: 0,
    }),
    [],
  )
  const m = useMemo(() => new Matrix4(), [])
  const q = useMemo(() => new Quaternion(), [])
  const s = useMemo(() => new Vector3(), [])
  const pos = useMemo(() => new Vector3(), [])

  useLayoutEffect(() => {
    const im = mesh.current!
    m.makeScale(0, 0, 0)
    for (let i = 0; i < MAX; i++) im.setMatrixAt(i, m)
    im.instanceMatrix.needsUpdate = true
  }, [m])

  useImperativeHandle(ref, () => ({
    step(dt, at, spawnRate, level) {
      const im = mesh.current
      if (!im) return
      sim.acc += spawnRate * dt
      while (sim.acc >= 1) {
        sim.acc -= 1
        const i = sim.next
        sim.next = (sim.next + 1) % MAX
        const a = Math.random() * Math.PI * 2
        const sp = 0.15 + Math.random() * 0.35
        sim.p[i * 3] = at.x + Math.cos(a) * 0.015
        sim.p[i * 3 + 1] = level + 0.005
        sim.p[i * 3 + 2] = at.z + Math.sin(a) * 0.015
        sim.v[i * 3] = Math.cos(a) * sp
        sim.v[i * 3 + 1] = 0.45 + Math.random() * 0.75
        sim.v[i * 3 + 2] = Math.sin(a) * sp
        sim.r[i] = 0.005 + Math.random() * 0.011
        sim.life[i] = 1
      }
      for (let i = 0; i < MAX; i++) {
        let sc = 0
        if (sim.life[i] > 0) {
          sim.v[i * 3 + 1] += G * dt
          sim.p[i * 3] += sim.v[i * 3] * dt
          sim.p[i * 3 + 1] += sim.v[i * 3 + 1] * dt
          sim.p[i * 3 + 2] += sim.v[i * 3 + 2] * dt
          sim.life[i] -= dt * 0.9
          if (sim.p[i * 3 + 1] < level && sim.v[i * 3 + 1] < 0) sim.life[i] = 0
          sc = sim.life[i] > 0 ? sim.r[i] : 0
        }
        pos.set(sim.p[i * 3], sim.p[i * 3 + 1], sim.p[i * 3 + 2])
        // Gota estirada en la dirección de su velocidad vertical.
        const stretch = 1 + Math.min(1.2, Math.abs(sim.v[i * 3 + 1]) * 0.9)
        s.set(sc, sc * stretch, sc)
        m.compose(pos, q, s)
        im.setMatrixAt(i, m)
      }
      im.instanceMatrix.needsUpdate = true
    },
  }))

  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, MAX]} frustumCulled={false}>
      <sphereGeometry args={[1, 10, 8]} />
      <meshPhysicalMaterial color="#3a0610" roughness={0.06} clearcoat={1} clearcoatRoughness={0.04} envMapIntensity={1.4} />
    </instancedMesh>
  )
})
