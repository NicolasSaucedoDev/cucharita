import { describe, expect, it } from 'vitest'
import {
  BackupError,
  backupFileName,
  daysSince,
  parseBackup,
  planMerge,
  shouldRemindBackup,
} from './backup'
import { pluralizeName, singularizeName } from './es'
import { newId } from './ids'
import {
  detectSourceKind,
  extractFirstUrl,
  normalizeUrl,
  sourceLinkLabel,
  youtubeId,
  youtubeThumbnail,
} from './links'
import { parseRecipeText } from './parseRecipeText'
import { cleanTitle, createRecipe, exampleRecipe, fallbackTitle, uniqueTags } from './recipe'
import { searchRecipes, tagCounts } from './search'
import { normalize, normalizeTag } from './text'
import { formatMinutes } from './time'
import type { Recipe } from './types'
import { compatibleUnits } from './scale'
import { UNITS, matchUnitAtStart, unitLabel } from './units'

function recipe(partial: Partial<Recipe> & { title: string }, t = 0): Recipe {
  return { ...createRecipe({ sourceKind: 'text', title: partial.title }, 1000 + t), ...partial }
}

describe('text normalization', () => {
  it('removes accents, case and extra spaces', () => {
    expect(normalize('  ARRÓZ   con  Pollo ')).toBe('arroz con pollo')
    expect(normalizeTag('#Pastas  Caseras ')).toBe('pastas caseras')
  })
})

describe('search', () => {
  const recipes: Recipe[] = [
    recipe({ title: 'Arroz con pollo', status: 'to_try', tags: ['rápidas'] }, 1),
    recipe(
      {
        title: 'Pollo al curry',
        status: 'favorite',
        ingredients: [
          { id: '1', quantity: { value: 1 }, unit: 'taza', name: 'arroz basmati', scalable: true },
        ],
      },
      2,
    ),
    recipe({ title: 'Guarniciones', status: 'made', tags: ['Arroz'] }, 3),
    recipe({ title: 'Budín de limón', status: 'favorite', tags: ['dulces'] }, 4),
    recipe({ title: 'Fideos', status: 'to_try' }, 5),
  ]

  it('finds by title, ingredient and tag, ignoring accents and case', () => {
    const r = searchRecipes(recipes, 'ARRÓZ')
    expect(r.map((x) => x.recipe.title)).toEqual([
      'Pollo al curry',
      'Guarniciones',
      'Arroz con pollo',
    ])
  })

  it('puts favorites first and explains non-title matches', () => {
    const r = searchRecipes(recipes, 'arroz')
    expect(r[0]!.recipe.status).toBe('favorite')
    expect(r[0]!.matchHint).toBe('Lleva: arroz basmati')
    expect(r[1]!.matchHint).toBe('Etiqueta: #Arroz')
    expect(r[2]!.matchHint).toBeUndefined()
  })

  it('requires every word to match', () => {
    expect(searchRecipes(recipes, 'pollo curry').map((x) => x.recipe.title)).toEqual([
      'Pollo al curry',
    ])
    expect(searchRecipes(recipes, 'pollo budin')).toEqual([])
  })

  it('browses everything with favorites first when the query is empty', () => {
    const r = searchRecipes(recipes, '   ')
    expect(r).toHaveLength(5)
    expect(r[0]!.recipe.status).toBe('favorite')
    expect(r.at(-1)!.recipe.status).toBe('to_try')
  })

  it('filters by status and tag', () => {
    expect(searchRecipes(recipes, '', { status: 'favorite' })).toHaveLength(2)
    expect(searchRecipes(recipes, '', { tag: 'arroz' }).map((x) => x.recipe.title)).toEqual([
      'Guarniciones',
    ])
    expect(searchRecipes(recipes, 'pollo', { status: 'made' })).toEqual([])
  })

  it('ignores # in queries', () => {
    expect(searchRecipes(recipes, '#dulces')[0]!.recipe.title).toBe('Budín de limón')
  })

  it('ranks title-start matches above mid-word ones', () => {
    const list = [recipe({ title: 'Superpollo' }, 1), recipe({ title: 'Pollo frito' }, 0)]
    expect(searchRecipes(list, 'pollo')[0]!.recipe.title).toBe('Pollo frito')
  })

  it('stays fast with 500 recipes', () => {
    const many: Recipe[] = Array.from({ length: 500 }, (_, i) =>
      recipe(
        {
          title: `Receta número ${i} con ${i % 2 ? 'pollo' : 'carne'}`,
          tags: ['tag' + (i % 10)],
          ingredients: Array.from({ length: 12 }, (_, j) => ({
            id: `${i}-${j}`,
            quantity: { value: j + 1 },
            unit: 'g' as const,
            name: `ingrediente ${j} de la receta ${i}`,
            scalable: true,
          })),
        },
        i,
      ),
    )
    searchRecipes(many, 'warm up')
    const start = performance.now()
    for (const q of ['a', 'ar', 'arr', 'arro', 'arroz', 'pollo', 'ingrediente 7'])
      searchRecipes(many, q)
    const perQuery = (performance.now() - start) / 7
    expect(perQuery).toBeLessThan(50)
  })

  it('counts tags', () => {
    expect(tagCounts(recipes)[0]).toEqual({ tag: 'Arroz', count: 1 })
    const dup = [
      recipe({ title: 'a', tags: ['x'] }),
      recipe({ title: 'b', tags: ['X'] }),
      recipe({ title: 'c', tags: ['y'] }),
    ]
    expect(tagCounts(dup)).toEqual([
      { tag: 'x', count: 2 },
      { tag: 'y', count: 1 },
    ])
  })
})

