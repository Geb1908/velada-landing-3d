import { Box3, Mesh, Vector3, type Object3D } from 'three'

/**
 * Clona una escena GLB, la escala a `height` unidades de alto y la centra:
 * en X/Z siempre; en Y según `anchor` (base en 0 o centro en 0).
 */
export function normalizeModel(src: Object3D, height: number, anchor: 'center' | 'bottom' = 'center') {
  const obj = src.clone(true)
  obj.updateMatrixWorld(true)
  const box = new Box3().setFromObject(obj)
  const size = box.getSize(new Vector3())
  const s = height / size.y
  obj.scale.setScalar(s)
  const c = box.getCenter(new Vector3())
  obj.position.set(-c.x * s, anchor === 'center' ? -c.y * s : -box.min.y * s, -c.z * s)
  obj.traverse((o) => {
    if ((o as Mesh).isMesh) {
      o.castShadow = true
      o.receiveShadow = true
    }
  })
  return { object: obj, scale: s, size: size.multiplyScalar(s) }
}

/**
 * Posiciones de todos los meshes, en Float32 y en el espacio del objeto raíz.
 * Ojo: los GLB de Tripo vienen cuantizados (KHR_mesh_quantization, enteros normalizados);
 * aplicarles una matriz con BufferAttribute.applyMatrix4 recorta a [-1, 1]. Por eso se
 * leen a mano y se transforman en floats.
 */
export function collectPositions(root: Object3D): Float32Array[] {
  root.updateMatrixWorld(true)
  const out: Float32Array[] = []
  const v = new Vector3()
  root.traverse((o) => {
    const m = o as Mesh
    if (!m.isMesh) return
    const attr = m.geometry.attributes.position
    const arr = new Float32Array(attr.count * 3)
    for (let i = 0; i < attr.count; i++) {
      v.fromBufferAttribute(attr, i).applyMatrix4(m.matrixWorld)
      arr[i * 3] = v.x
      arr[i * 3 + 1] = v.y
      arr[i * 3 + 2] = v.z
    }
    out.push(arr)
  })
  return out
}

/**
 * Perfil radial (radio máximo alrededor del eje Y) por franjas de altura.
 * Sirve para ajustar la etiqueta a la botella y el vino a la copa.
 */
export function radialProfile(root: Object3D, bins = 64) {
  const sets = collectPositions(root)
  let minY = Infinity
  let maxY = -Infinity
  for (const a of sets) {
    for (let i = 1; i < a.length; i += 3) {
      minY = Math.min(minY, a[i])
      maxY = Math.max(maxY, a[i])
    }
  }
  const r = new Float32Array(bins)
  for (const a of sets) {
    for (let i = 0; i < a.length; i += 3) {
      const b = Math.min(bins - 1, Math.floor(((a[i + 1] - minY) / (maxY - minY)) * bins))
      r[b] = Math.max(r[b], Math.hypot(a[i], a[i + 2]))
    }
  }
  return {
    minY,
    maxY,
    /** Radio a la altura y (interpolado). */
    at(y: number) {
      const t = ((y - minY) / (maxY - minY)) * bins - 0.5
      const i = Math.max(0, Math.min(bins - 1, Math.floor(t)))
      const j = Math.min(bins - 1, i + 1)
      const f = Math.max(0, Math.min(1, t - i))
      return r[i] * (1 - f) + r[j] * f
    },
  }
}
