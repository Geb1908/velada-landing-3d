import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import { MathUtils, type Group } from 'three'
import { Barrel } from '../models/Barrel'
import { KEYFRAME_IMAGES } from '../scroll/keyframes'
import { stage } from '../scroll/store'
import { Backdrop } from '../stage/Backdrop'
import { SceneGroup, isVisible, useSceneCamera } from './common'

const DISSOLVE = 0.2

/** Escena 4: arranca con la foto de la tolva (= último frame del video B) y se disuelve a la barrica. */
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

  const p = () => stage.progress.barrel
  return (
    <SceneGroup id="barrel">
      <Backdrop
        url={KEYFRAME_IMAGES.harvest}
        layer="over"
        state={() =>
          isVisible('barrel') ? { mix: 1, opacity: 1 - MathUtils.smoothstep(p(), 0, DISSOLVE), scale: 1 + p() * 0.25 } : null
        }
      />
      <ambientLight intensity={0.04} />
      <spotLight position={[-5, 1.2, 3]} angle={0.42} penumbra={0.9} intensity={190} color="#f0cf9c" />
      <spotLight position={[3, 3, -3]} angle={0.5} penumbra={1} intensity={70} color="#B89B6A" />
      <group ref={barrel} position={[-1.3, 0, 0]}>
        <Barrel />
      </group>
    </SceneGroup>
  )
}
