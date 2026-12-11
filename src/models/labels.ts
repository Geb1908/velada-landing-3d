import { useEffect, useState } from 'react'
import type { Texture } from 'three'
import { makeLabelTexture } from './labelTexture'

export const LABELS = [
  { id: 'malbec', name: 'Malbec', accent: '#4A0F1A' },
  { id: 'cabernet-franc', name: 'Cabernet Franc', accent: '#2d4a2a' },
  { id: 'blend', name: 'Blend', accent: '#B89B6A' },
] as const

export type LabelId = (typeof LABELS)[number]['id']

let cache: Record<LabelId, Texture> | null = null
let pending: Promise<Record<LabelId, Texture>> | null = null

function load() {
  pending ??= Promise.all([
    document.fonts.load('300 64px Fraunces'),
    document.fonts.load('italic 300 64px Fraunces'),
    document.fonts.load('300 32px Inter'),
  ])
    .catch(() => undefined)
    .then(() => {
      cache = Object.fromEntries(LABELS.map((l) => [l.id, makeLabelTexture(l)])) as unknown as Record<LabelId, Texture>
      return cache
    })
  return pending
}

/** Texturas de etiqueta, creadas cuando las fuentes ya cargaron. */
export function useLabels() {
  const [labels, setLabels] = useState(cache)
  useEffect(() => {
    if (!labels) load().then(setLabels)
  }, [labels])
  return labels
}
