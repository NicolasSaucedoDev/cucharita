import { newId } from './ids'
import { SOURCE_LABELS } from './links'
import { parseIngredientLines } from './parseIngredient'
import { normalizeTag } from './text'
import type { Recipe, SourceKind, Step } from './types'

export const MAX_TITLE_LENGTH = 200

export interface NewRecipeInput {
  title?: string
  sourceUrl?: string
  sourceKind: SourceKind
  servings?: number
  ingredients?: Recipe['ingredients']
  steps?: string[]
  tags?: string[]
  status?: Recipe['status']
  notes?: string
  timeMinutes?: number
  rawText?: string
  remoteThumbnailUrl?: string
  imageIds?: string[]
  coverImageId?: string
  isExample?: boolean
}

/** D-003: a title is never empty. */
export function fallbackTitle(kind: SourceKind, now = new Date()): string {
  const date = now.toLocaleDateString('es-AR', { day: 'numeric', month: 'numeric' })
  const from =
    kind === 'photo'
      ? 'Receta en foto'
      : kind === 'text'
        ? 'Receta escrita'
        : `Receta de ${SOURCE_LABELS[kind]}`
  return `${from} · ${date}`
}

export function cleanTitle(title: string | undefined): string {
  return (title ?? '').replace(/\s+/g, ' ').trim().slice(0, MAX_TITLE_LENGTH)
}

export function uniqueTags(tags: string[]): string[] {
  const out: string[] = []
  for (const t of tags) {
    const n = normalizeTag(t)
    if (n && !out.includes(n)) out.push(n)
  }
  return out
}

export function toSteps(texts: string[]): Step[] {
  return texts
    .map((t) => t.trim())
    .filter(Boolean)
    .map((text) => ({ id: newId(), text }))
}

export function createRecipe(input: NewRecipeInput, now = Date.now()): Recipe {
  const title = cleanTitle(input.title) || fallbackTitle(input.sourceKind, new Date(now))
  const recipe: Recipe = {
    id: newId(),
    title,
    sourceKind: input.sourceKind,
    imageIds: input.imageIds ?? [],
    servings: input.servings && input.servings > 0 ? Math.round(input.servings) : 4,
    ingredients: input.ingredients ?? [],
    steps: toSteps(input.steps ?? []),
    tags: uniqueTags(input.tags ?? []),
    status: input.status ?? 'to_try',
    createdAt: now,
    updatedAt: now,
  }
  if (input.sourceUrl) recipe.sourceUrl = input.sourceUrl
  if (input.notes?.trim()) recipe.notes = input.notes.trim()
  if (input.timeMinutes && input.timeMinutes > 0) recipe.timeMinutes = Math.round(input.timeMinutes)
  if (input.rawText?.trim()) recipe.rawText = input.rawText
  if (input.remoteThumbnailUrl) recipe.remoteThumbnailUrl = input.remoteThumbnailUrl
  if (input.coverImageId) recipe.coverImageId = input.coverImageId
  if (input.isExample) recipe.isExample = true
  return recipe
}

/** The deletable sample recipe shown on first use (F7). */
export function exampleRecipe(now = Date.now()): Recipe {
  return createRecipe(
    {
      title: 'Panqueques (ejemplo)',
      sourceKind: 'text',
      servings: 6,
      timeMinutes: 30,
      tags: ['ejemplo', 'dulces'],
      status: 'to_try',
      isExample: true,
      notes:
        'Esta es una receta de ejemplo. Probá cambiar las porciones o abrir el modo cocina. Podés borrarla cuando quieras.',
      ingredients: parseIngredientLines(
        [
          '2 tazas de leche',
          '1 taza de harina 0000',
          '2 huevos',
          '1 cda de manteca derretida',
          '1 pizca de sal',
          'dulce de leche a gusto',
        ].join('\n'),
      ),
      steps: [
        'Batí los huevos con la leche y la manteca derretida.',
        'Agregá la harina y la sal de a poco, batiendo para que no queden grumos.',
        'Dejá reposar la mezcla 15 minutos en la heladera.',
        'Calentá una panquequera con un poquito de manteca y poné un cucharón de mezcla, girando para cubrir el fondo.',
        'Cuando se despegue, dalo vuelta y cociná 30 segundos más.',
        'Rellená con dulce de leche y enrollá.',
      ],
    },
    now,
  )
}
