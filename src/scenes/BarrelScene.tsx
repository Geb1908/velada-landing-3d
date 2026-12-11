import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import type { Group } from 'three'
import { stage } from '../scroll/store'
import { SceneGroup, isVisible, useSceneCamera } from './common'

/** Escena 4: la barrica gira con el scroll (placeholder: cubo). */
export function BarrelScene() {
  const barrel = useRef<Group>(null)

  useSceneCamera('barrel', (cam) => {
    cam.position.set(0, 0.6, 6)
    cam.lookAt(0, 0, 0)
  })

  useFrame(() => {
    if (!barrel.current || !isVisible('barrel')) return
    barrel.current.rotation.y = stage.progress.barrel * Math.PI * 1.25
  })

  return (
    <SceneGroup id="barrel">
      <ambientLight intensity={0.05} />
      <spotLight position={[-5, 1, 3]} angle={0.4} penumbra={0.9} intensity={160} color="#f0cf9c" />
      <spotLight position={[3, 3, -3]} angle={0.5} penumbra={1} intensity={60} color="#B89B6A" />
      <group ref={barrel} position={[-1.2, 0, 0]}>
        <mesh>
          <boxGeometry args={[1.7, 2.1, 1.7]} />
          <meshStandardMaterial color="#5a3820" roughness={0.6} />
        </mesh>
      </group>
    </SceneGroup>
  )
}
