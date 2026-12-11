/** Estado del cursor propio: lo escriben las escenas 3D (hover sobre objetos) y lo lee <Cursor/>. */
type Listener = (label: string) => void
const listeners = new Set<Listener>()
let current = ''

export function setCursorLabel(label: string) {
  if (label === current) return
  current = label
  listeners.forEach((fn) => fn(label))
}

export function onCursorLabel(fn: Listener) {
  listeners.add(fn)
  fn(current)
  return () => void listeners.delete(fn)
}
