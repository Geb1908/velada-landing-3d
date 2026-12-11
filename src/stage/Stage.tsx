import { Canvas } from '@react-three/fiber'
import { Suspense } from 'react'
import { env } from '../lib/env'
import { BarrelScene } from '../scenes/BarrelScene'
import { HeroScene } from '../scenes/HeroScene'
import { LineupScene } from '../scenes/LineupScene'
import { VineyardScene } from '../scenes/VineyardScene'
import { CameraFit } from './CameraFit'
import { KeyframeReady } from './KeyframeReady'
import { Lighting } from './Lighting'

/** Lienzo WebGL fijo, debajo del lienzo 2D de frames. */
export function Stage() {
  return (
    <div className="fixed inset-0 z-0" aria-hidden="true">
      <Canvas
        eventSource={document.getElementById('root')!}
        eventPrefix="client"
        dpr={[1, env.isMobile ? 1.5 : 2]}
        camera={{ fov: 35, near: 0.1, far: 60, position: [0, 0, 7] }}
        gl={{ antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: !!env.keyframe }}
      >
        <color attach="background" args={['#0E0B0A']} />
        <fog attach="fog" args={['#0E0B0A', 8, 20]} />
        <CameraFit />
        <Suspense fallback={null}>
          <Lighting />
          <HeroScene />
          <VineyardScene />
          <BarrelScene />
          <LineupScene />
          <KeyframeReady />
        </Suspense>
      </Canvas>
    </div>
  )
}
