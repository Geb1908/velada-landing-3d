import { useTexture } from '@react-three/drei'
import { useFrame, useThree } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import { Color, SRGBColorSpace, ShaderMaterial, type Mesh } from 'three'

const vert = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`

// object-fit: cover, igual que el lienzo 2D de frames: así el pase video→3D coincide.
const frag = /* glsl */ `
uniform sampler2D uTex;
uniform float uImgAspect;
uniform float uViewAspect;
uniform float uScale;
uniform float uMix;
uniform float uOpacity;
uniform vec3 uBg;
varying vec2 vUv;
void main() {
  vec2 uv = vUv - 0.5;
  float r = uViewAspect / uImgAspect;
  if (r > 1.0) uv.y /= r; else uv.x *= r;
  uv = uv / uScale + 0.5;
  vec3 col = texture2D(uTex, uv).rgb;
  gl_FragColor = vec4(mix(uBg, col, uMix), uOpacity);
  #include <colorspace_fragment>
}
`

export interface BackdropState {
  /** 0 = color de fondo, 1 = imagen a pleno. */
  mix: number
  opacity: number
  scale: number
}

/**
 * Imagen a pantalla completa dentro del lienzo WebGL, sin tone mapping, recortada en cover.
 * - layer 'under': fondo detrás de los modelos.
 * - layer 'over': velo encima de todo; con opacidad 1 es idéntico al último frame del video.
 */
export function Backdrop({
  url,
  layer,
  state,
}: {
  url: string
  layer: 'under' | 'over'
  state: () => BackdropState | null
}) {
  const tex = useTexture(url)
  tex.colorSpace = SRGBColorSpace
  const mesh = useRef<Mesh>(null)
  const size = useThree((s) => s.size)

  const material = useMemo(
    () =>
      new ShaderMaterial({
        vertexShader: vert,
        fragmentShader: frag,
        uniforms: {
          uTex: { value: tex },
          uImgAspect: { value: 16 / 9 },
          uViewAspect: { value: 1 },
          uScale: { value: 1 },
          uMix: { value: 1 },
          uOpacity: { value: 1 },
          uBg: { value: new Color('#0E0B0A') },
        },
        depthTest: false,
        depthWrite: false,
        transparent: layer === 'over',
        toneMapped: false,
      }),
    [tex, layer],
  )

  useFrame(() => {
    const m = mesh.current
    if (!m) return
    const s = state()
    m.visible = !!s && s.opacity > 0.001
    if (!s) return
    const img = tex.image as { width: number; height: number }
    material.uniforms.uImgAspect.value = img.width / img.height
    material.uniforms.uViewAspect.value = size.width / size.height
    material.uniforms.uMix.value = s.mix
    material.uniforms.uOpacity.value = s.opacity
    material.uniforms.uScale.value = s.scale
  })

  return (
    <mesh ref={mesh} material={material} frustumCulled={false} renderOrder={layer === 'over' ? 1000 : -1000}>
      <planeGeometry args={[2, 2]} />
    </mesh>
  )
}
