import gsap from 'gsap'
import { useLayoutEffect, useRef } from 'react'
import { onCursorLabel } from '../lib/cursor'
import { env } from '../lib/env'

const INTERACTIVE = 'a, button, [role="button"], summary, label, select'
const TEXT = 'input, textarea'

/** Cursor propio: punto + anillo con inercia; el anillo crece y muestra una palabra sobre objetos. */
export function Cursor() {
  const dot = useRef<HTMLDivElement>(null)
  const ring = useRef<HTMLDivElement>(null)
  const label = useRef<HTMLSpanElement>(null)

  useLayoutEffect(() => {
    if (env.isMobile || !window.matchMedia('(pointer: fine)').matches) return
    const html = document.documentElement
    html.classList.add('has-cursor')
    const d = dot.current!
    const r = ring.current!
    const lag = env.reducedMotion ? 0.01 : 0.5
    const dx = gsap.quickTo(d, 'x', { duration: 0.06, ease: 'power3' })
    const dy = gsap.quickTo(d, 'y', { duration: 0.06, ease: 'power3' })
    const rx = gsap.quickTo(r, 'x', { duration: lag, ease: 'power3' })
    const ry = gsap.quickTo(r, 'y', { duration: lag, ease: 'power3' })

    const move = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return
      dx(e.clientX)
      dy(e.clientY)
      rx(e.clientX)
      ry(e.clientY)
      html.classList.add('cursor-on')
    }
    const over = (e: PointerEvent) => {
      const t = e.target as Element | null
      html.classList.toggle('cursor-link', !!t?.closest(INTERACTIVE))
      html.classList.toggle('cursor-text', !!t?.closest(TEXT))
    }
    const down = () => html.classList.add('cursor-down')
    const up = () => html.classList.remove('cursor-down')
    const leave = () => html.classList.remove('cursor-on')
    window.addEventListener('pointermove', move, { passive: true })
    window.addEventListener('pointerover', over, { passive: true })
    window.addEventListener('pointerdown', down)
    window.addEventListener('pointerup', up)
    document.addEventListener('pointerleave', leave)
    const offLabel = onCursorLabel((text) => {
      label.current!.textContent = text
      html.classList.toggle('cursor-label', !!text)
    })
    return () => {
      html.classList.remove('has-cursor', 'cursor-on', 'cursor-link', 'cursor-text', 'cursor-label', 'cursor-down')
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerover', over)
      window.removeEventListener('pointerdown', down)
      window.removeEventListener('pointerup', up)
      document.removeEventListener('pointerleave', leave)
      offLabel()
    }
  }, [])

  return (
    <div aria-hidden="true" className="cursor-layer">
      <div ref={ring} className="cursor-ring">
        <span ref={label} className="cursor-ring__label" />
      </div>
      <div ref={dot} className="cursor-dot" />
    </div>
  )
}
