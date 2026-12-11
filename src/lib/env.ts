const params = new URLSearchParams(window.location.search)

const mq = (q: string) => window.matchMedia(q).matches

export const env = {
  /** Pantalla chica o puntero táctil: menos partículas, frames de 720 px, sin hover. */
  isMobile: mq('(max-width: 767px)') || mq('(pointer: coarse)'),
  reducedMotion: mq('(prefers-reduced-motion: reduce)'),
  demo: params.get('demo') === '1',
  debug: params.get('debug') === '1',
  /** ?keyframe=A0…C1: estado fijo para renderizar fotogramas clave. */
  keyframe: params.get('keyframe'),
}
