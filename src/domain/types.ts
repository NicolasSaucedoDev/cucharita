/** Core domain model. Pure data, no React or storage concerns. */

export type RecipeStatus = 'to_try' | 'made' | 'favorite'

export type SourceKind = 'youtube' | 'tiktok' | 'instagram' | 'web' | 'text' | 'photo'

/** Canonical unit ids. `null` unit means "counted" items (3 huevos) or no unit. */
export type UnitId =
  | 'taza'
  | 'cda'
  | 'cdita'
  | 'pizca'
  | 'g'
  | 'kg'
  | 'ml'
  | 'l'
  | 'cc'
  | 'unidad'
  | 'diente'
  | 'lata'
  | 'paquete'
  | 'a_gusto'

export interface Quantity {
  /** Main amount (lower bound for ranges like "3-4"). */
  value: number
  /** Upper bound for ranges ("3-4 papas"); undefined for single values. */
  max?: number
}

export interface Ingredient {
  id: string
  quantity: Quantity | null
  unit: UnitId | null
  name: string
  note?: string
  /** False for "a gusto", "pizca", "un chorrito"… which never scale. */
  scalable: boolean
}

export interface Step {
  id: string
  text: string
}

export interface Recipe {
  id: string
  title: string
  sourceUrl?: string
  sourceKind: SourceKind
  /** Id of the image used as cover (see RecipeImage), if any. */
  coverImageId?: string
  /** Remote thumbnail (e.g. YouTube) used when there is no local cover. */
  remoteThumbnailUrl?: string
  imageIds: string[]
  servings: number
  ingredients: Ingredient[]
  steps: Step[]
  tags: string[]
  status: RecipeStatus
  notes?: string
  timeMinutes?: number
  /** Raw pasted text kept so nothing the user typed is ever lost. */
  rawText?: string
  isExample?: boolean
  createdAt: number
  updatedAt: number
}

export interface RecipeImage {
  id: string
  recipeId: string
  blob: Blob
  thumbBlob: Blob
  width: number
  height: number
  createdAt: number
}

export const STATUS_LABELS: Record<RecipeStatus, string> = {
  to_try: 'Por probar',
  made: 'La hice',
  favorite: 'Favorita',
}