describe('links', () => {
  it('extracts the first link from shared text', () => {
    expect(extractFirstUrl('Mirá esto! https://vm.tiktok.com/ZMabc123/ re rico')).toBe(
      'https://vm.tiktok.com/ZMabc123/',
    )
    expect(extractFirstUrl('(https://youtu.be/abc).')).toBe('https://youtu.be/abc')
    expect(extractFirstUrl('ver www.cocina.com/receta')).toBe('https://www.cocina.com/receta')
    expect(extractFirstUrl('sin link')).toBeNull()
    expect(extractFirstUrl(null)).toBeNull()
  })

  it('normalizes typed URLs and rejects invalid ones', () => {
    expect(normalizeUrl('cocina.com/x')).toBe('https://cocina.com/x')
    expect(normalizeUrl('https://a.com')).toBe('https://a.com/')
    expect(normalizeUrl('hola')).toBeNull()
    expect(normalizeUrl('')).toBeNull()
    expect(normalizeUrl('ftp://a.com')).toBeNull()
    expect(normalizeUrl('http://')).toBeNull()
    expect(normalizeUrl('dos palabras.com')).toBeNull()
  })

  it('detects the source', () => {
    expect(detectSourceKind('https://www.youtube.com/watch?v=x')).toBe('youtube')
    expect(detectSourceKind('https://youtu.be/x')).toBe('youtube')
    expect(detectSourceKind('https://m.youtube.com/shorts/x')).toBe('youtube')
    expect(detectSourceKind('https://www.tiktok.com/@a/video/1')).toBe('tiktok')
    expect(detectSourceKind('https://vm.tiktok.com/x')).toBe('tiktok')
    expect(detectSourceKind('https://www.instagram.com/reel/x')).toBe('instagram')
    expect(detectSourceKind('https://cookpad.com/ar')).toBe('web')
    expect(detectSourceKind('nope')).toBe('web')
  })

  it('reads YouTube ids', () => {
    expect(youtubeId('https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=1')).toBe('dQw4w9WgXcQ')
    expect(youtubeId('https://youtu.be/dQw4w9WgXcQ?si=x')).toBe('dQw4w9WgXcQ')
    expect(youtubeId('https://youtube.com/shorts/abcdefgh')).toBe('abcdefgh')
    expect(youtubeId('https://www.youtube.com/embed/abcdefgh')).toBe('abcdefgh')
    expect(youtubeId('https://www.youtube.com/feed')).toBeNull()
    expect(youtubeId('https://youtu.be/')).toBeNull()
    expect(youtubeId('nope')).toBeNull()
    expect(youtubeThumbnail('abc')).toBe('https://i.ytimg.com/vi/abc/hqdefault.jpg')
  })

  it('labels source links', () => {
    expect(sourceLinkLabel('https://youtu.be/x')).toBe('Ver en YouTube')
    expect(sourceLinkLabel('https://www.paulinacocina.net/x')).toBe('Ver en paulinacocina.net')
    expect(sourceLinkLabel('nope')).toBe('Ver receta original')
  })
})

