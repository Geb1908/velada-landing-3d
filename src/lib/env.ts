const params = new URLSearchParams(window.location.search)

const mq = (q: string) => window.matchMedia(q).matches

export const env = {
  /** Pantalla chica o puntero táctil: frames de 720 px, sin hover. */
  isMobile: mq('(max-width: 767px)') || mq('(pointer: coarse)'),
  reducedMotion: mq('(prefers-reduced-motion: reduce)'),
  demo: params.get('demo') === '1',
  debug: params.get('debug') === '1',
  /** ?capture=1: grabación del video (scripts/capture): sin paradas de lectura, todo precargado y el loader espera la señal. */
  capture: params.get('capture') === '1',
}
