import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import { MathUtils, type Group } from 'three'
import { env } from '../lib/env'
import { Bottle } from '../models/Bottle'
import { useLabels } from '../models/labels'
import { stage } from '../scroll/store'
import { Dust } from './Dust'
import { SceneGroup, easeInOut, isVisible, useSceneCamera } from './common'

/** Cámara del hero según el progreso. p = 1 es el frame inicial del video A. */
export function heroCamera(p: number) {
  const e = easeInOut(p)
  return {
    position: [0, MathUtils.lerp(0.1, -0.3, e), MathUtils.lerp(7, 3.4, e)] as const,
    target: [0, MathUtils.lerp(0.05, -0.32, e), 0] as const,
  }
}

/** Escena 0: la botella con luz rasante y polvo. */
export function HeroScene() {
  const bottle = useRef<Group>(null)
  const labels = useLabels()

  useSceneCamera('hero', (cam, p) => {
    const c = heroCamera(p)
    cam.position.set(...c.position)
    cam.lookAt(...c.target)
  })

  useFrame((_, dt) => {
    const b = bottle.current
    if (!b || !isVisible('hero')) return
    // Sigue al cursor con inercia; rotación limitada. Se aquieta al avanzar hacia la etiqueta.
    const calm = 1 - MathUtils.smoothstep(stage.progress.hero, 0.2, 0.85)
    const follow = env.reducedMotion || env.isMobile ? 0 : calm
    const ty = stage.pointer.x * 0.45 * follow
    const tx = -stage.pointer.y * 0.1 * follow
    const lambda = env.reducedMotion ? 50 : 2.5
    b.rotation.y = MathUtils.damp(b.rotation.y, ty, lambda, dt)
    b.rotation.x = MathUtils.damp(b.rotation.x, tx, lambda, dt)
  })

  return (
    <SceneGroup id="hero">
      <ambientLight intensity={0.03} />
      <spotLight position={[-6, 0.4, 2.2]} angle={0.3} penumbra={0.9} intensity={170} color="#f2d7ae" />
      <spotLight position={[3.5, 3, -4]} angle={0.45} penumbra={1} intensity={90} color="#B89B6A" />
      <group ref={bottle}>
        <Bottle label={labels?.malbec} />
      </group>
      <Dust count={env.isMobile ? 140 : 520} />
    </SceneGroup>
  )
}
