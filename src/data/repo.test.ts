import { beforeEach, describe, expect, it, vi } from 'vitest'
import { parseBackup } from '../domain/backup'
import { createRecipe } from '../domain/recipe'
import { buildBackup } from './backupIO'
import { CucharitaDB, SCHEMA_VERSION, db } from './db'
import {
  StorageFullError,
  addRecipe,
  applyImport,
  deleteAllData,
  deleteRecipe,
  getImagesFor,
  getMeta,
  getRecipe,
  listRecipes,
  previewImport,
  restoreRecipe,
  saveRecipe,
  seedExampleIfFirstRun,
  setMeta,
  storageSummary,
  updateRecipe,
} from './repo'

const img = (n: number) => ({
  blob: new Blob([`full-${n}`], { type: 'image/webp' }),
  thumbBlob: new Blob([`thumb-${n}`], { type: 'image/webp' }),
  width: 100,
  height: 80,
})

beforeEach(async () => {
  await db.delete()
  await db.open()
})

describe('schema', () => {
  it('opens at the current version with the expected stores', async () => {
    expect(db.verno).toBe(SCHEMA_VERSION)
    expect(db.tables.map((t) => t.name).sort()).toEqual(['images', 'meta', 'recipes'])
  })

  it('can open a fresh named database', async () => {
    const other = new CucharitaDB('cucharita-test-other')
    await other.open()
    expect(other.isOpen()).toBe(true)
    await other.delete()
  })
})

describe('recipes', () => {
  it('adds with photos, sets the cover, and lists', async () => {
    const r = await addRecipe(createRecipe({ sourceKind: 'photo', title: 'Pastafrola' }), [
      img(1),
      img(2),
    ])
    expect(r.imageIds).toHaveLength(2)
    expect(r.coverImageId).toBe(r.imageIds[0])
    expect(await getImagesFor(r.id)).toHaveLength(2)
    expect((await listRecipes()).map((x) => x.title)).toEqual(['Pastafrola'])
  })

  it('updates fields and bumps updatedAt', async () => {
    const r = await addRecipe(createRecipe({ sourceKind: 'text', title: 'A' }, 1))
    await updateRecipe(r.id, { status: 'favorite' })
    const after = await getRecipe(r.id)
    expect(after?.status).toBe('favorite')
    expect(after!.updatedAt).toBeGreaterThan(1)
  })

  it('saves edits, adding and removing photos and fixing the cover', async () => {
    const r = await addRecipe(createRecipe({ sourceKind: 'photo', title: 'A' }), [img(1)])
    const saved = await saveRecipe({ ...r, title: 'B' }, [img(2)], [r.imageIds[0]!])
    expect(saved.title).toBe('B')
    expect(saved.imageIds).toHaveLength(1)
    expect(saved.coverImageId).toBe(saved.imageIds[0])
    const noPhotos = await saveRecipe(saved, [], saved.imageIds)
    expect(noPhotos.coverImageId).toBeUndefined()
  })

  it('deletes and restores (undo)', async () => {
    const r = await addRecipe(createRecipe({ sourceKind: 'photo', title: 'A' }), [img(1)])
    const deleted = await deleteRecipe(r.id)
    expect(await getRecipe(r.id)).toBeUndefined()
    expect(await getImagesFor(r.id)).toHaveLength(0)
    await restoreRecipe(deleted!)
    expect(await getRecipe(r.id)).toBeTruthy()
    expect(await getImagesFor(r.id)).toHaveLength(1)
    expect(await deleteRecipe('nope')).toBeNull()
  })

  it('deletes everything', async () => {
    await addRecipe(createRecipe({ sourceKind: 'text', title: 'A' }), [img(1)])
    await deleteAllData()
    expect(await listRecipes()).toEqual([])
  })
})

