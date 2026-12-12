/**
 * Reading amounts written the way people write them in Argentine recipes:
 * "2", "1,5", "1.000", "1/2", "½", "1 1/2", "1½", "1 y 1/2", "1 y medio",
 * "medio", "una docena", ranges like "3-4" or "2 a 3".
 */

export const UNICODE_FRACTIONS: Record<string, number> = {
  '½': 1 / 2,
  '¼': 1 / 4,
  '¾': 3 / 4,
  '⅓': 1 / 3,
  '⅔': 2 / 3,
  '⅛': 1 / 8,
  '⅜': 3 / 8,
  '⅝': 5 / 8,
  '⅞': 7 / 8,
  '⅕': 1 / 5,
  '⅖': 2 / 5,
  '⅗': 3 / 5,
  '⅘': 4 / 5,
  '⅙': 1 / 6,
  '⅚': 5 / 6,
}

const UF = '[½¼¾⅓⅔⅛⅜⅝⅞⅕⅖⅗⅘⅙⅚]'

export interface ReadNumber {
  value: number
  length: number
  /** True when the amount came from a collective word ("un par", "una docena"). */
  collective?: boolean
}

/** Words that stand for amounts. Longest first. `collective` drops a following "de". */
const WORDS: Array<[string, number, boolean]> = [
  ['media docena', 6, true],
  ['una docena', 12, true],
  ['un par', 2, true],
  ['un cuarto', 0.25, true],
  ['medio', 0.5, false],
  ['media', 0.5, false],
  ['una', 1, false],
  ['uno', 1, false],
  ['un', 1, false],
  ['dos', 2, false],
  ['tres', 3, false],
  ['cuatro', 4, false],
  ['cinco', 5, false],
  ['seis', 6, false],
  ['siete', 7, false],
  ['ocho', 8, false],
  ['nueve', 9, false],
  ['diez', 10, false],
  ['once', 11, false],
  ['doce', 12, false],
]

function parseDecimal(raw: string): number {
  // "1.000" / "12.500" → thousands separator (Argentine style).
  if (/^\d{1,3}(\.\d{3})+$/.test(raw)) return Number(raw.replace(/\./g, ''))
  return Number(raw.replace(',', '.'))
}

const SINGLE_PATTERNS: Array<[RegExp, (m: RegExpExecArray) => number]> = [
  // 1 y 1/2
  [/^(\d+)\s+y\s+(\d+)\s*\/\s*(\d+)/, (m) => +m[1]! + +m[2]! / +m[3]!],
  // 1 y ½
  [new RegExp(`^(\\d+)\\s+y\\s+(${UF})`), (m) => +m[1]! + UNICODE_FRACTIONS[m[2]!]!],
  // 1 y medio / 1 y media
  [/^(\d+)\s+y\s+medi[oa]\b/i, (m) => +m[1]! + 0.5],
  // 1 1/2
  [/^(\d+)\s+(\d+)\s*\/\s*(\d+)/, (m) => +m[1]! + +m[2]! / +m[3]!],
  // 1½ / 1 ½
  [new RegExp(`^(\\d+)\\s*(${UF})`), (m) => +m[1]! + UNICODE_FRACTIONS[m[2]!]!],
  // 1/2
  [/^(\d+)\s*\/\s*(\d+)/, (m) => +m[1]! / +m[2]!],
  // ½
  [new RegExp(`^(${UF})`), (m) => UNICODE_FRACTIONS[m[1]!]!],
  // 1,5 / 1.5 / 1.000 / 12
  [/^(\d+(?:[.,]\d+)*)/, (m) => parseDecimal(m[1]!)],
]

function readSingleNumeric(text: string): ReadNumber | null {
  for (const [re, toValue] of SINGLE_PATTERNS) {
    const m = re.exec(text)
    if (m) {
      const value = toValue(m)
      if (!Number.isFinite(value)) return null
      return { value, length: m[0].length }
    }
  }
  return null
}

function readWord(text: string): ReadNumber | null {
  const lower = text.toLowerCase()
  for (const [word, value, collective] of WORDS) {
    if (!lower.startsWith(word)) continue
    const next = lower[word.length]
    if (next !== undefined && /[\p{L}\p{N}]/u.test(next)) continue
    return { value, length: word.length, collective }
  }
  return null
}

export interface ReadQuantity {
  value: number
  max?: number
  length: number
  collective?: boolean
}

/** Reads an amount (or a range) at the very start of `text`. */
export function readQuantity(text: string): ReadQuantity | null {
  const first = readSingleNumeric(text) ?? readWord(text)
  if (!first) return null
  // Range: "3-4", "3 – 4", "2 a 3", "2 o 3"
  const rest = text.slice(first.length)
  const sep = /^\s*(?:-|–|—|a\b|o\b)\s*/i.exec(rest)
  if (sep && !first.collective) {
    const second = readSingleNumeric(rest.slice(sep[0].length))
    if (second && second.value > first.value) {
      return {
        value: first.value,
        max: second.value,
        length: first.length + sep[0].length + second.length,
      }
    }
  }
  return { value: first.value, length: first.length, collective: first.collective }
}
