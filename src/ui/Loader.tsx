import gsap from 'gsap'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { film } from '../film/film'
import { env } from '../lib/env'
import { markReady } from '../lib/ready'

/** Pantalla de carga: la palabra se llena de vino a medida que llegan los frames del giro y del primer clip. */
export function Loader() {
  const root = useRef<HTMLDivElement>(null)
  const fill = useRef<HTMLSpanElement>(null)
  const pct = useRef<HTMLSpanElement>(null)
  const level = useRef({ v: 0, target: 0, finishing: false })
  const [gone, setGone] = useState(false)

  const finish = useRef(() => {
    const L = level.current
    if (L.finishing) return
    L.finishing = true
    L.target = 104
    document.fonts.ready.then(() => {
      gsap
        .timeline({ delay: 0.9, onComplete: () => setGone(true) })
        .add(() => markReady(), 0.35)
        .to(root.current, { clipPath: 'inset(0% 0% 100% 0%)', duration: 1.2, ease: 'expo.inOut' }, 0)
    })
  }).current

  useLayoutEffect(() => {
    const tick = (time: number) => {
      if (!fill.current || !pct.current) return
      const L = level.current
      // En la grabación, el loader espera la señal (window.__go) con todo ya cargado.
      const go = !env.capture || !!(window as unknown as { __go?: boolean }).__go
      if (!L.finishing && go) {
        L.target = Math.max(L.target, film.ready * 92)
        if (film.ready >= 1) finish()
      }
      L.v += (L.target - L.v) * 0.06
      const lv = Math.min(100, L.v)
      const pts: string[] = []
      for (let x = 0; x <= 100; x += 4) {
        const wave = env.reducedMotion ? 0 : Math.sin(x * 0.14 + time * 4.2) * 2.2 + Math.sin(x * 0.31 - time * 2.6) * 1.1
        pts.push(`${x}% ${100 - lv + wave * (lv > 2 && lv < 98 ? 1 : 0)}%`)
      }
      fill.current!.style.clipPath = `polygon(${pts.join(',')}, 100% 100%, 0% 100%)`
      pct.current!.textContent = String(Math.round(lv)).padStart(2, '0')
    }
    gsap.ticker.add(tick)
    return () => gsap.ticker.remove(tick)
  }, [finish])

  // Red de seguridad: con una red muy lenta, arrancar igual (los frames siguen llegando).
  useEffect(() => {
    if (env.capture) return
    const id = window.setTimeout(finish, 14000)
    return () => window.clearTimeout(id)
  }, [finish])

  if (gone) return null
  return (
    <div
      ref={root}
      className="loader fixed inset-0 z-[70] flex flex-col items-center justify-center bg-ink"
      style={{ clipPath: 'inset(0% 0% 0% 0%)' }}
      role="status"
      aria-live="polite"
    >
      <span className="sr-only">Cargando la experiencia</span>
      <div aria-hidden="true" className="relative display text-[clamp(4rem,16vw,15rem)]">
        <span className="loader-outline">Velada</span>
        <span ref={fill} className="loader-fill absolute inset-0">
          Velada
        </span>
      </div>
      <p aria-hidden="true" className="eyebrow mt-8 tabular-nums">
        Decantando <span ref={pct}>00</span>%
      </p>
    </div>
  )
}
