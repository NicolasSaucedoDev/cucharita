import { newId } from './ids'
import { readQuantity } from './numbers'
import type { Ingredient, Quantity, UnitId } from './types'
import { matchUnitAtStart } from './units'

/**
 * Turns a free-form ingredient line ("1 1/2 tazas de harina 0000") into a
 * structured Ingredient. Golden rule: never lose what the user wrote — when in
 * doubt, the text stays in `name`.
 */

const LEADING_JUNK = new RegExp(
  '^[\\s\\-\u2013\u2014\u2022*\u00b7\u25aa\u25e6\u25cf\u25cb\u25ba\u25b8>\u2713\u2714\u2705\u2610\u2611\\p{Extended_Pictographic}\ufe0f\u200d]+',
  'u',
)
const TRAILING_JUNK = new RegExp('[\\s\\p{Extended_Pictographic}\ufe0f\u200d]+$', 'u')

const A_GUSTO_PREFIX = /^a\s+gusto\s*[:\-–]?\s*/i
const A_GUSTO_SUFFIX = /[\s,:\-–]*(?:a\s+gusto|c\s*\/\s*n|c\.n\.?|cantidad\s+necesaria)\.?$/i

const VAGUE =
  /^(?:(?:un|una)\s+)?(?:chorrit[oa]s?|chorros?|poquit[oa]s?|poco|puñad(?:o|ito)s?|toque(?:cito)?|hilo|chin|cachito|pu[nñ]ado)\b/i

const UNIT_MODIFIER = /^(colmadas?|al\s+ras|soperas?|grandes?|chicas?|bien\s+llenas?)\b\s*/i
const SPOON_MODIFIER = /^(de\s+t[ée]|de\s+caf[ée]|de\s+postre)\b\s*/i

export function cleanLine(raw: string): string {
  return raw
    .replace(new RegExp('[\u200b\u200c\u2060\ufeff]', 'g'), '')
    .replace(new RegExp('[\u00a0\u2007\u202f]', 'g'), ' ')
    .replace(LEADING_JUNK, '')
    .replace(TRAILING_JUNK, '')
    .replace(/\s+/g, ' ')
    .trim()
}

function hasContent(s: string): boolean {
  return /[\p{L}\p{N}½¼¾⅓⅔⅛]/u.test(s)
}

/** Splits "tomate (400 g), picado" into name + note. */
function splitNameAndNote(
  text: string,
  initialNotes: string[] = [],
): { name: string; note?: string } {
  const notes = [...initialNotes]
  let name = text.replace(/\s*\(([^)]*)\)\s*/g, (_, inner: string) => {
    if (inner.trim()) notes.push(inner.trim())
    return ' '
  })
  name = name.replace(/\s+/g, ' ').trim()
  const comma = name.indexOf(',')
  if (comma > 0) {
    const after = name.slice(comma + 1).trim()
    if (after) notes.push(after)
    name = name.slice(0, comma).trim()
  }
  const note = notes.join(', ')
  return note ? { name, note } : { name }
}

function stripDe(text: string): string {
  return text.replace(/^del?\s+/i, '')
}

interface Parsed {
  quantity: Quantity | null
  unit: UnitId | null
  rest: string
  notes: string[]
}

/** Reads "<qty> [de] [unit] [y medio] [modifier] [de]" from the start. */
function parseLeading(text: string): Parsed | null {
  const q = readQuantity(text)
  if (!q) return null
  let rest = text.slice(q.length).trimStart()
  let value = q.value
  const notes: string[] = []
  let unit: UnitId | null = null

  // "⅓ de taza", "un cuarto de kilo"
  const deMatch = /^de\s+/i.exec(rest)
  const afterDe = deMatch ? rest.slice(deMatch[0].length) : rest
  const u = matchUnitAtStart(afterDe)
  if (u) {
    unit = u.unit
    rest = afterDe.slice(u.length).trimStart()
    // "1 litro y medio"
    const half = /^y\s+medi[oa]\b\s*/i.exec(rest)
    if (half && q.max === undefined) {
      value += 0.5
      rest = rest.slice(half[0].length)
    }
    const mod =
      UNIT_MODIFIER.exec(rest) ??
      (unit === 'cda' || unit === 'cdita' ? SPOON_MODIFIER.exec(rest) : null)
    if (mod) {
      notes.push(mod[1]!.replace(/\s+/g, ' ').toLowerCase())
      rest = rest.slice(mod[0].length)
    }
    rest = stripDe(rest)
  } else if (q.collective && deMatch) {
    rest = afterDe
  }

  const quantity: Quantity = q.max !== undefined ? { value, max: q.max } : { value }
  return { quantity, unit, rest, notes }
}

