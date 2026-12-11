import { SEG, SEGMENTS, nextOf, prevOf, type SegmentId } from './segments'

/**
 * Estado compartido y mutable (sin React) que leen los lienzos en cada frame.
 * La línea de tiempo de ScrollTrigger es la única que escribe `progress` y `active`.
 */
export const stage = {
  progress: Object.fromEntries(SEGMENTS.map((s) => [s.id, 0])) as Record<SegmentId, number>,
  active: 'hero' as SegmentId,
  /** Puntero normalizado en [-1, 1], y hacia arriba positivo. */
  pointer: { x: 0, y: 0, active: false },
}

type Listener = (id: SegmentId, prev: SegmentId | null) => void
const listeners = new Set<Listener>()

export function onActiveChange(fn: Listener, fireNow = true) {
  listeners.add(fn)
  if (fireNow) fn(stage.active, null)
  return () => void listeners.delete(fn)
}

export function setActive(id: SegmentId) {
  if (id === stage.active) return
  const prev = stage.active
  stage.active = id
  listeners.forEach((fn) => fn(id, prev))
}

/** Escena 3D que tiene que estar en el lienzo WebGL (en un video, la más cercana). */
export function visible3D(): SegmentId {
  const s = SEG[stage.active]
  if (s.kind === '3d') return s.id
  return stage.progress[s.id] < 0.5 ? prevOf(s.id).id : nextOf(s.id).id
}

/** Transición que tiene que estar cargada en el lienzo 2D (la activa o la adyacente). */
export function currentTransition(): SegmentId | null {
  const s = SEG[stage.active]
  if (s.kind === 'video') return s.id
  const p = stage.progress[s.id]
  const near = p >= 0.5 ? nextOf(s.id) : prevOf(s.id)
  if (near?.kind === 'video') return near.id
  const other = p >= 0.5 ? prevOf(s.id) : nextOf(s.id)
  return other?.kind === 'video' ? other.id : null
}
