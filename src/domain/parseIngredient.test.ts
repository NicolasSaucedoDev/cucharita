import { describe, expect, it } from 'vitest'
import { parseIngredientLine } from './parseIngredient'
import type { UnitId } from './types'

interface Expected {
  value?: number | null
  max?: number
  unit?: UnitId | null
  name?: string
  note?: string
  scalable?: boolean
}

function check(line: string, exp: Expected) {
  const ing = parseIngredientLine(line)
  expect(ing, `parse "${line}"`).not.toBeNull()
  if (!ing) return
  if ('value' in exp) {
    if (exp.value === null) expect(ing.quantity, line).toBeNull()
    else expect(ing.quantity?.value, line).toBeCloseTo(exp.value!, 5)
  }
  if ('max' in exp) expect(ing.quantity?.max, line).toBe(exp.max)
  if ('unit' in exp) expect(ing.unit, line).toBe(exp.unit)
  if ('name' in exp) expect(ing.name, line).toBe(exp.name)
  if ('note' in exp) expect(ing.note, line).toBe(exp.note)
  if ('scalable' in exp) expect(ing.scalable, line).toBe(exp.scalable)
}

// [line, expected] — real-world and odd lines. Keep adding as bugs appear.
const CASES: Array<[string, Expected]> = [
  // Basics from the brief
  ['2 tazas de arroz', { value: 2, unit: 'taza', name: 'arroz', scalable: true }],
  ['1/2 cdita de sal', { value: 0.5, unit: 'cdita', name: 'sal' }],
  ['3 huevos', { value: 3, unit: null, name: 'huevos', scalable: true }],
  ['sal a gusto', { value: null, unit: 'a_gusto', name: 'sal', scalable: false }],
  ['1 y 1/2 kg de papas', { value: 1.5, unit: 'kg', name: 'papas' }],
  ['1 1/2 tazas de harina 0000', { value: 1.5, unit: 'taza', name: 'harina 0000' }],
  ['½ cdita', { value: 0.5, unit: 'cdita', name: '' }],
  ['2 dientes de ajo picados', { value: 2, unit: 'diente', name: 'ajo picados' }],
  [
    'sal y pimienta a gusto',
    { value: null, unit: 'a_gusto', name: 'sal y pimienta', scalable: false },
  ],
  ['1 lata de tomate (400 g)', { value: 1, unit: 'lata', name: 'tomate', note: '400 g' }],
  ['3-4 papas', { value: 3, max: 4, unit: null, name: 'papas' }],
  [
    'un chorrito de aceite',
    { value: null, unit: null, name: 'un chorrito de aceite', scalable: false },
  ],
  // Unicode fractions and mixed numbers
  ['1½ taza de leche', { value: 1.5, unit: 'taza', name: 'leche' }],
  ['1 ½ taza de leche', { value: 1.5, unit: 'taza', name: 'leche' }],
  ['¾ taza de azúcar', { value: 0.75, unit: 'taza', name: 'azúcar' }],
  ['⅓ de taza de aceite', { value: 1 / 3, unit: 'taza', name: 'aceite' }],
  ['¼ kg de queso', { value: 0.25, unit: 'kg', name: 'queso' }],
  ['2 ¼ tazas de harina', { value: 2.25, unit: 'taza', name: 'harina' }],
  ['1 y medio kg de carne', { value: 1.5, unit: 'kg', name: 'carne' }],
  ['1 y media taza de caldo', { value: 1.5, unit: 'taza', name: 'caldo' }],
  // Decimals and thousands
  ['1,5 l de leche', { value: 1.5, unit: 'l', name: 'leche' }],
  ['0,5 kg de lentejas', { value: 0.5, unit: 'kg', name: 'lentejas' }],
  ['1.5 kg de harina', { value: 1.5, unit: 'kg', name: 'harina' }],
  ['1.000 g de harina', { value: 1000, unit: 'g', name: 'harina' }],
  // Unit spellings, abbreviations and plurals
  ['200 grs de manteca', { value: 200, unit: 'g', name: 'manteca' }],
  ['200grs de manteca', { value: 200, unit: 'g', name: 'manteca' }],
  ['100 gr. de chocolate', { value: 100, unit: 'g', name: 'chocolate' }],
  ['250 gramos de ricota', { value: 250, unit: 'g', name: 'ricota' }],
  ['1 kg. de carne picada', { value: 1, unit: 'kg', name: 'carne picada' }],
  ['2 kilos de papas', { value: 2, unit: 'kg', name: 'papas' }],
  ['500 cc de leche', { value: 500, unit: 'cc', name: 'leche' }],
  ['200 ml de crema', { value: 200, unit: 'ml', name: 'crema' }],
  ['1 litro de agua', { value: 1, unit: 'l', name: 'agua' }],
  ['2 lts de caldo', { value: 2, unit: 'l', name: 'caldo' }],
  ['3 cdas. de azúcar', { value: 3, unit: 'cda', name: 'azúcar' }],
  ['2 cucharadas de aceite de oliva', { value: 2, unit: 'cda', name: 'aceite de oliva' }],
  ['1 cucharadita de polvo de hornear', { value: 1, unit: 'cdita', name: 'polvo de hornear' }],
  ['1 cdta de bicarbonato', { value: 1, unit: 'cdita', name: 'bicarbonato' }],
  ['2 cucharitas de canela', { value: 2, unit: 'cdita', name: 'canela' }],
  ['1 cda colmada de cacao', { value: 1, unit: 'cda', name: 'cacao', note: 'colmada' }],
  ['1 cucharada sopera de miel', { value: 1, unit: 'cda', name: 'miel', note: 'sopera' }],
  ['2 latas de choclo', { value: 2, unit: 'lata', name: 'choclo' }],
  ['1 paquete de fideos', { value: 1, unit: 'paquete', name: 'fideos' }],
  ['1 paq. de galletitas', { value: 1, unit: 'paquete', name: 'galletitas' }],
  ['4 unidades de pan', { value: 4, unit: 'unidad', name: 'pan' }],
  ['1 diente de ajo', { value: 1, unit: 'diente', name: 'ajo' }],
  ['1 pizca de sal', { value: 1, unit: 'pizca', name: 'sal', scalable: false }],
  ['una pizca de nuez moscada', { value: 1, unit: 'pizca', name: 'nuez moscada', scalable: false }],
  ['pizca de sal', { value: null, unit: 'pizca', name: 'sal', scalable: false }],
  // Number words
  ['un huevo', { value: 1, unit: null, name: 'huevo' }],
  ['una cebolla', { value: 1, unit: null, name: 'cebolla' }],
  ['dos huevos', { value: 2, unit: null, name: 'huevos' }],
  ['medio pimiento rojo', { value: 0.5, unit: null, name: 'pimiento rojo' }],
  ['Media taza de leche', { value: 0.5, unit: 'taza', name: 'leche' }],
  ['una docena de huevos', { value: 12, unit: null, name: 'huevos' }],
  ['media docena de facturas', { value: 6, unit: null, name: 'facturas' }],
  ['un par de tomates', { value: 2, unit: null, name: 'tomates' }],
  ['un cuarto de kilo de pan rallado', { value: 0.25, unit: 'kg', name: 'pan rallado' }],
  // Ranges
  ['2 a 3 cebollas', { value: 2, max: 3, unit: null, name: 'cebollas' }],
  ['2 o 3 cdas de leche', { value: 2, max: 3, unit: 'cda', name: 'leche' }],
  ['100–150 g de nueces', { value: 100, max: 150, unit: 'g', name: 'nueces' }],
  // Notes
  ['2 cebollas, picadas', { value: 2, unit: null, name: 'cebollas', note: 'picadas' }],
  ['1 morrón rojo (opcional)', { value: 1, name: 'morrón rojo', note: 'opcional' }],
  ['2 huevos grandes', { value: 2, name: 'huevos grandes' }],
  // Not-scalable variants
  ['Pimienta c/n', { value: null, unit: 'a_gusto', name: 'Pimienta', scalable: false }],
  ['aceite cantidad necesaria', { value: null, unit: 'a_gusto', name: 'aceite', scalable: false }],
  ['un poco de perejil', { value: null, name: 'un poco de perejil', scalable: false }],
  ['un puñado de nueces', { value: null, name: 'un puñado de nueces', scalable: false }],
  ['queso rallado a gusto', { unit: 'a_gusto', name: 'queso rallado' }],
  ['A gusto: orégano', { unit: 'a_gusto', name: 'orégano', scalable: false }],
  // Bullets, emojis, casing and spacing
  ['- 2 tazas de arroz', { value: 2, unit: 'taza', name: 'arroz' }],
  ['• 3 huevos', { value: 3, name: 'huevos' }],
  ['* 100 g de manteca', { value: 100, unit: 'g', name: 'manteca' }],
  ['🥚 3 huevos', { value: 3, name: 'huevos' }],
  ['3 huevos 🥚', { value: 3, name: 'huevos' }],
  ['✅ 1 taza de leche', { value: 1, unit: 'taza', name: 'leche' }],
  ['  2   TAZAS   DE   Arroz  ', { value: 2, unit: 'taza', name: 'Arroz' }],
  ['2 Tazas de Harina', { value: 2, unit: 'taza', name: 'Harina' }],
  // Quantity after the name (copied lists)
  ['Harina 0000: 500 g', { value: 500, unit: 'g', name: 'Harina 0000' }],
  ['Huevos: 3', { value: 3, unit: null, name: 'Huevos' }],
  ['Azúcar 200 g', { value: 200, unit: 'g', name: 'Azúcar' }],
  // No quantity at all
  ['Sal', { value: null, unit: null, name: 'Sal', scalable: false }],
  ['harina 0000', { value: null, unit: null, name: 'harina 0000' }],
  ['Aceite de girasol', { value: null, name: 'Aceite de girasol' }],
  // Tricky: words that look like units
  ['1 taza de té', { value: 1, unit: 'taza', name: 'té' }],
  ['2 limones', { value: 2, unit: null, name: 'limones' }],
  ['1 litro y medio de agua', { value: 1.5, unit: 'l', name: 'agua' }],
  ['1 kilo y medio de papas', { value: 1.5, unit: 'kg', name: 'papas' }],
  ['3 u de pan', { value: 3, unit: 'unidad', name: 'pan' }],
  ['1 l de leche', { value: 1, unit: 'l', name: 'leche' }],
  ['2 lentejas', { value: 2, unit: null, name: 'lentejas' }],
  ['1 kgs de pollo', { value: 1, unit: 'kg', name: 'pollo' }],
  ['300 g pollo', { value: 300, unit: 'g', name: 'pollo' }],
  ['2 papas medianas', { value: 2, unit: null, name: 'papas medianas' }],
  ['10 g de levadura seca', { value: 10, unit: 'g', name: 'levadura seca' }],
  ['50g de manteca', { value: 50, unit: 'g', name: 'manteca' }],
  ['1/4 de taza de agua tibia', { value: 0.25, unit: 'taza', name: 'agua tibia' }],
]

