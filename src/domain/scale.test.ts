import { describe, expect, it } from 'vitest'
import { formatDecimal, toFriendlyFraction } from './format'
import { parseIngredientLine } from './parseIngredient'
import { factorForServings, factorFromIngredient, presentIngredient, scaledServings } from './scale'
import type { Ingredient } from './types'

function ing(line: string): Ingredient {
  const i = parseIngredientLine(line)
  if (!i) throw new Error(`could not parse ${line}`)
  return i
}

/** Shortcut: scale a line and return the full display line. */
function show(line: string, factor: number): string {
  return presentIngredient(ing(line), factor).line
}

describe('toFriendlyFraction', () => {
  it.each([
    [0.5, '½'],
    [0.25, '¼'],
    [0.75, '¾'],
    [1 / 3, '⅓'],
    [2 / 3, '⅔'],
    [0.125, '⅛'],
    [0.375, '⅜'],
    [1.5, '1 ½'],
    [2.25, '2 ¼'],
    [3, '3'],
    [0.98, '1'],
    [1.02, '1'],
    [0.33, '⅓'],
    [0.66, '⅔'],
  ])('%f → %s', (value, expected) => {
    expect(toFriendlyFraction(value)).toBe(expected)
  })

  it('returns null when no friendly fraction is close enough', () => {
    expect(toFriendlyFraction(0.06)).toBeNull()
  })
})

describe('formatDecimal', () => {
  it('uses a comma and trims zeros', () => {
    expect(formatDecimal(1.5)).toBe('1,5')
    expect(formatDecimal(2)).toBe('2')
    expect(formatDecimal(0.125, 2)).toBe('0,13')
  })
})

describe('presentIngredient — unscaled shows what was written', () => {
  it.each([
    ['2 tazas de arroz', '2 tazas de arroz'],
    ['1/2 cdita de sal', '½ cdita de sal'],
    ['3 huevos', '3 huevos'],
    ['¼ kg de queso', '¼ kg de queso'],
    ['½ cebolla', '½ cebolla'],
    ['1 ½ cebolla', '1 ½ cebolla'],
    ['sal a gusto', 'sal a gusto'],
    ['1 pizca de sal', '1 pizca de sal'],
    ['3-4 papas', '3–4 papas'],
    ['1 lata de tomate (400 g)', '1 lata de tomate (400 g)'],
    ['un chorrito de aceite', 'un chorrito de aceite'],
    ['½ cdita', '½ cdita'],
    ['Harina', 'Harina'],
    ['1,5 l de leche', '1 ½ l de leche'],
  ])('%s', (line, expected) => {
    expect(show(line, 1)).toBe(expected)
  })
})

describe('presentIngredient — ×½', () => {
  it.each([
    ['500 g de lentejas', '250 g de lentejas'],
    ['1 ½ taza de caldo', '¾ taza de caldo'],
    ['2 tazas de arroz', '1 taza de arroz'],
    ['3 cdas de azúcar', '1 ½ cdas de azúcar'],
    ['1 kg de papas', '500 g de papas'],
    ['1 l de leche', '500 ml de leche'],
    ['3 huevos', '1–2 huevos'],
    ['2 huevos', '1 huevo'],
    ['1 cebolla', '½ cebolla'],
    ['sal a gusto', 'sal a gusto'],
    ['1 pizca de sal', '1 pizca de sal'],
    ['un chorrito de aceite', 'un chorrito de aceite'],
    ['3-4 papas', '1–2 papas'],
    ['250 cc de leche', '125 cc de leche'],
    ['2 dientes de ajo', '1 diente de ajo'],
    ['1 lata de tomate', '½ lata de tomate'],
  ])('%s → %s', (line, expected) => {
    expect(show(line, 0.5)).toBe(expected)
  })

  it('flags non-integer counted results with the exact value', () => {
    const p = presentIngredient(ing('3 huevos'), 0.5)
    expect(p.approx).toBe(true)
    expect(p.exactText).toBe('1,5')
  })

  it('does not flag exact results', () => {
    expect(presentIngredient(ing('2 huevos'), 0.5).approx).toBe(false)
    expect(presentIngredient(ing('500 g de harina'), 0.5).approx).toBe(false)
  })
})

describe('presentIngredient — ×¼', () => {
  it.each([
    ['1 taza de leche', '¼ taza de leche'],
    ['1 kg de carne', '250 g de carne'],
    ['4 huevos', '1 huevo'],
    ['3 huevos', '¾ huevo'],
    ['1 cdita de sal', '¼ cdita de sal'],
    ['200 g de manteca', '50 g de manteca'],
    ['3 tazas de harina', '¾ taza de harina'],
    ['10 g de levadura', '2,5 g de levadura'],
  ])('%s → %s', (line, expected) => {
    expect(show(line, 0.25)).toBe(expected)
  })
})

describe('presentIngredient — ×⅓', () => {
  it.each([
    ['1 taza de azúcar', '⅓ taza de azúcar'],
    ['3 tazas de harina', '1 taza de harina'],
    ['500 g de harina', '165 g de harina'],
    ['1 kg de papas', '330 g de papas'],
    ['2 huevos', '⅔ huevo'],
    ['6 huevos', '2 huevos'],
    ['100 ml de aceite', '35 ml de aceite'],
    ['1 l de caldo', '330 ml de caldo'],
  ])('%s → %s', (line, expected) => {
    expect(show(line, 1 / 3)).toBe(expected)
  })
})

