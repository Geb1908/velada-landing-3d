import { forwardRef } from 'react'
import { TOTAL_LENGTH } from '../scroll/segments'
import { scrollToY } from '../scroll/smooth'
import { WineButton } from '../ui/WineButton'
import { LineupHotspots } from './Lineup'
import { Reveal } from './Reveal'
import { ScenePanel } from './ScenePanel'
import { WINES_INFO } from './wines'

const goVisitas = (e: React.MouseEvent<HTMLElement>) => {
  e.preventDefault()
  const el = document.getElementById('visitas')
  if (el) scrollToY(el.getBoundingClientRect().top + window.scrollY)
}

/**
 * El recorrido: un bloque alto cuyo scroll maneja la línea de tiempo maestra.
 * Cada texto vive en el espacio negativo de su toma; donde la imagen es clara o cargada,
 * un velo (scrim) le da contraste sin tapar el objeto.
 */
export const Journey = forwardRef<HTMLDivElement>(function Journey(_, ref) {
  return (
    <div ref={ref} id="recorrido" className="relative" style={{ height: `${(TOTAL_LENGTH + 1) * 100}vh` }}>
      {/* Hero: el título vive detrás de la botella (HeroTitle); acá solo los bordes. */}
      <ScenePanel id="hero" range={[0, 0.5]} className="flex flex-col justify-end px-6 pb-[8vh] md:px-14">
        <div className="flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
          <div className="max-w-xs">
            <Reveal as="p" segment="hero" className="eyebrow mb-5 max-md:hidden">
              Bodega Velada · Valle de Uco, Mendoza
            </Reveal>
            <Reveal segment="hero" at={0.25} stagger={0.012} className="body max-md:sr-only">
              Cultivamos a los pies del Cordón del Plata. El frío de la noche marca el ritmo; nosotros intervenimos lo
              menos posible.
            </Reveal>
          </div>
          <div className="flex flex-col items-start gap-6 md:items-end">
            <WineButton href="#visitas" onClick={goVisitas}>
              Reservar una visita
            </WineButton>
            <p className="eyebrow flex items-center gap-3 text-cream/60" aria-hidden="true">
              <span className="scroll-cue" /> Bajá para servir
            </p>
          </div>
        </div>
      </ScenePanel>

      {/* 01 · La copa: a la derecha de la botella, sobre el fondo oscuro. */}
      <ScenePanel
        id="copa"
        label="La copa"
        className="scrim-bottom-m flex items-end px-6 pb-[10vh] md:items-center md:justify-end md:px-14 md:pb-0"
      >
        <div className="max-w-sm md:w-[24vw] md:max-w-[26rem]">
          <Reveal segment="copa" className="eyebrow mb-5">
            01 — La copa
          </Reveal>
          <Reveal as="h2" segment="copa" at={0.08} className="display text-[clamp(2.6rem,4.2vw,4.6rem)]">
            Empezá por la copa
          </Reveal>
          <Reveal segment="copa" at={0.3} stagger={0.01} className="body mt-6">
            Malbec de nuestra parcela más alta. Lo que sigue explica lo que hay adentro: la altura, el suelo, la cosecha a
            mano y el tiempo en madera.
          </Reveal>
        </div>
      </ScenePanel>

      {/* 02 · Viñedo: texto en tinta sobre el cielo claro del amanecer. */}
      <ScenePanel id="vinedo" label="Viñedo" className="tone-ink flex items-start px-6 pt-[15vh] md:px-14 md:pt-[13vh]">
        <div className="max-w-xl">
          <Reveal segment="vinedo" className="eyebrow mb-6">
            02 — Viñedo
          </Reveal>
          <Reveal as="h2" segment="vinedo" at={0.1} className="display text-[clamp(3.5rem,8.5vw,8.5rem)] text-wine">
            1.100 msnm
          </Reveal>
          <Reveal segment="vinedo" at={0.4} stagger={0.01} className="body mt-6 max-w-md">
            Suelo aluvial de piedra y arena. Días de sol fuerte y noches que bajan de los 10 °C en pleno verano. La uva
            madura despacio y llega a la cosecha con la acidez intacta.
          </Reveal>
        </div>
      </ScenePanel>

      {/* 03 · Cosecha: durante el corte del racimo. */}
      <ScenePanel id="F" label="Cosecha" range={[0.12, 0.9]} className="scrim-bottom flex items-end px-6 pb-[10vh] md:px-14">
        <div className="max-w-md">
          <Reveal segment="F" className="eyebrow mb-5">
            03 — Cosecha
          </Reveal>
          <Reveal as="h2" segment="F" at={0.08} className="display text-[clamp(2.6rem,5.4vw,5.4rem)]">
            A mano, de madrugada
          </Reveal>
          <Reveal segment="F" at={0.3} stagger={0.01} className="body mt-6">
            Cortamos racimo por racimo antes de que salga el sol, con la uva todavía fría. Cajas chicas, para que no se
            aplaste en el camino a la bodega.
          </Reveal>
        </div>
      </ScenePanel>

      {/* 04 · Crianza */}
      <ScenePanel id="crianza" label="Crianza" className="scrim-left flex items-end px-6 pb-[10vh] md:items-center md:px-14 md:pb-0">
        <div className="max-w-md">
          <Reveal segment="crianza" className="eyebrow mb-6">
            04 — Crianza
          </Reveal>
          <Reveal as="h2" segment="crianza" at={0.1} className="display text-[clamp(2.75rem,6vw,5.5rem)]">
            Tiempo en madera
          </Reveal>
          <Reveal segment="crianza" at={0.35} stagger={0.01} className="body mt-6">
            Catorce meses en barricas de roble francés de segundo y tercer uso, en una cava excavada bajo el viñedo. Buscamos
            que la madera acompañe, no que tape.
          </Reveal>
          <ul className="pointer-events-auto mt-8 flex gap-3">
            <li className="chip">Roble francés</li>
            <li className="chip">14 meses</li>
            <li className="chip">14 °C</li>
          </ul>
        </div>
      </ScenePanel>

      {/* 05 · Línea: placa de título en el negro entre la cava y las botellas. */}
      <ScenePanel id="H" label="Línea" range={[0.5, 0.8]} className="flex flex-col items-center justify-center px-6 text-center">
        <Reveal segment="H" className="eyebrow mb-6">
          05 — Línea
        </Reveal>
        <Reveal as="h2" segment="H" at={0.1} className="display max-w-[12ch] text-[clamp(3rem,7vw,7rem)]">
          Tres vinos, una misma altura
        </Reveal>
      </ScenePanel>

      {/* Las botellas del cuadro son los botones (en mobile, una lista). */}
      <ScenePanel id="linea" label="Los vinos" className="scrim-bottom-m flex flex-col justify-end px-6 pb-[8vh] md:px-14">
        <Reveal segment="linea" className="eyebrow max-w-[9rem] leading-relaxed max-md:hidden">
          Pasá el mouse por cada botella
        </Reveal>
        <LineupHotspots />
        <ol className="grid gap-5 md:hidden">
          {WINES_INFO.map((w, i) => (
            <li key={w.id} className="border-t border-cream/20 pt-3">
              <p className="eyebrow text-gold">0{i + 1}</p>
              <h3 className="mt-1 font-serif text-xl">{w.name}</h3>
              <p className="body mt-1 text-sm text-cream/75">{w.note}</p>
            </li>
          ))}
        </ol>
      </ScenePanel>
    </div>
  )
})
