import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import { MathUtils, Vector3, type PointLight } from 'three'
import { env } from '../lib/env'
import { stage } from '../scroll/store'

/** Posición de la luz del cursor en el mundo (la usan los shaders de líquido). */
export const cursorLight = { pos: new Vector3(0, 0, 3), on: 0 }

const dir = new Vector3()
const target = new Vector3()

/** Una luz cálida que sigue al puntero: los objetos responden con reflejos al mover el mouse. */
export function CursorLight() {
  const ref = useRef<PointLight>(null)
  useFrame(({ camera }, dt) => {
    const l = ref.current
    if (!l) return
    dir.set(stage.pointer.x, stage.pointer.y, 0.5).unproject(camera).sub(camera.position).normalize()
    target.copy(camera.position).addScaledVector(dir, Math.min(3.4, camera.position.length() * 0.45))
    const k = 1 - Math.exp(-dt * 7)
    l.position.lerp(target, k)
    const on = stage.pointer.active && !env.isMobile && !env.reducedMotion ? 1 : 0
    cursorLight.on = MathUtils.damp(cursorLight.on, on, 3, dt)
    l.intensity = cursorLight.on * 22
    cursorLight.pos.copy(l.position)
  })
  return <pointLight ref={ref} color="#ffd8a6" decay={2} distance={0} intensity={0} />
}
