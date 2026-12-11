import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import type { Group } from 'three'
import { stage } from '../scroll/store'
import { SceneGroup, isVisible, useSceneCamera } from './common'

/** Escena 2: racimo (placeholder: cubos en cono). */
export function VineyardScene() {
  const bunch = useRef<Group>(null)
  const cubes = useMemo(() => {
    const out: [number, number, number][] = []
    for (let k = 0; k < 8; k++) {
      const r = 0.62 * (1 - k / 9)
      const n = Math.max(1, Math.round(9 * (r / 0.62)))
      for (let j = 0; j < n; j++) {
        const a = (j / n) * Math.PI * 2 + k * 0.6
        out.push([Math.cos(a) * r, 0.9 - k * 0.27, Math.sin(a) * r])
      }
    }
    return out
  }, [])

  useSceneCamera('vineyard', (cam) => {
    cam.position.set(0, 0.2, 5)
    cam.lookAt(0, 0, 0)
  })

  useFrame(() => {
    if (!bunch.current || !isVisible('vineyard')) return
    bunch.current.rotation.y = -0.4 + stage.progress.vineyard * 0.8
  })

  return (
    <SceneGroup id="vineyard">
      <ambientLight intensity={0.05} />
      <directionalLight position={[3, 2, 2]} intensity={2.2} color="#f5c98a" />
      <spotLight position={[-4, -1, -3]} angle={0.5} penumbra={1} intensity={50} color="#B89B6A" />
      <group ref={bunch} position={[1.1, 0, 0]}>
        {cubes.map((p, i) => (
          <mesh key={i} position={p} rotation={[i, i * 0.5, 0]}>
            <boxGeometry args={[0.24, 0.24, 0.24]} />
            <meshStandardMaterial color="#2a0b1d" roughness={0.35} />
          </mesh>
        ))}
      </group>
    </SceneGroup>
  )
}
