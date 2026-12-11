import gsap from 'gsap'
import { useEffect, useRef } from 'react'
import { SEGMENTS } from '../scroll/segments'
import { stage, visible3D } from '../scroll/store'

/** ?debug=1: segmento activo y progreso de cada uno. */
export function DebugHud() {
  const ref = useRef<HTMLPreElement>(null)
  useEffect(() => {
    const tick = () => {
      if (!ref.current) return
      ref.current.textContent =
        `activo: ${stage.active}   3d: ${visible3D()}\n` +
        SEGMENTS.map((s) => `${s.id.padEnd(9)} ${stage.progress[s.id].toFixed(3)}`).join('\n')
    }
    gsap.ticker.add(tick)
    return () => gsap.ticker.remove(tick)
  }, [])
  return <pre ref={ref} className="fixed bottom-4 left-4 z-50 rounded bg-black/70 p-3 font-mono text-[11px] leading-4 text-gold" />
}
