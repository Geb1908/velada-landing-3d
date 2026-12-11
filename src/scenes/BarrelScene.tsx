import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import type { Group } from 'three'
import { Barrel } from '../models/Barrel'
import { stage } from '../scroll/store'
import { SceneGroup, isVisible, useSceneCamera } from './common'

/** Escena 4: la barrica gira con el scroll. */
export function BarrelScene() {
  const barrel = useRef<Group>(null)

  useSceneCamera('barrel', (cam) => {
    cam.position.set(0, 0.9, 6.2)
    cam.lookAt(-0.2, 0, 0)
  })

  useFrame(() => {
    if (!barrel.current || !isVisible('barrel')) return
    barrel.current.rotation.y = -0.5 + stage.progress.barrel * Math.PI * 1.1
  })

  return (
    <SceneGroup id="barrel">
      <ambientLight intensity={0.04} />
      <spotLight position={[-5, 1.2, 3]} angle={0.42} penumbra={0.9} intensity={190} color="#f0cf9c" />
      <spotLight position={[3, 3, -3]} angle={0.5} penumbra={1} intensity={70} color="#B89B6A" />
      <group ref={barrel} position={[-1.3, 0, 0]}>
        <Barrel />
      </group>
    </SceneGroup>
  )
}
