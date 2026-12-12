import gsap from 'gsap'
import { useEffect, useRef } from 'react'
import { audio } from '../lib/audio'
import { setCursorLabel } from '../lib/cursor'
import { env } from '../lib/env'
import { FrameSequence, clipCount, coverRect, loadManifest } from '../lib/frames'
import { onReady } from '../lib/ready'
import { SEG, SEGMENTS, focusAt, type ClipId } from '../scroll/segments'
import { stage } from '../scroll/store'
import { film } from './film'
import { HeroTitle } from './HeroTitle'
import { isOnBottle, loadBottleMask } from './mask'

const CLIP_ORDER: ClipId[] = ['T', 'A', 'B', 'C', 'D', 'E', 'F', 'G', 'H']
const IMG_ASPECT = 16 / 9
const smooth = (t: number) => t * t * (3 - 2 * t)

/**
 * La película: un lienzo 2D fijo que dibuja el frame que corresponde al scroll.
 * En el hero muestra el giro de la botella, que se maneja arrastrando (con inercia).
 * El paralaje con el mouse y el zoom lento de las pausas se hacen con transform CSS
 * (sin redibujar), para que todo vaya a 60 fps.
 */
export function Film() {
  const stageRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const glowRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current!
    const st = stageRef.current!
    const glow = glowRef.current!
    const ctx = canvas.getContext('2d', { alpha: false })!
    const seqs = new Map<ClipId, FrameSequence>()
    let w = 0
    let h = 0
    let lastKey = ''
    let lastExact = false
    let dead = false
    // Sonda de luminosidad: si la parte de arriba del cuadro es clara (viñedo, cielo), el header pasa a tinta.
    const probe = document.createElement('canvas')
    probe.width = 16
    probe.height = 9
    const pctx = probe.getContext('2d', { willReadFrequently: true })!
    let lastProbe = 0
    let tone = 'dark'

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, env.isMobile ? 2 : 1.5)
      w = Math.round(window.innerWidth * dpr)
      h = Math.round(window.innerHeight * dpr)
      canvas.width = w
      canvas.height = h
      lastKey = ''
    }
    resize()
    window.addEventListener('resize', resize)

    // Giro de la botella (hero).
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
        const count = clipCount('T') || 120
        const df = (dx / window.innerWidth) * count * 1.6
        spin.pos -= df
        spin.vel = gsap.utils.interpolate(spin.vel, -df / (Math.max(8, now - spin.lastT) / 1000), 0.5)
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

    // Paralaje suave.
    const par = { x: 0, y: 0 }

    const tick = (_t: number, dtMs: number) => {
      if (!seqs.size) return
      const dt = Math.min(dtMs / 1000, 1 / 20)
      const s = SEG[stage.active]
      const p = stage.progress[s.id]
      const seq = seqs.get(s.clip)!
      const n = seq.count
      let idx: number
      let zoom = 1

      if (s.id === 'hero') {
        // Giro: inercia y una vuelta muy lenta en reposo; con el scroll vuelve al frente (frame 0 = inicio del clip A).
        if (!spin.dragging) {
          spin.pos += spin.vel * dt
          spin.vel *= Math.exp(-dt * 2.4)
          if (interactive && Math.abs(spin.vel) < 2) spin.pos += dt * 2.2 * (1 - smooth(Math.min(1, p * 3)))
        }
        const wrapped = ((spin.pos % n) + n) % n
        const target = wrapped > n / 2 ? n : 0
        const back = smooth(Math.min(1, p / 0.6))
        idx = Math.round(wrapped + (target - wrapped) * back) % n
        if (back >= 1) spin.pos = 0
      } else if (s.kind === 'clip') {
        idx = env.reducedMotion ? (p < 0.5 ? 0 : n - 1) : Math.round(p * (n - 1))
      } else {
        idx = n - 1
        if (!env.reducedMotion) zoom = 1 + Math.sin(Math.PI * p) * 0.028
      }

      seq.focus(idx)
      // Precarga del clip siguiente (sus primeros frames ya decodificados para el pase).
      const nextClip = SEGMENTS[s.index + 1]?.clip
      if (nextClip && nextClip !== s.clip) seqs.get(nextClip)!.focus(0)

      const focus = focusAt(s, p)
      const bmp = seq.nearest(idx)
      const key = `${s.clip}:${idx}:${w}x${h}:${focus.toFixed(3)}`
      const exact = seq.hasExact(idx)
      if (bmp && (key !== lastKey || (exact && !lastExact))) {
        const r = coverRect(bmp.width, bmp.height, w, h, focus)
        ctx.drawImage(bmp, r.x, r.y, r.w, r.h)
        lastKey = key
        lastExact = exact
        const now = performance.now()
        if (now - lastProbe > 180) {
          lastProbe = now
          pctx.drawImage(bmp, 0, 0, 16, 9)
          const d = pctx.getImageData(0, 0, 16, 2).data
          let lum = 0
          for (let i = 0; i < d.length; i += 4) lum += d[i] * 0.2126 + d[i + 1] * 0.7152 + d[i + 2] * 0.0722
          lum /= d.length / 4
          const next = lum > 150 ? 'light' : lum < 115 ? 'dark' : tone
          if (next !== tone) document.documentElement.dataset.tone = tone = next
        }
      }
      // Rectángulo en px CSS (para máscara y zonas), con el aspecto 16:9 del material.
      film.rect = coverRect(IMG_ASPECT, 1, window.innerWidth, window.innerHeight, focus)

      // Paralaje + zoom de pausa (transform CSS, sin redibujar).
      const k = 1 - Math.exp(-dt * 3)
      const on = interactive && stage.pointer.active ? 1 : 0
      par.x += (stage.pointer.x * on - par.x) * k
      par.y += (stage.pointer.y * on - par.y) * k
      const base = interactive ? 1.035 : 1
      film.scale = base * zoom
      film.tx = -par.x * 14
      film.ty = par.y * 9
      st.style.transform = `translate3d(${film.tx}px, ${film.ty}px, 0) scale(${film.scale})`
      // Luz que sigue al cursor (con el mismo suavizado que el paralaje).
      if (interactive) {
        glow.style.setProperty('--gx', `${((par.x + 1) / 2) * 100}%`)
        glow.style.setProperty('--gy', `${((1 - par.y) / 2) * 100}%`)
        glow.style.opacity = String(on ? 1 : 0)
      }

      // Sonido del vertido durante el clip B.
      if (s.id === 'B') {
        const flow = Math.max(0, Math.min(1, (p - 0.28) / 0.08)) * Math.max(0, Math.min(1, (0.8 - p) / 0.08))
        audio.setPour(flow, p)
      } else audio.setPour(0, 0)
    }

    loadManifest().then(() => {
      if (dead) return
      for (const id of CLIP_ORDER) seqs.set(id, new FrameSequence(id, clipCount(id)))
      // Lo imprescindible para arrancar: el giro y el primer clip.
      seqs.get('T')!.fetchAll()
      seqs.get('A')!.fetchAll()
      seqs.get('T')!.focus(0)
      const watch = () => {
        if (dead) return
        film.ready = Math.min(1, (seqs.get('T')!.loaded + seqs.get('A')!.loaded * 0.5) / 1.5)
        if (film.ready < 1) requestAnimationFrame(watch)
      }
      watch()
      // El resto, en orden de recorrido, cuando la página ya arrancó.
      onReady(() => {
        CLIP_ORDER.slice(2).forEach((id, i) => window.setTimeout(() => !dead && seqs.get(id)!.fetchAll(), 400 + i * 900))
      })
      gsap.ticker.add(tick)
    })
    loadBottleMask()

    return () => {
      dead = true
      gsap.ticker.remove(tick)
      window.removeEventListener('resize', resize)
      window.removeEventListener('pointerdown', onDown)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onUp)
      seqs.forEach((q) => q.release())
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
