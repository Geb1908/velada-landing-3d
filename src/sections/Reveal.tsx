import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { SplitText } from 'gsap/SplitText'
import { createElement, useLayoutEffect, useRef, type ReactNode } from 'react'
import { env } from '../lib/env'
import { onReady } from '../lib/ready'
import type { SegmentId } from '../scroll/segments'

gsap.registerPlugin(SplitText, ScrollTrigger)

type Tag = 'h1' | 'h2' | 'h3' | 'p' | 'span' | 'div'

interface Props {
  as?: Tag
  /** Si se pasa, el texto entra cuando su panel se muestra y sale cuando se oculta. */
  segment?: SegmentId
  className?: string
  children: ReactNode
  at?: number
  stagger?: number
}

/** Texto HTML que aparece palabra por palabra (SplitText con máscara). */
export function Reveal({ as = 'p', segment, className, children, at = 0, stagger = 0.035 }: Props) {
  const ref = useRef<HTMLElement>(null)

  useLayoutEffect(() => {
    const el = ref.current!
    let split: SplitText | undefined
    let tl: gsap.core.Timeline | undefined
    let off: (() => void) | undefined
    let offReady: (() => void) | undefined
    let st: ScrollTrigger | undefined
    let cancelled = false

    gsap.set(el, { autoAlpha: 0 })
    document.fonts.ready.then(() => (offReady = onReady(() => {
      if (cancelled) return
      tl = gsap.timeline({ paused: true })
      if (env.reducedMotion) {
        tl.to(el, { autoAlpha: 1, duration: 0.3 }, at)
      } else {
        split = SplitText.create(el, { type: 'words', mask: 'words' })
        tl.set(el, { autoAlpha: 1 }, 0).from(
          split.words,
          { yPercent: 110, duration: 1.1, ease: 'expo.out', stagger },
          at,
        )
      }
      const panel = segment ? el.closest<HTMLElement>('[data-panel]') : null
      if (panel) {
        const show = () => void tl!.timeScale(1).play()
        const hide = () => void tl!.timeScale(2.2).reverse()
        panel.addEventListener('panelshow', show)
        panel.addEventListener('panelhide', hide)
        if (panel.dataset.active === 'true') show()
        off = () => {
          panel.removeEventListener('panelshow', show)
          panel.removeEventListener('panelhide', hide)
        }
      } else {
        st = ScrollTrigger.create({ trigger: el, start: 'top 88%', once: true, onEnter: () => void tl!.play() })
      }
    })))

    return () => {
      cancelled = true
      offReady?.()
      off?.()
      st?.kill()
      tl?.kill()
      split?.revert()
    }
  }, [segment, at, stagger])

  return createElement(as, { ref, className }, children)
}
