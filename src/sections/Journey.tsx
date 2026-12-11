import { forwardRef } from 'react'
import { TOTAL_LENGTH } from '../scroll/segments'
import { Reveal } from './Reveal'
import { ScenePanel } from './ScenePanel'
import { WINES_INFO } from './wines'

/** El recorrido: un bloque alto cuyo scroll maneja la línea de tiempo maestra. */
export const Journey = forwardRef<HTMLDivElement>(function Journey(_, ref) {
  return (
    <div ref={ref} id="recorrido" className="relative" style={{ height: `${(TOTAL_LENGTH + 1) * 100}vh` }}>
      {/* 0 · Hero */}
      <ScenePanel id="hero" className="flex flex-col justify-end px-6 pb-[12vh] md:px-14">
        <Reveal as="p" segment="hero" className="eyebrow mb-6">
          Bodega Velada · Valle de Uco, Mendoza
        </Reveal>
        <Reveal as="h1" segment="hero" at={0.1} className="display max-w-[11ch] text-[clamp(3.5rem,11vw,11rem)]">
          Vinos de altura
        </Reveal>
        <div className="mt-8 flex max-w-5xl flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <Reveal segment="hero" at={0.45} stagger={0.012} className="body max-w-md">
            Cultivamos a los pies del Cordón del Plata. El frío de la noche marca el ritmo; nosotros intervenimos lo
            menos posible.
          </Reveal>
          <p className="eyebrow flex items-center gap-3 text-cream/60" aria-hidden="true">
            <span className="scroll-cue" /> Bajá para recorrer
          </p>
        </div>
      </ScenePanel>

      {/* 2 · Viñedo */}
      <ScenePanel id="vineyard" className="flex items-center px-6 md:px-14">
        <div className="max-w-xl">
          <Reveal segment="vineyard" className="eyebrow mb-6">
            01 — Viñedo
          </Reveal>
          <Reveal as="h2" segment="vineyard" at={0.1} className="display text-[clamp(3.5rem,10vw,9.5rem)] text-gold">
            1.100 msnm
          </Reveal>
          <Reveal segment="vineyard" at={0.4} stagger={0.01} className="body mt-8 max-w-md">
            Suelo aluvial de piedra y arena. Días de sol fuerte y noches que bajan de los 10 °C en pleno verano. La uva
            madura despacio y llega a la cosecha con la acidez intacta.
          </Reveal>
        </div>
      </ScenePanel>

      {/* 4 · Crianza */}
      <ScenePanel id="barrel" className="flex items-center justify-end px-6 md:px-14">
        <div className="max-w-md">
          <Reveal segment="barrel" className="eyebrow mb-6">
            02 — Crianza
          </Reveal>
          <Reveal as="h2" segment="barrel" at={0.1} className="display text-[clamp(2.75rem,6vw,5.5rem)]">
            Tiempo en madera
          </Reveal>
          <Reveal segment="barrel" at={0.35} stagger={0.01} className="body mt-6">
            Catorce meses en barricas de roble francés de segundo y tercer uso. Buscamos que la madera acompañe, no que
            tape.
          </Reveal>
          <ul className="pointer-events-auto mt-8 flex gap-3">
            <li className="chip">Roble francés</li>
            <li className="chip">14 meses</li>
          </ul>
        </div>
      </ScenePanel>

      {/* 6 · Línea */}
      <ScenePanel id="lineup" className="flex flex-col justify-between px-6 py-[14vh] md:px-14">
        <div>
          <Reveal segment="lineup" className="eyebrow mb-6">
            03 — Línea
          </Reveal>
          <Reveal as="h2" segment="lineup" at={0.1} className="display max-w-[14ch] text-[clamp(2.75rem,6vw,5.5rem)]">
            Tres vinos, una misma altura
          </Reveal>
        </div>
        <ol className="grid max-w-5xl gap-6 md:grid-cols-3">
          {WINES_INFO.map((w, i) => (
            <li key={w.id} className="border-t border-cream/15 pt-4">
              <p className="eyebrow text-gold">0{i + 1}</p>
              <h3 className="mt-2 font-serif text-2xl">{w.name}</h3>
              <p className="body mt-2 text-sm text-cream/70">{w.note}</p>
            </li>
          ))}
        </ol>
      </ScenePanel>
    </div>
  )
})
