/**
 * Fuentes de frames para el lienzo 2D. En la fase 1 son gradientes de placeholder;
 * en la fase 4 se reemplazan por secuencias WebP extraídas de los videos.
 */
export interface FrameSource {
  readonly count: number
  preload(): void
  /** Dibuja el frame i ocupando todo el lienzo (object-fit: cover). */
  draw(ctx: CanvasRenderingContext2D, i: number, w: number, h: number): boolean
}

export function drawCover(ctx: CanvasRenderingContext2D, img: CanvasImageSource, iw: number, ih: number, w: number, h: number) {
  const s = Math.max(w / iw, h / ih)
  const dw = iw * s
  const dh = ih * s
  ctx.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh)
}

/** Placeholder: gradiente que se mueve con el frame y un círculo que crece (sugiere el zoom). */
export class GradientSource implements FrameSource {
  constructor(
    readonly count: number,
    private from: [string, string],
    private to: [string, string],
    private name: string,
  ) {}
  preload() {}
  draw(ctx: CanvasRenderingContext2D, i: number, w: number, h: number) {
    const t = i / (this.count - 1)
    const g = ctx.createLinearGradient(0, h * (1 - t), w, h * t)
    g.addColorStop(0, mix(this.from[0], this.to[0], t))
    g.addColorStop(1, mix(this.from[1], this.to[1], t))
    ctx.fillStyle = g
    ctx.fillRect(0, 0, w, h)

    const r = Math.max(w, h) * (0.05 + t * 0.9)
    const rg = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, r)
    rg.addColorStop(0, 'rgba(237,230,218,0.18)')
    rg.addColorStop(1, 'rgba(237,230,218,0)')
    ctx.fillStyle = rg
    ctx.fillRect(0, 0, w, h)

    ctx.fillStyle = 'rgba(237,230,218,0.55)'
    ctx.font = `${Math.round(h * 0.022)}px Inter, sans-serif`
    ctx.textAlign = 'right'
    ctx.fillText(`${this.name} · frame ${String(i + 1).padStart(3, '0')}/${this.count}`, w - 24, h - 24)
    return true
  }
}

/** Secuencia de imágenes: /frames/{id}/{1280|720}/0001.webp … */
export class ImageSequenceSource implements FrameSource {
  private images: (HTMLImageElement | undefined)[]
  private requested = false
  constructor(
    readonly count: number,
    private url: (i: number) => string,
  ) {
    this.images = new Array(count)
  }
  preload() {
    if (this.requested) return
    this.requested = true
    // Primero y último frame antes que nada (son los que tocan los pases), después el resto.
    const order = [0, this.count - 1, ...Array.from({ length: this.count - 2 }, (_, k) => k + 1)]
    for (const i of order) {
      const img = new Image()
      img.decoding = 'async'
      img.src = this.url(i)
      img.onload = () => {
        this.images[i] = img
      }
    }
  }
  draw(ctx: CanvasRenderingContext2D, i: number, w: number, h: number) {
    this.preload()
    // Si el frame pedido no llegó, usa el cargado más cercano.
    for (let d = 0; d < this.count; d++) {
      const img = this.images[i - d] ?? this.images[i + d]
      if (img) {
        drawCover(ctx, img, img.naturalWidth, img.naturalHeight, w, h)
        return true
      }
    }
    return false
  }
}

function mix(a: string, b: string, t: number) {
  const pa = parseInt(a.slice(1), 16)
  const pb = parseInt(b.slice(1), 16)
  const ch = (p: number, s: number) => (p >> s) & 255
  const c = (s: number) => Math.round(ch(pa, s) + (ch(pb, s) - ch(pa, s)) * t)
  return `rgb(${c(16)},${c(8)},${c(0)})`
}
