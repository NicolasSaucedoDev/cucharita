/** Text normalization for search: lowercase, no accents, collapsed spaces. */
export function normalize(text: string): string {
  return text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim()
}

/** Normalizes a free tag: trims, drops leading "#", lowercases, collapses spaces. */
export function normalizeTag(tag: string): string {
  return tag.replace(/^#+/, '').replace(/\s+/g, ' ').trim().toLowerCase()
}
