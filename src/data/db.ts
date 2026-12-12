import Dexie, { type EntityTable } from 'dexie'
import type { Recipe, RecipeImage } from '../domain/types'

export interface MetaEntry {
  key: string
  value: unknown
}

/**
 * IndexedDB schema. Every change to stores or indexes MUST add a new
 * `this.version(n)` block (never edit an old one) plus an `.upgrade()` when
 * existing data needs to be transformed. See docs/DECISIONES.md (D-030).
 */
export class CucharitaDB extends Dexie {
  recipes!: EntityTable<Recipe, 'id'>
  images!: EntityTable<RecipeImage, 'id'>
  meta!: EntityTable<MetaEntry, 'key'>

  constructor(name = 'cucharita') {
    super(name)
    // v1 — initial schema.
    this.version(1).stores({
      recipes: 'id, status, createdAt, updatedAt, *tags',
      images: 'id, recipeId',
      meta: 'key',
    })
    // Example for future migrations:
    // this.version(2).stores({ recipes: 'id, status, createdAt, updatedAt, *tags, lastCookedAt' })
    //   .upgrade((tx) => tx.table('recipes').toCollection().modify((r) => { r.lastCookedAt ??= null }))
  }
}

export const SCHEMA_VERSION = 1

export const db = new CucharitaDB()
