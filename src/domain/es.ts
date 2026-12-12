/** Minimal Spanish noun inflection for the first word of an ingredient name. */

const VOWELS = 'aeiouáéíóú'
const ACCENT_STRIP: Record<string, string> = { á: 'a', é: 'e', í: 'i', ó: 'o', ú: 'u' }

function pluralizeWord(word: string): string {
  if (!word) return word
  const lower = word.toLowerCase()
  const last = lower.at(-1)!
  if (lower.endsWith('s') || lower.endsWith('x')) return word
  if (last === 'z') return word.slice(0, -1) + 'ces'
  if ('íú'.includes(last)) return word + 'es' // ají → ajíes
  if (VOWELS.includes(last)) return word + 's'
  // Consonant: limón → limones (drop the written accent on the last vowel).
  const m = /([áéíóú])([^aeiouáéíóú]*)$/.exec(word)
  const base = m ? word.slice(0, m.index) + ACCENT_STRIP[m[1]!]! + m[2]! : word
  return base + 'es'
}

function singularizeWord(word: string): string {
  const lower = word.toLowerCase()
  if (lower.length <= 3) return word
  if (lower.endsWith('ces')) return word.slice(0, -3) + 'z'
  if (/(?:on|in)es$/.test(lower)) {
    // limones → limón, jamones → jamón
    const stem = word.slice(0, -2)
    return stem.slice(0, -2) + (stem.at(-2) === 'o' ? 'ó' : 'í') + stem.at(-1)
  }
  if (/[íú]es$/.test(lower)) return word.slice(0, -2) // ajíes → ají
  if (/(?:l|r|n|d)es$/.test(lower)) return word.slice(0, -2) // flores → flor, panes → pan
  if (/[aeiou]s$/.test(lower)) return word.slice(0, -1)
  return word
}

function mapFirstWord(name: string, fn: (w: string) => string): string {
  const m = /^(\p{L}+)(.*)$/su.exec(name)
  if (!m) return name
  return fn(m[1]!) + m[2]!
}

export function pluralizeName(name: string): string {
  return mapFirstWord(name, pluralizeWord)
}

export function singularizeName(name: string): string {
  return mapFirstWord(name, singularizeWord)
}