describe('parseRecipeText', () => {
  it('uses headers when present', () => {
    const r = parseRecipeText(
      [
        'Budín de limón',
        '',
        'Ingredientes:',
        '- 3 huevos',
        '- 1 taza de azúcar',
        '- ralladura de 1 limón',
        '',
        'Preparación:',
        '1. Batir los huevos con el azúcar.',
        '2) Agregar la ralladura.',
        'Paso 3: Hornear 40 minutos.',
      ].join('\n'),
    )
    expect(r.titleGuess).toBe('Budín de limón')
    expect(r.ingredients.map((i) => i.name)).toEqual(['huevos', 'azúcar', 'ralladura de 1 limón'])
    expect(r.steps).toEqual([
      'Batir los huevos con el azúcar.',
      'Agregar la ralladura.',
      'Hornear 40 minutos.',
    ])
  })

  it('classifies lines without headers', () => {
    const r = parseRecipeText(
      [
        'Fideos con manteca',
        '200 g de fideos',
        '50 g de manteca',
        'sal a gusto',
        'un chorrito de aceite',
        'Hervir los fideos en abundante agua con sal durante 9 minutos y colar bien.',
        '1. Mezclar con la manteca.',
      ].join('\n'),
    )
    expect(r.titleGuess).toBe('Fideos con manteca')
    expect(r.ingredients).toHaveLength(4)
    expect(r.steps).toEqual([
      'Hervir los fideos en abundante agua con sal durante 9 minutos y colar bien.',
      'Mezclar con la manteca.',
    ])
  })

  it('handles empty text', () => {
    expect(parseRecipeText('')).toEqual({ ingredients: [], steps: [] })
  })

  it('accepts other header names', () => {
    const r = parseRecipeText('INGREDIENTES\n2 papas\nPROCEDIMIENTO\nPelar.')
    expect(r.ingredients).toHaveLength(1)
    expect(r.steps).toEqual(['Pelar.'])
  })
})

