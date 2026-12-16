/**
 * Secuencias de frames de la película: /frames/{clip}/{1280|720}/0001.webp …
 *
 * Para que el scroll no se trabe:
 * 1. Se bajan los WebP como Blobs (comprimidos, livianos en memoria), en orden de prioridad.
 * 2. Solo se decodifican a ImageBitmap los frames cercanos al actual (ventana), fuera del
 *    hilo principal (createImageBitmap). Dibujar un bitmap ya decodificado es instantáneo.
 * 3. Si el frame exacto todavía no está, se dibuja el decodificado más cercano.
 */
import { env } from './env'
import type { ClipId } from '../scroll/segments'

/** Teléfonos (lado corto < 600 px): frames de 720 px. Tablets y escritorio: 1280 px. */
export const FRAME_W = Math.min(screen.width, screen.height) < 600 ? 720 : 1280

export interface ClipInfo {
  count: number
  /** Solo Tspin: recorte (x, y, w, h en uv de imagen) y tamaño en px de cada capa. */
  crop?: [number, number, number, number]
  w?: number
  h?: number
  /** Columnas y filas de cada hoja de recortes. */
  sheet?: [number, number]
}

/** Cantidad de frames por clip (la escribe scripts/extract-frames.sh en manifest.json). */
let manifest: Record<string, ClipInfo> = {}
export async function loadManifest() {
  const r = await fetch('/frames/manifest.json')
  manifest = await r.json()
  return manifest
}
export const clipCount = (id: ClipId) => manifest[id]?.count ?? 0
export const clipInfo = (id: string) => manifest[id]

const MAX_PARALLEL = 6
const queue: Array<() => Promise<void>> = []
let running = 0
function pump() {
  while (running < MAX_PARALLEL && queue.length) {
    const job = queue.shift()!
    running++
    job().finally(() => {
      running--
      pump()
    })
  }
}

export class FrameSequence {
  readonly count: number
  private blobs: (Blob | undefined)[]
  private requested: boolean[]
  private bitmaps = new Map<number, ImageBitmap>()
  private decoding = new Set<number>()
  private center = 0

  constructor(
    readonly id: ClipId,
    count: number,
  ) {
    this.count = count
    this.blobs = new Array(count)
    this.requested = new Array(count).fill(false)
  }

  url(i: number) {
    return `/frames/${this.id}/${FRAME_W}/${String(i + 1).padStart(4, '0')}.webp`
  }

  /** Pide los blobs: primero y último frame, después del centro hacia afuera. */
  fetchAll(priority = 0) {
    const order: number[] = [priority, 0, this.count - 1]
    for (let d = 1; d < this.count; d++) order.push(priority + d, priority - d)
    for (const i of order) this.fetchOne(i)
  }

  /** Cuántos blobs llegaron (0–1). */
  get loaded() {
    let n = 0
    for (const b of this.blobs) if (b) n++
    return n / this.count
  }

  private fetchOne(i: number) {
    if (i < 0 || i >= this.count || this.requested[i]) return
    this.requested[i] = true
    queue.push(async () => {
      try {
        const r = await fetch(this.url(i))
        if (r.ok) {
          this.blobs[i] = await r.blob()
          if (Math.abs(i - this.center) <= WINDOW) this.decode(i)
        } else this.requested[i] = false
      } catch {
        this.requested[i] = false
      }
    })
    pump()
  }

  private decode(i: number) {
    const b = this.blobs[i]
    if (!b || this.bitmaps.has(i) || this.decoding.has(i)) return
    this.decoding.add(i)
    createImageBitmap(b)
      .then((bmp) => {
        this.decoding.delete(i)
        if (Math.abs(i - this.center) > WINDOW * 2) bmp.close()
        else this.bitmaps.set(i, bmp)
      })
      .catch(() => this.decoding.delete(i))
  }

  /** Mueve la ventana de decodificación alrededor de i y libera lo que quedó lejos. */
  focus(i: number) {
    this.center = i
    for (let d = 0; d <= WINDOW; d++) {
      for (const k of d ? [i + d, i - d] : [i]) {
        if (k < 0 || k >= this.count) continue
        if (this.blobs[k]) this.decode(k)
        else this.fetchOne(k)
      }
    }
    for (const [k, bmp] of this.bitmaps) {
      if (Math.abs(k - i) > WINDOW * 2) {
        bmp.close()
        this.bitmaps.delete(k)
      }
    }
  }

  /** Libera todos los bitmaps (cuando el clip queda lejos en el recorrido). */
  release() {
    for (const bmp of this.bitmaps.values()) bmp.close()
    this.bitmaps.clear()
  }

  /** Bitmap del frame i o el decodificado más cercano. */
  nearest(i: number): ImageBitmap | undefined {
    return this.nearestEntry(i)?.bmp
  }

  /** Índice y bitmap del frame i, o del decodificado más cercano. */
  nearestEntry(i: number): { i: number; bmp: ImageBitmap } | undefined {
    const exact = this.bitmaps.get(i)
    if (exact) return { i, bmp: exact }
    for (let d = 1; d < this.count; d++) {
      const lo = this.bitmaps.get(i - d)
      if (lo) return { i: i - d, bmp: lo }
      const hi = this.bitmaps.get(i + d)
      if (hi) return { i: i + d, bmp: hi }
    }
    return undefined
  }

  hasExact(i: number) {
    return this.bitmaps.has(i)
  }
}

const WINDOW = env.isMobile ? 14 : 20

/**
 * Dibuja una imagen en cover. focus = punto focal horizontal (0–1) cuando sobra ancho.
 * Devuelve el rectángulo usado (para alinear máscaras y zonas interactivas).
 */
export function drawCover(
  ctx: CanvasRenderingContext2D,
  img: CanvasImageSource,
  iw: number,
  ih: number,
  w: number,
  h: number,
  focus = 0.5,
) {
  const r = coverRect(iw, ih, w, h, focus)
  ctx.drawImage(img, r.x, r.y, r.w, r.h)
  return r
}

export function coverRect(iw: number, ih: number, w: number, h: number, focus = 0.5) {
  const s = Math.max(w / iw, h / ih)
  const dw = iw * s
  const dh = ih * s
  return { x: (w - dw) * focus, y: (h - dh) / 2, w: dw, h: dh }
}
