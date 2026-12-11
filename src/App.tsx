import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useLayoutEffect, useRef } from 'react'
import { startDemo } from './lib/demo'
import { applyKeyframe } from './lib/keyframeMode'
import { env } from './lib/env'
import { trackPointer } from './lib/pointer'
import { markReady, onReady } from './lib/ready'
import { createMasterTimeline } from './scroll/timeline'
import { setLenis, setupSmoothScroll } from './scroll/smooth'
import { Closing } from './sections/Closing'
import { DebugHud } from './sections/DebugHud'
import { Header } from './sections/Header'
import { Journey } from './sections/Journey'
import { FrameCanvas } from './stage/FrameCanvas'
import { Stage } from './stage/Stage'
import { BackTitle } from './ui/BackTitle'
import { Cursor } from './ui/Cursor'
import { Loader } from './ui/Loader'
import { ScrollGlass } from './ui/ScrollGlass'

export default function App() {
  const journey = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    if (env.keyframe) {
      markReady()
      return applyKeyframe(env.keyframe)
    }
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual'
    const smooth = setupSmoothScroll()
    setLenis(smooth.lenis)
    // Sin scroll hasta que termine el loader.
    smooth.lenis?.stop()
    const offReady = onReady(() => smooth.lenis?.start())
    const tl = createMasterTimeline(journey.current!)
    const offPointer = trackPointer()
    let stopDemo: (() => void) | undefined
    const offDemo = env.demo ? onReady(() => (stopDemo = startDemo(smooth.lenis))) : undefined
    document.fonts.ready.then(() => ScrollTrigger.refresh())

    return () => {
      offReady()
      offDemo?.()
      stopDemo?.()
      offPointer()
      tl.scrollTrigger?.kill()
      tl.kill()
      setLenis(null)
      smooth.destroy()
    }
  }, [])

  return (
    <>
      <a href="#visitas" className="skip-link">
        Saltar a visitas y reservas
      </a>
      {!env.keyframe && <Loader />}
      <BackTitle />
      <Stage />
      <FrameCanvas />
      <div className="grain" aria-hidden="true" />
      <div className="vignette" aria-hidden="true" />
      <Header />
      <ScrollGlass />
      <Cursor />
      <main className="relative z-30">
        <Journey ref={journey} />
        <Closing />
      </main>
      {env.debug && <DebugHud />}
    </>
  )
}
