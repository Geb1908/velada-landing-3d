import { useGLTF } from '@react-three/drei'
import { useLayoutEffect, useMemo, useRef } from 'react'
import { Color, IcosahedronGeometry, MeshStandardMaterial, Object3D, Vector3, type InstancedMesh, type Mesh } from 'three'
import { collectPositions, normalizeModel } from './normalize'

export const RACHIS_URL = '/models/rachis.glb'

/** PRNG determinista: el racimo es siempre el mismo (los renders del video tienen que coincidir). */
function mulberry32(a: number) {
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export interface BunchData {
  /** Posición de reposo de cada uva (espacio local del racimo). */
  rest: Float32Array
  scale: Float32Array
  count: number
  radius: number
}

/**
 * Racimo: el raquis es el modelo de Tripo; las uvas son instancias ubicadas sobre
 * los vértices de las ramitas con muestreo por distancia mínima.
 */
export function useBunch(height = 2) {
  const { scene } = useGLTF(RACHIS_URL)
  return useMemo(() => {
    const { object } = normalizeModel(scene, height, 'center')
    object.traverse((o) => {
      const m = o as Mesh
      if (m.isMesh) m.material = rachisMaterial()
    })

    const rand = mulberry32(1100)
    const radius = height * 0.046
    const top = height / 2
    const pts: Vector3[] = []
    for (const a of collectPositions(object)) {
      for (let i = 0; i < a.length; i += 6) {
        if (a[i + 1] < top - height * 0.2) pts.push(new Vector3(a[i], a[i + 1], a[i + 2]))
      }
    }
    // Barajar y aceptar con distancia mínima (Poisson aproximado).
    for (let i = pts.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1))
      ;[pts[i], pts[j]] = [pts[j], pts[i]]
    }
    const accepted: Vector3[] = []
    const minD = radius * 1.5
    for (const v of pts) {
      if (accepted.length > 280) break
      if (accepted.every((a) => a.distanceToSquared(v) > minD * minD)) accepted.push(v)
    }
    const count = accepted.length
    const rest = new Float32Array(count * 3)
    const scale = new Float32Array(count)
    accepted.forEach((v, i) => {
      rest.set([v.x, v.y, v.z], i * 3)
      scale[i] = radius * (0.88 + rand() * 0.22)
    })
    const data: BunchData = { rest, scale, count, radius }
    return { rachis: object, data }
  }, [scene, height])
}

let rachisMat: MeshStandardMaterial | null = null
const rachisMaterial = () => (rachisMat ??= new MeshStandardMaterial({ color: '#4f4a2c', roughness: 0.85 }))

const GRAPE_GEO = new IcosahedronGeometry(1, 3)

/** Uvas instanciadas. `positions` se puede modificar desde afuera (interacción). */
export function GrapeInstances({ data, positions }: { data: BunchData; positions?: Float32Array }) {
  const ref = useRef<InstancedMesh>(null)
  const dummy = useMemo(() => new Object3D(), [])

  useLayoutEffect(() => {
    const m = ref.current!
    const rand = mulberry32(7)
    const c = new Color()
    for (let i = 0; i < data.count; i++) {
      const p = positions ?? data.rest
      dummy.position.set(p[i * 3], p[i * 3 + 1], p[i * 3 + 2])
      dummy.scale.set(data.scale[i], data.scale[i] * 1.06, data.scale[i])
      dummy.rotation.set(rand() * 6, rand() * 6, 0)
      dummy.updateMatrix()
      m.setMatrixAt(i, dummy.matrix)
      c.setHSL(0.74 + rand() * 0.05, 0.42, 0.035 + rand() * 0.035)
      m.setColorAt(i, c)
    }
    m.instanceMatrix.needsUpdate = true
    if (m.instanceColor) m.instanceColor.needsUpdate = true
  }, [data, positions, dummy])

  return (
    <instancedMesh ref={ref} args={[GRAPE_GEO, undefined, data.count]} frustumCulled={false}>
      <meshPhysicalMaterial
        roughness={0.38}
        sheen={0.7}
        sheenColor="#5d6a8c"
        sheenRoughness={0.6}
        clearcoat={0.25}
        clearcoatRoughness={0.4}
      />
    </instancedMesh>
  )
}

useGLTF.preload(RACHIS_URL)
