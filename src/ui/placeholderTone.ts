/** Picks a warm placeholder background for cards without an image, stable per title. */
const PLACEHOLDER_TONES = [
  'bg-primary-soft text-on-primary-soft',
  'bg-fav-soft text-fav',
  'bg-accent-soft text-accent',
  'bg-surface-2 text-ink-muted',
]

export function placeholderTone(title: string): string {
  let hash = 0
  for (const ch of title) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0
  return PLACEHOLDER_TONES[hash % PLACEHOLDER_TONES.length] ?? PLACEHOLDER_TONES[0]!
}
