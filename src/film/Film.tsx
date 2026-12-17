import gsap from 'gsap'
import { useEffect, useRef } from 'react'
import { audio } from '../lib/audio'
import { setCursorLabel } from '../lib/cursor'
import { env } from '../lib/env'
import { FrameSequence, clipCount, clipInfo, coverRect, loadManifest } from '../lib/frames'
import { onReady } from '../lib/ready'
import { SEG, SEGMENTS, G_DROP, focusAt, gClip, type ClipId } from '../scroll/segments'
import { getLenis } from '../scroll/smooth'
import { stage } from '../scroll/store'
import { film } from './film'
import { GLFilm, type FilmFrame } from './gl'
import { HeroTitle } from './HeroTitle'
import { isOnBottle, loadBottleMask } from './mask'

const CLIP_ORDER: ClipId[] = ['T', 'A', 'B', 'C', 'D', 'E', 'F', 'G', 'H']
const IMG_ASPECT = 16 / 9
const smooth = (t: number) => t * t * (3 - 2 * t)

/**
 * La película: un lienzo fijo que muestra el frame que corresponde al scroll.
 * Con WebGL2 (casi siempre) mezcla frames vecinos, refracta la imagen con el cursor y
 * maneja el giro de la botella con recortes residentes en la GPU. Sin WebGL2, dibuja en 2D.
 * El paralaje con el mouse y el zoom lento de las pausas son un transform CSS del escenario.
 */
