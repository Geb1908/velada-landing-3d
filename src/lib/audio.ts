/**
 * Sonido del recorrido (WebAudio). Apagado por defecto: arranca solo si el visitante lo activa.
 *
 * Cada escena tiene su ambiente y sus eventos, sincronizados con el scroll:
 * - Estudio (botella, copa, línea, cierre): casi silencio, un tono de sala muy bajo.
 * - Servido (clip B): el audio real del video (botella que se levanta, vino que cae, botella que se apoya),
 *   recorrido al ritmo del scroll: solo suena mientras se avanza.
 * - Gota (clip C): un "plic" con anillos de agua en el instante del impacto.
 * - Inmersión (clip D): barrido grave y sordo, como entrar al líquido, que se abre al viñedo.
 * - Viñedo (D al final, viñedo, E, F): brisa con ráfagas suaves y pájaros lejanos al amanecer.
 * - Corte (clip F): audio del video (tijera y caída) recorrido con el scroll.
 * - Cava (G al final, crianza, H): sala de piedra: zumbido grave, gotas con eco. Sin viento.
 */
import { gClip, type SegmentId } from '../scroll/segments'

type Listener = (on: boolean) => void
type Bed = 'studio' | 'vineyard' | 'cellar' | 'dive'

let ctx: AudioContext | null = null
let master: GainNode | null = null
let reverb: ConvolverNode | null = null
let enabled = false
const listeners = new Set<Listener>()
const beds = new Map<Bed, GainNode>()
let windFilter: BiquadFilterNode | null = null
let diveFilter: BiquadFilterNode | null = null
let birdTimer = 0
let dripTimer = 0
let curBed: Bed | null = null
let lastSeg: SegmentId | null = null
let lastP = 0

function noiseBuffer(c: AudioContext, seconds: number, kind: 'white' | 'brown' | 'pink') {
  const len = Math.floor(c.sampleRate * seconds)
  const buf = c.createBuffer(1, len, c.sampleRate)
  const d = buf.getChannelData(0)
  let last = 0
  let b0 = 0
  let b1 = 0
  let b2 = 0
  for (let i = 0; i < len; i++) {
    const w = Math.random() * 2 - 1
    if (kind === 'brown') {
      last = (last + 0.02 * w) / 1.02
      d[i] = last * 3.5
    } else if (kind === 'pink') {
      b0 = 0.997 * b0 + w * 0.029591
      b1 = 0.985 * b1 + w * 0.032534
      b2 = 0.95 * b2 + w * 0.048056
      d[i] = (b0 + b1 + b2 + w * 0.05) * 2.2
    } else d[i] = w
  }
  return buf
}

/** Respuesta al impulso sintética: cola de ruido que decae (sala de piedra). */
function impulse(c: AudioContext, seconds: number, decay: number) {
  const len = Math.floor(c.sampleRate * seconds)
  const buf = c.createBuffer(2, len, c.sampleRate)
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch)
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay)
  }
  return buf
}

function loop(c: AudioContext, buf: AudioBuffer, out: AudioNode) {
  const s = c.createBufferSource()
  s.buffer = buf
  s.loop = true
  s.connect(out)
  s.start(0, Math.random() * buf.duration)
  return s
}

function bedGain(c: AudioContext, name: Bed) {
  const g = c.createGain()
  g.gain.value = 0
  g.connect(master!)
  beds.set(name, g)
  return g
}

