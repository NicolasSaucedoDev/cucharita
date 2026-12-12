/** Number formatting for Argentine Spanish: comma decimals and friendly fractions. */

const FRACTION_GLYPHS: Array<[number, string]> = [
  [1 / 8, '⅛'],
  [1 / 4, '¼'],
  [1 / 3, '⅓'],
  [3 / 8, '⅜'],
  [1 / 2, '½'],
  [5 / 8, '⅝'],
  [2 / 3, '⅔'],
  [3 / 4, '¾'],
  [7 / 8, '⅞'],
]

/** Formats with a decimal comma, trimming trailing zeros. */
export function formatDecimal(value: number, maxDecimals = 1): string {
  const factor = 10 ** maxDecimals
  const rounded = Math.round(value * factor) / factor
  return String(rounded).replace('.', ',')
}

export interface FractionOptions {
  /** Allowed fractional parts; defaults to all of ⅛ ¼ ⅓ ⅜ ½ ⅝ ⅔ ¾ ⅞. */
  allowed?: number[]
  /** Max relative error accepted (default 10 %). */
  tolerance?: number
}

/**
 * Closest "kitchen" fraction: 1.5 → "1 ½", 0.33 → "⅓". Returns null when the
 * closest option is off by more than the tolerance (e.g. 0.06).
 */
export function toFriendlyFraction(value: number, options: FractionOptions = {}): string | null {
  const allowed = options.allowed ?? FRACTION_GLYPHS.map(([v]) => v)
  const tolerance = options.tolerance ?? 0.1
  if (value <= 0) return null
  const whole = Math.floor(value)
  const frac = value - whole
  let best = { part: 0, glyph: '', err: frac } // round down to the whole number
  if (1 - frac < best.err) best = { part: 1, glyph: '', err: 1 - frac }
  for (const [v, glyph] of FRACTION_GLYPHS) {
    if (!allowed.some((a) => Math.abs(a - v) < 1e-9)) continue
    const err = Math.abs(frac - v)
    if (err < best.err) best = { part: v, glyph, err }
  }
  const result = whole + best.part
  if (result === 0 || Math.abs(result - value) / value > tolerance) return null
  if (!best.glyph) return String(result)
  return whole > 0 ? `${whole} ${best.glyph}` : best.glyph
}

/** Rounds to the nearest multiple of `step`. */
export function roundTo(value: number, step: number): number {
  return Math.round(value / step) * step
}
