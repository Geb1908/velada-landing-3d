import { GradientSource, type FrameSource } from '../lib/frames'
import type { SegmentId } from './segments'

/** Fuente de frames de cada transición. Fase 1: placeholders. */
export const TRANSITIONS: Partial<Record<SegmentId, FrameSource>> = {
  transA: new GradientSource(100, ['#1a1210', '#4A0F1A'], ['#B89B6A', '#2b3a4a'], 'Transición A'),
  transB: new GradientSource(100, ['#22301f', '#4A0F1A'], ['#4A0F1A', '#B89B6A'], 'Transición B'),
  transC: new GradientSource(100, ['#3a2416', '#0E0B0A'], ['#4A0F1A', '#EDE6DA'], 'Transición C'),
}
