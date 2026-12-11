import gsap from 'gsap'
import { useLayoutEffect, useRef } from 'react'
import { env } from '../lib/env'
import { getLenis } from '../scroll/smooth'

const BOWL = 'M8 4 C 7 18, 9 30, 20 34 C 31 30, 33 18, 32 4 Z'
const EMPTY = 34
const FULL = 7

/** Indicador de avance: una copa chica que se llena con el scroll y se mece con la velocidad. */
export function ScrollGlass() {
  const wine = useRef<SVGPathElement>(null)
  const label = useRef<HTMLSpanElement>(null)

  useLayoutEffect(() => {
    const st = { level: 0, slosh: 0, phase: 0 }
    const tick = (time: number, dtMs: number) => {
      const max = document.documentElement.scrollHeight - window.innerHeight
      const prog = max > 0 ? Math.min(1, window.scrollY / max) : 0
      st.level += (prog - st.level) * 0.08
      const vel = Math.abs(getLenis()?.velocity ?? 0)
      st.slosh += (Math.min(3, vel * 0.08) - st.slosh) * 0.1
      st.phase += (dtMs / 1000) * (3 + st.slosh * 2)
      const y = EMPTY - (EMPTY - FULL) * st.level
      const a = env.reducedMotion ? 0 : 0.5 + st.slosh
      let d = `M0 ${y}`
      for (let x = 0; x <= 40; x += 4) d += ` L${x} ${y + Math.sin(x * 0.35 + st.phase) * a * 0.6 + Math.sin(time * 1.3) * a * 0.3 * (x / 40 - 0.5)}`
      d += ' L40 40 L0 40 Z'
      wine.current!.setAttribute('d', d)
      label.current!.textContent = String(Math.round(prog * 100)).padStart(2, '0')
    }
    gsap.ticker.add(tick)
    return () => gsap.ticker.remove(tick)
  }, [])

  return (
    <div aria-hidden="true" className="ui-layer pointer-events-none fixed right-4 top-1/2 z-40 hidden md:flex -translate-y-1/2 flex-col items-center gap-1 md:right-7">
      <svg width="34" height="62" viewBox="0 0 40 72" fill="none" className="overflow-visible">
        <defs>
          <clipPath id="sg-bowl">
            <path d={BOWL} />
          </clipPath>
        </defs>
        <path ref={wine} clipPath="url(#sg-bowl)" fill="#6e1022" />
        <path d={BOWL} stroke="#B89B6A" strokeWidth="1" />
        <path d="M20 34 V 63 M11 66 Q 20 60 29 66" stroke="#B89B6A" strokeWidth="1" strokeLinecap="round" />
      </svg>
      <span ref={label} className="text-[10px] tracking-[0.2em] text-cream/55 tabular-nums">
        00
      </span>
    </div>
  )
}