describe('backup', () => {
  const r1 = recipe({ title: 'Uno', id: 'a', updatedAt: 10 })
  const r2 = recipe({ title: 'Dos', id: 'b', updatedAt: 20 })

  function file(extra: Record<string, unknown> = {}) {
    return JSON.stringify({
      app: 'cucharita',
      formatVersion: 1,
      exportedAt: 5,
      recipes: [r1, r2],
      images: [],
      ...extra,
    })
  }

  it('round-trips a valid file', () => {
    const b = parseBackup(file())
    expect(b.recipes.map((r) => r.id)).toEqual(['a', 'b'])
    expect(b.recipes[0]).toEqual(r1)
  })

  it('rejects corrupt or foreign files with a friendly message', () => {
    expect(() => parseBackup('{nope')).toThrow(BackupError)
    expect(() => parseBackup('{"app":"otra","recipes":[]}')).toThrow(/no es una copia/)
    expect(() => parseBackup('[]')).toThrow(BackupError)
    expect(() => parseBackup(file({ formatVersion: 99 }))).toThrow(/más nueva/)
  })

  it('drops invalid recipes and images but keeps the good ones', () => {
    const b = parseBackup(
      file({
        recipes: [r1, { id: 3 }, null, { id: 'x', title: 'Mínima' }],
        images: [
          { id: 'i', recipeId: 'a', dataUrl: 'data:image/webp;base64,AAA' },
          { id: 'j', recipeId: 'a', dataUrl: 'javascript:alert(1)' },
          'nope',
        ],
      }),
    )
    expect(b.recipes.map((r) => r.id)).toEqual(['a', 'x'])
    const minimal = b.recipes[1]!
    expect(minimal.status).toBe('to_try')
    expect(minimal.servings).toBe(4)
    expect(minimal.ingredients).toEqual([])
    expect(b.images).toHaveLength(1)
    expect(b.images[0]!.thumbDataUrl).toBe('data:image/webp;base64,AAA')
  })

  it('keeps optional fields and fixes bad enums', () => {
    const b = parseBackup(
      file({
        recipes: [
          {
            ...r1,
            status: 'weird',
            sourceKind: 'fax',
            notes: 'n',
            timeMinutes: 5,
            rawText: 'r',
            isExample: true,
            sourceUrl: 'https://a.com',
            coverImageId: 'c',
            remoteThumbnailUrl: 'https://t',
            steps: [{ id: 's', text: 'ok' }, { bad: 1 }],
            ingredients: [
              { id: 'i', name: 'x', quantity: null, unit: null, scalable: false },
              'bad',
            ],
          },
        ],
        images: undefined,
        exportedAt: 'x',
      }),
    )
    const r = b.recipes[0]!
    expect(r.status).toBe('to_try')
    expect(r.sourceKind).toBe('text')
    expect(r.steps).toHaveLength(1)
    expect(r.ingredients).toHaveLength(1)
    expect([r.notes, r.timeMinutes, r.rawText, r.isExample, r.sourceUrl, r.coverImageId]).toEqual([
      'n',
      5,
      'r',
      true,
      'https://a.com',
      'c',
    ])
    expect(b.images).toEqual([])
    expect(b.exportedAt).toBe(0)
  })

  it('plans a merge without duplicates or deletions', () => {
    const existing = new Map([
      ['a', 10],
      ['b', 50],
    ])
    const newer = { ...r1, updatedAt: 99 }
    const c = recipe({ title: 'Tres', id: 'c' })
    const plan = planMerge(existing, [newer, r2, c, c])
    expect(plan.toAdd.map((r) => r.id)).toEqual(['c'])
    expect(plan.toUpdate.map((r) => r.id)).toEqual(['a'])
    expect(plan.unchanged).toBe(1)
  })

  it('names files with the date', () => {
    expect(backupFileName(new Date(2026, 11, 2))).toBe('cucharita-copia-2026-12-02.json')
  })

  it('reminds only when it makes sense', () => {
    const DAY = 86_400_000
    const now = 100 * DAY
    expect(shouldRemindBackup({ recipeCount: 4, lastBackupAt: null, dismissedAt: null, now })).toBe(
      false,
    )
    expect(shouldRemindBackup({ recipeCount: 5, lastBackupAt: null, dismissedAt: null, now })).toBe(
      true,
    )
    expect(
      shouldRemindBackup({ recipeCount: 9, lastBackupAt: now - 10 * DAY, dismissedAt: null, now }),
    ).toBe(false)
    expect(
      shouldRemindBackup({ recipeCount: 9, lastBackupAt: now - 31 * DAY, dismissedAt: null, now }),
    ).toBe(true)
    expect(
      shouldRemindBackup({ recipeCount: 9, lastBackupAt: null, dismissedAt: now - DAY, now }),
    ).toBe(false)
    expect(
      shouldRemindBackup({ recipeCount: 9, lastBackupAt: null, dismissedAt: now - 15 * DAY, now }),
    ).toBe(true)
    expect(daysSince(null)).toBeNull()
    expect(daysSince(now - 3 * DAY, now)).toBe(3)
  })
})

