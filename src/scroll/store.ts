import { SEGMENTS, type SegmentId } from './segments'

/**
 * Estado compartido y mutable (sin React) que lee la película en cada frame.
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