const TRAILING_QTY = /^(.*?\S)\s*(:)?\s*(\d[\d\s/.,]*|[½¼¾⅓⅔⅛]|\d+\s*[½¼¾⅓⅔⅛])\s*(\p{L}+\.?)?$/u

/** "Harina 0000: 500 g", "Huevos: 3", "Azúcar 200 g". */
function parseTrailing(text: string): Parsed | null {
  const m = TRAILING_QTY.exec(text)
  if (!m) return null
  const [, rawName, colon, rawQty, rawUnit] = m
  const q = readQuantity(rawQty!.trim())
  if (!q || q.length !== rawQty!.trim().length) return null
  let unit: UnitId | null = null
  if (rawUnit) {
    const u = matchUnitAtStart(rawUnit)
    if (!u || u.length !== rawUnit.length) return null
    unit = u.unit
  }
  if (!colon && !unit) return null
  const quantity: Quantity =
    q.max !== undefined ? { value: q.value, max: q.max } : { value: q.value }
  return { quantity, unit, rest: rawName!.replace(/[:\-–]\s*$/, '').trim(), notes: [] }
}

export function parseIngredientLine(raw: string): Ingredient | null {
  const line = cleanLine(raw)
  if (!line || !hasContent(line)) return null

  // "un chorrito de aceite", "un poco de perejil": keep it as written.
  if (VAGUE.test(line)) {
    return { id: newId(), quantity: null, unit: null, name: line, scalable: false }
  }

  // "a gusto" / "c/n" with no leading amount → unscalable.
  const prefixAG = A_GUSTO_PREFIX.exec(line)
  const leading = parseLeading(line)
  if (!leading) {
    const suffixAG = A_GUSTO_SUFFIX.exec(line)
    if (prefixAG || suffixAG) {
      const body = prefixAG ? line.slice(prefixAG[0].length) : line.slice(0, suffixAG!.index)
      const { name, note } = splitNameAndNote(body.trim())
      return {
        id: newId(),
        quantity: null,
        unit: 'a_gusto',
        name,
        ...(note ? { note } : {}),
        scalable: false,
      }
    }
  }

  let parsed = leading
  if (!parsed) {
    // "pizca de sal" (unit with no amount)
    const u = matchUnitAtStart(line)
    if (u?.unit === 'pizca') {
      parsed = {
        quantity: null,
        unit: 'pizca',
        rest: stripDe(line.slice(u.length).trimStart()),
        notes: [],
      }
    }
  }
  parsed ??= parseTrailing(line)

  if (!parsed) {
    const { name, note } = splitNameAndNote(line)
    return {
      id: newId(),
      quantity: null,
      unit: null,
      name: name || line,
      ...(note ? { note } : {}),
      scalable: false,
    }
  }

  // Leading amount but also "a gusto" at the end: keep the amount, note it.
  let rest = parsed.rest
  const notes = [...parsed.notes]
  const ag = A_GUSTO_SUFFIX.exec(rest)
  if (ag && rest.slice(0, ag.index).trim()) {
    notes.push('a gusto')
    rest = rest.slice(0, ag.index)
  }

  const { name, note } = splitNameAndNote(rest.trim(), notes)
  const scalable = parsed.quantity !== null && parsed.unit !== 'pizca' && parsed.unit !== 'a_gusto'
  return {
    id: newId(),
    quantity: parsed.quantity,
    unit: parsed.unit,
    name,
    ...(note ? { note } : {}),
    scalable,
  }
}

/** Parses many lines at once, skipping blanks. */
export function parseIngredientLines(text: string): Ingredient[] {
  return text
    .split(/\r?\n/)
    .map(parseIngredientLine)
    .filter((i): i is Ingredient => i !== null)
}
