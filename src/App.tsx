import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useLayoutEffect, useRef } from 'react'
import { startDemo } from './lib/demo'
import { applyKeyframe } from './lib/keyframeMode'
import { env } from './lib/env'
import { trackPointer } from './lib/pointer'
import { createMasterTimeline } from './scroll/timeline'
import { setLenis, setupSmoothScroll } from './scroll/smooth'
import { Closing } from './sections/Closing'
import { DebugHud } from './sections/DebugHud'
import { Header } from './sections/Header'
import { Journey } from './sections/Journey'
import { FrameCanvas } from './stage/FrameCanvas'
import { Stage } from './stage/Stage'

export default function App() {
  const journey = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    if (env.keyframe) return applyKeyframe(env.keyframe)
    if ('scrollRestoration' in history && env.demo) history.scrollRestoration = 'manual'
    const smooth = setupSmoothScroll()
    setLenis(smooth.lenis)
    const tl = createMasterTimeline(journey.current!)
    const offPointer = trackPointer()
    const stopDemo = env.demo ? startDemo(smooth.lenis) : undefined
    document.fonts.ready.then(() => ScrollTrigger.refresh())

    return () => {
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
      <Stage />
      <FrameCanvas />
      <div className="grain" aria-hidden="true" />
      <Header />
      <main>
        <Journey ref={journey} />
        <Closing />
      </main>
      {env.debug && <DebugHud />}
    </>
  )
}
