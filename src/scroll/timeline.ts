import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { SEGMENTS, TOTAL_LENGTH, segmentAt } from './segments'
import { setActive, stage } from './store'

gsap.registerPlugin(ScrollTrigger)

/**
 * La única línea de tiempo del sitio. Recorre todo #journey y escribe el progreso
 * de cada segmento (0..1) en `stage.progress`. Los dos lienzos leen de ahí.
 */
export function createMasterTimeline(trigger: HTMLElement) {
  const tl = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: {
      trigger,
      start: 'top top',
      end: 'bottom bottom',
      scrub: 0.6, // un poco de peso: la película acompaña al scroll con inercia
      invalidateOnRefresh: true,
    },
    onUpdate() {
      setActive(segmentAt(tl.time()).id)
    },
  })

  for (const s of SEGMENTS) {
    tl.fromTo(stage.progress, { [s.id]: 0 }, { [s.id]: 1, duration: s.length, immediateRender: false }, s.start)
  }
  // Garantiza que la duración total coincida con el alto del recorrido.
  tl.set({}, {}, TOTAL_LENGTH)

  return tl
}
