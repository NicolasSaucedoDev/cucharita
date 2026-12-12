import { cleanLine, parseIngredientLine } from './parseIngredient'
import type { Ingredient } from './types'

/**
 * Splits a pasted recipe (from WhatsApp, a blog, notes…) into a title guess,
 * ingredients and steps. Works with or without section headers.
 */

export interface ParsedRecipeText {
  titleGuess?: string
  ingredients: Ingredient[]
  steps: string[]
}

const ING_HEADER =
  /^(ingredientes?|necesitás|necesitas|vas a necesitar|lista de ingredientes)\b[^\p{L}]*$/iu
const STEP_HEADER =
  /^(preparaci[oó]n|procedimiento|pasos?|elaboraci[oó]n|modo de (preparaci[oó]n|hacerlo)|instrucciones|c[oó]mo (se hace|hacerlo))\b[^\p{L}]*$/iu
const STEP_PREFIX = /^(?:paso\s*)?\d{1,2}\s*[.)\-:–]\s*|^paso\s*\d{1,2}\s*/i

const VAGUE_START = /^(un|una)\s+(chorrito|chorro|poco|poquito|puñado|toque|hilo)\b/i
const NUMBERED_STEP = /^(?:paso\s*)?\d{1,2}\s*[.)]\s+\p{L}/iu

function looksLikeIngredient(line: string): boolean {
  if (NUMBERED_STEP.test(line) || line.length > 70) return false
  const ing = parseIngredientLine(line)
  if (!ing) return false
  if (ing.quantity !== null || ing.unit !== null) return true
  return VAGUE_START.test(line)
}

function cleanStep(line: string): string {
  return line.replace(STEP_PREFIX, '').trim()
}

export function parseRecipeText(text: string): ParsedRecipeText {
  const lines = text.split(/\r?\n/).map((l) => l.trim())
  const ingredients: Ingredient[] = []
  const steps: string[] = []
  let titleGuess: string | undefined
  let section: 'none' | 'ingredients' | 'steps' = 'none'
  const hasHeaders = lines.some(
    (l) => ING_HEADER.test(cleanLine(l)) || STEP_HEADER.test(cleanLine(l)),
  )

  for (const raw of lines) {
    const line = cleanLine(raw)
    if (!line) continue
    if (ING_HEADER.test(line)) {
      section = 'ingredients'
      continue
    }
    if (STEP_HEADER.test(line)) {
      section = 'steps'
      continue
    }
    if (section === 'none' && hasHeaders) {
      // Text before the first header: first line is probably the title.
      if (!titleGuess) titleGuess = line.slice(0, 120)
      continue
    }
    if (section === 'ingredients') {
      const ing = parseIngredientLine(line)
      if (ing) ingredients.push(ing)
      continue
    }
    if (section === 'steps') {
      const step = cleanStep(line)
      if (step) steps.push(step)
      continue
    }
    // No headers at all: classify line by line.
    if (looksLikeIngredient(line)) {
      ingredients.push(parseIngredientLine(line)!)
    } else if (!titleGuess && steps.length === 0 && ingredients.length === 0 && line.length <= 80) {
      titleGuess = line
    } else {
      const step = cleanStep(line)
      if (step) steps.push(step)
    }
  }
  return { ...(titleGuess ? { titleGuess } : {}), ingredients, steps }
}
