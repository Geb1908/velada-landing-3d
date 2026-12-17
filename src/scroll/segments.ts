/**
 * El recorrido es una sola película. Cada segmento ocupa `length` pantallas de scroll:
 * - 'clip': avanza un video (secuencia de frames) del fotograma clave inicial al final.
 * - 'hold': se detiene en un fotograma clave (último frame del clip anterior) para leer.
 *   El hero es un hold especial: muestra el giro de la botella, que se maneja arrastrando.
 * El cierre (HTML) va después, fuera de la línea de tiempo.
 */
export type ClipId = 'T' | 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G' | 'H'
export type SegmentKind = 'clip' | 'hold'

export type SegmentId =
  | 'hero'
  | 'A'
  | 'B'
  | 'copa'
  | 'C'
  | 'D'
  | 'vinedo'
  | 'E'
  | 'F'
  | 'G'
  | 'crianza'
  | 'H'
  | 'linea'

export interface Segment {
  id: SegmentId
  kind: SegmentKind
  /** Clip que se muestra (en un hold: el clip cuyo último frame queda en pantalla). */
  clip: ClipId
  label: string
  length: number
  /** Punto focal horizontal (0–1) al final del segmento, para el recorte en pantallas angostas.
   *  Durante el segmento se interpola desde el del anterior, así el encuadre nunca salta. */
  focus: number
  /** Punto focal al inicio, si no continúa el del anterior (G: arranca en el cajón tras el pase vertical). */
  focusFrom?: number
  start: number
  end: number
  index: number
}

const DEF: Array<Omit<Segment, 'start' | 'end' | 'index'>> = [
  { id: 'hero', kind: 'hold', clip: 'T', label: 'Velada', length: 1.3, focus: 0.5 },
  { id: 'A', kind: 'clip', clip: 'A', label: 'La copa', length: 1.5, focus: 0.45 },
  { id: 'B', kind: 'clip', clip: 'B', label: 'La copa', length: 2.6, focus: 0.4 },
  { id: 'copa', kind: 'hold', clip: 'B', label: 'La copa', length: 1.1, focus: 0.3 },
  { id: 'C', kind: 'clip', clip: 'C', label: 'La copa', length: 1.5, focus: 0.45 },
  { id: 'D', kind: 'clip', clip: 'D', label: 'Viñedo', length: 2.2, focus: 0.5 },
  { id: 'vinedo', kind: 'hold', clip: 'D', label: 'Viñedo', length: 1.1, focus: 0.55 },
  { id: 'E', kind: 'clip', clip: 'E', label: 'Viñedo', length: 1.8, focus: 0.66 },
  { id: 'F', kind: 'clip', clip: 'F', label: 'Cosecha', length: 1.3, focus: 0.55 },
  { id: 'G', kind: 'clip', clip: 'G', label: 'Crianza', length: 2.8, focus: 0.5, focusFrom: 0.64 },
  { id: 'crianza', kind: 'hold', clip: 'G', label: 'Crianza', length: 1.1, focus: 0.5 },
  { id: 'H', kind: 'clip', clip: 'H', label: 'Línea', length: 2.2, focus: 0.5 },
  { id: 'linea', kind: 'hold', clip: 'H', label: 'Línea', length: 1.6, focus: 0.5 },
]

/**
 * Pase F → G: F termina con el racimo en plena caída y G arranca con el mismo racimo entrando por arriba,
 * del mismo lado. En la primera fracción de G hay un barrido vertical (shader): la cámara "baja" con la caída.
 */
export const G_DROP = 0.08
/** Progreso de G → posición (0–1) dentro del video de G. */
export const gClip = (p: number) => Math.max(0, (p - G_DROP) / (1 - G_DROP))

let acc = 0
export const SEGMENTS: Segment[] = DEF.map((d, index) => {
  const s = { ...d, index, start: acc, end: acc + d.length }
  acc += d.length
  return s
})

export const TOTAL_LENGTH = acc

export const SEG = Object.fromEntries(SEGMENTS.map((s) => [s.id, s])) as Record<SegmentId, Segment>

export const segmentAt = (t: number): Segment =>
  SEGMENTS.find((s) => t < s.end) ?? SEGMENTS[SEGMENTS.length - 1]

/** Punto focal en un momento del segmento (continuo entre segmentos). */
export function focusAt(s: Segment, p: number) {
  const from = s.focusFrom ?? (s.index > 0 ? SEGMENTS[s.index - 1].focus : s.focus)
  const t = p * p * (3 - 2 * p)
  return from + (s.focus - from) * t
}

export const prevOf = (id: SegmentId) => SEGMENTS[SEG[id].index - 1]
export const nextOf = (id: SegmentId) => SEGMENTS[SEG[id].index + 1]

/** Capítulos de la navegación: el segmento donde empieza cada uno. */
export const CHAPTERS: Array<{ n: string; label: string; at: SegmentId }> = [
  { n: '01', label: 'La copa', at: 'A' },
  { n: '02', label: 'Viñedo', at: 'D' },
  { n: '03', label: 'Cosecha', at: 'F' },
  { n: '04', label: 'Crianza', at: 'G' },
  { n: '05', label: 'Línea', at: 'H' },
]
