import { KEYFRAMES } from '../scroll/keyframes'
import { setActive, stage } from '../scroll/store'

declare global {
  interface Window {
    __veladaReady?: boolean
  }
}

/** Congela el estado del recorrido en un fotograma clave y oculta todo el HTML. */
export function applyKeyframe(id: string) {
  const kf = KEYFRAMES[id]
  if (!kf) throw new Error(`Fotograma desconocido: ${id}`)
  Object.assign(stage.progress, kf.progress)
  setActive(kf.active)
  document.documentElement.classList.add('kf-mode')
  return () => document.documentElement.classList.remove('kf-mode')
}