describe('recipe factory', () => {
  it('never leaves the title empty', () => {
    const r = createRecipe({ sourceKind: 'tiktok', title: '   ' }, new Date(2026, 11, 12).getTime())
    expect(r.title).toMatch(/^Receta de TikTok · 12\/12/)
    expect(fallbackTitle('photo')).toMatch(/^Receta en foto/)
    expect(fallbackTitle('text')).toMatch(/^Receta escrita/)
  })

  it('cleans titles, tags and optional fields', () => {
    expect(cleanTitle('  Budín   de  limón ')).toBe('Budín de limón')
    expect(cleanTitle('x'.repeat(500))).toHaveLength(200)
    expect(uniqueTags(['#Pastas', 'pastas', ' ', 'Rápidas'])).toEqual(['pastas', 'rápidas'])
    const r = createRecipe({
      sourceKind: 'web',
      title: 'A',
      servings: 2.4,
      notes: '  ',
      timeMinutes: 0,
      steps: ['uno', ' ', 'dos'],
      sourceUrl: 'https://a.com',
      rawText: 'x',
      remoteThumbnailUrl: 't',
      coverImageId: 'c',
    })
    expect(r.servings).toBe(2)
    expect(r.notes).toBeUndefined()
    expect(r.timeMinutes).toBeUndefined()
    expect(r.steps.map((s) => s.text)).toEqual(['uno', 'dos'])
    expect([r.sourceUrl, r.rawText, r.remoteThumbnailUrl, r.coverImageId]).toEqual([
      'https://a.com',
      'x',
      't',
      'c',
    ])
    expect(
      createRecipe({ sourceKind: 'text', servings: -1, notes: 'hola', timeMinutes: 20.4 }).servings,
    ).toBe(4)
  })

  it('builds a complete example recipe', () => {
    const ex = exampleRecipe()
    expect(ex.isExample).toBe(true)
    expect(ex.ingredients.length).toBeGreaterThanOrEqual(5)
    expect(ex.steps.length).toBeGreaterThanOrEqual(4)
    expect(ex.tags).toContain('ejemplo')
  })
})

describe('small helpers', () => {
  it('formats minutes', () => {
    expect(formatMinutes(45)).toBe('45 min')
    expect(formatMinutes(60)).toBe('1 h')
    expect(formatMinutes(90)).toBe('1 h 30 min')
  })

  it('inflects names', () => {
    expect(pluralizeName('huevo')).toBe('huevos')
    expect(pluralizeName('limón grande')).toBe('limones grande')
    expect(pluralizeName('nuez')).toBe('nueces')
    expect(pluralizeName('ají')).toBe('ajíes')
    expect(pluralizeName('papas')).toBe('papas')
    expect(pluralizeName('')).toBe('')
    expect(pluralizeName('🍋')).toBe('🍋')
    expect(singularizeName('huevos')).toBe('huevo')
    expect(singularizeName('limones')).toBe('limón')
    expect(singularizeName('nueces')).toBe('nuez')
    expect(singularizeName('ajíes')).toBe('ají')
    expect(singularizeName('flores')).toBe('flor')
    expect(singularizeName('pan')).toBe('pan')
    expect(singularizeName('arroz')).toBe('arroz')
  })

  it('creates ids even without crypto.randomUUID', () => {
    const original = globalThis.crypto.randomUUID
    Object.defineProperty(globalThis.crypto, 'randomUUID', { value: undefined, configurable: true })
    expect(newId()).toMatch(/^id-/)
    Object.defineProperty(globalThis.crypto, 'randomUUID', { value: original, configurable: true })
    expect(newId()).not.toMatch(/^id-/)
  })

  it('labels units and lists compatible ones', () => {
    expect(unitLabel('taza', 2)).toBe('tazas')
    expect(unitLabel('taza', 1)).toBe('taza')
    expect(unitLabel('g', 200)).toBe('g')
    expect(UNITS.a_gusto.kind).toBe('unscalable')
    expect(matchUnitAtStart('lentejas')).toBeNull()
    expect(compatibleUnits('kg')).toEqual(['g', 'kg'])
    expect(compatibleUnits('cc')).toEqual(['cc', 'l'])
    expect(compatibleUnits('ml')).toEqual(['ml', 'l'])
    expect(compatibleUnits(null)).toEqual([null])
    expect(compatibleUnits('taza')).toEqual(['taza'])
  })
})
