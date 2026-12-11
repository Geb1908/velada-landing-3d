import { useFrame, useThree } from '@react-three/fiber'
import { useRef, type ReactNode } from 'react'
import type { Group, PerspectiveCamera } from 'three'
import type { SegmentId } from '../scroll/segments'
import { stage, visible3D } from '../scroll/store'

/** Grupo que solo se ve (y solo ilumina) cuando su escena es la visible. */
export function SceneGroup({ id, children }: { id: SegmentId | SegmentId[]; children: ReactNode }) {
  const ref = useRef<Group>(null)
  const ids = Array.isArray(id) ? id : [id]
  useFrame(() => {
    if (ref.current) ref.current.visible = ids.includes(visible3D())
  })
  return <group ref={ref}>{children}</group>
}

/** La escena visible maneja la cámara según su progreso (0..1). */
export function useSceneCamera(id: SegmentId | SegmentId[], apply: (cam: PerspectiveCamera, p: number) => void) {
  const camera = useThree((s) => s.camera) as PerspectiveCamera
  const ids = Array.isArray(id) ? id : [id]
  useFrame(() => {
    if (!ids.includes(visible3D())) return
    apply(camera, stage.progress[ids[0]])
  }, -1)
}

export const isVisible = (...ids: SegmentId[]) => ids.includes(visible3D())

export const easeInOut = (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2)

export const clamp01 = (t: number) => Math.min(1, Math.max(0, t))
/** Progreso local de un tramo [a, b] dentro de un segmento. */
export const span = (p: number, a: number, b: number) => clamp01((p - a) / (b - a))
export const easeOut = (t: number) => 1 - Math.pow(1 - t, 3)
