import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import { MathUtils, type Group } from 'three'
import { env } from '../lib/env'
import { stage } from '../scroll/store'
import { Dust } from './Dust'
import { SceneGroup, easeInOut, isVisible, useSceneCamera } from './common'

/** Escena 0: la botella (placeholder: un prisma) con luz rasante y polvo. */
export function HeroScene() {
  const bottle = useRef<Group>(null)

  // Al final del hero la cámara se acerca a la etiqueta: ese es el frame inicial del video A.
  useSceneCamera('hero', (cam, p) => {
    const e = easeInOut(p)
    cam.position.set(0, MathUtils.lerp(0.15, -0.1, e), MathUtils.lerp(7, 4.6, e))
    cam.lookAt(0, MathUtils.lerp(0.1, -0.15, e), 0)
  })

  useFrame((_, dt) => {
    const b = bottle.current
    if (!b || !isVisible('hero')) return
    // Sigue al cursor con inercia; rotación limitada. Se aquieta al avanzar el scroll.
    const calm = 1 - stage.progress.hero
    const follow = env.reducedMotion || env.isMobile ? 0 : calm
    const ty = stage.pointer.x * 0.4 * follow
    const tx = -stage.pointer.y * 0.12 * follow
    const lambda = env.reducedMotion ? 50 : 3
    b.rotation.y = MathUtils.damp(b.rotation.y, ty, lambda, dt)
    b.rotation.x = MathUtils.damp(b.rotation.x, tx, lambda, dt)
  })

  return (
    <SceneGroup id="hero">
      <ambientLight intensity={0.04} />
      <spotLight position={[-6, 0.6, 2.5]} angle={0.32} penumbra={0.9} intensity={140} color="#f2d7ae" />
      <spotLight position={[4, 3, -4]} angle={0.4} penumbra={1} intensity={80} color="#B89B6A" />
      <group ref={bottle}>
        <mesh>
          <boxGeometry args={[0.8, 2.8, 0.8]} />
          <meshStandardMaterial color="#4A0F1A" roughness={0.3} metalness={0.25} />
        </mesh>
        <mesh position={[0, -0.25, 0.41]}>
          <planeGeometry args={[0.62, 0.8]} />
          <meshStandardMaterial color="#EDE6DA" roughness={0.8} />
        </mesh>
      </group>
      <Dust count={env.isMobile ? 140 : 520} />
    </SceneGroup>
  )
}
