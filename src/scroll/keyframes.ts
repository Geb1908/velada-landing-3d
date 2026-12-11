import type { SegmentId } from './segments'

/** Imágenes de KIE que hacen de último frame de A y B (y de velo inicial de su escena 3D). */
export const KEYFRAME_IMAGES = {
  vineyard: '/keyframes/kie-vineyard-dawn.jpg',
  harvest: '/keyframes/kie-harvest-hopper.jpg',
}

/**
 * Estados fijos para renderizar los fotogramas clave con ?keyframe=ID
 * (misma cámara, misma luz y mismo motor que el sitio).
 */
export const KEYFRAMES: Record<string, { active: SegmentId; progress: Partial<Record<SegmentId, number>> }> = {
  A0: { active: 'pour', progress: { hero: 1, pour: 1 } },
  A1: { active: 'vineyard', progress: { hero: 1, pour: 1, transA: 1, vineyard: 0 } },
  B0: { active: 'vineyard', progress: { hero: 1, pour: 1, transA: 1, vineyard: 1 } },
  B1: { active: 'barrel', progress: { hero: 1, pour: 1, transA: 1, vineyard: 1, transB: 1, barrel: 0 } },
  C0: { active: 'barrel', progress: { hero: 1, pour: 1, transA: 1, vineyard: 1, transB: 1, barrel: 1 } },
  C1: { active: 'lineup', progress: { hero: 1, pour: 1, transA: 1, vineyard: 1, transB: 1, barrel: 1, transC: 1, lineup: 0 } },
}
