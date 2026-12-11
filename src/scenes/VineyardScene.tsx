import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import { MathUtils, type Group } from 'three'
import { GrapeInstances, useBunch } from '../models/Grapes'
import { KEYFRAME_IMAGES } from '../scroll/keyframes'
import { stage } from '../scroll/store'
import { Backdrop } from '../stage/Backdrop'
import { SceneGroup, easeInOut, isVisible, useSceneCamera } from './common'

const DISSOLVE = 0.22 // fracción del segmento en la que la foto se disuelve

/**
 * Escena 2: arranca con la foto del viñedo a pleno (= último frame del video A),
 * que se disuelve y queda atenuada detrás del racimo.
 */
export function VineyardScene() {
  const bunch = useRef<Group>(null)
  const { rachis, data } = useBunch(2.2)

  useSceneCamera('vineyard', (cam) => {
    cam.position.set(0, 0.25, 5.4)
    cam.lookAt(0, 0, 0)
  })

  useFrame(() => {
    if (!bunch.current || !isVisible('vineyard')) return
    const p = stage.progress.vineyard
    const enter = easeInOut(MathUtils.clamp(p / (DISSOLVE * 1.4), 0, 1))
    bunch.current.position.y = MathUtils.lerp(-0.6, 0, enter)
    bunch.current.rotation.y = -0.35 + p * 0.7
  })

  const p = () => stage.progress.vineyard
  return (
    <SceneGroup id="vineyard">
      <Backdrop
        url={KEYFRAME_IMAGES.vineyard}
        layer="under"
        state={() => (isVisible('vineyard') ? { mix: 0.3, opacity: 1, scale: 1.04 + p() * 0.04 } : null)}
      />
      <Backdrop
        url={KEYFRAME_IMAGES.vineyard}
        layer="over"
        state={() =>
          isVisible('vineyard') ? { mix: 1, opacity: 1 - MathUtils.smoothstep(p(), 0, DISSOLVE), scale: 1 + p() * 0.18 } : null
        }
      />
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
