import { useGLTF } from '@react-three/drei'
import { useMemo } from 'react'
import { Mesh, MeshStandardMaterial, type Texture } from 'three'
import { normalizeModel, radialProfile } from './normalize'

export const BOTTLE_URL = '/models/bottle.glb'
export const BOTTLE_HEIGHT = 2.8
const LABEL_ARC = Math.PI * 0.95 // la etiqueta cubre algo menos de media vuelta

/**
 * Botella de Tripo + etiqueta como banda cilíndrica ajustada al radio real del cuerpo.
 * La etiqueta es un mesh aparte para poder cambiar la textura (Malbec, CF, Blend).
 */
export function Bottle({ label }: { label?: Texture }) {
  const { scene } = useGLTF(BOTTLE_URL)

  const { object, band } = useMemo(() => {
    const { object } = normalizeModel(scene, BOTTLE_HEIGHT, 'center')
    object.traverse((o) => {
      const m = o as Mesh
      if (!m.isMesh) return
      const mat = (m.material as MeshStandardMaterial).clone()
      mat.color.setScalar(0.3) // vidrio casi negro y cápsula bordó oscura
      mat.roughness = 0.12
      mat.metalness = 0.05
      mat.envMapIntensity = 1.4
      m.material = mat
    })
    const prof = radialProfile(object)
    const H = prof.maxY - prof.minY
    const y0 = prof.minY + H * 0.12
    const y1 = prof.minY + H * 0.44
    const r = Math.max(prof.at(y0 + (y1 - y0) * 0.3), prof.at(y0 + (y1 - y0) * 0.7)) * 1.012
    return { object, band: { r, h: y1 - y0, y: (y0 + y1) / 2 } }
  }, [scene])

  return (
    <group>
      <primitive object={object} />
      {label && (
        <mesh position={[0, band.y, 0]}>
          <cylinderGeometry args={[band.r, band.r, band.h, 96, 1, true, -LABEL_ARC / 2, LABEL_ARC]} />
          <meshStandardMaterial map={label} roughness={0.85} metalness={0} />
        </mesh>
      )}
    </group>
  )
}

useGLTF.preload(BOTTLE_URL)
