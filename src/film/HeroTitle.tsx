import gsap from 'gsap'
import { useLayoutEffect, useRef } from 'react'
import { env } from '../lib/env'
import { onReady } from '../lib/ready'
import { stage } from '../scroll/store'
import { film } from './film'

const smooth = (t: number) => t * t * (3 - 2 * t)

/**
 * Título del hero, en HTML, dibujado DETRÁS de la botella: vive dentro del escenario de la
 * película (comparte el paralaje) y lo recorta una máscara CSS con la silueta invertida de la
 * botella. Como la botella es de revolución, la silueta no cambia mientras gira.
 * Con el scroll, las dos líneas se separan y se desvanecen antes de que empiece el clip A.
 */
export function HeroTitle() {
  const root = useRef<HTMLDivElement>(null)
  const l1 = useRef<HTMLSpanElement>(null)
  const l2 = useRef<HTMLSpanElement>(null)

  useLayoutEffect(() => {
    const el = root.current!
    const a = l1.current!
    const b = l2.current!
    const inners = [a.firstElementChild!, b.firstElementChild!]
    let lastRect = ''
    gsap.set(inners, { yPercent: 115 })
    const offReady = onReady(() => {
      gsap.to(inners, {
        yPercent: 0,
        duration: env.reducedMotion ? 0.01 : 1.6,
        ease: 'expo.out',
        stagger: 0.12,
        delay: 0.15,
      })
    })

    const tick = () => {
      const r = film.rect
      const key = `${r.x}|${r.y}|${r.w}|${r.h}`
      if (key !== lastRect) {
        lastRect = key
        const size = `${r.w}px ${r.h}px`
        const pos = `${r.x}px ${r.y}px`
        el.style.maskSize = size
        el.style.maskPosition = pos
        el.style.setProperty('-webkit-mask-size', size)
        el.style.setProperty('-webkit-mask-position', pos)
      }
      const p = stage.active === 'hero' ? stage.progress.hero : 1
      const out = env.reducedMotion ? (p > 0.3 ? 1 : 0) : smooth(Math.min(1, p / 0.55))
      const spread = out * window.innerWidth * 0.22
      a.style.transform = `translate3d(${-spread}px, 0, 0)`
      b.style.transform = `translate3d(${spread}px, 0, 0)`
      el.style.opacity = String(1 - out)
      el.style.visibility = out >= 1 ? 'hidden' : 'visible'
    }
    gsap.ticker.add(tick)
    return () => {
      offReady()
      gsap.ticker.remove(tick)
    }
  }, [])

  return (
    <div ref={root} className="hero-title pointer-events-none absolute inset-0 flex items-center justify-center">
      <h1 className="display hero-title__h text-center">
        <span ref={l1} className="hero-title__line block">
          <span className="block">Vinos de</span>
        </span>
        <span ref={l2} className="hero-title__line block">
          <span className="block italic">altura</span>
        </span>
      </h1>
    </div>
  )
}
