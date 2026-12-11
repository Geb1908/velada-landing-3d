import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import { MathUtils, type Group } from 'three'
import { stage } from '../scroll/store'
import { SceneGroup, isVisible, useSceneCamera } from './common'

export const WINES = [
  { id: 'malbec', color: '#4A0F1A' },
  { id: 'cabernet-franc', color: '#2d1015' },
  { id: 'blend', color: '#6b4a2a' },
] as const

const GAP = 2.4

/** Escena 6: tres botellas en un carrusel horizontal manejado por el scroll. */
export function LineupScene() {
  const track = useRef<Group>(null)

  useSceneCamera('lineup', (cam) => {
    cam.position.set(0, 0.1, 6.5)
    cam.lookAt(0, 0, 0)
  })

  useFrame((_, dt) => {
    if (!track.current || !isVisible('lineup')) return
    const target = -stage.progress.lineup * GAP * (WINES.length - 1)
    track.current.position.x = MathUtils.damp(track.current.position.x, target, 8, dt)
  })

  return (
    <SceneGroup id="lineup">
      <ambientLight intensity={0.05} />
      <spotLight position={[-5, 1.5, 4]} angle={0.5} penumbra={0.9} intensity={160} color="#f2d7ae" />
      <spotLight position={[4, 3, -3]} angle={0.5} penumbra={1} intensity={70} color="#B89B6A" />
      <group ref={track}>
        {WINES.map((w, i) => (
          <mesh key={w.id} position={[i * GAP, 0, 0]}>
            <boxGeometry args={[0.75, 2.6, 0.75]} />
            <meshStandardMaterial color={w.color} roughness={0.3} metalness={0.2} />
          </mesh>
        ))}
      </group>
    </SceneGroup>
  )
}
