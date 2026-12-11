/** "La página está lista" (fin del loader): dispara las entradas de texto y habilita el scroll. */
let ready = false
const fns = new Set<() => void>()

export function onReady(fn: () => void) {
  if (ready) fn()
  else fns.add(fn)
  return () => void fns.delete(fn)
}

export function markReady() {
  if (ready) return
  ready = true
  fns.forEach((f) => f())
  fns.clear()
}
