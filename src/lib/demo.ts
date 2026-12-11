import gsap from 'gsap'
import type Lenis from 'lenis'

/** ?demo=1: scroll automático de arriba abajo, velocidad constante, 60 s. */
export function startDemo(lenis: Lenis | null, duration = 60) {
  const max = () => document.documentElement.scrollHeight - window.innerHeight
  const proxy = { y: 0 }
  window.scrollTo(0, 0)
  lenis?.scrollTo(0, { immediate: true })
  document.documentElement.classList.add('is-demo')

  const tween = gsap.to(proxy, {
    y: () => max(),
    duration,
    ease: 'none',
    delay: 1.2,
    onUpdate() {
      if (lenis) lenis.scrollTo(proxy.y, { immediate: true, force: true })
      else window.scrollTo(0, proxy.y)
    },
  })
  return () => tween.kill()
}
