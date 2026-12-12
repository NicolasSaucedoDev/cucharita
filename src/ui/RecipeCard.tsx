import { useState } from 'react'
import { Link } from 'react-router'
import type { RecipeStatus, SourceKind } from '../domain/types'
import { cx } from './cx'
import { Icon, type IconName } from './Icon'
import { formatMinutes } from '../domain/time'
import { placeholderTone } from './placeholderTone'

export interface RecipeCardData {
  id: string
  title: string
  servings?: number
  timeMinutes?: number
  tags: string[]
  status: RecipeStatus
  sourceKind: SourceKind
  thumbnailUrl?: string
  /** Why this card matched a search when it is not the title ("Lleva: arroz basmati"). */
  matchHint?: string
}

const SOURCE_ICON: Record<SourceKind, IconName> = {
  youtube: 'play',
  tiktok: 'music',
  instagram: 'instagram',
  web: 'globe',
  text: 'text',
  photo: 'camera',
}

export function RecipeCard({ recipe }: { recipe: RecipeCardData }) {
  const [broken, setBroken] = useState<string>()
  const showImage = recipe.thumbnailUrl && broken !== recipe.thumbnailUrl
  const meta = [
    recipe.servings ? `${recipe.servings} porc.` : null,
    recipe.timeMinutes ? formatMinutes(recipe.timeMinutes) : null,
  ].filter(Boolean)

  return (
    <Link
      to={`/receta/${recipe.id}`}
      className="group bg-surface shadow-card hover:bg-surface-2 flex gap-3 rounded-lg p-2 transition-colors duration-150"
    >
      <div className="relative size-20 shrink-0 overflow-hidden rounded-md">
        {showImage ? (
          <img
            src={recipe.thumbnailUrl}
            onError={() => setBroken(recipe.thumbnailUrl)}
            referrerPolicy="no-referrer"
            alt=""
            loading="lazy"
            decoding="async"
            className="size-full object-cover"
          />
        ) : (
          <div
            className={cx(
              'flex size-full items-center justify-center',
              placeholderTone(recipe.title),
            )}
          >
            <Icon name={SOURCE_ICON[recipe.sourceKind]} size={28} />
          </div>
        )}
      </div>
      <div className="flex min-w-0 flex-1 flex-col justify-center gap-1 py-0.5">
        <div className="flex items-start gap-2">
          <h3 className="text-ink line-clamp-2 flex-1 font-semibold break-words">{recipe.title}</h3>
          <StatusBadge status={recipe.status} />
        </div>
        {recipe.matchHint && <p className="text-ink-muted truncate text-sm">{recipe.matchHint}</p>}
        {meta.length > 0 && <p className="text-ink-muted text-sm">{meta.join(' · ')}</p>}
        {recipe.tags.length > 0 && (
          <p className="text-on-primary-soft dark:text-primary truncate text-xs font-medium">
            {recipe.tags.map((t) => `#${t}`).join('  ')}
          </p>
        )}
      </div>
    </Link>
  )
}

export function StatusBadge({ status }: { status: RecipeStatus }) {
  if (status === 'favorite')
    return (
      <span className="text-fav-star shrink-0" title="Favorita">
        <Icon name="star" size={20} filled label="Favorita" />
      </span>
    )
  if (status === 'made')
    return (
      <span className="bg-accent-soft text-accent shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold">
        La hice
      </span>
    )
  return null
}
