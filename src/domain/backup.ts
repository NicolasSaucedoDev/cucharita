import type { Recipe } from './types'

/**
 * Backup file format and pure merge logic. The file is a single JSON object
 * with images embedded as data URLs so it can be shared as one file.
 */

export const BACKUP_APP = 'cucharita'
export const BACKUP_FORMAT_VERSION = 1

export interface BackupImage {
  id: string
  recipeId: string
  dataUrl: string
  thumbDataUrl: string
  width: number
  height: number
  createdAt: number
}

export interface BackupFile {
  app: typeof BACKUP_APP
  formatVersion: number
  exportedAt: number
  recipes: Recipe[]
  images: BackupImage[]
}

export class BackupError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'BackupError'
  }
}

const STATUSES = new Set(['to_try', 'made', 'favorite'])
const KINDS = new Set(['youtube', 'tiktok', 'instagram', 'web', 'text', 'photo'])

function isObject(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v)
}

/** Validates and normalizes a recipe coming from a file. Returns null if unusable. */
function sanitizeRecipe(raw: unknown): Recipe | null {
  if (!isObject(raw)) return null
  if (typeof raw.id !== 'string' || !raw.id || typeof raw.title !== 'string') return null
  const now = Date.now()
  const num = (v: unknown, fallback: number) =>
    typeof v === 'number' && Number.isFinite(v) ? v : fallback
  const strArr = (v: unknown) =>
    Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []
  const ingredients = Array.isArray(raw.ingredients)
    ? raw.ingredients.filter(
        (i): i is Recipe['ingredients'][number] =>
          isObject(i) && typeof i.id === 'string' && typeof i.name === 'string',
      )
    : []
  const steps = Array.isArray(raw.steps)
    ? raw.steps.filter(
        (s): s is Recipe['steps'][number] =>
          isObject(s) && typeof s.text === 'string' && typeof s.id === 'string',
      )
    : []
  const recipe: Recipe = {
    id: raw.id,
    title: raw.title,
    sourceKind: KINDS.has(raw.sourceKind as string)
      ? (raw.sourceKind as Recipe['sourceKind'])
      : 'text',
    imageIds: strArr(raw.imageIds),
    servings: Math.max(1, num(raw.servings, 4)),
    ingredients,
    steps,
    tags: strArr(raw.tags),
    status: STATUSES.has(raw.status as string) ? (raw.status as Recipe['status']) : 'to_try',
    createdAt: num(raw.createdAt, now),
    updatedAt: num(raw.updatedAt, num(raw.createdAt, now)),
  }
  if (typeof raw.sourceUrl === 'string') recipe.sourceUrl = raw.sourceUrl
  if (typeof raw.coverImageId === 'string') recipe.coverImageId = raw.coverImageId
  if (typeof raw.remoteThumbnailUrl === 'string') recipe.remoteThumbnailUrl = raw.remoteThumbnailUrl
  if (typeof raw.notes === 'string') recipe.notes = raw.notes
  if (typeof raw.timeMinutes === 'number') recipe.timeMinutes = raw.timeMinutes
  if (typeof raw.rawText === 'string') recipe.rawText = raw.rawText
  if (raw.isExample === true) recipe.isExample = true
  return recipe
}

function sanitizeImage(raw: unknown): BackupImage | null {
  if (!isObject(raw)) return null
  const { id, recipeId, dataUrl, thumbDataUrl } = raw
  if (typeof id !== 'string' || typeof recipeId !== 'string') return null
  if (typeof dataUrl !== 'string' || !dataUrl.startsWith('data:image/')) return null
  return {
    id,
    recipeId,
    dataUrl,
    thumbDataUrl:
      typeof thumbDataUrl === 'string' && thumbDataUrl.startsWith('data:image/')
        ? thumbDataUrl
        : dataUrl,
    width: typeof raw.width === 'number' ? raw.width : 0,
    height: typeof raw.height === 'number' ? raw.height : 0,
    createdAt: typeof raw.createdAt === 'number' ? raw.createdAt : Date.now(),
  }
}

/** Parses the text of a backup file. Throws BackupError with a user-facing message. */
export function parseBackup(text: string): BackupFile {
  let data: unknown
  try {
    data = JSON.parse(text)
  } catch {
    throw new BackupError(
      'Este archivo no es una copia de Cucharita o está dañado. No se cambió nada.',
    )
  }
  if (!isObject(data) || data.app !== BACKUP_APP || !Array.isArray(data.recipes)) {
    throw new BackupError(
      'Este archivo no es una copia de Cucharita o está dañado. No se cambió nada.',
    )
  }
  const version = typeof data.formatVersion === 'number' ? data.formatVersion : 0
  if (version > BACKUP_FORMAT_VERSION) {
    throw new BackupError(
      'Esta copia es de una versión más nueva de Cucharita. Actualizá la app y probá de nuevo.',
    )
  }
  const recipes = data.recipes.map(sanitizeRecipe).filter((r): r is Recipe => r !== null)
  const images = Array.isArray(data.images)
    ? data.images.map(sanitizeImage).filter((i): i is BackupImage => i !== null)
    : []
  return {
    app: BACKUP_APP,
    formatVersion: version,
    exportedAt: typeof data.exportedAt === 'number' ? data.exportedAt : 0,
    recipes,
    images,
  }
}

export interface MergePlan {
  toAdd: Recipe[]
  toUpdate: Recipe[]
  unchanged: number
}

/**
 * Decides what an import does: new ids are added; existing ids are replaced
 * only when the incoming copy is newer. Nothing is ever deleted.
 */
export function planMerge(existing: Map<string, number>, incoming: Recipe[]): MergePlan {
  const plan: MergePlan = { toAdd: [], toUpdate: [], unchanged: 0 }
  const seen = new Set<string>()
  for (const r of incoming) {
    if (seen.has(r.id)) continue
    seen.add(r.id)
    const current = existing.get(r.id)
    if (current === undefined) plan.toAdd.push(r)
    else if (r.updatedAt > current) plan.toUpdate.push(r)
    else plan.unchanged++
  }
  return plan
}

export function backupFileName(date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `cucharita-copia-${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}.json`
}

/** Backup reminder rule (D-013). */
export function shouldRemindBackup(opts: {
  recipeCount: number
  lastBackupAt: number | null
  dismissedAt: number | null
  now: number
}): boolean {
  const DAY = 86_400_000
  if (opts.recipeCount < 5) return false
  if (opts.dismissedAt !== null && opts.now - opts.dismissedAt < 14 * DAY) return false
  return opts.lastBackupAt === null || opts.now - opts.lastBackupAt >= 30 * DAY
}

export function daysSince(ts: number | null, now = Date.now()): number | null {
  return ts === null ? null : Math.floor((now - ts) / 86_400_000)
}
