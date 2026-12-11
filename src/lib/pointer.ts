import { stage } from '../scroll/store'

export function trackPointer() {
  const onMove = (e: PointerEvent) => {
    stage.pointer.x = (e.clientX / window.innerWidth) * 2 - 1
    stage.pointer.y = -((e.clientY / window.innerHeight) * 2 - 1)
    stage.pointer.active = true
  }
  const onLeave = () => {
    stage.pointer.active = false
  }
  window.addEventListener('pointermove', onMove, { passive: true })
  document.addEventListener('pointerleave', onLeave)
  return () => {
    window.removeEventListener('pointermove', onMove)
    document.removeEventListener('pointerleave', onLeave)
  }
}
