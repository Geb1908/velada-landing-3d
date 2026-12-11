import { CanvasTexture, SRGBColorSpace } from 'three'

export interface LabelSpec {
  name: string
  accent: string
}

/** Proporción de la banda de la etiqueta (arco visible / alto) medida sobre la botella. */
export const LABEL_ASPECT = 1.227

function drawCover(g: CanvasRenderingContext2D, img: HTMLImageElement, w: number, h: number) {
  const s = Math.max(w / img.naturalWidth, h / img.naturalHeight)
  const dw = img.naturalWidth * s
  const dh = img.naturalHeight * s
  g.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh)
}

/**
 * Etiqueta: arte de fondo generado con KIE (papel + grabado de los Andes, sin texto)
 * y tipografía de la marca dibujada encima, para que el texto sea nítido y correcto.
 */
export function makeLabelTexture({ name, accent }: LabelSpec, art?: HTMLImageElement, w = 1024) {
  const h = Math.round(w / LABEL_ASPECT)
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const g = c.getContext('2d')!
  g.fillStyle = '#ece4d6'
  g.fillRect(0, 0, w, h)
  if (art) drawCover(g, art, w, h)

  const cx = w / 2
  g.textAlign = 'center'
  g.fillStyle = '#16110f'
  g.font = `300 ${h * 0.032}px Inter, sans-serif`
  g.fillText('V A L L E   D E   U C O', cx, h * 0.52)
  g.font = `300 ${h * 0.15}px Fraunces, serif`
  g.fillText('Velada', cx, h * 0.68)
  g.fillStyle = accent
  g.fillRect(cx - 26, h * 0.715, 52, 2)
  g.fillStyle = '#16110f'
  g.font = `italic 300 ${h * 0.068}px Fraunces, serif`
  g.fillText(name, cx, h * 0.8)
  g.font = `400 ${h * 0.026}px Inter, sans-serif`
  g.fillText('1.100 MSNM  ·  MENDOZA  ·  ARGENTINA', cx, h * 0.9)

  const tex = new CanvasTexture(c)
  tex.colorSpace = SRGBColorSpace
  tex.anisotropy = 8
  return tex
}