/** Audio de un video, recorrido con el scroll. */
class Scrub {
  private buf: AudioBuffer | null = null
  private src: AudioBufferSourceNode | null = null
  private gain: GainNode
  private startAt = 0
  private offset = 0
  private level: number
  constructor(c: AudioContext, url: string, level: number) {
    this.level = level
    this.gain = c.createGain()
    this.gain.gain.value = 0
    this.gain.connect(master!)
    fetch(url)
      .then((r) => r.arrayBuffer())
      .then((a) => c.decodeAudioData(a))
      .then((b) => (this.buf = b))
      .catch(() => {})
  }
  /** p = progreso del clip, speed = velocidad del scroll (0–1). */
  update(c: AudioContext, p: number, speed: number, active: boolean) {
    const now = c.currentTime
    const gate = active ? Math.min(1, speed * 6) : 0
    this.gain.gain.setTargetAtTime(gate * this.level, now, gate > 0 ? 0.05 : 0.18)
    if (!this.buf) return
    const target = p * this.buf.duration
    const pos = this.src ? this.offset + (now - this.startAt) : -99
    if (gate > 0.05 && (!this.src || Math.abs(pos - target) > 0.28)) {
      this.stop(now)
      const s = c.createBufferSource()
      s.buffer = this.buf
      s.connect(this.gain)
      s.start(now, Math.max(0, Math.min(this.buf.duration - 0.05, target)))
      this.src = s
      this.startAt = now
      this.offset = target
    } else if (gate <= 0.01 && this.src && now - this.startAt > 0.6) this.stop(now)
  }
  private stop(now: number) {
    if (!this.src) return
    try {
      this.src.stop(now + 0.25)
    } catch {
      /* ya detenida */
    }
    this.src = null
  }
}

let pour: Scrub | null = null
let cut: Scrub | null = null
let land: Scrub | null = null

function build() {
  const c = new AudioContext()
  ctx = c
  master = c.createGain()
  master.gain.value = 0
  const comp = c.createDynamicsCompressor()
  comp.threshold.value = -18
  comp.ratio.value = 3
  master.connect(comp).connect(c.destination)

  reverb = c.createConvolver()
  reverb.buffer = impulse(c, 3.2, 3)
  const wet = c.createGain()
  wet.gain.value = 0.5
  reverb.connect(wet).connect(master)

  const brown = noiseBuffer(c, 7, 'brown')
  const pink = noiseBuffer(c, 7, 'pink')

  // Estudio: tono de sala muy bajo.
  const studio = bedGain(c, 'studio')
  const sLp = c.createBiquadFilter()
  sLp.type = 'lowpass'
  sLp.frequency.value = 140
  const sG = c.createGain()
  sG.gain.value = 0.12
  loop(c, brown, sLp)
  sLp.connect(sG).connect(studio)

  // Viñedo: brisa (ruido rosa por un pasabanda que respira) — solo acá hay viento.
  const vine = bedGain(c, 'vineyard')
  windFilter = c.createBiquadFilter()
  windFilter.type = 'bandpass'
  windFilter.frequency.value = 520
  windFilter.Q.value = 0.7
  const wG = c.createGain()
  wG.gain.value = 0.16
  const gust = c.createOscillator()
  gust.frequency.value = 0.11
  const gustAmt = c.createGain()
  gustAmt.gain.value = 0.07
  gust.connect(gustAmt).connect(wG.gain)
  gust.start()
  loop(c, pink, windFilter)
  windFilter.connect(wG).connect(vine)

  // Inmersión en el vino: grave, sordo.
  const dive = bedGain(c, 'dive')
  diveFilter = c.createBiquadFilter()
  diveFilter.type = 'lowpass'
  diveFilter.frequency.value = 220
  diveFilter.Q.value = 4
  const dG = c.createGain()
  dG.gain.value = 0.5
  loop(c, brown, diveFilter)
  diveFilter.connect(dG).connect(dive)

  // Cava: zumbido grave de sala de piedra con reverberación.
  const cellar = bedGain(c, 'cellar')
  const cLp = c.createBiquadFilter()
  cLp.type = 'lowpass'
  cLp.frequency.value = 180
  const cG = c.createGain()
  cG.gain.value = 0.28
  loop(c, brown, cLp)
  cLp.connect(cG).connect(cellar)
  const hum = c.createOscillator()
  hum.frequency.value = 55
  const humG = c.createGain()
  humG.gain.value = 0.012
  hum.connect(humG).connect(cellar)
  hum.start()

  pour = new Scrub(c, '/audio/B.m4a', 0.9)
  cut = new Scrub(c, '/audio/F.m4a', 0.8)
  land = new Scrub(c, '/audio/G.m4a', 0.8)
}

