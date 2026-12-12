import { useEffect, useState } from 'react'
import { CHAPTERS, SEG, type SegmentId } from '../scroll/segments'
import { scrollToY } from '../scroll/smooth'
import { onActiveChange } from '../scroll/store'
import { SoundToggle } from '../ui/SoundToggle'

/** Capítulo que corresponde a un segmento: el último que ya empezó (ninguno en el hero). */
const chapterOf = (id: SegmentId): SegmentId | null => {
  const i = SEG[id].index
  let found: SegmentId | null = null
  for (const c of CHAPTERS) if (SEG[c.at].index <= i) found = c.at
  return found
}

export function Header() {
  const [active, setActive] = useState<SegmentId | null>(null)
  useEffect(() => onActiveChange((id) => setActive(chapterOf(id))), [])

  const go = (id: SegmentId) => scrollToY(SEG[id].start * window.innerHeight + 2)

  return (
    <header className="ui-layer site-header fixed inset-x-0 top-0 z-40 flex items-start justify-between px-6 pt-6 pb-10 md:px-14">
      <a href="#" onClick={(e) => (e.preventDefault(), go('hero'))} className="font-serif text-2xl tracking-tight">
        Velada
      </a>
      <nav aria-label="Capítulos" className="hidden md:block">
        <ol className="flex gap-8 text-xs uppercase tracking-[0.18em]">
          {CHAPTERS.map((c) => (
            <li key={c.at}>
              <button
                type="button"
                onClick={() => go(c.at)}
                aria-current={active === c.at ? 'step' : undefined}
                className="chapter"
              >
                <span className="text-gold">{c.n}</span> {c.label}
              </button>
            </li>
          ))}
          <li>
            <a href="#visitas" className="chapter">
              <span className="text-gold">06</span> Visitas
            </a>
          </li>
        </ol>
      </nav>
      <SoundToggle />
    </header>
  )
}