describe('first run', () => {
  it('seeds the example once and only on an empty database', async () => {
    expect(await seedExampleIfFirstRun()).toBe(true)
    expect(await seedExampleIfFirstRun()).toBe(false)
    const list = await listRecipes()
    expect(list).toHaveLength(1)
    expect(list[0]!.isExample).toBe(true)
  })

  it('does not seed when there is already data', async () => {
    await addRecipe(createRecipe({ sourceKind: 'text', title: 'Mía' }))
    expect(await seedExampleIfFirstRun()).toBe(false)
    expect(await listRecipes()).toHaveLength(1)
  })
})

describe('meta', () => {
  it('stores small values', async () => {
    expect(await getMeta('lastBackupAt')).toBeUndefined()
    await setMeta('lastBackupAt', 123)
    expect(await getMeta<number>('lastBackupAt')).toBe(123)
  })
})

describe('backup round trip', () => {
  it('exports, wipes and imports without losing anything', async () => {
    const a = await addRecipe(
      createRecipe({ sourceKind: 'photo', title: 'Con foto', tags: ['x'] }),
      [img(1)],
    )
    const b = await addRecipe(
      createRecipe({ sourceKind: 'text', title: 'Sin foto', steps: ['uno'] }),
    )
    const json = JSON.stringify(await buildBackup())
    await deleteAllData()

    const preview = await previewImport(parseBackup(json))
    expect(preview.plan.toAdd).toHaveLength(2)
    const result = await applyImport(preview)
    expect(result).toEqual({ added: 2, updated: 0 })

    const restored = await getRecipe(a.id)
    expect(restored).toEqual(a)
    expect(await getRecipe(b.id)).toEqual(b)
    const images = await getImagesFor(a.id)
    expect(images).toHaveLength(1)
    expect(await images[0]!.blob.text()).toBe('full-1')
  })

  it('merges without duplicating', async () => {
    await addRecipe(createRecipe({ sourceKind: 'text', title: 'A' }))
    const json = JSON.stringify(await buildBackup())
    const again = await previewImport(parseBackup(json))
    expect(again.plan.toAdd).toHaveLength(0)
    expect(again.plan.unchanged).toBe(1)
    await applyImport(again)
    expect(await listRecipes()).toHaveLength(1)
  })
})

describe('storage', () => {
  it('summarizes counts even without the Storage API', async () => {
    await addRecipe(createRecipe({ sourceKind: 'text', title: 'A' }), [img(1)])
    const s = await storageSummary()
    expect(s.recipes).toBe(1)
    expect(s.images).toBe(1)
  })

  it('has a friendly storage-full error', () => {
    expect(new StorageFullError().message).toMatch(/No hay más espacio/)
  })

  it('turns a quota error while saving into StorageFullError and keeps data intact', async () => {
    await addRecipe(createRecipe({ sourceKind: 'text', title: 'Antes' }))
    const quota = Object.assign(new Error('quota'), { name: 'QuotaExceededError' })
    const spy = vi.spyOn(db, 'transaction').mockRejectedValueOnce(quota)
    await expect(
      addRecipe(createRecipe({ sourceKind: 'text', title: 'Grande' }), [img(1)]),
    ).rejects.toBeInstanceOf(StorageFullError)
    spy.mockRestore()
    const all = await listRecipes()
    expect(all.map((r) => r.title)).toEqual(['Antes'])
  })

  it('recognizes a quota error wrapped by Dexie', async () => {
    const inner = Object.assign(new Error('quota'), { name: 'QuotaExceededError' })
    const wrapped = Object.assign(new Error('AbortError'), { name: 'AbortError', inner })
    const spy = vi.spyOn(db, 'transaction').mockRejectedValueOnce(wrapped)
    await expect(
      saveRecipe(createRecipe({ sourceKind: 'text', title: 'X' })),
    ).rejects.toBeInstanceOf(StorageFullError)
    spy.mockRestore()
  })

  it('does not hide unrelated errors', async () => {
    const spy = vi.spyOn(db, 'transaction').mockRejectedValueOnce(new TypeError('boom'))
    await expect(
      addRecipe(createRecipe({ sourceKind: 'text', title: 'X' })),
    ).rejects.toBeInstanceOf(TypeError)
    spy.mockRestore()
  })
})
