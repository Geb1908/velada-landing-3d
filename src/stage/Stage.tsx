import { Canvas } from '@react-three/fiber'
import { Suspense } from 'react'
import { env } from '../lib/env'
import { BarrelScene } from '../scenes/BarrelScene'
import { LineupScene } from '../scenes/LineupScene'
import { OpeningScene } from '../scenes/opening/OpeningScene'
import { VineyardScene } from '../scenes/VineyardScene'
import { CameraFit } from './CameraFit'
import { CursorLight } from './CursorLight'
import { KeyframeReady } from './KeyframeReady'
import { Lighting } from './Lighting'

/** Lienzo WebGL fijo y transparente: deja ver el título gigante que está detrás. */
export function Stage() {
  return (
    <div className="fixed inset-0 z-10" aria-hidden="true">
      <Canvas
        eventSource={document.getElementById('root')!}
        eventPrefix="client"
        dpr={[1, env.isMobile ? 1.5 : 2]}
        camera={{ fov: 35, near: 0.1, far: 60, position: [0, 0, 7] }}
        gl={{ antialias: true, alpha: true, powerPreference: 'high-performance', preserveDrawingBuffer: !!env.keyframe }}
      >
        <fog attach="fog" args={['#0E0B0A', 8, 20]} />
        <CameraFit />
        <CursorLight />
        <Suspense fallback={null}>
          <Lighting />
          <OpeningScene />
          <VineyardScene />
          <BarrelScene />
          <LineupScene />
          <KeyframeReady />
        </Suspense>
      </Canvas>
    </div>
  )
}
