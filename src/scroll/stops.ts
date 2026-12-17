import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import type Lenis from 'lenis'
import type { VirtualScrollData } from 'lenis'
import { env } from '../lib/env'
import { SEG, TOTAL_LENGTH, type SegmentId } from './segments'

/**
 * Paradas de lectura: que nadie se saltee un texto por scrollear rápido, sin trabar a quien lee.
 *
 * - Freno: si la rueda o el trackpad van a pasar de largo un texto que todavía no estuvo en pantalla
 *   el tiempo suficiente, el scroll aterriza suave justo en ese texto y se queda ahí hasta cumplir ese
 *   tiempo. La inercia que sigue llegando se descarta; para seguir hace falta un gesto nuevo.
 *   Quien ya venía leyendo despacio no lo nota: su texto ya cuenta como leído.
 * - Imán: cuando el scroll se detiene cerca de un texto, se acomoda solo en el punto donde se lee entero
 *   (también en pantallas táctiles).
 *
 * Sin efecto en ?demo=1 ni con movimiento reducido (ahí no hay Lenis).
 */
interface Stop {
  id: SegmentId
  /** Progreso del segmento donde el texto está completo y nada lo tapa. */
  at: number
  /** Segundos en pantalla para darlo por leído. */
  read: number
  y: number
  seen: number
  done: boolean
  panel: HTMLElement | null
}

const DEF: Array<Pick<Stop, 'id' | 'at' | 'read'>> = [
  { id: 'copa', at: 0.5, read: 1.7 },
  { id: 'vinedo', at: 0.5, read: 1.7 },
  { id: 'F', at: 0.5, read: 1.7 },
  { id: 'crianza', at: 0.5, read: 1.7 },
  { id: 'H', at: 0.65, read: 1.1 },
  { id: 'linea', at: 0.45, read: 1.3 },
]

/** Al frenar en una parada: mínimo quieto, pausa del gesto para seguir y tope absoluto (s). */
const MIN_HOLD = 0.35
const GESTURE_GAP = 0.14
const MAX_HOLD = 2.6
/** Imán: radio (en pantallas) y espera tras el último movimiento (s). */
const MAGNET = 0.3
const IDLE = 0.22

let handler: ((d: VirtualScrollData) => boolean) | null = null
/** Opción `virtualScroll` de Lenis: delega en las paradas cuando están activas. */
export const stopsVirtualScroll = (d: VirtualScrollData) => (handler ? handler(d) : true)

export function setupReadingStops(lenis: Lenis | null, range: () => { start: number; end: number }) {
  if (!lenis || env.demo || env.capture) return () => {}

  const stops: Stop[] = DEF.map((d) => ({ ...d, y: 0, seen: 0, done: false, panel: null }))
  const layout = () => {
    const { start, end } = range()
    for (const s of stops) {
      const seg = SEG[s.id]
      s.y = Math.round(start + ((seg.start + seg.length * s.at) / TOTAL_LENGTH) * (end - start))
      s.panel = document.querySelector<HTMLElement>(`#escena-${s.id} [data-panel]`)
    }
  }
  layout()
  ScrollTrigger.addEventListener('refresh', layout)

  let now = 0
  let caught: { stop: Stop; since: number; arrived: number; last: number } | null = null
  let lastInput = -1
  let lastMove = 0
  let magnetFor = -1 // posición ya acomodada (no repetir hasta el próximo movimiento)

  handler = (d) => {
    if (!d.event.type.includes('wheel')) return true
    const dy = d.deltaY
    lastInput = now
    magnetFor = -1
    if (caught) {
      if (dy < 0) {
        caught = null
        return true
      }
      const c = caught
      const gap = now - c.last
      c.last = now
      const free =
        now - c.since > MAX_HOLD || (c.stop.done && c.arrived > 0 && now - c.arrived > MIN_HOLD && gap > GESTURE_GAP)
      if (free) {
        caught = null
        return true
      }
      if (d.event.cancelable) d.event.preventDefault()
      return false
    }
    if (dy <= 0) return true
    const from = lenis.targetScroll
    const to = from + dy
    const stop = stops.find((s) => !s.done && from < s.y - 1 && to >= s.y - 1)
    if (!stop) return true
    d.deltaY = stop.y - from
    caught = { stop, since: now, arrived: 0, last: now }
    return true
  }

  const offScroll = lenis.on('scroll', () => {
    if (!caught) lastMove = now
  })

  const tick = (_t: number, dtMs: number) => {
    const dt = Math.min(dtMs / 1000, 0.1)
    now += dt
    for (const s of stops) {
      if (s.panel?.dataset.active === 'true') s.seen += dt
      if (s.seen >= s.read) s.done = true
    }
    if (caught) {
      if (!caught.arrived && Math.abs(lenis.animatedScroll - caught.stop.y) < 3) caught.arrived = now
      // Si algo movió el scroll (teclado, barra, menú), la parada se suelta.
      if (Math.abs(lenis.targetScroll - caught.stop.y) > 2) caught = null
      return
    }
    // Imán al quedar quieto cerca de un texto.
    if (lenis.isScrolling === 'smooth' || lenis.isTouching || now - Math.max(lastMove, lastInput) < IDLE) return
    const y = lenis.animatedScroll
    if (y === magnetFor) return
    magnetFor = y
    const vh = window.innerHeight
    const near = stops.find((s) => Math.abs(s.y - y) < MAGNET * vh && Math.abs(s.y - y) > 3)
    if (near) {
      lenis.scrollTo(near.y, { duration: 0.9, easing: (x) => 1 - Math.pow(1 - x, 3) })
      magnetFor = near.y
    }
  }
  gsap.ticker.add(tick)

  return () => {
    handler = null
    gsap.ticker.remove(tick)
    offScroll()
    ScrollTrigger.removeEventListener('refresh', layout)
  }
}
