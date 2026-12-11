import gsap from 'gsap'
import { useLayoutEffect, useRef, type ReactNode } from 'react'
import { SEG, type SegmentId } from '../scroll/segments'
import { onActiveChange } from '../scroll/store'

/**
 * Bloque de texto de una escena. Ocupa en el documento el mismo tramo de scroll que su
 * segmento y su contenido queda fijo (sticky) mientras el segmento está activo.
 */
export function ScenePanel({
  id,
  children,
  className = '',
  label,
}: {
  id: SegmentId
  children?: ReactNode
  className?: string
  label?: string
}) {
  const seg = SEG[id]
  const inner = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    const el = inner.current!
    return onActiveChange((active, prev) => {
      const on = active === id
      el.toggleAttribute('inert', !on)
      el.dataset.active = String(on)
      gsap.to(el, { autoAlpha: on ? 1 : 0, duration: prev === null ? 0 : on ? 0.5 : 0.3, overwrite: true })
    })
  }, [id])

  return (
    <section
      id={`escena-${id}`}
      aria-label={label ?? seg.label}
      className="pointer-events-none absolute inset-x-0"
      style={{ top: `${seg.start * 100}vh`, height: `${(seg.length + 1) * 100}vh` }}
    >
      <div ref={inner} className={`sticky top-0 h-screen w-full ${className}`}>
        {children}
      </div>
    </section>
  )
}
