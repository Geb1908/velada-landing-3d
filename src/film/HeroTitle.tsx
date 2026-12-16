import gsap from 'gsap'
import { useLayoutEffect, useRef } from 'react'
import { env } from '../lib/env'
import { onReady } from '../lib/ready'
import { stage } from '../scroll/store'
import { film } from './film'

const smooth = (t: number) => t * t * (3 - 2 * t)
/** Bordes de la botella en el cuadro (uv de imagen, del recorte de la máscara M0). */
const BOTTLE_L = 0.441
const BOTTLE_R = 0.561

/**
 * Título del hero, en HTML, a los dos lados de la botella: "Vinos de" a la izquierda,
 * "altura" a la derecha y más abajo. Se lee entero desde el primer momento y la botella
 * queda en el medio, como una palabra más. Tamaño y posición se calculan con el borde real
 * de la botella en pantalla; la máscara CSS (silueta invertida) cubre cualquier roce.
 * Con el scroll, las dos líneas se abren hacia afuera y se desvanecen antes del clip A.
 * En pantallas angostas la botella ocupa casi todo el ancho: el título va abajo, sobre un velo.
 */
export function HeroTitle() {
  const root = useRef<HTMLDivElement>(null)
  const h1 = useRef<HTMLHeadingElement>(null)
  const l1 = useRef<HTMLSpanElement>(null)
  const l2 = useRef<HTMLSpanElement>(null)

  useLayoutEffect(() => {
    const el = root.current!
    const h = h1.current!
    const a = l1.current!
    const b = l2.current!
    const inners = [a.firstElementChild as HTMLElement, b.firstElementChild as HTMLElement]
    let lastRect = ''
    let em1 = 0
    let em2 = 0
    gsap.set(inners, { yPercent: 115 })
    const offReady = onReady(() => {
      gsap.to(inners, {
        yPercent: 0,
        duration: env.reducedMotion ? 0.01 : 1.6,
        ease: 'expo.out',
        stagger: 0.14,
        delay: 0.15,
      })
    })

    /** Ancho de cada línea por px de tamaño de letra (se mide una vez, con la fuente cargada). */
    const measure = () => {
      h.style.fontSize = '100px'
      em1 = inners[0].offsetWidth / 100
      em2 = inners[1].offsetWidth / 100
    }

    const layout = () => {
      const wide = window.innerWidth >= 768
      el.classList.toggle('is-split', wide)
      if (!wide) {
        h.style.fontSize = ''
        a.style.cssText = ''
        b.style.cssText = ''
        return
      }
      if (!em1) measure()
      const vw = window.innerWidth
      const vh = window.innerHeight
      // En coordenadas del escenario (antes de su transform de paralaje, que escala todo junto).
      const r = film.rect
      const left = r.x + BOTTLE_L * r.w
      const right = r.x + BOTTLE_R * r.w
      const gap = vw * 0.022
      const margin = Math.max(24, vw * 0.06)
      const room1 = left - gap - margin
      const room2 = vw - right - gap - margin
      let fs = Math.min(vh * 0.24, room1 / em1, room2 / em2)
      h.style.fontSize = `${fs}px`
      // Corrección con el ancho real (por si la fuente cambió desde la medición).
      const k = Math.min(1, room1 / inners[0].offsetWidth, room2 / inners[1].offsetWidth)
      if (k < 0.999) {
        fs *= k
        h.style.fontSize = `${fs}px`
      }
      w1 = inners[0].offsetWidth
      a.style.position = 'absolute'
      a.style.right = `${vw - left + gap}px`
      a.style.top = `${vh * 0.2}px`
      b.style.position = 'absolute'
      b.style.left = `${right + gap}px`
      b.style.top = `${vh * 0.2 + fs * 1.02}px`
    }

    let n = 0
    let w1 = 0
    const tick = () => {
      // Cada ~medio segundo: si el ancho real del texto cambió (llegó la fuente), se recalcula.
      if (++n % 30 === 0 && el.classList.contains('is-split') && stage.active === 'hero') {
        const cur = inners[0].offsetWidth
        if (Math.abs(cur - w1) > 1) {
          em1 = 0
          lastRect = ''
        }
      }
      const r = film.rect
      const key = `${r.x}|${r.y}|${r.w}|${r.h}|${window.innerWidth}x${window.innerHeight}`
      if (key !== lastRect) {
        lastRect = key
        const size = `${r.w}px ${r.h}px`
        const pos = `${r.x}px ${r.y}px`
        el.style.maskSize = size
        el.style.maskPosition = pos
        el.style.setProperty('-webkit-mask-size', size)
        el.style.setProperty('-webkit-mask-position', pos)
        layout()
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
    // Si la fuente llega después, se vuelve a medir.
    const refit = () => {
      em1 = 0
      lastRect = ''
    }
    document.fonts?.ready.then(refit)
    document.fonts?.addEventListener('loadingdone', refit)
    return () => {
      offReady()
      gsap.ticker.remove(tick)
      document.fonts?.removeEventListener('loadingdone', refit)
    }
  }, [])

  return (
    <div ref={root} className="hero-title pointer-events-none absolute inset-0 flex items-center justify-center">
      <h1 ref={h1} className="display hero-title__h">
        <span ref={l1} className="hero-title__line block">
          <span className="inline-block whitespace-nowrap">Vinos de</span>
        </span>
        <span ref={l2} className="hero-title__line block">
          <span className="inline-block whitespace-nowrap italic">altura</span>
        </span>
      </h1>
    </div>
  )
}
