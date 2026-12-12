import { pluralizeName, singularizeName } from './es'
import { formatDecimal, roundTo, toFriendlyFraction } from './format'
import type { Ingredient, UnitId } from './types'
import { UNITS, isCountUnit, unitLabel } from './units'

/**
 * Portion scaling and human-friendly presentation of ingredient amounts.
 * Scaling never mutates the stored recipe: it only changes how it is shown.
 */

export interface PresentedIngredient {
  /** Amount with unit, e.g. "1 ½ tazas", "250 g", "1–2". Empty when none. */
  amount: string
  /** Ingredient name (possibly re-inflected: "huevo" → "huevos"). */
  name: string
  /** What follows the amount in a sentence: "de harina", "huevos", "sal a gusto". No note. */
  rest: string
  note?: string
  /** Full readable line: "1 ½ tazas de harina (tamizada)". */
  line: string
  /** True when the amount changed because of scaling. */
  scaled: boolean
  /** True when the shown amount is a rounded/range version of a non-integer count. */
  approx: boolean
  /** Exact value behind an approximate display ("1,5"). */
  exactText?: string
}

const SPOON_FRACTIONS = [1 / 8, 1 / 4, 1 / 3, 3 / 8, 1 / 2, 5 / 8, 2 / 3, 3 / 4, 7 / 8]
const COUNT_FRACTIONS = [1 / 4, 1 / 3, 1 / 2, 2 / 3, 3 / 4]
const BIG_UNIT_FRACTIONS = [1 / 4, 1 / 2, 3 / 4]

interface Amount {
  text: string
  unit: UnitId | null
  /** Numeric value used for plural decisions. */
  value: number
  approx?: boolean
  exact?: number
}

/** g/ml rounding that matches how people measure. */
function practicalSmall(v: number): number {
  if (v < 10) return Math.max(roundTo(v, 0.5), 0.5)
  if (v < 250) return roundTo(v, 5)
  return roundTo(v, 10)
}

function formatBigUnit(v: number): string {
  // kg / l: friendly quarter fractions if close, else one decimal.
  const whole = Math.floor(v)
  const frac = v - whole
  for (const f of [0, ...BIG_UNIT_FRACTIONS, 1]) {
    if (Math.abs(frac - f) <= 0.03) {
      return (
        toFriendlyFraction(whole + f, { allowed: BIG_UNIT_FRACTIONS, tolerance: 0.001 }) ??
        formatDecimal(v)
      )
    }
  }
  return formatDecimal(v, 1)
}

function formatMetric(value: number, unit: UnitId, scaled: boolean): Amount {
  const info = UNITS[unit]
  if (!scaled) {
    const text = Number.isInteger(value)
      ? String(value)
      : (toFriendlyFraction(value, { allowed: BIG_UNIT_FRACTIONS, tolerance: 0.001 }) ??
        formatDecimal(value, 2))
    return { text, unit, value }
  }
  const base = value * (info.toBase ?? 1)
  const bigUnit: UnitId = info.kind === 'mass' ? 'kg' : 'l'
  const smallUnit: UnitId = info.kind === 'mass' ? 'g' : unit === 'cc' ? 'cc' : 'ml'
  if (base >= 1000) {
    const v = base / 1000
    return { text: formatBigUnit(v), unit: bigUnit, value: v }
  }
  const v = practicalSmall(base)
  if (v >= 1000) return { text: '1', unit: bigUnit, value: 1 }
  return { text: formatDecimal(v, 1), unit: smallUnit, value: v }
}

function formatSpoon(value: number, unit: UnitId): Amount {
  const text = toFriendlyFraction(value, { allowed: SPOON_FRACTIONS }) ?? formatDecimal(value, 2)
  return { text, unit, value }
}

function formatCount(value: number, unit: UnitId | null, scaled: boolean): Amount {
  if (!scaled) {
    const text = Number.isInteger(value)
      ? String(value)
      : (toFriendlyFraction(value, { allowed: COUNT_FRACTIONS, tolerance: 0.05 }) ??
        formatDecimal(value, 2))
    return { text, unit, value }
  }
  const nearest = Math.round(value)
  if (nearest >= 1 && Math.abs(value - nearest) <= 0.15) {
    return { text: String(nearest), unit, value: nearest }
  }
  if (value < 1) {
    const text = toFriendlyFraction(value, { allowed: COUNT_FRACTIONS, tolerance: 0.25 }) ?? '1'
    const exactish = toFriendlyFraction(value, { allowed: COUNT_FRACTIONS, tolerance: 0.02 })
    return { text, unit, value, approx: exactish === null, exact: value }
  }
  return {
    text: `${Math.floor(value)}–${Math.ceil(value)}`,
    unit,
    value: Math.ceil(value),
    approx: true,
    exact: value,
  }
}

function formatValue(value: number, unit: UnitId | null, scaled: boolean): Amount {
  if (unit === null) return formatCount(value, unit, scaled)
  const kind = UNITS[unit].kind
  if (kind === 'mass' || kind === 'volume') return formatMetric(value, unit, scaled)
  if (kind === 'spoon') return formatSpoon(value, unit)
  if (kind === 'count') return formatCount(value, unit, scaled)
  // unscalable (pizca): show as written
  return { text: formatDecimal(value, 2), unit, value }
}