/** Pájaro lejano: dos o tres silbidos cortos con glissando. */
function bird() {
  if (!ctx || !master) return
  const c = ctx
  const now = c.currentTime
  const pan = c.createStereoPanner()
  pan.pan.value = Math.random() * 1.6 - 0.8
  const out = c.createGain()
  out.gain.value = 0.035 + Math.random() * 0.03
  pan.connect(out).connect(beds.get('vineyard')!)
  out.connect(reverb!)
  const base = 2600 + Math.random() * 1800
  const notes = 2 + Math.floor(Math.random() * 3)
  for (let i = 0; i < notes; i++) {
    const t = now + i * (0.09 + Math.random() * 0.06)
    const o = c.createOscillator()
    o.type = 'sine'
    const f0 = base * (0.85 + Math.random() * 0.3)
    o.frequency.setValueAtTime(f0, t)
    o.frequency.exponentialRampToValueAtTime(f0 * (Math.random() < 0.5 ? 1.35 : 0.72), t + 0.07)
    const g = c.createGain()
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(1, t + 0.012)
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.085)
    o.connect(g).connect(pan)
    o.start(t)
    o.stop(t + 0.1)
  }
}

/** Gota de agua en la cava (con eco de piedra). */
function drip(level = 0.05, dest?: AudioNode) {
  if (!ctx || !master) return
  const c = ctx
  const now = c.currentTime
  const o = c.createOscillator()
  o.type = 'sine'
  const f = 900 + Math.random() * 700
  o.frequency.setValueAtTime(f, now)
  o.frequency.exponentialRampToValueAtTime(f * 2.4, now + 0.05)
  const g = c.createGain()
  g.gain.setValueAtTime(0.0001, now)
  g.gain.exponentialRampToValueAtTime(level, now + 0.004)
  g.gain.exponentialRampToValueAtTime(0.0001, now + 0.12)
  o.connect(g)
  g.connect(dest ?? beds.get('cellar')!)
  g.connect(reverb!)
  o.start(now)
  o.stop(now + 0.14)
}

const BED: Partial<Record<SegmentId, Bed>> = {
  hero: 'studio',
  A: 'studio',
  B: 'studio',
  copa: 'studio',
  C: 'studio',
  D: 'dive',
  vinedo: 'vineyard',
  E: 'vineyard',
  F: 'vineyard',
  G: 'vineyard',
  crianza: 'cellar',
  H: 'cellar',
  linea: 'studio',
}

function setBeds(levels: Partial<Record<Bed, number>>) {
  if (!ctx) return
  const now = ctx.currentTime
  for (const [name, g] of beds) g.gain.setTargetAtTime(levels[name] ?? 0, now, 0.6)
}

