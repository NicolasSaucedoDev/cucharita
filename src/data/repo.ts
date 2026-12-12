import { planMerge, type BackupFile, type MergePlan } from '../domain/backup'
import { exampleRecipe } from '../domain/recipe'
import type { Recipe, RecipeImage } from '../domain/types'
import { db } from './db'

/** Thin persistence layer over Dexie. UI code talks to this, not to Dexie directly. */

export class StorageFullError extends Error {
  constructor() {
    super('No hay más espacio en este celular. Hacé una copia y borrá fotos que no uses.')
    this.name = 'StorageFullError'
  }
}

function isQuotaError(e: unknown): boolean {
  if (!(e instanceof Error)) return false
  const inner = (e as { inner?: unknown }).inner
  return (
    e.name === 'QuotaExceededError' ||
    (inner instanceof Error && inner.name === 'QuotaExceededError') ||
    /quota/i.test(e.message)
  )
}

async function guard<T>(fn: () => Promise<T>): Promise<T> {
  try {
    return await fn()
  } catch (e) {
    if (isQuotaError(e)) throw new StorageFullError()
    throw e
  }
}

export interface NewImage {
  blob: Blob
  thumbBlob: Blob
  width: number
  height: number
}

export function getRecipe(id: string): Promise<Recipe | undefined> {
  return db.recipes.get(id)
}

export function listRecipes(): Promise<Recipe[]> {
  return db.recipes.toArray()
}

/** Stores a new recipe and its photos atomically. The first photo becomes the cover. */
export function addRecipe(recipe: Recipe, images: NewImage[] = []): Promise<Recipe> {
  return guard(() =>
    db.transaction('rw', db.recipes, db.images, async () => {
      const rows: RecipeImage[] = images.map((img, i) => ({
        id: `${recipe.id}-img-${Date.now().toString(36)}-${i}`,
        recipeId: recipe.id,
        createdAt: Date.now(),
        ...img,
      }))
      const stored: Recipe = {
        ...recipe,
        imageIds: [...recipe.imageIds, ...rows.map((r) => r.id)],
        coverImageId: recipe.coverImageId ?? rows[0]?.id,
      }
      if (!stored.coverImageId) delete stored.coverImageId
      await db.images.bulkAdd(rows)
      await db.recipes.add(stored)
      return stored
    }),
  )
}

export function updateRecipe(id: string, changes: Partial<Omit<Recipe, 'id'>>): Promise<number> {
  return guard(() => db.recipes.update(id, { ...changes, updatedAt: Date.now() }))
}

/** Replaces a recipe (used by the editor) and syncs its photos. */
export function saveRecipe(
  recipe: Recipe,
  newImages: NewImage[] = [],
  removedImageIds: string[] = [],
): Promise<Recipe> {
  return guard(() =>
    db.transaction('rw', db.recipes, db.images, async () => {
      const rows: RecipeImage[] = newImages.map((img, i) => ({
        id: `${recipe.id}-img-${Date.now().toString(36)}-${i}`,
        recipeId: recipe.id,
        createdAt: Date.now(),
        ...img,
      }))
      if (removedImageIds.length) await db.images.bulkDelete(removedImageIds)
      if (rows.length) await db.images.bulkAdd(rows)
      const imageIds = [
        ...recipe.imageIds.filter((i) => !removedImageIds.includes(i)),
        ...rows.map((r) => r.id),
      ]
      let coverImageId = recipe.coverImageId
      if (coverImageId && !imageIds.includes(coverImageId)) coverImageId = undefined
      coverImageId ??= imageIds[0]
      const stored: Recipe = { ...recipe, imageIds, updatedAt: Date.now() }
      if (coverImageId) stored.coverImageId = coverImageId
      else delete stored.coverImageId
      await db.recipes.put(stored)
      return stored
    }),
  )
}

export interface DeletedRecipe {
  recipe: Recipe
  images: RecipeImage[]
}

export async function deleteRecipe(id: string): Promise<DeletedRecipe | null> {
  return db.transaction('rw', db.recipes, db.images, async () => {
    const recipe = await db.recipes.get(id)
    if (!recipe) return null
    const images = await db.images.where('recipeId').equals(id).toArray()
    await db.images.where('recipeId').equals(id).delete()
    await db.recipes.delete(id)
    return { recipe, images }
  })
}

