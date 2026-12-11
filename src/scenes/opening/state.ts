import { MathUtils } from 'three'
import { BOTTLE_HEIGHT } from '../../models/Bottle'
import { easeInOut, easeOut, span } from '../common'

const lerp = MathUtils.lerp
type V3 = [number, number, number]
const mix3 = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]

export const GLASS_H = 1.9
export const GLASS_POS: V3 = [-0.55, -1.55, 0.4]
/** Donde queda el pico de la botella mientras sirve (cerca del borde de la copa). */
export const MOUTH: V3 = [-0.3, 0.86, 0.4]
export const MOUTH_LOCAL = BOTTLE_HEIGHT / 2
export const FILL_MAX = 0.4

/** Estado compartido del vertido (lo leen el audio y la UI). */
export const pour = { flow: 0, fill: 0 }

const HERO_END: V3 = [0.95, 0.85, 0]
const EXIT: V3 = [3.6, 3.8, 0.4]

/** Pico de la botella respecto de su centro para una inclinación rz. */
const mouthOffset = (rz: number): V3 => [-MOUTH_LOCAL * Math.sin(rz), MOUTH_LOCAL * Math.cos(rz), 0]

/**
 * Toda la coreografía de la apertura en función del scroll.
 * h = progreso del hero (0–1), p = progreso del vertido (0–1).
 */
export function openingState(h: number, p: number, narrow = 0) {
  // — Botella —
  const eh = easeInOut(span(h, 0.08, 1))
  let rz = lerp(0, -0.16, eh)
  let pos: V3 = mix3([0, 0, 0], HERO_END, eh)
  // Scroll del hero: media vuelta lenta para mostrar el cuerpo; vuelve a mostrar la etiqueta.
  const spinY = Math.sin(h * Math.PI) * 0.7

  const eTilt = easeInOut(span(p, 0, 0.22))
  if (p > 0) {
    const pourRz = p < 0.22 ? lerp(-0.16, 2.02, eTilt) : lerp(2.02, 2.26, span(p, 0.22, 0.72))
    const off = mouthOffset(pourRz)
    const anchored: V3 = [MOUTH[0] - off[0], MOUTH[1] - off[1], MOUTH[2]]
    pos = mix3(HERO_END, anchored, eTilt)
    rz = pourRz
    const eExit = easeInOut(span(p, 0.74, 0.9))
    if (eExit > 0) {
      rz = lerp(rz, 0.7, eExit)
      pos = mix3(pos, EXIT, eExit)
    }
  }

  // — Copa —
  const eg = easeOut(span(h, 0.32, 1))
  const glass: V3 = [GLASS_POS[0], lerp(glassStartY(narrow), GLASS_POS[1], eg), GLASS_POS[2]]
  const glassRy = lerp(-0.9, 0, eg)

  // — Vino —
  const fill = FILL_MAX * easeOut(span(p, 0.245, 0.74)) * 0.92 + FILL_MAX * 0.08 * span(p, 0.24, 0.3)
  const head = span(p, 0.2, 0.245)
  const tail = span(p, 0.715, 0.75)
  const flow = span(p, 0.21, 0.25) * (1 - span(p, 0.7, 0.74))

  return { bottle: { pos, rz, spinY }, glass: { pos: glass, ry: glassRy }, fill, head, tail, flow }
}

/**
 * Cámara de la apertura. levelY = altura del vino en mundo (para la zambullida final).
 * narrow = cuánto más angosta que 16:9 es la pantalla (0 en escritorio, ~1.6 en un teléfono):
 * aleja la cámara en el hero y la baja para que los objetos queden arriba del texto.
 */
export function openingCamera(h: number, p: number, levelY: number, narrow = 0) {
  const eh = easeInOut(h)
  const kHero = 1 + narrow * 0.35
  const kPour = 1 + narrow * 0.12
  const shiftHero = -narrow * 0.55
  const shiftPour = -narrow * 0.75
  let pos = mix3([0, 0.05 + shiftHero, 7.4 * kHero], [-0.15, 0.15 + shiftHero, 6.4 * kHero], eh)
  let target = mix3([0, shiftHero, 0], [-0.15, 0.15 + shiftHero, 0], eh)
  if (p > 0) {
    const ec = easeInOut(span(p, 0, 0.8))
    pos = mix3(pos, [-0.3, 0.35 + shiftPour, 6.1 * kPour], ec)
    target = mix3(target, [-0.25, 0.1 + shiftPour, 0.2], ec)
    // Zambullida: la cámara sube en arco y cae sobre la superficie del vino (primer frame del video A).
    const ed = easeInOut(span(p, 0.8, 1))
    if (ed > 0) {
      const end: V3 = [GLASS_POS[0], levelY + 1.05, GLASS_POS[2] + 0.16]
      pos = mix3(pos, end, ed)
      pos[1] += Math.sin(Math.PI * ed) * 0.7
      target = mix3(target, [GLASS_POS[0], levelY, GLASS_POS[2]], Math.min(1, ed * 1.25))
    }
  }
  return { pos, target }
}

/** Arranque vertical de la copa (más abajo si la cámara está más lejos). */
export const glassStartY = (narrow: number) => -4.6 - narrow * 2.2
