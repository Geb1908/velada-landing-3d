import gsap from 'gsap'
import { useLayoutEffect, useRef, useState } from 'react'
import { imageToScreen } from '../film/film'
import { setCursorLabel } from '../lib/cursor'
import { stage } from '../scroll/store'
import { WINES_INFO } from './wines'

/** Centro de cada botella en el último frame del clip H (coordenadas de imagen 0–1). */
const BOTTLES = [
  { u: 0.243, top: 0.07, bottom: 0.93 },
  { u: 0.5, top: 0.07, bottom: 0.93 },
  { u: 0.727, top: 0.07, bottom: 0.93 },
]
const HALF_W = 0.058

/**
 * Las tres botellas reales del último cuadro funcionan como botones: al pasar el mouse
 * (o con foco de teclado) aparece la ficha del vino al lado. Las zonas siguen a la imagen
 * (recorte + paralaje) en cada frame. En mobile se muestra una lista.
 */
export function LineupHotspots() {
  const zones = useRef<Array<HTMLButtonElement | null>>([])
  const [open, setOpen] = useState<number | null>(null)

  useLayoutEffect(() => {
    const tick = () => {
      if (stage.active !== 'linea') return
      BOTTLES.forEach((b, i) => {
        const el = zones.current[i]
        if (!el) return
        const a = imageToScreen(b.u - HALF_W, b.top)
        const z = imageToScreen(b.u + HALF_W, b.bottom)
        el.style.transform = `translate3d(${a.x}px, ${a.y}px, 0)`
        el.style.width = `${z.x - a.x}px`
        el.style.height = `${z.y - a.y}px`
      })
    }
    gsap.ticker.add(tick)
    return () => gsap.ticker.remove(tick)
  }, [])

  return (
    <ul className="max-md:hidden">
      {WINES_INFO.map((w, i) => (
        <li key={w.id}>
          <button
            ref={(el) => void (zones.current[i] = el)}
            type="button"
            aria-describedby={`ficha-${w.id}`}
            className="lineup-zone pointer-events-auto"
            data-open={open === i}
            data-side={i === 2 ? 'left' : 'right'}
            onPointerEnter={() => (setOpen(i), setCursorLabel('Ver'))}
            onPointerLeave={() => (setOpen(null), setCursorLabel(''))}
            onFocus={() => setOpen(i)}
            onBlur={() => setOpen(null)}
          >
            <span className="sr-only">{w.name}</span>
            <span className="lineup-zone__dot" aria-hidden="true" />
            <span id={`ficha-${w.id}`} role="tooltip" className="lineup-card">
              <span className="eyebrow block text-gold">0{i + 1}</span>
              <span className="mt-2 block font-serif text-3xl">{w.name}</span>
              <span className="body mt-3 block text-sm">{w.note}</span>
            </span>
          </button>
        </li>
      ))}
    </ul>
  )
}
