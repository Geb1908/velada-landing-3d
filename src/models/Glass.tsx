import { useGLTF } from '@react-three/drei'
import { useMemo } from 'react'
import { DoubleSide, LatheGeometry, MathUtils, MeshPhysicalMaterial, Vector2 } from 'three'
import { normalizeModel, radialProfile } from './normalize'

export const GLASS_URL = '/models/glass.glb'

/**
 * Copa: se toma la silueta del modelo de Tripo (radio por altura), se suaviza
 * y se arma por revolución con pared interior. Queda simétrica y sirve para
 * vidrio con transmisión, cosa que la malla original (abollada) no permitía.
 */
export function useGlassGeometry(height = 1.6, fill = 0.32) {
  const { scene } = useGLTF(GLASS_URL)
  return useMemo(() => {
    const { object } = normalizeModel(scene, height, 'bottom')
    const prof = radialProfile(object, 120)
    const N = 120
    const H = prof.maxY - prof.minY
    const ys = Array.from({ length: N }, (_, i) => prof.minY + ((i + 0.5) / N) * H)
    let rs = ys.map((y) => prof.at(y))
    // Suavizado (media móvil) para borrar abolladuras.
    for (let pass = 0; pass < 3; pass++) {
      rs = rs.map((_, i) => {
        let s = 0
        let n = 0
        for (let k = -2; k <= 2; k++) {
          const j = i + k
          if (j >= 0 && j < N) {
            s += rs[j]
            n++
          }
        }
        return s / n
      })
    }
    // Tallo = radio mínimo en la franja media; el cáliz arranca donde el radio se abre.
    const mid = rs.slice(Math.floor(N * 0.15), Math.floor(N * 0.5))
    const stemR = Math.max(0.008, Math.min(...mid))
    let bowl = Math.floor(N * 0.5)
    while (bowl > Math.floor(N * 0.2) && rs[bowl - 1] > stemR * 1.6) bowl--
    // Pie: los primeros bins anchos.
    const footTop = Math.max(2, rs.findIndex((r, i) => i > 1 && r < stemR * 2.2))

    const wall = 0.006 * height
    const outer: Vector2[] = [new Vector2(0, 0)]
    for (let i = 0; i < N; i++) {
      let r = rs[i]
      if (i > footTop && i < bowl) r = stemR // tallo recto y limpio
      outer.push(new Vector2(r, ys[i] - prof.minY))
    }
    const top = H
    const rimR = rs[N - 1]
    outer.push(new Vector2(rimR, top), new Vector2(rimR - wall, top))
    const inner: Vector2[] = []
    for (let i = N - 1; i > bowl + 2; i--) inner.push(new Vector2(Math.max(0.001, rs[i] - wall), ys[i] - prof.minY))
    const bottomY = ys[bowl + 2] - prof.minY + wall * 2
    inner.push(new Vector2(0, bottomY))
    const glass = new LatheGeometry([...outer, ...inner], 96)

    // Vino: sólido de revolución desde el fondo interior hasta el nivel de llenado.
    const fillY = bottomY + (top - bottomY) * fill
    const wine: Vector2[] = [new Vector2(0, bottomY + 0.001)]
    for (let i = bowl + 3; i < N && ys[i] - prof.minY < fillY; i++) {
      wine.push(new Vector2(Math.max(0.001, rs[i] - wall * 1.6), ys[i] - prof.minY))
    }
    const last = wine[wine.length - 1]
    wine.push(new Vector2(last.x, fillY), new Vector2(0, fillY))
    const wineGeo = new LatheGeometry(wine, 96)

    // Interior completo del cáliz (para el líquido recortado por shader).
    const innerUp: Vector2[] = [new Vector2(0, bottomY + 0.001)]
    for (let i = bowl + 3; i < N - 1; i++) innerUp.push(new Vector2(Math.max(0.001, rs[i] - wall * 1.6), ys[i] - prof.minY))
    const lastIn = innerUp[innerUp.length - 1]
    innerUp.push(new Vector2(0, lastIn.y))
    const bowlGeo = new LatheGeometry(innerUp, 128)
    /** Radio interior a una altura local. */
    const radiusAt = (y: number) => {
      for (let i = 1; i < innerUp.length - 1; i++) {
        if (innerUp[i].y >= y) {
          const a = innerUp[i - 1]
          const b = innerUp[i]
          return MathUtils.lerp(a.x, b.x, (y - a.y) / Math.max(1e-6, b.y - a.y))
        }
      }
      return lastIn.x
    }

    return { glass, wine: wineGeo, bowl: bowlGeo, rimR, height: top, fillY, bottomY, innerTop: lastIn.y, radiusAt }
  }, [scene, height, fill])
}

/**
 * Vidrio sin transmisión (el lienzo es transparente y la transmisión de three se rompe
 * sobre fondo transparente): casi invisible de frente, con alfa que crece con el reflejo
 * y en los bordes por Fresnel. Deja ver lo que hay detrás, incluso el HTML.
 */
function makeGlassMaterial() {
  const m = new MeshPhysicalMaterial({
    color: '#050505', // el vidrio casi no tiene difuso: solo reflejos
    metalness: 0,
    roughness: 0.04,
    transparent: true,
    opacity: 0.03,
    envMapIntensity: 2.4,
    specularIntensity: 1,
    clearcoat: 1,
    clearcoatRoughness: 0.03,
    side: DoubleSide,
    depthWrite: false,
  })
  m.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
      float glassFres = pow(1.0 - abs(dot(normalize(normal), normalize(vViewPosition))), 2.5);
      float glassLum = dot(outgoingLight, vec3(0.299, 0.587, 0.114));
      diffuseColor.a = clamp(diffuseColor.a + glassFres * 0.32 + glassLum * 0.85, 0.0, 0.95);
      #include <opaque_fragment>
      `,
    )
  }
  return m
}

export function GlassMaterial() {
  const m = useMemo(makeGlassMaterial, [])
  return <primitive object={m} attach="material" />
}

export function Glass({ height = 1.6, fill = 0.32, withWine = true }: { height?: number; fill?: number; withWine?: boolean }) {
  const g = useGlassGeometry(height, fill)
  return (
    <group>
      <mesh geometry={g.glass} renderOrder={2}>
        <GlassMaterial />
      </mesh>
      {withWine && (
        <mesh geometry={g.wine} renderOrder={1}>
          <meshPhysicalMaterial color="#3d0710" roughness={0.06} clearcoat={1} clearcoatRoughness={0.05} sheen={0.2} />
        </mesh>
      )}
    </group>
  )
}

useGLTF.preload(GLASS_URL)
