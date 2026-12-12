import type { UnitId } from './types'

export type UnitKind = 'mass' | 'volume' | 'spoon' | 'count' | 'unscalable'

export interface UnitInfo {
  id: UnitId
  singular: string
  plural: string
  kind: UnitKind
  /** Conversion to the base unit of its kind (g for mass, ml for volume). */
  toBase?: number
  /** Whether "de" reads naturally between unit and name ("2 tazas de arroz"). */
  takesDe: boolean
}

export const UNITS: Record<UnitId, UnitInfo> = {
  taza: { id: 'taza', singular: 'taza', plural: 'tazas', kind: 'spoon', takesDe: true },
  cda: { id: 'cda', singular: 'cda', plural: 'cdas', kind: 'spoon', takesDe: true },
  cdita: { id: 'cdita', singular: 'cdita', plural: 'cditas', kind: 'spoon', takesDe: true },
  pizca: { id: 'pizca', singular: 'pizca', plural: 'pizcas', kind: 'unscalable', takesDe: true },
  g: { id: 'g', singular: 'g', plural: 'g', kind: 'mass', toBase: 1, takesDe: true },
  kg: { id: 'kg', singular: 'kg', plural: 'kg', kind: 'mass', toBase: 1000, takesDe: true },
  ml: { id: 'ml', singular: 'ml', plural: 'ml', kind: 'volume', toBase: 1, takesDe: true },
  l: { id: 'l', singular: 'l', plural: 'l', kind: 'volume', toBase: 1000, takesDe: true },
  cc: { id: 'cc', singular: 'cc', plural: 'cc', kind: 'volume', toBase: 1, takesDe: true },
  unidad: { id: 'unidad', singular: 'unidad', plural: 'unidades', kind: 'count', takesDe: true },
  diente: { id: 'diente', singular: 'diente', plural: 'dientes', kind: 'count', takesDe: true },
  lata: { id: 'lata', singular: 'lata', plural: 'latas', kind: 'count', takesDe: true },
  paquete: { id: 'paquete', singular: 'paquete', plural: 'paquetes', kind: 'count', takesDe: true },
  a_gusto: {
    id: 'a_gusto',
    singular: 'a gusto',
    plural: 'a gusto',
    kind: 'unscalable',
    takesDe: false,
  },
}

/** Units offered in the editor's unit picker, in a sensible order. */
export const UNIT_PICKER_ORDER: UnitId[] = [
  'unidad',
  'g',
  'kg',
  'ml',
  'cc',
  'l',
  'taza',
  'cda',
  'cdita',
  'pizca',
  'diente',
  'lata',
  'paquete',
  'a_gusto',
]

/**
 * Aliases (lowercase, accents allowed) → unit. Longest aliases are tried first
 * so "cucharadita" wins over "cucharada" and "kgs" over "kg".
 */
const ALIASES: Array<[string, UnitId]> = [
  ['tazas', 'taza'],
  ['taza', 'taza'],
  ['tzas', 'taza'],
  ['tza', 'taza'],
  ['tz', 'taza'],
  ['cucharaditas', 'cdita'],
  ['cucharadita', 'cdita'],
  ['cucharitas', 'cdita'],
  ['cucharita', 'cdita'],
  ['cditas', 'cdita'],
  ['cdita', 'cdita'],
  ['cdtas', 'cdita'],
  ['cdta', 'cdita'],
  ['cdts', 'cdita'],
  ['cdt', 'cdita'],
  ['cucharadas', 'cda'],
  ['cucharada', 'cda'],
  ['cdas', 'cda'],
  ['cda', 'cda'],
  ['cds', 'cda'],
  ['pizcas', 'pizca'],
  ['pizca', 'pizca'],
  ['gramos', 'g'],
  ['gramo', 'g'],
  ['grs', 'g'],
  ['gr', 'g'],
  ['g', 'g'],
  ['kilogramos', 'kg'],
  ['kilogramo', 'kg'],
  ['kilos', 'kg'],
  ['kilo', 'kg'],
  ['kgs', 'kg'],
  ['kg', 'kg'],
  ['mililitros', 'ml'],
  ['mililitro', 'ml'],
  ['mls', 'ml'],
  ['ml', 'ml'],
  ['litros', 'l'],
  ['litro', 'l'],
  ['lts', 'l'],
  ['lt', 'l'],
  ['l', 'l'],
  ['cm3', 'cc'],
  ['cc', 'cc'],
  ['unidades', 'unidad'],
  ['unidad', 'unidad'],
  ['uds', 'unidad'],
  ['ud', 'unidad'],
  ['u', 'unidad'],
  ['dientes', 'diente'],
  ['diente', 'diente'],
  ['latas', 'lata'],
  ['lata', 'lata'],
  ['paquetes', 'paquete'],
  ['paquete', 'paquete'],
  ['paqs', 'paquete'],
  ['paq', 'paquete'],
]

ALIASES.sort((a, b) => b[0].length - a[0].length)

/**
 * Tries to read a unit at the start of `text`. The alias must end at a word
 * boundary (so "lentejas" is not read as "l"), optionally followed by a dot.
 */
export function matchUnitAtStart(text: string): { unit: UnitId; length: number } | null {
  const lower = text.toLowerCase()
  for (const [alias, unit] of ALIASES) {
    if (!lower.startsWith(alias)) continue
    let end = alias.length
    if (lower[end] === '.') end++
    const next = lower[end]
    if (next !== undefined && /[\p{L}\p{N}]/u.test(next)) continue
    return { unit, length: end }
  }
  return null
}

export function unitLabel(unit: UnitId, value: number | null): string {
  const info = UNITS[unit]
  return value !== null && value > 1 ? info.plural : info.singular
}

export function isCountUnit(unit: UnitId | null): boolean {
  return unit === null || UNITS[unit].kind === 'count'
}
