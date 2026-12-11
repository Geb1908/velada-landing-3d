import gsap from 'gsap'
import { SplitText } from 'gsap/SplitText'
import { useLayoutEffect, useRef } from 'react'
import { env } from '../lib/env'
import { onReady } from '../lib/ready'
import { span } from '../scenes/common'
import { stage } from '../scroll/store'

gsap.registerPlugin(SplitText)

/**
 * Título gigante detrás del lienzo WebGL (que es transparente): la botella queda
 * delante de las letras. Las líneas se separan con el scroll y se apagan al servir.
 */
export function BackTitle() {
  const root = useRef<HTMLDivElement>(null)
  const l1 = useRef<HTMLSpanElement>(null)
  const l2 = useRef<HTMLSpanElement>(null)

  useLayoutEffect(() => {
    const el = root.current!
    let split: SplitText | undefined
    let intro: gsap.core.Tween | undefined
    let cancelled = false
    gsap.set([l1.current, l2.current], { autoAlpha: 0 })
    const off = onReady(() => {
      document.fonts.ready.then(() => {
        if (cancelled) return
        gsap.set([l1.current, l2.current], { autoAlpha: 1 })
        if (env.reducedMotion) return
        split = SplitText.create([l1.current!, l2.current!], { type: 'chars', mask: 'chars' })
        intro = gsap.from(split.chars, { yPercent: 115, rotate: 4, duration: 1.7, ease: 'expo.out', stagger: 0.05 })
      })
    })

    const sm = { x: 0, y: 0 }
    let shown = true
    const tick = (_t: number, dtMs: number) => {
      const a = stage.active
      const vis = a === 'hero' || a === 'pour'
      if (vis !== shown) {
        shown = vis
        gsap.to(el, { autoAlpha: vis ? 1 : 0, duration: 0.4, overwrite: true })
      }
      if (!vis) return
      const h = stage.progress.hero
      const p = stage.progress.pour
      const k = 1 - Math.exp(-(dtMs / 1000) * 3)
      sm.x += ((env.reducedMotion ? 0 : stage.pointer.x) - sm.x) * k
      sm.y += ((env.reducedMotion ? 0 : stage.pointer.y) - sm.y) * k
      const spread = h * 16 + p * 10
      const fade = 1 - span(p, 0.0, 0.12)
      l1.current!.style.transform = `translate3d(${-spread - sm.x * 1.2}vw, ${sm.y * 0.8 - h * 4}vh, 0)`
      l2.current!.style.transform = `translate3d(${spread - sm.x * 0.7}vw, ${sm.y * 0.5 + h * 4}vh, 0)`
      el.style.opacity = String(fade)
    }
    gsap.ticker.add(tick)
    return () => {
      cancelled = true
      off()
      gsap.ticker.remove(tick)
      intro?.kill()
      split?.revert()
    }
  }, [])

  return (
    <div ref={root} className="back-title pointer-events-none fixed inset-0 z-0 flex select-none items-start justify-center pt-[29vh] md:items-center md:pt-0">
      <h1 className="display text-center text-[clamp(4.6rem,17.5vw,22rem)] leading-[0.84] text-cream">
        <span ref={l1} className="block will-change-transform">
          Vinos de
        </span>
        <span ref={l2} className="block pl-[0.6em] italic text-gold will-change-transform">
          altura
        </span>
      </h1>
    </div>
  )
}
