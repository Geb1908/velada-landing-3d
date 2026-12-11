import { useGLTF } from '@react-three/drei'
import { useMemo } from 'react'
import { Mesh, MeshStandardMaterial } from 'three'
import { normalizeModel } from './normalize'

export const BARREL_URL = '/models/barrel.glb'

/** Barrica de Tripo, acostada (eje largo en X), centrada en el origen. */
export function Barrel({ height = 1.9 }: { height?: number }) {
  const { scene } = useGLTF(BARREL_URL)
  const object = useMemo(() => {
    const { object } = normalizeModel(scene, height, 'center')
    object.traverse((o) => {
      const m = o as Mesh
      if (!m.isMesh) return
      const mat = (m.material as MeshStandardMaterial).clone()
      mat.color.setRGB(0.5, 0.4, 0.36) // roble más apagado, menos naranja
      mat.envMapIntensity = 0.6
      m.material = mat
    })
    return object
  }, [scene, height])
  return <primitive object={object} />
}

useGLTF.preload(BARREL_URL)
