/**
 * El recorrido del scroll. Cada segmento ocupa `length` pantallas de alto.
 * Los segmentos '3d' se ven en el lienzo WebGL; los 'video' en el lienzo 2D de frames.
 * El cierre (HTML) va después, fuera de la línea de tiempo.
 */
export type SegmentKind = '3d' | 'video'

export type SegmentId =
  | 'hero'
  | 'pour'
  | 'transA'
  | 'vineyard'
  | 'transB'
  | 'barrel'
  | 'transC'
  | 'lineup'

export interface Segment {
  id: SegmentId
  kind: SegmentKind
  label: string
  length: number
  start: number
  end: number
  index: number
}

const DEF: Array<Pick<Segment, 'id' | 'kind' | 'label' | 'length'>> = [
  { id: 'hero', kind: '3d', label: 'Velada', length: 1.5 },
  { id: 'pour', kind: '3d', label: 'La copa', length: 3.4 },
  { id: 'transA', kind: 'video', label: 'Hacia el viñedo', length: 2.4 },
  { id: 'vineyard', kind: '3d', label: 'Viñedo', length: 2 },
  { id: 'transB', kind: 'video', label: 'Cosecha', length: 2.4 },
  { id: 'barrel', kind: '3d', label: 'Crianza', length: 2.4 },
  { id: 'transC', kind: 'video', label: 'Hacia la copa', length: 2.4 },
  { id: 'lineup', kind: '3d', label: 'Línea', length: 3 },
]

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

export const prevOf = (id: SegmentId) => SEGMENTS[SEG[id].index - 1]
export const nextOf = (id: SegmentId) => SEGMENTS[SEG[id].index + 1]
