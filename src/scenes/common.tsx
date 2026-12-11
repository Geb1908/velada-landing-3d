import { useFrame, useThree } from '@react-three/fiber'
import { useRef, type ReactNode } from 'react'
import type { Group, PerspectiveCamera } from 'three'
import type { SegmentId } from '../scroll/segments'
import { stage, visible3D } from '../scroll/store'

/** Grupo que solo se ve (y solo ilumina) cuando su escena es la visible. */
export function SceneGroup({ id, children }: { id: SegmentId; children: ReactNode }) {
  const ref = useRef<Group>(null)
  useFrame(() => {
    if (ref.current) ref.current.visible = visible3D() === id
  })
  return <group ref={ref}>{children}</group>
}

/** La escena visible maneja la cámara según su progreso (0..1). */
export function useSceneCamera(id: SegmentId, apply: (cam: PerspectiveCamera, p: number) => void) {
  const camera = useThree((s) => s.camera) as PerspectiveCamera
  useFrame(() => {
    if (visible3D() !== id) return
    apply(camera, stage.progress[id])
  }, -1)
}

export const isVisible = (id: SegmentId) => visible3D() === id

export const easeInOut = (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2)