describe('parseIngredientLine — real and odd lines', () => {
  it('has at least 50 cases', () => {
    expect(CASES.length).toBeGreaterThanOrEqual(50)
  })

  it.each(CASES)('%s', (line, exp) => check(line, exp))
})

describe('parseIngredientLine — edge cases', () => {
  it('returns null for empty or decorative lines', () => {
    expect(parseIngredientLine('')).toBeNull()
    expect(parseIngredientLine('   ')).toBeNull()
    expect(parseIngredientLine('🥚🥚')).toBeNull()
    expect(parseIngredientLine('---')).toBeNull()
    expect(parseIngredientLine('•')).toBeNull()
  })

  it('never loses text: unknown lines become the name', () => {
    const ing = parseIngredientLine('ralladura de 1 limón')
    expect(ing?.name).toBe('ralladura de 1 limón')
    expect(ing?.quantity).toBeNull()
  })

  it('gives every ingredient a unique id', () => {
    const a = parseIngredientLine('1 huevo')
    const b = parseIngredientLine('1 huevo')
    expect(a?.id).toBeTruthy()
    expect(a?.id).not.toBe(b?.id)
  })

  it('handles very long lines without choking', () => {
    const long = '2 tazas de ' + 'harina '.repeat(500)
    const ing = parseIngredientLine(long)
    expect(ing?.unit).toBe('taza')
    expect(ing?.name.length).toBeGreaterThan(1000)
  })

  it('treats a lone number as a counted quantity with empty name', () => {
    const ing = parseIngredientLine('3')
    expect(ing?.quantity?.value).toBe(3)
    expect(ing?.name).toBe('')
  })

  it('ignores zero-width and non-breaking spaces', () => {
    const ing = parseIngredientLine('2 tazas​ de arroz')
    expect(ing?.quantity?.value).toBe(2)
    expect(ing?.unit).toBe('taza')
    expect(ing?.name).toBe('arroz')
  })
})
