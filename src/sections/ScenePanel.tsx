import gsap from 'gsap'
import { useLayoutEffect, useRef, type ReactNode } from 'react'
import { SEG, type SegmentId } from '../scroll/segments'
import { stage } from '../scroll/store'

/**
 * Bloque de texto de una escena. Ocupa en el documento el mismo tramo de scroll que su
 * segmento y su contenido queda fijo (sticky). Con `range` solo se ve en ese tramo del
 * progreso, para que el texto nunca tape al objeto en los momentos clave.
 * Avisa a sus <Reveal> con los eventos 'panelshow' / 'panelhide'.
 */
export function ScenePanel({
  id,
  children,
  className = '',
  label,
  range,
}: {
  id: SegmentId
  children?: ReactNode
  className?: string
  label?: string
  range?: [number, number]
}) {
  const seg = SEG[id]
  const inner = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    const el = inner.current!
    let shown: boolean | null = null
    const update = () => {
      const p = stage.progress[id]
      const on = stage.active === id && (!range || (p >= range[0] && p <= range[1]))
      if (on === shown) return
      const first = shown === null
      shown = on
      el.toggleAttribute('inert', !on)
      el.dataset.active = String(on)
      gsap.to(el, { autoAlpha: on ? 1 : 0, duration: first ? 0 : on ? 0.5 : 0.35, overwrite: true })
      el.dispatchEvent(new CustomEvent(on ? 'panelshow' : 'panelhide'))
    }
    update()
    gsap.ticker.add(update)
    return () => gsap.ticker.remove(update)
  }, [id, range?.[0], range?.[1]]) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <section
      id={`escena-${id}`}
      aria-label={label ?? seg.label}
      className="pointer-events-none absolute inset-x-0"
      style={{ top: `${seg.start * 100}vh`, height: `${(seg.length + 1) * 100}vh` }}
    >
      <div ref={inner} data-panel className={`sticky top-0 h-screen w-full ${className}`}>
        {children}
      </div>
    </section>
  )
}
