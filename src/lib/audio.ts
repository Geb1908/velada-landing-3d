/**
 * Sonido procedural con WebAudio (sin archivos). Apagado por defecto: solo arranca
 * cuando el visitante lo activa. Ambiente de bodega, vertido y brindis.
 */
type Listener = (on: boolean) => void

let ctx: AudioContext | null = null
let master: GainNode | null = null
let pourGain: GainNode | null = null
let pourFilter: BiquadFilterNode | null = null
let pourLfo: GainNode | null = null
let enabled = false
const listeners = new Set<Listener>()

function noiseBuffer(c: AudioContext, seconds: number, brown: boolean) {
  const len = Math.floor(c.sampleRate * seconds)
  const buf = c.createBuffer(1, len, c.sampleRate)
  const d = buf.getChannelData(0)
  let last = 0
  for (let i = 0; i < len; i++) {
    const w = Math.random() * 2 - 1
    if (brown) {
      last = (last + 0.02 * w) / 1.02
      d[i] = last * 3.5
    } else d[i] = w
  }
  return buf
}

function build() {
  const c = new AudioContext()
  ctx = c
  master = c.createGain()
  master.gain.value = 0
  master.connect(c.destination)

  // Ambiente: ruido marrón muy filtrado, como aire en una sala grande.
  const amb = c.createBufferSource()
  amb.buffer = noiseBuffer(c, 6, true)
  amb.loop = true
  const ambLp = c.createBiquadFilter()
  ambLp.type = 'lowpass'
  ambLp.frequency.value = 380
  const ambGain = c.createGain()
  ambGain.gain.value = 0.22
  // Respiración lenta del ambiente.
  const breath = c.createOscillator()
  breath.frequency.value = 0.07
  const breathAmt = c.createGain()
  breathAmt.gain.value = 0.08
  breath.connect(breathAmt).connect(ambGain.gain)
  amb.connect(ambLp).connect(ambGain).connect(master)
  amb.start()
  breath.start()

  // Vertido: ruido blanco por un pasabanda que sube con el nivel de la copa.
  const pour = c.createBufferSource()
  pour.buffer = noiseBuffer(c, 3, false)
  pour.loop = true
  pourFilter = c.createBiquadFilter()
  pourFilter.type = 'bandpass'
  pourFilter.Q.value = 5
  pourFilter.frequency.value = 700
  pourGain = c.createGain()
  pourGain.gain.value = 0
  // Gorgoteo: modulación irregular de amplitud.
  const glug = c.createOscillator()
  glug.type = 'triangle'
  glug.frequency.value = 7.5
  pourLfo = c.createGain()
  pourLfo.gain.value = 0
  glug.connect(pourLfo).connect(pourGain.gain)
  pour.connect(pourFilter).connect(pourGain).connect(master)
  pour.start()
  glug.start()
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
    listeners.forEach((fn) => fn(enabled))
  },
  onChange(fn: Listener) {
    listeners.add(fn)
    return () => void listeners.delete(fn)
  },
  /** flow 0–1 (caudal), fill 0–1 (nivel de la copa). */
  setPour(flow: number, fill: number) {
    if (!enabled || !ctx || !pourGain || !pourFilter || !pourLfo) return
    const now = ctx.currentTime
    pourGain.gain.setTargetAtTime(flow * 0.32, now, 0.08)
    pourLfo.gain.setTargetAtTime(flow * 0.1, now, 0.08)
    pourFilter.frequency.setTargetAtTime(650 + fill * 1100, now, 0.15)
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
}
