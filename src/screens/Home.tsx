import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { ScreenHeader } from '../app/AppShell'
import { now } from '../app/clock'
import { useImageUrl, useMeta, useRecipes } from '../app/hooks'
import { setMeta } from '../data/repo'
import { shouldRemindBackup } from '../domain/backup'
import { searchRecipes, tagCounts, type SearchResult } from '../domain/search'
import type { RecipeStatus } from '../domain/types'
import { Button, IconButton } from '../ui/Button'
import { FilterChip } from '../ui/Chip'
import { EmptyState } from '../ui/EmptyState'
import { Icon } from '../ui/Icon'
import { RecipeCard } from '../ui/RecipeCard'
import { RecipeCardSkeleton } from '../ui/Skeleton'
import { TextField } from '../ui/TextField'

const PAGE = 40

const STATUS_FILTERS: Array<{ value: RecipeStatus; label: string }> = [
  { value: 'favorite', label: 'Favoritas' },
  { value: 'made', label: 'La hice' },
  { value: 'to_try', label: 'Por probar' },
]

export default function Home() {
  const recipes = useRecipes()
  const [params, setParams] = useSearchParams()
  // The typed text lives in local state so fast typing never loses keystrokes while the
  // router (which updates in a transition) catches up; the URL just mirrors it.
  const [query, setQuery] = useState(() => params.get('q') ?? '')
  const status = (params.get('estado') as RecipeStatus | null) ?? null
  const tag = params.get('etiqueta')
  const deferredQuery = useDeferredValue(query)
  const signature = `${deferredQuery}|${status ?? ''}|${tag ?? ''}`
  const [page, setPage] = useState({ signature, limit: PAGE })
  const limit = page.signature === signature ? page.limit : PAGE
  const [openedAt] = useState(now)
  const searchRef = useRef<HTMLInputElement>(null)
  const navigate = useNavigate()

  const onboardingDone = useMeta<boolean>('onboardingDone')
  const lastBackupAt = useMeta<number>('lastBackupAt')
  const dismissedAt = useMeta<number>('backupReminderDismissedAt')

  const results = useMemo(
    () => (recipes ? searchRecipes(recipes, deferredQuery, { status, tag }) : []),
    [recipes, deferredQuery, status, tag],
  )
  const tags = useMemo(() => (recipes ? tagCounts(recipes).slice(0, 8) : []), [recipes])

  // "/" focuses search on devices with a keyboard.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (
        e.key === '/' &&
        !(e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement)
      ) {
        e.preventDefault()
        searchRef.current?.focus()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  function update(next: Record<string, string | null>) {
    if ('q' in next) setQuery(next.q ?? '')
    setParams(
      (prev) => {
        const p = new URLSearchParams(prev)
        for (const [k, v] of Object.entries(next)) {
          if (v) p.set(k, v)
          else p.delete(k)
        }
        return p
      },
      { replace: true },
    )
  }

  const loading = recipes === undefined
  const total = recipes?.length ?? 0
  const filtering = Boolean(query.trim() || status || tag)
  const showReminder =
    lastBackupAt !== undefined &&
    dismissedAt !== undefined &&
    shouldRemindBackup({ recipeCount: total, lastBackupAt, dismissedAt, now: openedAt })

  return (
    <main className="mx-auto flex max-w-lg flex-col gap-3 pb-6">
      <ScreenHeader title="Mis recetas">
        <img src={`${import.meta.env.BASE_URL}favicon.svg`} alt="" className="size-9" />
      </ScreenHeader>

      <div className="bg-bg/95 sticky top-0 z-20 flex flex-col gap-2 px-4 pt-1 pb-2 backdrop-blur">
        <form role="search" onSubmit={(e) => e.preventDefault()}>
          <TextField
            ref={searchRef}
            label="Buscar recetas"
            hideLabel
            type="search"
            enterKeyHint="search"
            leadingIcon="search"
            placeholder="Nombre o ingrediente"
            value={query}
            onChange={(e) => update({ q: e.target.value })}
            autoComplete="off"
            trailing={
              query ? (
                <IconButton icon="x" label="Borrar búsqueda" onClick={() => update({ q: null })} />
              ) : undefined
            }
          />
        </form>
        <div
          className="-mx-4 flex [scrollbar-width:none] gap-2 overflow-x-auto px-4 pb-1"
          aria-label="Filtros"
        >
          <FilterChip
            selected={!status && !tag}
            onClick={() => update({ estado: null, etiqueta: null })}
          >
            Todas
          </FilterChip>
          {STATUS_FILTERS.map((f) => (
            <FilterChip
              key={f.value}
              selected={status === f.value}
              icon={f.value === 'favorite' ? 'star' : f.value === 'made' ? 'check' : undefined}
              onClick={() => update({ estado: status === f.value ? null : f.value })}
            >
              {f.label}
            </FilterChip>
          ))}
          {tags.map((t) => (
            <FilterChip
              key={t.tag}
              selected={tag?.toLowerCase() === t.tag.toLowerCase()}
              onClick={() => update({ etiqueta: tag === t.tag ? null : t.tag })}
            >
              #{t.tag}
            </FilterChip>
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-3 px-4">
        {showReminder && (
          <div
            className="bg-warning-bg text-warning-ink flex flex-col rounded-lg py-1 pr-1 pl-3"
            role="note"
          >
            <div className="flex items-start gap-2">
              <Icon name="alert" size={20} className="mt-2.5 shrink-0" />
              <p className="flex-1 py-2 text-sm">
                Hace un tiempo que no hacés una copia de seguridad.
              </p>
              <IconButton
                icon="x"
                label="Descartar recordatorio"
                onClick={() => void setMeta('backupReminderDismissedAt', now())}
              />
            </div>
            <Link
              to="/ajustes"
              className="-mt-2 mb-1 ml-7 min-h-11 content-center self-start rounded-md px-1 text-sm font-bold underline"
            >
              Hacer copia ahora
            </Link>
          </div>
        )}

        {onboardingDone === null && total > 0 && <Welcome />}

        {loading ? (
          <div className="flex flex-col gap-3" aria-busy="true" aria-label="Cargando recetas">
            <RecipeCardSkeleton />
            <RecipeCardSkeleton />
            <RecipeCardSkeleton />
          </div>
        ) : total === 0 ? (
          <div className="bg-surface shadow-card rounded-lg">
            <EmptyState
              title="Todavía no tenés recetas"
              action={
                <Button block size="lg" icon="plus" onClick={() => navigate('/guardar')}>
                  Guardar mi primera receta
                </Button>
              }
            >
              Guardá links de videos, recetas escritas o fotos del cuaderno.
            </EmptyState>
          </div>
        ) : results.length === 0 ? (
          <div className="bg-surface shadow-card rounded-lg">
            <EmptyState
              icon="search"
              title={
                query.trim()
                  ? `No encontramos recetas con “${query.trim()}”`
                  : 'No hay recetas con ese filtro'
              }
            >
              <div className="flex flex-col gap-2 pt-2">
                <Button
                  variant="secondary"
                  onClick={() => update({ q: null, estado: null, etiqueta: null })}
                >
                  Borrar búsqueda
                </Button>
                <Button variant="ghost" icon="plus" onClick={() => navigate('/guardar')}>
                  Guardar una receta nueva
                </Button>
              </div>
            </EmptyState>
          </div>
        ) : (
          <>
            <p className="text-ink-muted text-sm" aria-live="polite">
              {results.length === 1 ? '1 receta' : `${results.length} recetas`}
              {filtering && total !== results.length ? ` de ${total}` : ''}
            </p>
            <ul className="flex flex-col gap-3" aria-label="Recetas">
              {results.slice(0, limit).map((r) => (
                <li key={r.recipe.id}>
                  <RecipeListItem result={r} />
                </li>
              ))}
            </ul>
            {results.length > limit && (
              <Button
                variant="secondary"
                onClick={() => setPage({ signature, limit: limit + PAGE })}
              >
                Ver más recetas ({results.length - limit})
              </Button>
            )}
          </>
        )}

        {!loading && total > 0 && total <= 2 && onboardingDone !== null && !filtering && (
          <Button block size="lg" icon="plus" onClick={() => navigate('/guardar')}>
            Guardar una receta
          </Button>
        )}
      </div>
    </main>
  )
}

function RecipeListItem({ result }: { result: SearchResult }) {
  const r = result.recipe
  const local = useImageUrl(r.coverImageId, 'thumb')
  return (
    <RecipeCard
      recipe={{
        id: r.id,
        title: r.title,
        servings: r.ingredients.length ? r.servings : undefined,
        timeMinutes: r.timeMinutes,
        tags: r.tags,
        status: r.status,
        sourceKind: r.sourceKind,
        thumbnailUrl: local ?? r.remoteThumbnailUrl,
        matchHint: result.matchHint,
      }}
    />
  )
}

function Welcome() {
  const navigate = useNavigate()
  return (
    <section
      aria-labelledby="bienvenida"
      className="bg-primary-soft text-on-primary-soft rounded-lg p-4"
    >
      <h2 id="bienvenida" className="text-lg font-bold">
        ¡Hola! Acá guardás tus recetas.
      </h2>
      <ol className="mt-2 flex list-decimal flex-col gap-1 pl-5">
        <li>
          Tocá <strong>Guardar</strong> y pegá un link, un texto o una foto.
        </li>
        <li>Buscalas después por nombre o ingrediente.</li>
        <li>Ajustá las porciones con un toque.</li>
      </ol>
      <p className="mt-2 text-sm">
        Te dejamos una receta de ejemplo para que pruebes. Podés borrarla cuando quieras.
      </p>
      <div className="mt-3 flex flex-wrap justify-end gap-2">
        <Button
          variant="ghost"
          className="text-on-primary-soft"
          onClick={() => navigate('/guardar')}
        >
          Guardar una receta
        </Button>
        <Button onClick={() => void setMeta('onboardingDone', true)}>Entendido</Button>
      </div>
    </section>
  )
}
