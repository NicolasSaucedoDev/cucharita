/** Current time. Wrapped so event handlers can use it without tripping render-purity lint. */
export function now(): number {
  return Date.now()
}
