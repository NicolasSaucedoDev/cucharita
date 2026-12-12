import { normalize } from './text'
import type { Recipe, RecipeStatus } from './types'

/**
 * In-memory search over recipes. Matches title, ingredient names and tags,
 * ignoring case and accents. Every query word must match somewhere.
 */

export interface SearchFilters {
  status?: RecipeStatus | null
  tag?: string | null
}

export interface SearchResult {
  recipe: Recipe
  score: number
  /** Present when the match was not in the title: "Lleva: arroz basmati" / "Etiqueta: arroz". */
  matchHint?: string
}

interface IndexedRecipe {
  recipe: Recipe
  title: string
  ingredients: Array<{ raw: string; norm: string }>
  tags: Array<{ raw: string; norm: string }>
}

const STATUS_RANK: Record<RecipeStatus, number> = { favorite: 0, made: 1, to_try: 2 }

// Cache normalized fields per recipe object version.
const cache = new WeakMap<Recipe, IndexedRecipe>()

function indexRecipe(recipe: Recipe): IndexedRecipe {
  let entry = cache.get(recipe)
  if (!entry) {
    entry = {
      recipe,
      title: normalize(recipe.title),
      ingredients: recipe.ingredients
        .filter((i) => i.name)
        .map((i) => ({ raw: i.name, norm: normalize(i.name) })),
      tags: recipe.tags.map((t) => ({ raw: t, norm: normalize(t) })),
    }
    cache.set(recipe, entry)
  }
  return entry
}

function scoreRecipe(entry: IndexedRecipe, words: string[]): SearchResult | null {
  let score = 0
  let hint: string | undefined
  for (const word of words) {
    let best = 0
    if (entry.title.includes(word)) {
      best = entry.title.startsWith(word) || entry.title.includes(' ' + word) ? 4 : 3
    }
    const tag = entry.tags.find((t) => t.norm.includes(word))
    if (tag && best < 2) {
      best = 2
      hint ??= `Etiqueta: #${tag.raw}`
    }
    const ing = entry.ingredients.find((i) => i.norm.includes(word))
    if (ing && best < 1) {
      best = 1
      hint ??= `Lleva: ${ing.raw}`
    }
    if (ing && best >= 2 && best < 3 && !hint?.startsWith('Lleva')) {
      // A tag already explains it; ingredient adds nothing visible.
    }
    if (best === 0) return null
    score += best
  }
  const titleMatchedAll = words.every((w) => entry.title.includes(w))
  return { recipe: entry.recipe, score, ...(titleMatchedAll || !hint ? {} : { matchHint: hint }) }
}

function compare(a: SearchResult, b: SearchResult): number {
  return (
    STATUS_RANK[a.recipe.status] - STATUS_RANK[b.recipe.status] ||
    b.score - a.score ||
    b.recipe.updatedAt - a.recipe.updatedAt
  )
}

export function searchRecipes(
  recipes: Recipe[],
  query: string,
  filters: SearchFilters = {},
): SearchResult[] {
  const words = normalize(query).replace(/#/g, '').split(' ').filter(Boolean)
  const tagFilter = filters.tag ? normalize(filters.tag) : null
  const results: SearchResult[] = []
  for (const recipe of recipes) {
    if (filters.status && recipe.status !== filters.status) continue
    const entry = indexRecipe(recipe)
    if (tagFilter && !entry.tags.some((t) => t.norm === tagFilter)) continue
    if (words.length === 0) {
      results.push({ recipe, score: 0 })
      continue
    }
    const r = scoreRecipe(entry, words)
    if (r) results.push(r)
  }
  if (words.length === 0) {
    // Browsing: favorites first, then newest.
    return results.sort(
      (a, b) =>
        STATUS_RANK[a.recipe.status] - STATUS_RANK[b.recipe.status] ||
        b.recipe.createdAt - a.recipe.createdAt,
    )
  }
  return results.sort(compare)
}

/** All tags with how many recipes use them, most used first. */
export function tagCounts(recipes: Recipe[]): Array<{ tag: string; count: number }> {
  const counts = new Map<string, { tag: string; count: number }>()
  for (const r of recipes) {
    for (const t of r.tags) {
      const key = normalize(t)
      const entry = counts.get(key)
      if (entry) entry.count++
      else counts.set(key, { tag: t, count: 1 })
    }
  }
  return [...counts.values()].sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag, 'es'))
}
