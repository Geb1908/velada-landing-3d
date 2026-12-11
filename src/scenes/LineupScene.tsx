import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import { MathUtils, type Group } from 'three'
import { Bottle } from '../models/Bottle'
import { Glass } from '../models/Glass'
import { LABELS, useLabels } from '../models/labels'
import { stage } from '../scroll/store'
import { SceneGroup, easeInOut, isVisible, useSceneCamera } from './common'

export const GAP = 2.4
const FIRST = 0.6
const LAST = FIRST + GAP * (LABELS.length - 1)
const OPEN = 0.18 // tramo en que la cámara se abre desde la copa
const GLASS_POS = [-1, -1.4, 0.7] as const

/** Escena 6: la copa servida (cierre del video C) y las tres botellas en carrusel. */
export function LineupScene() {
  const track = useRef<Group>(null)
  const labels = useLabels()

  // p = 0: primer plano de la copa servida (= último frame del video C); después se abre el plano.
  useSceneCamera('lineup', (cam, p) => {
    const e = easeInOut(MathUtils.clamp(p / OPEN, 0, 1))
    cam.position.set(MathUtils.lerp(GLASS_POS[0], 0, e), MathUtils.lerp(-0.5, 0.15, e), MathUtils.lerp(3.7, 6.5, e))
    cam.lookAt(MathUtils.lerp(GLASS_POS[0] + 0.15, 0, e), MathUtils.lerp(-0.6, -0.05, e), 0)
  })

  useFrame((_, dt) => {
    if (!track.current || !isVisible('lineup')) return
    const q = MathUtils.clamp((stage.progress.lineup - OPEN) / (1 - OPEN), 0, 1)
    const target = -MathUtils.lerp(0, LAST, q)
    track.current.position.x = MathUtils.damp(track.current.position.x, target, 8, dt)
  })

  return (
    <SceneGroup id="lineup">
      <ambientLight intensity={0.04} />
      <spotLight position={[-5, 1.5, 4]} angle={0.55} penumbra={0.9} intensity={180} color="#f2d7ae" />
      <spotLight position={[4, 3, -3]} angle={0.5} penumbra={1} intensity={80} color="#B89B6A" />
      <group ref={track}>
        <group position={GLASS_POS}>
          <Glass />
        </group>
        {LABELS.map((l, i) => (
          <group key={l.id} position={[FIRST + i * GAP, 0, 0]}>
            <Bottle label={labels?.[l.id]} />
          </group>
        ))}
      </group>
    </SceneGroup>
  )
}
