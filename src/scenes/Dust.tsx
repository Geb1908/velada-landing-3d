import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import { AdditiveBlending, BufferAttribute, BufferGeometry, CanvasTexture, type Points } from 'three'

function makeSprite() {
  const c = document.createElement('canvas')
  c.width = c.height = 64
  const g = c.getContext('2d')!
  const grd = g.createRadialGradient(32, 32, 0, 32, 32, 32)
  grd.addColorStop(0, 'rgba(255,255,255,1)')
  grd.addColorStop(0.4, 'rgba(255,255,255,0.35)')
  grd.addColorStop(1, 'rgba(255,255,255,0)')
  g.fillStyle = grd
  g.fillRect(0, 0, 64, 64)
  return new CanvasTexture(c)
}

const BOX = { x: 7, y: 5, z: 5 }

/** Polvo suspendido en el haz de luz. */
export function Dust({ count }: { count: number }) {
  const ref = useRef<Points>(null)
  const { geometry, seeds, sprite } = useMemo(() => {
    const pos = new Float32Array(count * 3)
    const seeds = new Float32Array(count * 2)
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * BOX.x
      pos[i * 3 + 1] = (Math.random() - 0.5) * BOX.y
      pos[i * 3 + 2] = (Math.random() - 0.5) * BOX.z
      seeds[i * 2] = Math.random() * Math.PI * 2
      seeds[i * 2 + 1] = 0.02 + Math.random() * 0.05
    }
    const geometry = new BufferGeometry()
    geometry.setAttribute('position', new BufferAttribute(pos, 3))
    return { geometry, seeds, sprite: makeSprite() }
  }, [count])

  useFrame((state, dt) => {
    const p = ref.current
    if (!p?.parent?.visible) return
    const arr = geometry.attributes.position.array as Float32Array
    const t = state.clock.elapsedTime
    const d = Math.min(dt, 0.05)
    for (let i = 0; i < count; i++) {
      const s = seeds[i * 2]
      arr[i * 3] += Math.sin(t * 0.2 + s) * 0.002
      arr[i * 3 + 1] += seeds[i * 2 + 1] * d
      if (arr[i * 3 + 1] > BOX.y / 2) arr[i * 3 + 1] = -BOX.y / 2
    }
    geometry.attributes.position.needsUpdate = true
  })

  return (
    <points ref={ref} geometry={geometry} frustumCulled={false}>
      <pointsMaterial
        map={sprite}
        size={0.045}
        sizeAttenuation
        color="#d9c39a"
        transparent
        opacity={0.55}
        depthWrite={false}
        blending={AdditiveBlending}
      />
    </points>
  )
}
