import { Environment, Lightformer } from '@react-three/drei'

/**
 * Entorno de reflejos para vidrio y metal: tiras de luz verticales, como ventanas
 * angostas de una bodega. No ilumina el fondo (que sigue negro).
 */
export function Lighting() {
  return (
    <Environment resolution={256} frames={1} environmentIntensity={0.9}>
      <Lightformer form="rect" intensity={4} color="#f2d7ae" position={[-5, 0.5, 1.5]} rotation-y={Math.PI / 2} scale={[1.2, 7, 1]} />
      <Lightformer form="rect" intensity={1.6} color="#B89B6A" position={[5, 1, -1.5]} rotation-y={-Math.PI / 2} scale={[0.5, 6, 1]} />
      <Lightformer form="rect" intensity={0.8} color="#EDE6DA" position={[0, 5, 0]} rotation-x={Math.PI / 2} scale={[4, 1, 1]} />
    </Environment>
  )
}
