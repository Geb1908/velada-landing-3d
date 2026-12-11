import { CanvasTexture, SRGBColorSpace } from 'three'

export interface LabelSpec {
  name: string
  accent: string
}

/**
 * Etiqueta provisoria dibujada en canvas (tipografía real de la marca).
 * En la fase de pulido se reemplaza por las texturas generadas con KIE.
 */
export function makeLabelTexture({ name, accent }: LabelSpec, w = 1024, h = 640) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const g = c.getContext('2d')!
  g.fillStyle = '#ece4d6'
  g.fillRect(0, 0, w, h)
  // Grano de papel
  const img = g.getImageData(0, 0, w, h)
  for (let i = 0; i < img.data.length; i += 4) {
    const n = (Math.random() - 0.5) * 14
    img.data[i] += n
    img.data[i + 1] += n
    img.data[i + 2] += n
  }
  g.putImageData(img, 0, 0)

  g.strokeStyle = 'rgba(14,11,10,0.55)'
  g.lineWidth = 2
  g.strokeRect(w * 0.3 + 18, 22, w * 0.4 - 36, h - 44)

  g.textAlign = 'center'
  g.fillStyle = '#0e0b0a'
  g.font = `300 ${h * 0.05}px Inter, sans-serif`
  g.fillText('V A L L E   D E   U C O', w / 2, h * 0.16)
  g.font = `300 ${h * 0.2}px Fraunces, serif`
  g.fillText('Velada', w / 2, h * 0.46)
  g.fillStyle = accent
  g.fillRect(w / 2 - 30, h * 0.54, 60, 3)
  g.fillStyle = '#0e0b0a'
  g.font = `italic 300 ${h * 0.085}px Fraunces, serif`
  g.fillText(name, w / 2, h * 0.7)
  g.font = `400 ${h * 0.036}px Inter, sans-serif`
  g.fillText('1.100 MSNM · MENDOZA · ARGENTINA', w / 2, h * 0.88)

  const tex = new CanvasTexture(c)
  tex.colorSpace = SRGBColorSpace
  tex.anisotropy = 8
  return tex
}
