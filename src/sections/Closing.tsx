import { useState, type FormEvent } from 'react'
import { env } from '../lib/env'
import { WineButton } from '../ui/WineButton'
import { GrapesBackdrop } from './Grapes'
import { Reveal } from './Reveal'

const OFFERS = [
  {
    title: 'Visitas',
    text: 'Recorrido por el viñedo y la sala de barricas. De martes a sábado, a las 10 y a las 15. Noventa minutos.',
  },
  {
    title: 'Degustaciones',
    text: 'Cinco vinos de la línea y dos muestras de barrica, con el enólogo. Grupos de hasta ocho personas.',
  },
  {
    title: 'Club de vinos',
    text: 'Seis botellas por trimestre, antes de que salgan a la venta, con notas de cada cosecha. Envíos a todo el país.',
  },
]

/** Cierre: HTML puro que sube por encima de la película. */
export function Closing() {
  const [sent, setSent] = useState<string | null>(null)

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const data = new FormData(e.currentTarget)
    setSent(String(data.get('nombre') ?? '').trim().split(' ')[0] || 'Gracias')
  }

  return (
    <section id="visitas" aria-labelledby="visitas-titulo" className="relative z-10 bg-ink">
      {/* Uvas que caen de fondo, detrás de todo el cierre; el cursor las empuja y las ilumina. */}
      <GrapesBackdrop />

      <div className="relative flex min-h-[100svh] flex-col justify-center px-6 md:px-14">
        <div className="mx-auto w-full max-w-6xl">
          <Reveal className="eyebrow mb-6">06 — Visitas</Reveal>
          <Reveal as="h2" className="display max-w-[12ch] text-[clamp(2.75rem,7vw,6.5rem)]">
            <span id="visitas-titulo">Vení a la bodega</span>
          </Reveal>
          <Reveal as="p" at={0.2} className="eyebrow mt-8 text-cream/50">
            {env.isMobile ? 'Tocá y arrastrá entre las uvas' : 'Mové el cursor entre las uvas · clic para sumar un racimo'}
          </Reveal>
        </div>
      </div>

      <div className="relative mx-auto max-w-6xl px-6 md:px-14">
        <ul className="grid gap-4 md:grid-cols-3">
          {OFFERS.map((o) => (
            <li key={o.title} className="offer glass p-7 md:p-8">
              <h3 className="font-serif text-3xl">{o.title}</h3>
              <p className="body mt-4 text-cream/70">{o.text}</p>
            </li>
          ))}
        </ul>

        <div className="glass mt-24 grid gap-14 p-7 md:grid-cols-[1fr_1.4fr] md:p-12">
          <div>
            <h3 className="display text-4xl md:text-5xl">Reservá o consultá</h3>
            <p className="body mt-6 max-w-sm text-cream/70">
              Respondemos en el día, de martes a sábado. Para grupos de más de ocho personas, escribinos con al menos una
              semana de anticipación.
            </p>
          </div>

          {sent ? (
            <div role="status" className="flex flex-col justify-center border-t border-gold/40 pt-8">
              <p className="display text-4xl text-gold">{sent === 'Gracias' ? 'Gracias.' : `Gracias, ${sent}.`}</p>
              <p className="body mt-4 text-cream/75">
                Recibimos tu consulta. Te escribimos en las próximas 48 horas para confirmar fecha y horario.
              </p>
              <button type="button" className="link mt-8 self-start" onClick={() => setSent(null)}>
                Enviar otra consulta
              </button>
            </div>
          ) : (
            <form onSubmit={onSubmit} className="grid gap-6 md:grid-cols-2">
              <label className="field">
                <span>Nombre</span>
                <input name="nombre" required autoComplete="name" />
              </label>
              <label className="field">
                <span>Email</span>
                <input name="email" type="email" required autoComplete="email" />
              </label>
              <label className="field">
                <span>Me interesa</span>
                <select name="interes" defaultValue="visita">
                  <option value="visita">Una visita</option>
                  <option value="degustacion">Una degustación</option>
                  <option value="club">El club de vinos</option>
                </select>
              </label>
              <label className="field">
                <span>Fecha tentativa</span>
                <input name="fecha" type="date" />
              </label>
              <label className="field md:col-span-2">
                <span>Mensaje (opcional)</span>
                <textarea name="mensaje" rows={3} />
              </label>
              <div className="md:col-span-2">
                <WineButton type="submit">Enviar consulta</WineButton>
              </div>
            </form>
          )}
        </div>
      </div>

      <footer className="relative mx-6 mt-40 border-t md:mx-14 xl:mx-auto xl:max-w-6xl border-cream/10 py-10 text-sm text-cream/55">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="font-serif text-3xl text-cream">Velada</p>
            <p className="mt-2">Ruta Provincial 89, km 12 · Tupungato, Mendoza</p>
          </div>
          <p className="max-w-xs md:text-right">
            Beber con moderación. Prohibida su venta a menores de 18 años.
          </p>
        </div>
        <p className="mt-8 text-xs text-cream/35">Velada es una bodega ficticia. Sitio de demostración.</p>
      </footer>
    </section>
  )
}
