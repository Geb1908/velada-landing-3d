import { useProgress } from '@react-three/drei'
import gsap from 'gsap'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { env } from '../lib/env'
import { markReady } from '../lib/ready'

/** Pantalla de carga: la palabra se llena de vino a medida que cargan modelos y texturas. */
export function Loader() {
  const { active, progress } = useProgress()
  const root = useRef<HTMLDivElement>(null)
  const fill = useRef<HTMLSpanElement>(null)
  const pct = useRef<HTMLSpanElement>(null)
  const level = useRef({ v: 0, target: 0, wasActive: false, finishing: false })
  const [gone, setGone] = useState(false)

  if (active) level.current.wasActive = true

  useLayoutEffect(() => {
    const tick = (time: number) => {
      if (!fill.current || !pct.current) return
      const L = level.current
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
  }, [])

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

  useEffect(() => {
    const L = level.current
    L.target = Math.max(L.target, progress * 0.92)
    if (L.wasActive && !active && progress === 100) finish()
  }, [active, progress, finish])

  // Red de seguridad: si el gestor de carga no avisa (caché), no quedarse trabado.
  useEffect(() => {
    const id = window.setTimeout(finish, 9000)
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
