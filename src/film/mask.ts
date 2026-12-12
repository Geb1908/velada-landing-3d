import { film, screenToImage } from './film'

/**
 * Máscara de la botella (M0 recortada a 16:9 igual que el video): sirve para saber si el puntero
 * está sobre la botella y para poner el título detrás. La botella es de revolución,
 * así que la silueta no cambia mientras gira.
 */
let data: ImageData | null = null

export function loadBottleMask() {
  const img = new Image()
  img.src = '/keyframes/M0-16x9.png'
  img.onload = () => {
    const c = document.createElement('canvas')
    c.width = 480
    c.height = Math.round((480 * img.naturalHeight) / img.naturalWidth)
    const g = c.getContext('2d')!
    g.drawImage(img, 0, 0, c.width, c.height)
    data = g.getImageData(0, 0, c.width, c.height)
  }
}

export function isOnBottle(x: number, y: number) {
  if (!data) return false
  const { u, v } = screenToImage(x, y)
  if (u < 0 || u > 1 || v < 0 || v > 1) return false
  const px = Math.floor(u * data.width)
  const py = Math.floor(v * data.height)
  return data.data[(py * data.width + px) * 4] > 128
}

export { film }
