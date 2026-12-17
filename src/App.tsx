import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useLayoutEffect, useRef } from 'react'
import { startDemo } from './lib/demo'
import { env } from './lib/env'
import { trackPointer } from './lib/pointer'
import { onReady } from './lib/ready'
import { createMasterTimeline } from './scroll/timeline'
import { setLenis, setupSmoothScroll } from './scroll/smooth'
import { setupReadingStops } from './scroll/stops'
import { Closing } from './sections/Closing'
import { Film } from './film/Film'
import { DebugHud } from './sections/DebugHud'
import { Header } from './sections/Header'
import { Journey } from './sections/Journey'
import { Cursor } from './ui/Cursor'
import { Loader } from './ui/Loader'
import { ScrollGlass } from './ui/ScrollGlass'

export default function App() {
  const journey = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual'
    const smooth = setupSmoothScroll()
    setLenis(smooth.lenis)
    // Sin scroll hasta que termine el loader.
    smooth.lenis?.stop()
    const offReady = onReady(() => smooth.lenis?.start())
    const tl = createMasterTimeline(journey.current!)
    const offPointer = trackPointer()
    const st = tl.scrollTrigger!
    const offStops = setupReadingStops(smooth.lenis, () => ({ start: st.start, end: st.end }))
    let stopDemo: (() => void) | undefined
    const offDemo = env.demo ? onReady(() => (stopDemo = startDemo(smooth.lenis))) : undefined
    document.fonts.ready.then(() => ScrollTrigger.refresh())

    return () => {
      offReady()
      offDemo?.()
      stopDemo?.()
      offPointer()
      offStops()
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
      <Loader />
      <Film />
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
