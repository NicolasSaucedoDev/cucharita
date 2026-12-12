import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { useGoBack, useScaleFactor } from '../app/navigation'
import { useImageUrl, useRecipe } from '../app/hooks'
import { deleteRecipe, restoreRecipe, updateRecipe } from '../data/repo'
import { formatDecimal } from '../domain/format'
import { sourceLinkLabel } from '../domain/links'
import { readQuantity } from '../domain/numbers'
import {
  compatibleUnits,
  factorForServings,
  factorFromIngredient,
  presentIngredient,
  scaledServings,
} from '../domain/scale'
import { formatMinutes } from '../domain/time'
import type { Ingredient, Recipe, RecipeStatus, UnitId } from '../domain/types'
import { UNITS } from '../domain/units'
import { BottomSheet } from '../ui/BottomSheet'
import { Button, IconButton } from '../ui/Button'
import { FilterChip, TagChip } from '../ui/Chip'
import { cx } from '../ui/cx'
import { EmptyState } from '../ui/EmptyState'
import { Icon, type IconName } from '../ui/Icon'
import { SegmentedControl } from '../ui/SegmentedControl'
import { Skeleton } from '../ui/Skeleton'
import { TextField } from '../ui/TextField'
import { useToast } from '../ui/toast-context'
import { placeholderTone } from '../ui/placeholderTone'

const SOURCE_ICONS: Record<Recipe['sourceKind'], IconName> = {
  youtube: 'play',
  tiktok: 'music',
  instagram: 'instagram',
  web: 'globe',
  text: 'text',
  photo: 'camera',
}

const QUICK_FACTORS: Array<[number, string, string]> = [
  [0.25, '×¼', 'un cuarto'],
  [0.5, '×½', 'la mitad'],
  [2, '×2', 'el doble'],
  [3, '×3', 'el triple'],
]

export default function Detail() {
  const { id } = useParams()
  const recipe = useRecipe(id)
  const goBack = useGoBack()

  if (recipe === undefined) {
    return (
      <main className="mx-auto flex max-w-lg flex-col gap-4 p-4" aria-busy="true">
        <Skeleton className="h-56 w-full" />
        <Skeleton className="h-8 w-3/4" />
        <Skeleton className="h-4 w-1/2" />
      </main>
    )
  }
  if (recipe === null) {
    return (
      <main className="mx-auto max-w-lg p-4">
        <EmptyState
          icon="search"
          title="No encontramos esta receta"
          action={
            <Button block onClick={goBack}>
              Volver a mis recetas
            </Button>
          }
        >
          Puede que la hayas borrado.
        </EmptyState>
      </main>
    )
  }
  return <RecipeView recipe={recipe} />
}

