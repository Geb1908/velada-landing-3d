import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'
import { env } from '../lib/env'
import { stopsVirtualScroll } from './stops'

gsap.registerPlugin(ScrollTrigger)

/** Lenis conectado al ticker de GSAP. Con prefers-reduced-motion no hay inercia. */
export function setupSmoothScroll(): { lenis: Lenis | null; destroy: () => void } {
  ScrollTrigger.config({ ignoreMobileResize: true })
  if (env.reducedMotion) return { lenis: null, destroy: () => {} }

  const lenis = new Lenis({ autoRaf: false, lerp: 0.085, wheelMultiplier: 0.9, virtualScroll: stopsVirtualScroll })
  lenis.on('scroll', ScrollTrigger.update)
  const update = (time: number) => lenis.raf(time * 1000)
  gsap.ticker.add(update)
  gsap.ticker.lagSmoothing(0)

  return {
    lenis,
    destroy() {
      gsap.ticker.remove(update)
      lenis.destroy()
    },
  }
}

let current: Lenis | null = null
export const setLenis = (l: Lenis | null) => void (current = l)
export const getLenis = () => current

/** Scroll a una posición en px, con o sin Lenis. */
export function scrollToY(y: number) {
  if (current) current.scrollTo(y, { duration: 1.8 })
  else window.scrollTo({ top: y, behavior: env.reducedMotion ? 'auto' : 'smooth' })
}
