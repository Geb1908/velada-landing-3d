import { useEffect, useState } from 'react'
import type { Texture } from 'three'
import { makeLabelTexture } from './labelTexture'

export const LABELS = [
  { id: 'malbec', name: 'Malbec', accent: '#4A0F1A' },
  { id: 'cabernet-franc', name: 'Cabernet Franc', accent: '#3d4a3a' },
  { id: 'blend', name: 'Blend', accent: '#B89B6A' },
] as const

export type LabelId = (typeof LABELS)[number]['id']

/** Arte de fondo de cada etiqueta (KIE). */
export const labelArtUrl = (id: LabelId) => `/textures/label-${id}.jpg`

let cache: Record<LabelId, Texture> | null = null
let pending: Promise<Record<LabelId, Texture>> | null = null

const loadImage = (src: string) =>
  new Promise<HTMLImageElement | undefined>((resolve) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => resolve(undefined)
    img.src = src
  })

function load() {
  pending ??= Promise.all([
    document.fonts.load('300 64px Fraunces'),
    document.fonts.load('italic 300 64px Fraunces'),
    document.fonts.load('300 32px Inter'),
    document.fonts.load('400 32px Inter'),
  ])
    .catch(() => undefined)
    .then(() => Promise.all(LABELS.map((l) => loadImage(labelArtUrl(l.id)))))
    .then((arts) => {
      cache = Object.fromEntries(LABELS.map((l, i) => [l.id, makeLabelTexture(l, arts[i])])) as unknown as Record<
        LabelId,
        Texture
      >
      return cache
    })
  return pending
}

export const labelsReady = () => cache !== null

/** Texturas de etiqueta, creadas cuando cargaron las fuentes y el arte. */
export function useLabels() {
  const [labels, setLabels] = useState(cache)
  useEffect(() => {
    if (!labels) load().then(setLabels)
  }, [labels])
  return labels
}
