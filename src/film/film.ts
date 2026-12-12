/** Estado compartido de la película (lo escriben <Film/> y lo leen máscaras, zonas y loader). */
export const film = {
  /** Rectángulo donde se dibuja la imagen, en px CSS de la pantalla (antes de la transformación de paralaje). */
  rect: { x: 0, y: 0, w: 1, h: 1 },
  /** Transformación de paralaje aplicada al escenario (px y escala). */
  tx: 0,
  ty: 0,
  scale: 1,
  /** 0–1: cuánto de lo imprescindible para arrancar ya cargó. */
  ready: 0,
}

/** Pasa coordenadas de imagen (0–1) a px de pantalla, con el paralaje incluido. */
export function imageToScreen(u: number, v: number) {
  const r = film.rect
  const cx = window.innerWidth / 2
  const cy = window.innerHeight / 2
  const x = r.x + u * r.w
  const y = r.y + v * r.h
  return { x: cx + (x - cx) * film.scale + film.tx, y: cy + (y - cy) * film.scale + film.ty }
}

/** Inversa de imageToScreen. */
export function screenToImage(x: number, y: number) {
  const r = film.rect
  const cx = window.innerWidth / 2
  const cy = window.innerHeight / 2
  const lx = cx + (x - film.tx - cx) / film.scale
  const ly = cy + (y - film.ty - cy) / film.scale
  return { u: (lx - r.x) / r.w, v: (ly - r.y) / r.h }
}
