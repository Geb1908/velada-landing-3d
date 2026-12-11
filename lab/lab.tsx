import { Canvas } from '@react-three/fiber'
import { Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import { Glass, useGlassGeometry } from '../src/models/Glass'
import { Lighting } from '../src/stage/Lighting'

function Profile() {
  const g = useGlassGeometry(1.6)
  return (
    <group position={[1.2, 0, 0]}>
      <mesh geometry={g.glass}>
        <meshStandardMaterial color="#ddd" wireframe />
      </mesh>
      <mesh geometry={g.wine}>
        <meshStandardMaterial color="red" />
      </mesh>
    </group>
  )
}

createRoot(document.getElementById('root')!).render(
  <Canvas camera={{ position: [0, 0.8, 4.5], fov: 35 }}>
    <color attach="background" args={['#2a2420']} />
    <Suspense fallback={null}>
      <Lighting />
      <spotLight position={[-5, 1.5, 4]} angle={0.55} penumbra={0.9} intensity={180} color="#f2d7ae" />
      <group position={[-1.2, 0, 0]}>
        <Glass />
      </group>
      <Profile />
    </Suspense>
  </Canvas>,
)
