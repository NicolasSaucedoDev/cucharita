import { expect, type Page } from '@playwright/test'
import sharp from 'sharp'
import { BACKUP_APP, BACKUP_FORMAT_VERSION } from '../src/domain/backup'
import { parseIngredientLines } from '../src/domain/parseIngredient'
import { createRecipe, type NewRecipeInput } from '../src/domain/recipe'
import type { Recipe } from '../src/domain/types'

export const TINY_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
)

/** Fakes the outside world: oEmbed answers and thumbnails, everything else is offline. */
export async function mockNetwork(page: Page, opts: { oembed?: 'ok' | 'fail' } = {}) {
  const ok = (opts.oembed ?? 'ok') === 'ok'
  await page.context().route(/^https?:\/\/(?!localhost)/, async (route) => {
    const url = route.request().url()
    if (url.includes('youtube.com/oembed')) {
      return ok
        ? route.fulfill({
            json: {
              title: 'Arroz con pollo al horno',
              thumbnail_url: 'https://i.ytimg.com/vi/x/hqdefault.jpg',
            },
            headers: { 'access-control-allow-origin': '*' },
          })
        : route.abort()
    }
    if (url.includes('tiktok.com/oembed')) {
      return ok
        ? route.fulfill({
            json: {
              title: 'Fideos cremosos en 10 minutos',
              thumbnail_url: 'https://p16-sign.tiktokcdn.com/thumb.jpg',
            },
            headers: { 'access-control-allow-origin': '*' },
          })
        : route.abort()
    }
    if (url.includes('ytimg.com') || url.includes('tiktokcdn.com')) {
      return route.fulfill({ body: TINY_PNG, contentType: 'image/png' })
    }
    return route.abort()
  })
}

export async function dismissWelcome(page: Page) {
  await page
    .getByRole('list', { name: 'Recetas' })
    .or(page.getByRole('heading', { name: 'Todavía no tenés recetas' }))
    .first()
    .waitFor()
  const btn = page.getByRole('button', { name: 'Entendido' })
  if (await btn.isVisible().catch(() => false)) await btn.click()
}

export function recipe(
  input: Partial<NewRecipeInput> & { title: string; lines?: string[] },
  extra: Partial<Recipe> = {},
): Recipe {
  const { lines, ...rest } = input
  return {
    ...createRecipe({
      sourceKind: 'text',
      ...rest,
      ingredients: parseIngredientLines((lines ?? []).join('\n')),
    }),
    ...extra,
  }
}

export function backupJson(recipes: Recipe[], images: unknown[] = []): string {
  return JSON.stringify({
    app: BACKUP_APP,
    formatVersion: BACKUP_FORMAT_VERSION,
    exportedAt: Date.now(),
    recipes,
    images,
  })
}

export async function importBackup(page: Page, json: string, expectToast = /Listo/) {
  await page.goto('/ajustes')
  await page.getByTestId('import-input').setInputFiles({
    name: 'copia.json',
    mimeType: 'application/json',
    buffer: Buffer.from(json),
  })
  await page.getByRole('button', { name: 'Restaurar', exact: true }).click()
  await expect(page.getByRole('status').filter({ hasText: expectToast })).toBeVisible()
}

export async function bigPhoto(width = 4000, height = 3000): Promise<Buffer> {
  return sharp({
    create: {
      width,
      height,
      channels: 3,
      background: '#c8844a',
      noise: { type: 'gaussian', mean: 128, sigma: 40 },
    },
  })
    .jpeg({ quality: 95 })
    .toBuffer()
}

export const SAMPLE_RECIPES = () => [
  recipe({
    title: 'Arroz con pollo',
    status: 'to_try',
    tags: ['rápidas'],
    servings: 4,
    lines: ['2 tazas de arroz', '1 kg de pollo', '1 cebolla', 'sal a gusto'],
  }),
  recipe({
    title: 'Pollo al curry',
    status: 'favorite',
    servings: 2,
    lines: ['1 taza de arroz basmati', '500 g de pollo', '2 cdas de curry'],
  }),
  recipe({ title: 'Guarniciones', status: 'made', tags: ['arroz'], lines: ['3 papas'] }),
  recipe({
    title: 'Guiso de lentejas',
    status: 'made',
    servings: 6,
    lines: [
      '500 g de lentejas',
      '1 ½ taza de caldo',
      '3 huevos',
      '1 kg de carne picada',
      'sal a gusto',
      '1 pizca de pimentón',
    ],
    steps: ['Remojar las lentejas.', 'Cocinar todo junto 40 minutos.'],
  }),
  recipe({
    title: 'Budín de limón',
    status: 'to_try',
    tags: ['dulces'],
    lines: ['3 huevos', '1 taza de azúcar'],
  }),
]

/** Taps a bottom-navigation tab. */
export function navTo(page: Page, name: 'Recetas' | 'Guardar' | 'Ajustes') {
  return page
    .getByRole('navigation', { name: 'Secciones' })
    .getByRole('link', { name, exact: true })
    .click()
}

/** Taps the visible label of a radio option (segmented controls). */
export function choose(scope: Page | ReturnType<Page['locator']>, name: string) {
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  return scope
    .locator('label')
    .filter({ hasText: new RegExp(`^\\s*${escaped}\\s*$`) })
    .click()
}
