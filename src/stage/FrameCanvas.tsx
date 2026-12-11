import gsap from 'gsap'
import { useEffect, useRef } from 'react'
import { env } from '../lib/env'
import { SEG, SEGMENTS } from '../scroll/segments'
import { currentTransition, onActiveChange, stage } from '../scroll/store'
import { TRANSITIONS } from '../scroll/transitions'

const FADE = 0.25 // s: fundido entre lienzos (200–300 ms)

/** Lienzo 2D fijo para las transiciones de video. Se funde sobre el WebGL en cada pase. */
export function FrameCanvas() {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current!
    const ctx = canvas.getContext('2d', { alpha: false })!
    let w = 0
    let h = 0
    let last = ''

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, env.isMobile ? 2 : 1.5)
      w = Math.round(window.innerWidth * dpr)
      h = Math.round(window.innerHeight * dpr)
      canvas.width = w
      canvas.height = h
      last = ''
    }
    resize()
    window.addEventListener('resize', resize)

    const render = () => {
      const id = currentTransition()
      if (!id) return
      const src = TRANSITIONS[id]
      if (!src) return
      const i = Math.round(stage.progress[id] * (src.count - 1))
      const key = `${id}:${i}:${w}x${h}`
      if (key === last) return
      if (src.draw(ctx, i, w, h)) last = key
    }
    gsap.ticker.add(render)

    // Fundido entre lienzos al cruzar de 3D a video y viceversa.
    const offActive = onActiveChange((id, prev) => {
      const isVideo = SEG[id].kind === 'video'
      gsap.to(canvas, {
        opacity: isVideo ? 1 : 0,
        duration: prev === null ? 0 : FADE,
        ease: 'power1.inOut',
        overwrite: true,
      })
      // Precarga: la transición actual y la siguiente.
      const after = SEGMENTS.slice(SEG[id].index).filter((s) => s.kind === 'video').slice(0, 2)
      after.forEach((s) => TRANSITIONS[s.id]?.preload())
    })

    return () => {
      gsap.ticker.remove(render)
      window.removeEventListener('resize', resize)
      offActive()
    }
  }, [])

  return <canvas ref={ref} aria-hidden="true" className="fixed inset-0 z-[1] h-full w-full opacity-0 pointer-events-none" />
}