/** Undo for deleteRecipe. */
export function restoreRecipe(deleted: DeletedRecipe): Promise<void> {
  return guard(() =>
    db.transaction('rw', db.recipes, db.images, async () => {
      await db.images.bulkPut(deleted.images)
      await db.recipes.put(deleted.recipe)
    }),
  )
}

export function getImage(id: string): Promise<RecipeImage | undefined> {
  return db.images.get(id)
}

export function getImagesFor(recipeId: string): Promise<RecipeImage[]> {
  return db.images.where('recipeId').equals(recipeId).toArray()
}

export async function deleteAllData(): Promise<void> {
  await db.transaction('rw', db.recipes, db.images, async () => {
    await db.recipes.clear()
    await db.images.clear()
  })
}

// ---------- meta (small key/value settings) ----------

export type MetaKey =
  'lastBackupAt' | 'backupReminderDismissedAt' | 'onboardingDone' | 'exampleSeeded'

export async function getMeta<T>(key: MetaKey): Promise<T | undefined> {
  return (await db.meta.get(key))?.value as T | undefined
}

export async function setMeta(key: MetaKey, value: unknown): Promise<void> {
  await db.meta.put({ key, value })
}

/** Adds the example recipe the very first time the app runs (F7). */
export async function seedExampleIfFirstRun(): Promise<boolean> {
  return db.transaction('rw', db.recipes, db.meta, async () => {
    const seeded = await db.meta.get('exampleSeeded')
    if (seeded) return false
    await db.meta.put({ key: 'exampleSeeded', value: true })
    if ((await db.recipes.count()) > 0) return false
    await db.recipes.add(exampleRecipe())
    return true
  })
}

// ---------- import / export ----------

export interface ImportPreview {
  file: BackupFile
  plan: MergePlan
}

export async function previewImport(file: BackupFile): Promise<ImportPreview> {
  const existing = new Map<string, number>()
  await db.recipes.each((r) => existing.set(r.id, r.updatedAt))
  return { file, plan: planMerge(existing, file.recipes) }
}

export function dataUrlToBlob(dataUrl: string): Blob {
  const comma = dataUrl.indexOf(',')
  const header = dataUrl.slice(5, comma)
  const type = header.split(';')[0] || 'application/octet-stream'
  const data = dataUrl.slice(comma + 1)
  if (!header.includes(';base64')) return new Blob([decodeURIComponent(data)], { type })
  const binary = atob(data)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
  return new Blob([bytes], { type })
}

export async function applyImport({
  file,
  plan,
}: ImportPreview): Promise<{ added: number; updated: number }> {
  const touched = new Set([...plan.toAdd, ...plan.toUpdate].map((r) => r.id))
  const images: RecipeImage[] = []
  for (const img of file.images) {
    if (!touched.has(img.recipeId)) continue
    images.push({
      id: img.id,
      recipeId: img.recipeId,
      blob: dataUrlToBlob(img.dataUrl),
      thumbBlob: dataUrlToBlob(img.thumbDataUrl),
      width: img.width,
      height: img.height,
      createdAt: img.createdAt,
    })
  }
  await guard(() =>
    db.transaction('rw', db.recipes, db.images, async () => {
      await db.images.bulkPut(images)
      await db.recipes.bulkPut([...plan.toAdd, ...plan.toUpdate])
    }),
  )
  return { added: plan.toAdd.length, updated: plan.toUpdate.length }
}

export async function storageSummary(): Promise<{
  recipes: number
  images: number
  usage?: number
  quota?: number
  persisted?: boolean
}> {
  const [recipes, images] = await Promise.all([db.recipes.count(), db.images.count()])
  const result: {
    recipes: number
    images: number
    usage?: number
    quota?: number
    persisted?: boolean
  } = { recipes, images }
  try {
    const est = await navigator.storage?.estimate?.()
    if (est?.usage !== undefined) result.usage = est.usage
    if (est?.quota !== undefined) result.quota = est.quota
    const persisted = await navigator.storage?.persisted?.()
    if (persisted !== undefined) result.persisted = persisted
  } catch {
    // Storage API not available.
  }
  return result
}

/** D-019: ask the browser not to evict our data. Safe to call many times. */
export async function requestPersistentStorage(): Promise<boolean> {
  try {
    if (await navigator.storage?.persisted?.()) return true
    return (await navigator.storage?.persist?.()) ?? false
  } catch {
    return false
  }
}
