import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import type { Group } from 'three'
import { GrapeInstances, useBunch } from '../models/Grapes'
import { stage } from '../scroll/store'
import { SceneGroup, isVisible, useSceneCamera } from './common'

/** Escena 2: racimo de Malbec. */
export function VineyardScene() {
  const bunch = useRef<Group>(null)
  const { rachis, data } = useBunch(2.2)

  useSceneCamera('vineyard', (cam) => {
    cam.position.set(0, 0.25, 5.4)
    cam.lookAt(0, 0, 0)
  })

  useFrame(() => {
    if (!bunch.current || !isVisible('vineyard')) return
    bunch.current.rotation.y = -0.35 + stage.progress.vineyard * 0.7
  })

  return (
    <SceneGroup id="vineyard">
      <ambientLight intensity={0.04} />
      <directionalLight position={[3, 2.5, 2]} intensity={2.4} color="#f5c98a" />
      <spotLight position={[-4, -0.5, -3]} angle={0.5} penumbra={1} intensity={70} color="#B89B6A" />
      <group ref={bunch} position={[1.2, 0, 0]}>
        <primitive object={rachis} />
        <GrapeInstances data={data} />
      </group>
    </SceneGroup>
  )
}