describe('presentIngredient — ×2 and ×3', () => {
  it.each([
    ['1 huevo', 2, '2 huevos'],
    ['1 cebolla', 3, '3 cebollas'],
    ['1 limón', 2, '2 limones'],
    ['1 ají', 2, '2 ajíes'],
    ['1 nuez', 2, '2 nueces'],
    ['¾ taza de leche', 2, '1 ½ tazas de leche'],
    ['600 g de harina', 2, '1,2 kg de harina'],
    ['750 g de harina', 2, '1 ½ kg de harina'],
    ['1 ½ kg de papas', 3, '4 ½ kg de papas'],
    ['600 ml de leche', 2, '1,2 l de leche'],
    ['2 cdas de aceite', 3, '6 cdas de aceite'],
    ['sal y pimienta a gusto', 3, 'sal y pimienta a gusto'],
    ['1 pizca de nuez moscada', 3, '1 pizca de nuez moscada'],
    ['3-4 papas', 2, '6–8 papas'],
    ['1 paquete de fideos', 2, '2 paquetes de fideos'],
    ['½ cebolla', 2, '1 cebolla'],
    ['2 cebollas', 1.5, '3 cebollas'],
    ['400 cc de leche', 3, '1,2 l de leche'],
  ])('%s ×%d → %s', (line, factor, expected) => {
    expect(show(line, factor)).toBe(expected)
  })
})

describe('presentIngredient — rounding of g and ml', () => {
  it.each([
    ['100 g de manteca', 1.37, '135 g de manteca'],
    ['100 g de manteca', 3.33, '330 g de manteca'],
    ['7 g de sal', 1.1, '7,5 g de sal'],
    ['50 ml de leche', 1.1, '55 ml de leche'],
    ['1 kg de harina', 1.33, '1,3 kg de harina'],
    ['1 kg de harina', 1.26, '1 ¼ kg de harina'],
  ])('%s ×%f → %s', (line, factor, expected) => {
    expect(show(line, factor)).toBe(expected)
  })
})

describe('presentIngredient — parts', () => {
  it('splits amount and name for the list layout', () => {
    const p = presentIngredient(ing('2 tazas de arroz'), 1)
    expect(p.amount).toBe('2 tazas')
    expect(p.name).toBe('arroz')
    expect(p.scaled).toBe(false)
  })

  it('marks scaled amounts', () => {
    expect(presentIngredient(ing('2 tazas de arroz'), 2).scaled).toBe(true)
    expect(presentIngredient(ing('sal a gusto'), 2).scaled).toBe(false)
  })

  it('handles decimals that are not friendly fractions in spoons', () => {
    expect(show('1 cdita de sal', 0.06)).toBe('0,06 cdita de sal')
  })

  it('handles an unknown name gracefully', () => {
    expect(show('2 tazas', 2)).toBe('4 tazas')
  })

  it('handles a hand-edited ingredient with quantity but no name', () => {
    const p = presentIngredient(
      { id: 'x', quantity: { value: 2 }, unit: null, name: '', scalable: true },
      2,
    )
    expect(p.line).toBe('4')
  })
})

describe('factors', () => {
  it('computes the factor for a target number of servings', () => {
    expect(factorForServings(4, 2)).toBe(0.5)
    expect(factorForServings(4, 6)).toBe(1.5)
    expect(factorForServings(0, 2)).toBe(1)
    expect(factorForServings(4, 0)).toBe(1)
  })

  it('scales servings with sensible display', () => {
    expect(scaledServings(6, 0.5)).toEqual({ value: 3, text: '3' })
    expect(scaledServings(6, 0.3)).toEqual({ value: 1.8, text: '~2' })
    expect(scaledServings(4, 0.25)).toEqual({ value: 1, text: '1' })
    expect(scaledServings(1, 0.5)).toEqual({ value: 0.5, text: '½' })
  })

  it('scales by an ingredient, converting units of the same kind', () => {
    const meat = ing('1 kg de carne picada')
    expect(factorFromIngredient(meat, 300, 'g')).toBeCloseTo(0.3)
    expect(factorFromIngredient(meat, 0.5, 'kg')).toBeCloseTo(0.5)
    const milk = ing('500 ml de leche')
    expect(factorFromIngredient(milk, 1, 'l')).toBeCloseTo(2)
    expect(factorFromIngredient(milk, 250, 'cc')).toBeCloseTo(0.5)
    const eggs = ing('3 huevos')
    expect(factorFromIngredient(eggs, 2, null)).toBeCloseTo(2 / 3)
    const cups = ing('2 tazas de arroz')
    expect(factorFromIngredient(cups, 1, 'taza')).toBeCloseTo(0.5)
  })

  it('refuses to scale by incompatible or unscalable ingredients', () => {
    expect(factorFromIngredient(ing('1 kg de carne'), 2, 'taza')).toBeNull()
    expect(factorFromIngredient(ing('sal a gusto'), 2, null)).toBeNull()
    expect(factorFromIngredient(ing('1 kg de carne'), 0, 'g')).toBeNull()
    expect(factorFromIngredient(ing('1 kg de carne'), -1, 'g')).toBeNull()
  })

  it('uses the lower bound of a range', () => {
    expect(factorFromIngredient(ing('3-4 papas'), 6, null)).toBeCloseTo(2)
  })
})