export function Film() {
  const stageRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const glowRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current!
    const st = stageRef.current!
    const glow = glowRef.current!
    const gl = GLFilm.create(canvas)
    const ctx = gl ? null : canvas.getContext('2d', { alpha: false })!
    const seqs = new Map<ClipId, FrameSequence>()
    let w = 0
    let h = 0
    let lastKey = ''
    let lastExact = false
    let dead = false
    let time = 0
    // Sonda de luminosidad: si la parte de arriba del cuadro es clara (viñedo, cielo), el header pasa a tinta.
    const probe = document.createElement('canvas')
    probe.width = 16
    probe.height = 9
    const pctx = probe.getContext('2d', { willReadFrequently: true })!
    let lastProbe = 0
    let probedKey = ''
    let tone = 'dark'
    const probeTone = (bmp: ImageBitmap, key: string) => {
      const now = performance.now()
      if (key === probedKey || now - lastProbe < 180) return
      lastProbe = now
      probedKey = key
      pctx.drawImage(bmp, 0, 0, 16, 9)
      const d = pctx.getImageData(0, 0, 16, 2).data
      let lum = 0
      for (let i = 0; i < d.length; i += 4) lum += d[i] * 0.2126 + d[i + 1] * 0.7152 + d[i + 2] * 0.0722
      lum /= d.length / 4
      const next = lum > 150 ? 'light' : lum < 115 ? 'dark' : tone
      if (next !== tone) document.documentElement.dataset.tone = tone = next
    }

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, env.isMobile ? 2 : 1.5)
      w = Math.round(window.innerWidth * dpr)
      h = Math.round(window.innerHeight * dpr)
      canvas.width = w
      canvas.height = h
      gl?.resize(w, h)
      lastKey = ''
    }
    resize()
    window.addEventListener('resize', resize)

    // Giro de la botella (hero). Con WebGL usa los recortes Tspin (96 capas); si no, el clip T entero.
    let spinN = 120
    const spin = { pos: 0, vel: 0, dragging: false, lastX: 0, lastT: 0 }
    const interactive = !env.isMobile && !env.reducedMotion

    const onDown = (e: PointerEvent) => {
      if (!interactive || stage.active !== 'hero' || stage.progress.hero > 0.4) return
      if ((e.target as Element).closest('a,button,input,select,textarea,label')) return
      if (!isOnBottle(e.clientX, e.clientY)) return
      e.preventDefault()
      spin.dragging = true
      spin.lastX = e.clientX
      spin.lastT = performance.now()
      spin.vel = 0
      document.documentElement.classList.add('is-grabbing')
    }
    const onMove = (e: PointerEvent) => {
      if (spin.dragging) {
        const now = performance.now()
        const dx = e.clientX - spin.lastX
        // Una pantalla de arrastre ≈ 1,4 vueltas.
        const df = (dx / window.innerWidth) * spinN * 1.4
        spin.pos -= df
        spin.vel = gsap.utils.interpolate(spin.vel, -df / (Math.max(8, now - spin.lastT) / 1000), 0.35)
        spin.lastX = e.clientX
        spin.lastT = now
        return
      }
      if (interactive && stage.active === 'hero' && stage.progress.hero < 0.4) setCursorLabel(isOnBottle(e.clientX, e.clientY) ? 'Girá' : '')
    }
    const onUp = () => {
      if (!spin.dragging) return
      spin.dragging = false
      document.documentElement.classList.remove('is-grabbing')
    }
    window.addEventListener('pointerdown', onDown)
    window.addEventListener('pointermove', onMove, { passive: true })
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onUp)

    // Paralaje suave, luz del cursor y velocidad del scroll (suavizada).
    const par = { x: 0, y: 0 }
    const mouse = { x: 0.5, y: 0.5, px: 0.5, py: 0.5, vx: 0, vy: 0, on: false }
    let vel = 0
    const lamp = { x: 0.5, y: 0.5, amt: 0 }

    /** Frame (con fallback al más cercano decodificado). */
    const frameOf = (clip: ClipId, i: number): FilmFrame | null => {
      const e = seqs.get(clip)!.nearestEntry(i)
      return e ? { key: `${clip}:${e.i}`, bmp: e.bmp } : null
    }

    // Cuando el cierre tapa toda la pantalla, la película no se dibuja (ahorra GPU para las uvas).
    let covered = false
    const journeyEl = document.getElementById('recorrido')
    const io = journeyEl
      ? new IntersectionObserver((es) => (covered = !es[0].isIntersecting))
      : null
    if (journeyEl) io!.observe(journeyEl)

    const tick = (_t: number, dtMs: number) => {
      if (!seqs.size || covered) return
      const dt = Math.min(dtMs / 1000, 1 / 20)
      time += dt
      const s = SEG[stage.active]
      const p = stage.progress[s.id]
      const seq = seqs.get(s.clip)!
      const n = seq.count
      let fpos: number // posición fraccionaria en el clip
      let zoom = 1
      let spinPos: number | null = null

      if (s.id === 'hero') {
        // Giro con inercia y una vuelta lenta en reposo; con el scroll vuelve al frente (= inicio del clip A).
        if (!spin.dragging) {
          spin.pos += spin.vel * dt
          spin.vel *= Math.exp(-dt * 1.8)
          if (interactive && Math.abs(spin.vel) < 3) spin.pos += dt * 3.2 * (1 - smooth(Math.min(1, p * 3)))
        }
        const wrapped = ((spin.pos % spinN) + spinN) % spinN
        const target = wrapped > spinN / 2 ? spinN : 0
        const back = smooth(Math.min(1, p / 0.6))
        spinPos = (wrapped + (target - wrapped) * back) % spinN
        if (back >= 1) spin.pos = 0
        fpos = gl ? 0 : spinPos
      } else if (s.kind === 'clip') {
        const q = s.id === 'G' ? gClip(p) : p
        fpos = env.reducedMotion ? (p < 0.5 ? 0 : n - 1) : q * (n - 1)
      } else {
        fpos = n - 1
        if (!env.reducedMotion) zoom = 1 + Math.sin(Math.PI * p) * 0.028
      }

      const i0 = Math.floor(fpos) % n
      const i1 = s.id === 'hero' ? (i0 + 1) % n : Math.min(n - 1, i0 + 1)
      seq.focus(i0)
      // Precarga del clip siguiente (sus primeros frames ya decodificados para el pase).
      const nextClip = SEGMENTS[s.index + 1]?.clip
      if (nextClip && nextClip !== s.clip) seqs.get(nextClip)!.focus(0)

      // Barrido vertical F → G (la cámara baja siguiendo el racimo que cae).
      let drop: { from: FilmFrame; t: number; blur: number; dx: number } | null = null
      if (s.id === 'G' && p < G_DROP && !env.reducedMotion) {
        const fs = seqs.get('F')!
        fs.focus(fs.count - 1)
        const from = frameOf('F', fs.count - 1)
        const x = p / G_DROP
        const t = x
        if (from && t > 0.001) {
          // F quedó encuadrado con su propio foco: se compensa para que no salte en pantallas angostas.
          const rf = coverRect(from.bmp.width, from.bmp.height, w, h, SEG.F.focus)
          const rg = coverRect(from.bmp.width, from.bmp.height, w, h, focusAt(s, p))
          drop = { from, t, blur: Math.sin(Math.PI * x) * 0.011, dx: (rg.x - rf.x) / rg.w }
        }
      }

      const focus = focusAt(s, p)
      const a = frameOf(s.clip, i0)
      // Rectángulo en px CSS (para máscara y zonas), con el aspecto 16:9 del material.
      film.rect = coverRect(IMG_ASPECT, 1, window.innerWidth, window.innerHeight, focus)

      // Velocidad del scroll (px/frame de Lenis), normalizada y suavizada.
      const lv = getLenis()?.velocity ?? 0
      vel += (Math.max(-1, Math.min(1, lv / 60)) - vel) * (1 - Math.exp(-dt * 8))

      // Cursor (uv con y hacia arriba).
      const on = interactive && stage.pointer.active
      mouse.x = (stage.pointer.x + 1) / 2
      mouse.y = (stage.pointer.y + 1) / 2
      const ivx = (mouse.x - mouse.px) / Math.max(dt, 1 / 240)
      const ivy = (mouse.y - mouse.py) / Math.max(dt, 1 / 240)
      mouse.vx += (ivx - mouse.vx) * 0.5
      mouse.vy += (ivy - mouse.vy) * 0.5
      mouse.px = mouse.x
      mouse.py = mouse.y

      // Sin deformación con el mouse en ningún lado: en su lugar, una luz cálida que sigue al cursor
      // (con algo de inercia). No hay luz en el hero; aparece de a poco en el primer clip y es plena en la línea.
      const lampOn = !on || s.id === 'hero'
        ? 0
        : s.id === 'A'
          ? 0.7 * smooth(Math.min(1, p / 0.5))
          : s.id === 'linea' || (s.id === 'H' && p > 0.7)
            ? 1
            : 0.7
      const lk = 1 - Math.exp(-dt * 5)
      lamp.x += (mouse.x - lamp.x) * lk
      lamp.y += (mouse.y - lamp.y) * lk
      lamp.amt += (lampOn - lamp.amt) * (1 - Math.exp(-dt * 2.5))

      if (a) {
        if (gl) {
          const exact1 = seq.hasExact(i1)
          const b = exact1 && i1 !== i0 ? frameOf(s.clip, i1)! : a
          const r = coverRect(a.bmp.width, a.bmp.height, w, h, focus)
          let spinArg = null
          if (spinPos !== null) {
            const k0 = Math.floor(spinPos) % spinN
            spinArg = { a: k0, b: (k0 + 1) % spinN, mix: spinPos - Math.floor(spinPos) }
          }
          gl.draw({
            a,
            b,
            mix: fpos - Math.floor(fpos),
            rect: r,
            vel,
            time,
            dt,
            spin: spinArg,
            mouse: { x: mouse.x, y: mouse.y, vx: mouse.vx, vy: mouse.vy, on },
            drop,
            trail: 0,
            light: { x: lamp.x, y: lamp.y, amt: lamp.amt },
          })
          probeTone(a.bmp, a.key)
        } else if (ctx) {
          const idx = Math.round(fpos) % n
          const bmp = seq.nearest(idx)!
          const key = `${s.clip}:${idx}:${w}x${h}:${focus.toFixed(3)}`
          const exact = seq.hasExact(idx)
          if (key !== lastKey || (exact && !lastExact)) {
            const r = coverRect(bmp.width, bmp.height, w, h, focus)
            ctx.drawImage(bmp, r.x, r.y, r.w, r.h)
            lastKey = key
            lastExact = exact
            probeTone(bmp, key)
          }
        }
      }

      // Paralaje + zoom de pausa (transform CSS, sin redibujar).
      const k = 1 - Math.exp(-dt * 3)
      const pon = on ? 1 : 0
      par.x += (stage.pointer.x * pon - par.x) * k
      par.y += (stage.pointer.y * pon - par.y) * k
      const base = interactive ? 1.035 : 1
      film.scale = base * zoom
      film.tx = -par.x * 14
      film.ty = par.y * 9
      st.style.transform = `translate3d(${film.tx}px, ${film.ty}px, 0) scale(${film.scale})`
      // Luz que sigue al cursor (con el mismo suavizado que el paralaje).
      if (interactive) {
        glow.style.setProperty('--gx', `${((par.x + 1) / 2) * 100}%`)
        glow.style.setProperty('--gy', `${((1 - par.y) / 2) * 100}%`)
        glow.style.opacity = String(pon)
      }

      audio.update(s.id, p, Math.abs(vel))
    }

    /** Recortes del giro (hojas de 8×2) → textura array (WebGL). */
    const loadSpin = async () => {
      const info = clipInfo('Tspin')
      if (!gl || !info?.crop || !info.w || !info.h || !info.sheet) return
      const { w: cw, h: ch } = info
      const [cols, rows] = info.sheet
      const per = cols * rows
      spinN = info.count
      gl.initSpin(info.count, cw, ch, info.crop)
      const sheets = Math.ceil(info.count / per)
      await Promise.all(
        Array.from({ length: sheets }, (_, sh) =>
          fetch(`/frames/Tspin/${String(sh + 1).padStart(2, '0')}.webp`)
            .then((r) => r.blob())
            .then((b) => createImageBitmap(b))
            .then(async (sheet) => {
              for (let k = 0; k < per && sh * per + k < info.count; k++) {
                if (dead) break
                const bmp = await createImageBitmap(sheet, (k % cols) * cw, Math.floor(k / cols) * ch, cw, ch)
                gl.spinLayer(sh * per + k, bmp)
                bmp.close()
              }
              sheet.close()
            })
            .catch(() => {}),
        ),
      )
    }

    loadManifest().then(() => {
      if (dead) return
      for (const id of CLIP_ORDER) seqs.set(id, new FrameSequence(id, clipCount(id)))
      // En mobile la botella no se gira: alcanza con el frame 0 del clip T.
      const useSpin = !!gl && !!clipInfo('Tspin') && interactive
      if (useSpin) loadSpin()
      else if (interactive) {
        spinN = clipCount('T') || 120
        seqs.get('T')!.fetchAll()
      }
      // Lo imprescindible para arrancar: el giro y el primer clip.
      seqs.get('A')!.fetchAll()
      seqs.get('T')!.focus(0)
      const watch = () => {
        if (dead) return
        const t0 = seqs.get('T')!.hasExact(0) ? 1 : 0
        const t = useSpin ? (gl!.spinComplete ? 1 : 0.5) * t0 : interactive ? seqs.get('T')!.loaded : t0
        film.ready = Math.min(1, (t + seqs.get('A')!.loaded * 0.5) / 1.5)
        if (film.ready < 1) requestAnimationFrame(watch)
      }
      watch()
      if (env.capture) {
        CLIP_ORDER.forEach((id) => seqs.get(id)!.fetchAll())
        ;(window as unknown as { __capture: object }).__capture = {
          loaded: () => Math.min(...CLIP_ORDER.map((id) => seqs.get(id)!.loaded)),
        }
      }
      // El resto, en orden de recorrido, cuando la página ya arrancó.
      onReady(() => {
        CLIP_ORDER.slice(2).forEach((id, i) => window.setTimeout(() => !dead && seqs.get(id)!.fetchAll(), 400 + i * 900))
      })
      gsap.ticker.add(tick)
    })
    loadBottleMask()

    return () => {
      dead = true
      io?.disconnect()
      gsap.ticker.remove(tick)
      window.removeEventListener('resize', resize)
      window.removeEventListener('pointerdown', onDown)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onUp)
      seqs.forEach((q) => q.release())
      gl?.dispose()
    }
  }, [])

  return (
    <div className="film-layer fixed inset-0 z-0 overflow-hidden">
      <div ref={stageRef} className="film-stage absolute inset-0 will-change-transform">
        <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" aria-hidden="true" />
        <HeroTitle />
      </div>
      <div ref={glowRef} className="cursor-glow" aria-hidden="true" />
    </div>
  )
}
