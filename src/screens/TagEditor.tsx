import { useState } from 'react'
import { normalizeTag } from '../domain/text'
import { TagChip } from '../ui/Chip'
import { TextField } from '../ui/TextField'

interface TagEditorProps {
  tags: string[]
  onChange: (tags: string[]) => void
  suggestions: string[]
}

/** Free tags: type and press Enter or comma; existing tags are suggested (heuristic 6). */
export function TagEditor({ tags, onChange, suggestions }: TagEditorProps) {
  const [input, setInput] = useState('')

  function add(raw: string) {
    const parts = raw.split(',').map(normalizeTag).filter(Boolean)
    const next = [...tags]
    for (const p of parts) if (!next.includes(p)) next.push(p)
    if (next.length !== tags.length) onChange(next)
    setInput('')
  }

  const q = normalizeTag(input)
  const visibleSuggestions = suggestions
    .map(normalizeTag)
    .filter((s, i, arr) => arr.indexOf(s) === i && !tags.includes(s) && (!q || s.includes(q)))
    .slice(0, 6)

  return (
    <div className="flex flex-col gap-2">
      <TextField
        label="Etiquetas"
        value={input}
        placeholder="Ej: pastas, rápidas"
        enterKeyHint="done"
        autoCapitalize="none"
        hint="Escribí y tocá Enter o poné una coma."
        onChange={(e) => {
          const v = e.target.value
          if (v.includes(',')) add(v)
          else setInput(v)
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault()
            if (input.trim()) add(input)
          } else if (e.key === 'Backspace' && !input && tags.length) {
            onChange(tags.slice(0, -1))
          }
        }}
        onBlur={() => input.trim() && add(input)}
      />
      {tags.length > 0 && (
        <ul className="flex flex-wrap gap-2" aria-label="Etiquetas elegidas">
          {tags.map((t) => (
            <li key={t}>
              <TagChip size="md" onRemove={() => onChange(tags.filter((x) => x !== t))}>
                {t}
              </TagChip>
            </li>
          ))}
        </ul>
      )}
      {visibleSuggestions.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-ink-muted text-sm">Usadas antes:</span>
          {visibleSuggestions.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => add(s)}
              className="border-line-strong text-ink hover:bg-surface-2 min-h-11 rounded-full border border-dashed px-3 text-sm font-medium"
            >
              + #{s}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