function RecipeView({ recipe }: { recipe: Recipe }) {
  const navigate = useNavigate()
  const toast = useToast()
  const goBack = useGoBack()
  const [factor, setFactor] = useScaleFactor()
  const [sheetFor, setSheetFor] = useState<Ingredient | null>(null)
  const [openInfo, setOpenInfo] = useState<string | null>(null)
  const cover = useImageUrl(recipe.coverImageId, 'full')
  const [brokenCover, setBrokenCover] = useState<string>()
  const candidate = cover ?? recipe.remoteThumbnailUrl
  const coverUrl = candidate && candidate !== brokenCover ? candidate : undefined

  const hasScalable = recipe.ingredients.some((i) => i.scalable)
  const presented = useMemo(
    () => recipe.ingredients.map((i) => ({ ing: i, p: presentIngredient(i, factor) })),
    [recipe.ingredients, factor],
  )
  const servings = scaledServings(recipe.servings, factor)
  const scaled = Math.abs(factor - 1) > 1e-9
  const otherImages = recipe.imageIds.filter((i) => i !== recipe.coverImageId)

  async function remove() {
    const deleted = await deleteRecipe(recipe.id)
    navigate('/', { replace: true })
    if (deleted)
      toast.show({
        message: 'Receta borrada',
        actionLabel: 'Deshacer',
        onAction: () => void restoreRecipe(deleted),
      })
  }

  async function setStatus(status: RecipeStatus) {
    await updateRecipe(recipe.id, { status })
  }

  function changeServings(target: number) {
    if (target > 0) setFactor(factorForServings(recipe.servings, target))
  }

  return (
    <main className="mx-auto flex max-w-lg flex-col pb-28">
      <div className="relative">
        {coverUrl ? (
          <img
            src={coverUrl}
            alt=""
            referrerPolicy="no-referrer"
            onError={() => setBrokenCover(candidate)}
            className="bg-surface-2 aspect-[4/3] w-full object-cover sm:rounded-b-xl"
          />
        ) : (
          <div
            className={cx(
              'flex h-36 w-full items-center justify-center',
              placeholderTone(recipe.title),
            )}
            aria-hidden
          >
            <Icon name={SOURCE_ICONS[recipe.sourceKind]} size={44} className="opacity-70" />
          </div>
        )}
        <div className="absolute inset-x-0 top-0 flex items-center gap-1 p-2 pt-[max(0.5rem,env(safe-area-inset-top))]">
          <IconButton icon="chevronLeft" label="Volver" variant="secondary" onClick={goBack} />
          <span className="flex-1" />
          <IconButton
            icon="edit"
            label="Editar receta"
            variant="secondary"
            onClick={() => navigate(`/receta/${recipe.id}/editar`)}
          />
          <IconButton
            icon="trash"
            label="Borrar receta"
            variant="secondary"
            onClick={() => void remove()}
          />
        </div>
      </div>

      <div className="flex flex-col gap-5 px-4 pt-4">
        <header className="flex flex-col gap-2">
          <h1 className="text-[1.75rem] leading-tight font-extrabold text-balance break-words">
            {recipe.title}
          </h1>
          <div className="text-ink-muted flex flex-wrap items-center gap-x-4 gap-y-1">
            {recipe.sourceUrl && (
              <a
                href={recipe.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary inline-flex min-h-11 items-center gap-1 font-semibold underline-offset-2 hover:underline"
              >
                {sourceLinkLabel(recipe.sourceUrl)}
                <Icon name="externalLink" size={16} />
              </a>
            )}
            {recipe.timeMinutes ? (
              <span className="inline-flex items-center gap-1">
                <Icon name="clock" size={18} />
                {formatMinutes(recipe.timeMinutes)}
              </span>
            ) : null}
          </div>
          {recipe.tags.length > 0 && (
            <ul className="flex flex-wrap gap-2" aria-label="Etiquetas">
              {recipe.tags.map((t) => (
                <li key={t}>
                  <Link
                    to={`/?etiqueta=${encodeURIComponent(t)}`}
                    className="inline-flex min-h-11 items-center"
                  >
                    <TagChip size="md">{t}</TagChip>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </header>

        <SegmentedControl<RecipeStatus>
          label="Estado de la receta"
          value={recipe.status}
          onChange={(s) => void setStatus(s)}
          options={[
            { value: 'to_try', label: 'Por probar' },
            { value: 'made', label: 'La hice', icon: 'check' },
            { value: 'favorite', label: 'Favorita', icon: 'star' },
          ]}
        />

        {otherImages.length > 0 && (
          <ul className="-mx-4 flex gap-2 overflow-x-auto px-4" aria-label="Más fotos">
            {otherImages.map((imgId) => (
              <li key={imgId} className="shrink-0">
                <GalleryImage id={imgId} />
              </li>
            ))}
          </ul>
        )}

        {hasScalable && (
          <section
            aria-labelledby="porciones"
            className="bg-surface shadow-card flex flex-col gap-3 rounded-lg p-3"
          >
            <div className="flex items-center gap-2">
              <h2 id="porciones" className="sr-only">
                Porciones
              </h2>
              <IconButton
                icon="minus"
                label="Una porción menos"
                variant="secondary"
                disabled={servings.value <= 1}
                onClick={() => changeServings(Math.max(1, Math.ceil(servings.value) - 1))}
              />
              <label className="flex flex-1 items-center justify-center gap-2 text-lg font-semibold">
                <input
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={200}
                  aria-label="Porciones"
                  className="border-line-strong bg-surface h-11 w-16 rounded-md border text-center text-xl font-bold"
                  value={
                    Number.isInteger(servings.value) ? servings.value : servings.value.toFixed(1)
                  }
                  onChange={(e) => {
                    const v = Number(e.target.value.replace(',', '.'))
                    if (v > 0 && v <= 200) changeServings(v)
                  }}
                />
                <span>{servings.value === 1 ? 'porción' : 'porciones'}</span>
              </label>
              <IconButton
                icon="plus"
                label="Una porción más"
                variant="secondary"
                onClick={() => changeServings(Math.floor(servings.value) + 1)}
              />
            </div>
            <div
              className="flex flex-wrap justify-center gap-2"
              role="group"
              aria-label="Escalar rápido"
            >
              {QUICK_FACTORS.map(([f, label, words]) => (
                <FilterChip
                  key={f}
                  selected={Math.abs(factor - f) < 1e-9}
                  onClick={() => setFactor(Math.abs(factor - f) < 1e-9 ? 1 : f)}
                  aria-label={`${label}, ${words}`}
                >
                  {label}
                </FilterChip>
              ))}
            </div>
            {scaled && (
              <div
                className="text-ink-muted flex flex-wrap items-center justify-center gap-x-2 text-sm"
                aria-live="polite"
              >
                <span>
                  Escalado ×{formatDecimal(factor, 2)}
                  {servings.text.startsWith('~') ? ` (${servings.text} porciones)` : ''}
                </span>
                <button
                  type="button"
                  className="text-primary min-h-11 px-2 font-semibold underline underline-offset-2"
                  onClick={() => setFactor(1)}
                >
                  Volver a {recipe.servings}
                </button>
              </div>
            )}
          </section>
        )}

        <section aria-labelledby="ingredientes" className="flex flex-col gap-2">
          <h2 id="ingredientes" className="text-lg font-bold">
            Ingredientes
          </h2>
          {recipe.ingredients.length === 0 ? (
            <div className="border-line-strong rounded-lg border border-dashed p-4 text-center">
              <p className="text-ink-muted">Esta receta todavía no tiene ingredientes.</p>
              <Button
                className="mt-2"
                variant="ghost"
                icon="plus"
                onClick={() => navigate(`/receta/${recipe.id}/editar#ingredientes`)}
              >
                Agregar ingredientes
              </Button>
            </div>
          ) : (
            <ul className="divide-line bg-surface shadow-card flex flex-col divide-y rounded-lg">
              {presented.map(({ ing, p }) => (
                <li key={ing.id} className="flex items-center gap-2 py-1 pr-1 pl-3">
                  <div className="min-w-0 flex-1 py-2">
                    <p className="break-words">
                      {p.amount && (
                        <strong className={cx('font-bold', p.scaled && 'text-primary')}>
                          {p.amount}
                        </strong>
                      )}
                      {p.amount && p.rest ? ' ' : ''}
                      {p.rest}
                      {p.note && <span className="text-ink-muted"> ({p.note})</span>}
                    </p>
                    {p.approx && openInfo === ing.id && (
                      <p className="text-ink-muted mt-1 text-sm">
                        Da {p.exactText}. Usá{' '}
                        {p.amount.includes('–')
                          ? 'el número que te parezca'
                          : 'un poco más o menos'}{' '}
                        según el tamaño.
                      </p>
                    )}
                  </div>
                  {p.approx && (
                    <IconButton
                      icon="info"
                      label="Por qué este número"
                      aria-expanded={openInfo === ing.id}
                      onClick={() => setOpenInfo(openInfo === ing.id ? null : ing.id)}
                    />
                  )}
                  {ing.scalable && (
                    <IconButton
                      icon="scale"
                      label={`Escalar según ${ing.name || 'este ingrediente'}`}
                      onClick={() => setSheetFor(ing)}
                    />
                  )}
                </li>
              ))}
            </ul>
          )}
          {scaled && (
            <p className="text-ink-muted flex items-start gap-2 text-sm">
              <Icon name="info" size={18} className="mt-0.5 shrink-0" />
              Los tiempos de cocción y el tamaño del molde no cambian en la misma proporción.
            </p>
          )}
        </section>

        {recipe.steps.length > 0 && (
          <section aria-labelledby="pasos" className="flex flex-col gap-2">
            <h2 id="pasos" className="text-lg font-bold">
              Pasos
            </h2>
            <ol className="flex flex-col gap-3">
              {recipe.steps.map((s, i) => (
                <li key={s.id} className="flex gap-3">
                  <span className="bg-primary-soft text-on-primary-soft flex size-7 shrink-0 items-center justify-center rounded-full text-sm font-bold">
                    {i + 1}
                  </span>
                  <p className="pt-0.5 break-words">{s.text}</p>
                </li>
              ))}
            </ol>
          </section>
        )}

        {recipe.notes && (
          <section aria-labelledby="notas" className="flex flex-col gap-2">
            <h2 id="notas" className="text-lg font-bold">
              Mis notas
            </h2>
            <p className="bg-fav-soft rounded-lg p-3 break-words whitespace-pre-line">
              {recipe.notes}
            </p>
          </section>
        )}

        {recipe.rawText && (
          <details className="border-line rounded-lg border">
            <summary className="flex min-h-11 cursor-pointer items-center px-3 font-semibold">
              Texto original
            </summary>
            <p className="text-ink-muted px-3 pb-3 text-sm break-words whitespace-pre-line">
              {recipe.rawText}
            </p>
          </details>
        )}

        <p className="text-ink-muted text-sm">
          Guardada el {new Date(recipe.createdAt).toLocaleDateString('es-AR')}
        </p>
      </div>

      <div className="border-line bg-bg/95 fixed inset-x-0 bottom-0 z-30 border-t px-4 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] backdrop-blur">
        <div className="mx-auto max-w-lg">
          {recipe.ingredients.length || recipe.steps.length ? (
            <Button
              size="lg"
              block
              icon="pan"
              onClick={() =>
                navigate(`/receta/${recipe.id}/cocinar${scaled ? `?x=${factor}` : ''}`)
              }
            >
              Cocinar
            </Button>
          ) : recipe.sourceUrl ? (
            <a
              href={recipe.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="bg-primary text-on-primary flex min-h-14 items-center justify-center gap-2 rounded-lg px-6 text-lg font-semibold"
            >
              {sourceLinkLabel(recipe.sourceUrl)}
              <Icon name="externalLink" size={20} />
            </a>
          ) : (
            <Button
              size="lg"
              block
              icon="edit"
              onClick={() => navigate(`/receta/${recipe.id}/editar`)}
            >
              Completar receta
            </Button>
          )}
        </div>
      </div>

      <ScaleByIngredientSheet
        ingredient={sheetFor}
        baseServings={recipe.servings}
        onClose={() => setSheetFor(null)}
        onApply={(f) => {
          setFactor(f)
          setSheetFor(null)
        }}
      />
    </main>
  )
}

function GalleryImage({ id }: { id: string }) {
  const url = useImageUrl(id, 'full')
  if (!url) return <Skeleton className="h-40 w-32" />
  return (
    <a href={url} target="_blank" rel="noopener noreferrer" aria-label="Ver foto completa">
      <img src={url} alt="" className="h-40 w-auto max-w-[80vw] rounded-md object-cover" />
    </a>
  )
}

function ScaleByIngredientSheet({
  ingredient,
  baseServings,
  onClose,
  onApply,
}: {
  ingredient: Ingredient | null
  baseServings: number
  onClose: () => void
  onApply: (factor: number) => void
}) {
  const [amount, setAmount] = useState('')
  const [unit, setUnit] = useState<UnitId | null>(null)
  const [forId, setForId] = useState<string>()

  if (ingredient && forId !== ingredient.id) {
    setForId(ingredient.id)
    setAmount('')
    // People usually think in grams/ml ("tengo 300 g"), so start there.
    setUnit(ingredient.unit === 'kg' ? 'g' : ingredient.unit === 'l' ? 'ml' : ingredient.unit)
  }

  const units = ingredient ? compatibleUnits(ingredient.unit) : []
  const q = readQuantity(amount.trim())
  const value = q && q.length === amount.trim().length ? q.value : NaN
  const factor = ingredient && value > 0 ? factorFromIngredient(ingredient, value, unit) : null
  const needed = ingredient ? presentIngredient(ingredient, 1) : null
  const preview = factor ? scaledServings(baseServings, factor) : null

  return (
    <BottomSheet
      open={ingredient !== null}
      onClose={onClose}
      title={`¿Cuánto tenés de ${ingredient?.name || 'este ingrediente'}?`}
      description={needed ? `La receta pide ${needed.amount || 'algo'}.` : undefined}
    >
      <form
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault()
          if (factor) onApply(factor)
        }}
      >
        <div className="flex items-end gap-2">
          <div className="flex-1">
            <TextField
              label="Cantidad que tenés"
              inputMode="decimal"
              autoFocus
              value={amount}
              placeholder="Ej: 300"
              onChange={(e) => setAmount(e.target.value)}
              error={
                amount.trim() && !(value > 0)
                  ? 'Escribí un número, por ejemplo 300 o 1/2.'
                  : undefined
              }
            />
          </div>
          {units.length > 1 && (
            <SegmentedControl<string>
              label="Unidad"
              value={unit ?? ''}
              onChange={(u) => setUnit((u || null) as UnitId | null)}
              options={units.map((u) => ({
                value: u ?? '',
                label: u ? UNITS[u].singular : 'unid.',
              }))}
            />
          )}
          {units.length === 1 && (
            <span className="text-ink-muted pb-3 font-semibold">
              {unit ? UNITS[unit].plural : ingredient?.name ? '' : 'unid.'}
            </span>
          )}
        </div>
        <p className="text-ink-muted min-h-6" aria-live="polite">
          {factor && preview
            ? `Vas a cocinar ×${formatDecimal(factor, 2)} (${preview.text} ${preview.value === 1 ? 'porción' : 'porciones'})`
            : ''}
        </p>
        {factor && (factor > 20 || factor < 0.05) && (
          <p className="text-warning-ink bg-warning-bg -mt-2 rounded-md p-2 text-sm" role="note">
            ¡Ojo! Es mucho {factor > 20 ? 'más' : 'menos'} de lo que pide la receta. Revisá la
            unidad.
          </p>
        )}
        <Button type="submit" size="lg" block disabled={!factor}>
          Aplicar
        </Button>
      </form>
    </BottomSheet>
  )
}
