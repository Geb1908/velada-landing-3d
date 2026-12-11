import gsap from 'gsap'
import { useLayoutEffect, useRef, type MouseEventHandler, type ReactNode } from 'react'
import { audio } from '../lib/audio'
import { env } from '../lib/env'

interface Props {
  children: ReactNode
  href?: string
  type?: 'button' | 'submit'
  onClick?: MouseEventHandler<HTMLElement>
  className?: string
}

const WAVE = 'M0 10 Q 15 3 30 10 T 60 10 T 90 10 T 120 10 T 150 10 T 180 10 T 210 10 T 240 10 V 20 H 0 Z'

/**
 * Botón que se llena de vino al pasar el mouse: el líquido sube con oleaje, burbujas
 * y se inclina según la velocidad del puntero. Además es magnético.
 */
export function WineButton({ children, href, type = 'button', onClick, className = '' }: Props) {
  const ref = useRef<HTMLElement>(null)
  const liquid = useRef<HTMLSpanElement>(null)

  useLayoutEffect(() => {
    const el = ref.current!
    if (env.isMobile || env.reducedMotion) return
    const mx = gsap.quickTo(el, 'x', { duration: 0.6, ease: 'power3' })
    const my = gsap.quickTo(el, 'y', { duration: 0.6, ease: 'power3' })
    const tilt = gsap.quickTo(liquid.current, 'rotate', { duration: 0.9, ease: 'elastic.out(1, 0.35)' })
    let lastX = 0
    let lastT = 0
    const move = (e: PointerEvent) => {
      const b = el.getBoundingClientRect()
      mx((e.clientX - (b.left + b.width / 2)) * 0.22)
      my((e.clientY - (b.top + b.height / 2)) * 0.35)
      const now = performance.now()
      const v = (e.clientX - lastX) / Math.max(8, now - lastT)
      lastX = e.clientX
      lastT = now
      tilt(gsap.utils.clamp(-9, 9, -v * 9))
    }
    const enter = (e: PointerEvent) => {
      lastX = e.clientX
      lastT = performance.now()
      audio.drop()
    }
    const leave = () => {
      mx(0)
      my(0)
      tilt(0)
    }
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerenter', enter)
    el.addEventListener('pointerleave', leave)
    return () => {
      el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerenter', enter)
      el.removeEventListener('pointerleave', leave)
    }
  }, [])

  const inner = (
    <>
      <span ref={liquid} className="wine-btn__liquid" aria-hidden="true">
        <span className="wine-btn__fill">
        <svg className="wine-btn__wave wine-btn__wave--back" viewBox="0 0 240 20" preserveAspectRatio="none">
          <path d={WAVE} />
        </svg>
        <svg className="wine-btn__wave" viewBox="0 0 240 20" preserveAspectRatio="none">
          <path d={WAVE} />
        </svg>
        <span className="wine-btn__body">
          <i />
          <i />
          <i />
          <i />
          <i />
        </span>
        </span>
      </span>
      <span className="wine-btn__label">{children}</span>
    </>
  )

  const cls = `wine-btn pointer-events-auto ${className}`
  if (href)
    return (
      <a ref={ref as React.RefObject<HTMLAnchorElement>} href={href} onClick={onClick} className={cls}>
        {inner}
      </a>
    )
  return (
    <button ref={ref as React.RefObject<HTMLButtonElement>} type={type} onClick={onClick} className={cls}>
      {inner}
    </button>
  )
}
