import gsap from 'gsap'
import { useEffect, useRef } from 'react'
import { audio } from '../lib/audio'
import { setCursorLabel } from '../lib/cursor'
import { env } from '../lib/env'
import type { GrapeField } from '../grapes/field'

/**
 * Fondo de uvas del cierre: un chorro de uvas que cae lento detrás de todo el contenido
 * (queda fijo mientras se recorre la sección), con una capa traslúcida encima.
 * El cursor (o el dedo) las empuja y las ilumina; un clic en un lugar libre suma un racimo.
 * three.js se baja recién cuando la sección está por aparecer.
 */
export function GrapesBackdrop() {
  const wrap = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const el = wrap.current!.parentElement!
    const cv = canvas.current!
    let field: GrapeField | null = null
    let dead = false
    let visible = false
    let loading = false

    const load = () => {
      if (loading) return
      loading = true
      import('../grapes/field').then(({ GrapeField }) => {
        if (dead) return
        try {
          field = new GrapeField({
            canvas: cv,
            count: env.isMobile ? 90 : 180,
            mobile: env.isMobile,
            reducedMotion: env.reducedMotion,
            onTap: (s, pan) => audio.tap(s, pan),
          })
          field.resize(cv.clientWidth, cv.clientHeight)
          if (visible) field.start()
        } catch (e) {
          console.warn('[uvas] sin WebGL', e)
        }
      })
    }

    // Cargar con anticipación; animar solo mientras la sección está en pantalla.
    const near = new IntersectionObserver((es) => es.some((e) => e.isIntersecting) && load(), { rootMargin: '150% 0px' })
    const seen = new IntersectionObserver((es) => {
      visible = es.some((e) => e.isIntersecting)
      if (visible) field?.start()
    })
    near.observe(el)
    seen.observe(el)

    const tick = (_t: number, dtMs: number) => {
      if (!field || !visible) return
      field.frame(dtMs / 1000)
    }
    gsap.ticker.add(tick)

    const ro = new ResizeObserver(() => field?.resize(cv.clientWidth, cv.clientHeight))
    ro.observe(cv)

    const local = (x: number, y: number) => {
      const b = cv.getBoundingClientRect()
      return { x: x - b.left, y: y - b.top, inside: x >= b.left && x <= b.right && y >= b.top && y <= b.bottom }
    }
    const onMove = (e: PointerEvent) => {
      if (!field || !visible) return
      const l = local(e.clientX, e.clientY)
      if (l.inside) field.pointer(l.x, l.y)
      else field.pointer(null, null)
    }
    const onTouch = (e: TouchEvent) => {
      if (!field || !visible || !e.touches[0]) return
      const l = local(e.touches[0].clientX, e.touches[0].clientY)
      field.pointer(l.inside ? l.x : null, l.inside ? l.y : null)
    }
    const onTouchEnd = () => field?.pointer(null, null)
    const onClick = (e: MouseEvent) => {
      if (!field || (e.target as Element).closest('a,button,input,select,textarea,label')) return
      const l = local(e.clientX, e.clientY)
      if (l.inside) field.drop(l.x)
    }
    const onLeave = () => {
      setCursorLabel('')
      field?.pointer(null, null)
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    el.addEventListener('touchmove', onTouch, { passive: true })
    el.addEventListener('touchstart', onTouch, { passive: true })
    el.addEventListener('touchend', onTouchEnd)
    el.addEventListener('click', onClick)
    el.addEventListener('pointerleave', onLeave)

    return () => {
      dead = true
      near.disconnect()
      seen.disconnect()
      ro.disconnect()
      gsap.ticker.remove(tick)
      window.removeEventListener('pointermove', onMove)
      el.removeEventListener('touchmove', onTouch)
      el.removeEventListener('touchstart', onTouch)
      el.removeEventListener('touchend', onTouchEnd)
      el.removeEventListener('click', onClick)
      el.removeEventListener('pointerleave', onLeave)
      field?.dispose()
    }
  }, [])

  return (
    <div ref={wrap} className="pointer-events-none absolute inset-0" aria-hidden="true">
      <div className="sticky top-0 h-[100svh] overflow-hidden">
        <canvas ref={canvas} className="absolute inset-0 h-full w-full" />
        {/* Capa traslúcida: oscurece donde va el texto y hacia los bordes; las uvas quedan detrás. */}
        <div className="grapes-veil absolute inset-0" />
      </div>
    </div>
  )
}