export const audio = {
  get enabled() {
    return enabled
  },
  toggle() {
    if (!ctx) build()
    enabled = !enabled
    const now = ctx!.currentTime
    if (enabled) ctx!.resume()
    master!.gain.cancelScheduledValues(now)
    master!.gain.setTargetAtTime(enabled ? 0.9 : 0, now, 0.4)
    curBed = null
    listeners.forEach((fn) => fn(enabled))
  },
  onChange(fn: Listener) {
    listeners.add(fn)
    return () => void listeners.delete(fn)
  },
  /** Lo llama la película en cada frame: segmento activo, progreso y velocidad del scroll (0–1). */
  update(seg: SegmentId, p: number, speed: number) {
    if (!enabled || !ctx) {
      lastSeg = seg
      lastP = p
      return
    }
    const c = ctx
    const now = c.currentTime

    // Ambientes: con fundidos donde la imagen cambia de lugar.
    let key: string
    if (seg === 'D') {
      // Hundirse en el vino → la bruma del viñedo.
      const open = Math.max(0, Math.min(1, (p - 0.55) / 0.35))
      setBeds({ dive: 1 - open, vineyard: open, studio: 0 })
      diveFilter?.frequency.setTargetAtTime(160 + p * 500, now, 0.2)
      key = `D${Math.round(open * 10)}`
    } else if (seg === 'G') {
      // Del viñedo a la cava (el plano pasa por el negro a ~60% del video).
      const k = Math.max(0, Math.min(1, (gClip(p) - 0.5) / 0.22))
      setBeds({ vineyard: 1 - k, cellar: k })
      key = `G${Math.round(k * 10)}`
    } else if (seg === 'H') {
      const k = Math.max(0, Math.min(1, (p - 0.5) / 0.35))
      setBeds({ cellar: 1 - k, studio: k })
      key = `H${Math.round(k * 10)}`
    } else {
      const b = BED[seg] ?? 'studio'
      key = b
      if (curBed !== b) setBeds({ [b]: 1 })
    }
    curBed = key as Bed

    // Viento más fuerte cuando se avanza rápido entre las hileras.
    if (seg === 'E' || seg === 'vinedo' || seg === 'F')
      windFilter?.frequency.setTargetAtTime(480 + speed * 700, now, 0.3)

    // Eventos aleatorios por escena.
    const t = performance.now()
    if ((seg === 'vinedo' || seg === 'E' || seg === 'F' || (seg === 'D' && p > 0.8)) && t > birdTimer) {
      if (birdTimer) bird()
      birdTimer = t + 2200 + Math.random() * 4800
    }
    if ((seg === 'crianza' || (seg === 'G' && gClip(p) > 0.68) || (seg === 'H' && p < 0.5)) && t > dripTimer) {
      if (dripTimer) drip()
      dripTimer = t + 2600 + Math.random() * 4200
    }

    // Gota que cae en la copa (clip C).
    if (seg === 'C' && lastSeg === 'C' && lastP < 0.52 && p >= 0.52) drip(0.12, master!)

    pour?.update(c, p, speed, seg === 'B')
    cut?.update(c, p, speed, seg === 'F')
    // Racimo que cae en el cajón: audio real del video, en la parte del viñedo de G (primeros 7,3 s de 12).
    const gq = seg === 'G' ? (gClip(p) * 12.04) / 7.33 : 0
    land?.update(c, Math.min(1, gq), speed, seg === 'G' && gq > 0 && gq < 1)
    lastSeg = seg
    lastP = p
  },
  /** Brindis: parciales inarmónicos de cristal que decaen. */
  clink(strength = 1) {
    if (!enabled || !ctx || !master) return
    const now = ctx.currentTime
    ;[2870, 4410, 6120, 7980].forEach((f, i) => {
      const o = ctx!.createOscillator()
      o.frequency.value = f * (1 + (Math.random() - 0.5) * 0.004)
      const g = ctx!.createGain()
      const a = (0.09 / (i + 1)) * strength
      g.gain.setValueAtTime(0, now)
      g.gain.linearRampToValueAtTime(a, now + 0.004)
      g.gain.exponentialRampToValueAtTime(0.0001, now + 1.6 - i * 0.25)
      o.connect(g).connect(master!)
      o.start(now)
      o.stop(now + 1.7)
    })
  },
  /** Gota suave para hover de botones. */
  drop() {
    if (!enabled || !ctx || !master) return
    const now = ctx.currentTime
    const o = ctx.createOscillator()
    o.type = 'sine'
    o.frequency.setValueAtTime(520, now)
    o.frequency.exponentialRampToValueAtTime(1300, now + 0.09)
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.0001, now)
    g.gain.exponentialRampToValueAtTime(0.05, now + 0.01)
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.18)
    o.connect(g).connect(master)
    o.start(now)
    o.stop(now + 0.2)
  },
  /** Uva que choca: golpe blando y corto, más fuerte cuanto más rápido. */
  tap(strength: number, pan = 0) {
    if (!enabled || !ctx || !master || strength < 0.05) return
    const c = ctx
    const now = c.currentTime
    const o = c.createOscillator()
    o.type = 'sine'
    const f = 180 + Math.random() * 120
    o.frequency.setValueAtTime(f * 1.8, now)
    o.frequency.exponentialRampToValueAtTime(f, now + 0.04)
    const g = c.createGain()
    g.gain.setValueAtTime(0.0001, now)
    g.gain.exponentialRampToValueAtTime(Math.min(0.08, 0.02 + strength * 0.06), now + 0.003)
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.09)
    const p = c.createStereoPanner()
    p.pan.value = Math.max(-1, Math.min(1, pan))
    o.connect(g).connect(p).connect(master)
    o.start(now)
    o.stop(now + 0.1)
  },
}