function formatRange(min: number, max: number, unit: UnitId | null, scaled: boolean): Amount {
  if (scaled && isCountUnit(unit) && (min >= 1 || max >= 1)) {
    const lo = Math.max(1, Math.floor(min + 0.15))
    const hi = Math.max(lo, Math.ceil(max - 0.15))
    return { text: lo === hi ? String(lo) : `${lo}–${hi}`, unit, value: hi }
  }
  const a = formatValue(min, unit, scaled)
  const b = formatValue(max, unit, scaled)
  // Ranges may cross a unit boundary (900 g – 1,2 kg); keep the larger unit's label.
  if (a.unit !== b.unit)
    return {
      text: `${a.text} ${unitLabel(a.unit!, a.value)} – ${b.text}`,
      unit: b.unit,
      value: b.value,
    }
  return { text: `${a.text}–${b.text}`, unit: b.unit, value: b.value }
}

function joinLine(amount: string, unit: UnitId | null, name: string, note?: string): string {
  let line = amount
  if (name) {
    const de = unit !== null && UNITS[unit].takesDe && amount ? ' de ' : ' '
    line = amount ? `${amount}${de}${name}` : name
  }
  if (unit === 'a_gusto') line = `${name} a gusto`.trim()
  if (note) line += ` (${note})`
  return line.trim()
}

function restOf(amount: string, unit: UnitId | null, name: string): string {
  const line = joinLine(amount, unit, name)
  return line.startsWith(amount) ? line.slice(amount.length).trim() : line
}

export function presentIngredient(ing: Ingredient, factor: number): PresentedIngredient {
  const canScale = ing.scalable && ing.quantity !== null && factor !== 1
  const note = ing.note || undefined

  if (!ing.quantity) {
    const amount = ing.unit && ing.unit !== 'a_gusto' ? unitLabel(ing.unit, null) : ''
    return {
      amount,
      name: ing.name,
      rest: restOf(amount, ing.unit, ing.name),
      ...(note ? { note } : {}),
      line: joinLine(amount, ing.unit, ing.name, note),
      scaled: false,
      approx: false,
    }
  }

  const f = canScale ? factor : 1
  const min = ing.quantity.value * f
  const max = ing.quantity.max !== undefined ? ing.quantity.max * f : undefined
  const a =
    max !== undefined
      ? formatRange(min, max, ing.unit, canScale)
      : formatValue(min, ing.unit, canScale)

  const unitText = a.unit && a.unit !== 'a_gusto' ? unitLabel(a.unit, a.value) : ''
  const amount = unitText ? `${a.text} ${unitText}` : a.text

  // Re-inflect counted names when crossing 1 ("1 huevo" → "2 huevos").
  let name = ing.name
  if (canScale && ing.unit === null && name) {
    const originalMany = (ing.quantity.max ?? ing.quantity.value) > 1
    const nowMany = a.value > 1 || a.text.includes('–')
    if (!originalMany && nowMany) name = pluralizeName(name)
    if (originalMany && !nowMany) name = singularizeName(name)
  }

  return {
    amount,
    name,
    rest: restOf(amount, a.unit, name),
    ...(note ? { note } : {}),
    line: joinLine(amount, a.unit, name, note),
    scaled: canScale,
    approx: Boolean(a.approx),
    ...(a.approx && a.exact !== undefined ? { exactText: formatDecimal(a.exact, 2) } : {}),
  }
}

export function factorForServings(base: number, target: number): number {
  if (!(base > 0) || !(target > 0)) return 1
  return target / base
}

export function scaledServings(base: number, factor: number): { value: number; text: string } {
  const v = Math.round(base * factor * 10) / 10
  if (Number.isInteger(v)) return { value: v, text: String(v) }
  if (v < 1) {
    return {
      value: v,
      text: toFriendlyFraction(v, { allowed: COUNT_FRACTIONS, tolerance: 0.2 }) ?? formatDecimal(v),
    }
  }
  return { value: v, text: `~${Math.round(v)}` }
}

/**
 * Factor such that `ing` becomes `amount` of `unit` ("tengo solo 300 g").
 * Returns null when units are incompatible or the ingredient does not scale.
 */
export function factorFromIngredient(
  ing: Ingredient,
  amount: number,
  unit: UnitId | null,
): number | null {
  if (!ing.scalable || !ing.quantity || !(amount > 0)) return null
  const needed = ing.quantity.value
  if (!(needed > 0)) return null
  if (ing.unit === unit) return amount / needed
  if (ing.unit === null || unit === null) return null
  const from = UNITS[ing.unit]
  const to = UNITS[unit]
  if (from.kind !== to.kind || from.toBase === undefined || to.toBase === undefined) return null
  return (amount * to.toBase) / (needed * from.toBase)
}

/** Units the user may type for "tengo solo…" given the ingredient's unit. */
export function compatibleUnits(unit: UnitId | null): Array<UnitId | null> {
  if (unit === null) return [null]
  const kind = UNITS[unit].kind
  if (kind === 'mass') return ['g', 'kg']
  if (kind === 'volume') return unit === 'cc' ? ['cc', 'l'] : ['ml', 'l']
  return [unit]
}
