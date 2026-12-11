import { useFrame, useThree } from '@react-three/fiber'
import { MathUtils, type PerspectiveCamera } from 'three'

export const BASE_FOV = 35
export const VIDEO_ASPECT = 16 / 9

/**
 * Los videos son 16:9 y se dibujan en cover. Con pantallas más anchas que 16:9 el cover
 * recorta arriba y abajo, así que el 3D tiene que cerrar el FOV vertical para que el
 * encuadre horizontal sea el mismo que el del video.
 */
export function CameraFit() {
  const camera = useThree((s) => s.camera) as PerspectiveCamera
  const size = useThree((s) => s.size)
  useFrame(() => {
    const aspect = size.width / size.height
    let fov = BASE_FOV
    if (aspect > VIDEO_ASPECT) {
      const t = Math.tan(MathUtils.degToRad(BASE_FOV / 2)) * (VIDEO_ASPECT / aspect)
      fov = MathUtils.radToDeg(2 * Math.atan(t))
    }
    if (Math.abs(camera.fov - fov) > 1e-3) {
      camera.fov = fov
      camera.updateProjectionMatrix()
    }
  }, -2)
  return null
}
