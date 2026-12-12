import { useEffect, useMemo, useRef, useState } from 'react'
import { useBlocker, useNavigate, useParams } from 'react-router'
import { useImageUrl, useRecipe, useRecipes } from '../app/hooks'
import { compressImage, ImageError } from '../data/images'
import {
  deleteRecipe,
  restoreRecipe,
  saveRecipe,
  StorageFullError,
  type NewImage,
} from '../data/repo'
import { formatDecimal, toFriendlyFraction } from '../domain/format'
import { newId } from '../domain/ids'
import { normalizeUrl } from '../domain/links'
import { readQuantity } from '../domain/numbers'
import { parseIngredientLines } from '../domain/parseIngredient'
import { cleanTitle, uniqueTags } from '../domain/recipe'
import { tagCounts } from '../domain/search'
import type { Ingredient, Quantity, Recipe, RecipeStatus, UnitId } from '../domain/types'
import { UNIT_PICKER_ORDER, UNITS } from '../domain/units'
import { BottomSheet } from '../ui/BottomSheet'
import { Button, IconButton } from '../ui/Button'
import { cx } from '../ui/cx'
import { Icon } from '../ui/Icon'
import { SegmentedControl } from '../ui/SegmentedControl'
import { TextArea, TextField } from '../ui/TextField'
import { useToast } from '../ui/toast-context'
import { useGoBack } from '../app/navigation'
import { TagEditor } from './TagEditor'

interface Row {
  id: string
  qty: string
  unit: UnitId | ''
  name: string
  note: string
}

interface FormState {
  title: string
  sourceUrl: string
  servings: number
  time: string
  status: RecipeStatus
  tags: string[]
  rows: Row[]
  steps: Array<{ id: string; text: string }>
  notes: string
  coverImageId?: string
  removedImageIds: string[]
}

function numText(v: number): string {
  if (Number.isInteger(v)) return String(v)
  return toFriendlyFraction(v, { tolerance: 0.001 }) ?? formatDecimal(v, 3)
}

function qtyToText(q: Quantity | null): string {
  if (!q) return ''
  return q.max !== undefined ? `${numText(q.value)}-${numText(q.max)}` : numText(q.value)
}

function toRow(i: Ingredient): Row {
  return {
    id: i.id,
    qty: qtyToText(i.quantity),
    unit: i.unit ?? '',
    name: i.name,
    note: i.note ?? '',
  }
}

function parseQty(text: string): Quantity | null | 'invalid' {
  const t = text.trim()
  if (!t) return null
  const q = readQuantity(t)
  if (!q || q.length !== t.length || !(q.value > 0)) return 'invalid'
  return q.max !== undefined ? { value: q.value, max: q.max } : { value: q.value }
}

function initialForm(r: Recipe): FormState {
  return {
    title: r.title,
    sourceUrl: r.sourceUrl ?? '',
    servings: r.servings,
    time: r.timeMinutes ? String(r.timeMinutes) : '',
    status: r.status,
    tags: r.tags,
    rows: r.ingredients.map(toRow),
    steps: r.steps.map((s) => ({ ...s })),
    notes: r.notes ?? '',
    ...(r.coverImageId ? { coverImageId: r.coverImageId } : {}),
    removedImageIds: [],
  }
}

export default function Edit() {
  const { id } = useParams()
  const recipe = useRecipe(id)
  const goBack = useGoBack()
  if (recipe === undefined) return null
  if (recipe === null) {
    return (
      <main className="p-4">
        <p>No encontramos esta receta.</p>
        <Button onClick={goBack}>Volver</Button>
      </main>
    )
  }
  return <EditForm recipe={recipe} />
}

function EditForm({ recipe }: { recipe: Recipe }) {
  const navigate = useNavigate()
  const toast = useToast()
  const recipes = useRecipes()
  const [initial] = useState(() => initialForm(recipe))
  const [form, setForm] = useState<FormState>(initial)
  const [newPhotos, setNewPhotos] = useState<Array<{ key: string; url: string; image?: NewImage }>>(
    [],
  )
  const [bulkOpen, setBulkOpen] = useState(false)
  const [bulkText, setBulkText] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState(false)
  const skipBlock = useRef(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const galleryRef = useRef<HTMLInputElement>(null)

  const dirty = JSON.stringify(form) !== JSON.stringify(initial) || newPhotos.length > 0
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      dirty && !skipBlock.current && currentLocation.pathname !== nextLocation.pathname,
  )

  const tagSuggestions = useMemo(
    () => (recipes ? tagCounts(recipes).map((t) => t.tag) : []),
    [recipes],
  )
  const patch = (p: Partial<FormState>) => setForm((f) => ({ ...f, ...p }))

  useEffect(() => {
    if (window.location.hash === '#ingredientes') {
      document.getElementById('ingredientes')?.scrollIntoView()
    }
  }, [])

  useEffect(() => {
    if (!dirty) return
    const onUnload = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener('beforeunload', onUnload)
    return () => window.removeEventListener('beforeunload', onUnload)
  }, [dirty])

  function updateRow(id: string, p: Partial<Row>) {
    patch({ rows: form.rows.map((r) => (r.id === id ? { ...r, ...p } : r)) })
  }
  function moveRow(index: number, delta: number) {
    const rows = [...form.rows]
    const [row] = rows.splice(index, 1)
    rows.splice(index + delta, 0, row!)
    patch({ rows })
  }
  function moveStep(index: number, delta: number) {
    const steps = [...form.steps]
    const [s] = steps.splice(index, 1)
    steps.splice(index + delta, 0, s!)
    patch({ steps })
  }

  function addBulk() {
    const parsed = parseIngredientLines(bulkText)
    patch({ rows: [...form.rows, ...parsed.map(toRow)] })
    setBulkText('')
    setBulkOpen(false)
    if (parsed.length)
      toast.show({
        message: `Agregamos ${parsed.length} ${parsed.length === 1 ? 'ingrediente' : 'ingredientes'}.`,
      })
  }

  function addPhotos(files: FileList | null) {
    if (!files) return
    ;[...files].forEach((f, i) => {
      const key = `${Date.now()}-${i}`
      setNewPhotos((p) => [...p, { key, url: URL.createObjectURL(f) }])
      compressImage(f)
        .then((image) => setNewPhotos((p) => p.map((x) => (x.key === key ? { ...x, image } : x))))
        .catch((e: unknown) => {
          setNewPhotos((p) => p.filter((x) => x.key !== key))
          toast.show({
            message: e instanceof ImageError ? e.message : 'No pudimos leer la foto.',
            tone: 'error',
          })
        })
    })
  }

  async function submit() {
    const errs: Record<string, string> = {}
    const url = form.sourceUrl.trim()
    const normalized = url ? normalizeUrl(url) : null
    if (url && !normalized) errs.sourceUrl = 'Esto no parece un link.'
    const ingredients: Ingredient[] = []
    for (const r of form.rows) {
      const q = parseQty(r.qty)
      if (q === 'invalid') {
        errs[`qty-${r.id}`] = 'Cantidad no válida'
        continue
      }
      if (!r.name.trim() && q === null && !r.unit) continue // empty row
      const unit = r.unit || null
      const original = recipe.ingredients.find((x) => x.id === r.id)
      const unchanged =
        original && toRow(original).qty === r.qty && (original.unit ?? '') === r.unit
      const scalable = unchanged
        ? original.scalable
        : q !== null && unit !== 'pizca' && unit !== 'a_gusto'
      ingredients.push({
        id: r.id,
        quantity: q,
        unit,
        name: r.name.trim(),
        ...(r.note.trim() ? { note: r.note.trim() } : {}),
        scalable,
      })
    }
    if (newPhotos.some((p) => !p.image))
      errs.photos = 'Esperá un segundo: estamos preparando las fotos.'
    setErrors(errs)
    if (Object.keys(errs).length) {
      toast.show({ message: 'Revisá los campos marcados.', tone: 'error' })
      return
    }

    const updated: Recipe = {
      ...recipe,
      title: cleanTitle(form.title) || recipe.title,
      servings: Math.max(1, Math.round(form.servings) || 1),
      status: form.status,
      tags: uniqueTags(form.tags),
      ingredients,
      steps: form.steps.map((s) => ({ ...s, text: s.text.trim() })).filter((s) => s.text),
    }
    if (normalized) updated.sourceUrl = normalized
    else delete updated.sourceUrl
    const time = Number(form.time)
    if (time > 0) updated.timeMinutes = Math.round(time)
    else delete updated.timeMinutes
    if (form.notes.trim()) updated.notes = form.notes.trim()
    else delete updated.notes
    if (form.coverImageId) updated.coverImageId = form.coverImageId
    else delete updated.coverImageId

    setSaving(true)
    try {
      await saveRecipe(
        updated,
        newPhotos.map((p) => p.image!),
        form.removedImageIds,
      )
      newPhotos.forEach((p) => URL.revokeObjectURL(p.url))
      skipBlock.current = true
      setTimeout(() => navigate(`/receta/${recipe.id}`, { replace: true }), 0)
      toast.show({ message: 'Cambios guardados' })
    } catch (e) {
      setSaving(false)
      toast.show({
        message: e instanceof StorageFullError ? e.message : 'No pudimos guardar. Probá de nuevo.',
        tone: 'error',
      })
    }
  }

  async function remove() {
    const deleted = await deleteRecipe(recipe.id)
    skipBlock.current = true
    setTimeout(() => navigate('/', { replace: true }), 0)
    if (deleted)
      toast.show({
        message: 'Receta borrada',
        actionLabel: 'Deshacer',
        onAction: () => void restoreRecipe(deleted),
      })
  }

  const visibleImages = recipe.imageIds.filter((i) => !form.removedImageIds.includes(i))
  const goBack = useGoBack(`/receta/${recipe.id}`)

  return (
    <main className="mx-auto flex max-w-lg flex-col pb-28">
      <header className="border-line bg-bg/95 sticky top-0 z-20 flex items-center gap-2 border-b px-2 pt-[max(0.5rem,env(safe-area-inset-top))] pb-2 backdrop-blur">
        <Button variant="ghost" icon="x" onClick={goBack}>
          Cancelar
        </Button>
        <h1 className="flex-1 text-center text-lg font-bold">Editar</h1>
        <Button variant="ghost" onClick={() => void submit()} disabled={saving}>
          Guardar
        </Button>
      </header>

      <form
        className="flex flex-col gap-6 px-4 pt-4"
        onSubmit={(e) => {
          e.preventDefault()
          void submit()
        }}
      >
        <section aria-labelledby="fotos" className="flex flex-col gap-2">
          <h2 id="fotos" className="font-semibold">
            Fotos
          </h2>
          <ul className="flex flex-wrap gap-3">
            {visibleImages.map((imgId) => (
              <li key={imgId}>
                <EditableImage
                  id={imgId}
                  isCover={form.coverImageId === imgId}
                  onCover={() => patch({ coverImageId: imgId })}
                  onRemove={() =>
                    patch({
                      removedImageIds: [...form.removedImageIds, imgId],
                      ...(form.coverImageId === imgId ? { coverImageId: undefined } : {}),
                    })
                  }
                />
              </li>
            ))}
            {newPhotos.map((p) => (
              <li key={p.key} className="relative size-24 overflow-hidden rounded-md">
                <img src={p.url} alt="Foto nueva" className="size-full object-cover" />
                {!p.image && (
                  <div className="bg-scrim absolute inset-0 flex items-center justify-center text-xs font-bold text-white">
                    Preparando…
                  </div>
                )}
              </li>
            ))}
            <li>
              <button
                type="button"
                onClick={() => galleryRef.current?.click()}
                className="border-line-strong text-ink-muted hover:bg-surface-2 flex size-24 flex-col items-center justify-center gap-1 rounded-md border-2 border-dashed text-sm font-semibold"
              >
                <Icon name="plus" />
                Agregar
              </button>
            </li>
          </ul>
          <input
            ref={galleryRef}
            type="file"
            accept="image/*"
            multiple
            className="sr-only"
            tabIndex={-1}
            aria-label="Agregar fotos"
            onChange={(e) => {
              addPhotos(e.target.files)
              e.target.value = ''
            }}
          />
          {errors.photos && <p className="text-danger text-sm">{errors.photos}</p>}
        </section>

        <TextField
          label="Título"
          required
          maxLength={200}
          value={form.title}
          onChange={(e) => patch({ title: e.target.value })}
        />
        <TextField
          label="Link"
          type="url"
          inputMode="url"
          value={form.sourceUrl}
          onChange={(e) => patch({ sourceUrl: e.target.value })}
          error={errors.sourceUrl}
        />
        <div className="grid grid-cols-2 gap-3">
          <div className="flex flex-col gap-1.5">
            <span className="text-sm font-semibold" id="porciones-label">
              Porciones
            </span>
            <div className="flex items-center gap-1" role="group" aria-labelledby="porciones-label">
              <IconButton
                icon="minus"
                label="Una porción menos"
                variant="secondary"
                disabled={form.servings <= 1}
                onClick={() => patch({ servings: Math.max(1, form.servings - 1) })}
              />
              <span className="flex-1 text-center text-xl font-bold" aria-live="polite">
                {form.servings}
              </span>
              <IconButton
                icon="plus"
                label="Una porción más"
                variant="secondary"
                onClick={() => patch({ servings: Math.min(200, form.servings + 1) })}
              />
            </div>
          </div>
          <TextField
            label="Tiempo (min)"
            type="number"
            inputMode="numeric"
            min={0}
            value={form.time}
            onChange={(e) => patch({ time: e.target.value })}
          />
        </div>
        <SegmentedControl<RecipeStatus>
          label="Estado"
          value={form.status}
          onChange={(status) => patch({ status })}
          options={[
            { value: 'to_try', label: 'Por probar' },
            { value: 'made', label: 'La hice', icon: 'check' },
            { value: 'favorite', label: 'Favorita', icon: 'star' },
          ]}
        />
        <TagEditor
          tags={form.tags}
          onChange={(tags) => patch({ tags })}
          suggestions={tagSuggestions}
        />

        <section
          id="ingredientes"
          aria-labelledby="ing-title"
          className="flex scroll-mt-20 flex-col gap-3"
        >
          <h2 id="ing-title" className="text-lg font-bold">
            Ingredientes
          </h2>
          <Button variant="secondary" icon="clipboard" onClick={() => setBulkOpen(true)}>
            Pegar o escribir varias líneas
          </Button>
          {form.rows.length > 0 && (
            <ul className="flex flex-col gap-3">
              {form.rows.map((r, i) => (
                <li
                  key={r.id}
                  className="bg-surface shadow-card flex flex-col gap-2 rounded-lg p-3"
                >
                  <div className="grid grid-cols-[5.5rem_1fr] gap-2">
                    <div>
                      <label className="sr-only" htmlFor={`qty-${r.id}`}>
                        Cantidad del ingrediente {i + 1}
                      </label>
                      <input
                        id={`qty-${r.id}`}
                        value={r.qty}
                        inputMode="text"
                        placeholder="Cant."
                        aria-invalid={errors[`qty-${r.id}`] ? true : undefined}
                        onChange={(e) => updateRow(r.id, { qty: e.target.value })}
                        className={cx(
                          'bg-surface h-12 w-full rounded-md border px-2 text-base',
                          errors[`qty-${r.id}`] ? 'border-danger' : 'border-line-strong',
                        )}
                      />
                    </div>
                    <div>
                      <label className="sr-only" htmlFor={`unit-${r.id}`}>
                        Unidad del ingrediente {i + 1}
                      </label>
                      <select
                        id={`unit-${r.id}`}
                        value={r.unit}
                        onChange={(e) => updateRow(r.id, { unit: e.target.value as UnitId | '' })}
                        className="border-line-strong bg-surface h-12 w-full rounded-md border px-2 text-base"
                      >
                        <option value="">— (se cuenta)</option>
                        {UNIT_PICKER_ORDER.map((u) => (
                          <option key={u} value={u}>
                            {UNITS[u].singular}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  {errors[`qty-${r.id}`] && (
                    <p className="text-danger text-sm">Escribí un número como 2, 1/2, 1 ½ o 3-4.</p>
                  )}
                  <div className="flex gap-2">
                    <div className="flex-1">
                      <label className="sr-only" htmlFor={`name-${r.id}`}>
                        Nombre del ingrediente {i + 1}
                      </label>
                      <input
                        id={`name-${r.id}`}
                        value={r.name}
                        placeholder="Ingrediente"
                        onChange={(e) => updateRow(r.id, { name: e.target.value })}
                        className="border-line-strong bg-surface h-12 w-full rounded-md border px-3 text-base"
                      />
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <label className="sr-only" htmlFor={`note-${r.id}`}>
                      Nota del ingrediente {i + 1}
                    </label>
                    <input
                      id={`note-${r.id}`}
                      value={r.note}
                      placeholder="Nota (opcional)"
                      onChange={(e) => updateRow(r.id, { note: e.target.value })}
                      className="border-line bg-surface h-11 min-w-0 flex-1 rounded-md border px-3 text-sm"
                    />
                    <IconButton
                      icon="chevronDown"
                      label="Mover arriba"
                      className="rotate-180"
                      disabled={i === 0}
                      onClick={() => moveRow(i, -1)}
                    />
                    <IconButton
                      icon="chevronDown"
                      label="Mover abajo"
                      disabled={i === form.rows.length - 1}
                      onClick={() => moveRow(i, 1)}
                    />
                    <IconButton
                      icon="trash"
                      label={`Quitar ${r.name || 'ingrediente'}`}
                      onClick={() => patch({ rows: form.rows.filter((x) => x.id !== r.id) })}
                    />
                  </div>
                </li>
              ))}
            </ul>
          )}
          <Button
            variant="ghost"
            icon="plus"
            onClick={() =>
              patch({
                rows: [...form.rows, { id: newId(), qty: '', unit: '', name: '', note: '' }],
              })
            }
          >
            Agregar ingrediente
          </Button>
        </section>

        <section aria-labelledby="steps-title" className="flex flex-col gap-3">
          <h2 id="steps-title" className="text-lg font-bold">
            Pasos
          </h2>
          {form.steps.length > 0 && (
            <ol className="flex flex-col gap-3">
              {form.steps.map((s, i) => (
                <li key={s.id} className="flex flex-col gap-1">
                  <TextArea
                    label={`Paso ${i + 1}`}
                    rows={3}
                    value={s.text}
                    onChange={(e) =>
                      patch({
                        steps: form.steps.map((x) =>
                          x.id === s.id ? { ...x, text: e.target.value } : x,
                        ),
                      })
                    }
                  />
                  <div className="flex justify-end">
                    <IconButton
                      icon="chevronDown"
                      label="Mover arriba"
                      className="rotate-180"
                      disabled={i === 0}
                      onClick={() => moveStep(i, -1)}
                    />
                    <IconButton
                      icon="chevronDown"
                      label="Mover abajo"
                      disabled={i === form.steps.length - 1}
                      onClick={() => moveStep(i, 1)}
                    />
                    <IconButton
                      icon="trash"
                      label={`Quitar paso ${i + 1}`}
                      onClick={() => patch({ steps: form.steps.filter((x) => x.id !== s.id) })}
                    />
                  </div>
                </li>
              ))}
            </ol>
          )}
          <Button
            variant="ghost"
            icon="plus"
            onClick={() => patch({ steps: [...form.steps, { id: newId(), text: '' }] })}
          >
            Agregar paso
          </Button>
        </section>

        <TextArea
          label="Mis notas"
          rows={3}
          value={form.notes}
          onChange={(e) => patch({ notes: e.target.value })}
        />

        <Button variant="danger" icon="trash" onClick={() => setConfirmDelete(true)}>
          Borrar receta
        </Button>
      </form>

      <div className="border-line bg-bg/95 fixed inset-x-0 bottom-0 z-30 border-t px-4 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] backdrop-blur">
        <div className="mx-auto max-w-lg">
          <Button size="lg" block onClick={() => void submit()} loading={saving}>
            Guardar cambios
          </Button>
        </div>
      </div>

      <BottomSheet
        open={bulkOpen}
        onClose={() => setBulkOpen(false)}
        title="Agregar ingredientes"
        description="Uno por línea. Después los podés corregir."
      >
        <div className="flex flex-col gap-3">
          <TextArea
            label="Ingredientes"
            hideLabel
            rows={7}
            autoFocus
            value={bulkText}
            onChange={(e) => setBulkText(e.target.value)}
            placeholder={'2 tazas de arroz\n1/2 cdita de sal\n3 huevos\nsal a gusto'}
          />
          <Button size="lg" block disabled={!bulkText.trim()} onClick={addBulk}>
            Agregar
          </Button>
        </div>
      </BottomSheet>

      <BottomSheet
        open={blocker.state === 'blocked'}
        onClose={() => blocker.reset?.()}
        title="¿Descartar los cambios?"
        description="Si salís ahora, se pierde lo que cambiaste."
      >
        <div className="flex flex-col gap-2">
          <Button size="lg" block variant="danger" onClick={() => blocker.proceed?.()}>
            Descartar cambios
          </Button>
          <Button size="lg" block variant="ghost" onClick={() => blocker.reset?.()}>
            Seguir editando
          </Button>
        </div>
      </BottomSheet>

      <BottomSheet
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        title="¿Borrar esta receta?"
        description="Vas a poder deshacerlo durante unos segundos."
      >
        <div className="flex flex-col gap-2">
          <Button size="lg" block variant="danger" icon="trash" onClick={() => void remove()}>
            Borrar
          </Button>
          <Button size="lg" block variant="ghost" onClick={() => setConfirmDelete(false)}>
            Cancelar
          </Button>
        </div>
      </BottomSheet>
    </main>
  )
}

function EditableImage({
  id,
  isCover,
  onCover,
  onRemove,
}: {
  id: string
  isCover: boolean
  onCover: () => void
  onRemove: () => void
}) {
  const url = useImageUrl(id, 'thumb')
  return (
    <div className="bg-surface-2 relative size-24 overflow-hidden rounded-md">
      {url && <img src={url} alt="" className="size-full object-cover" />}
      <button
        type="button"
        onClick={onCover}
        aria-pressed={isCover}
        aria-label={isCover ? 'Es la portada' : 'Usar de portada'}
        className={cx(
          'absolute bottom-0 left-0 flex size-11 items-center justify-center',
          isCover ? 'text-fav-star' : 'text-white',
        )}
      >
        <span className="rounded-full bg-black/45 p-1">
          <Icon name="star" size={18} filled={isCover} />
        </span>
      </button>
      <button
        type="button"
        onClick={onRemove}
        aria-label="Quitar foto"
        className="absolute top-0 right-0 flex size-11 items-center justify-center text-white"
      >
        <span className="rounded-full bg-black/45 p-1">
          <Icon name="x" size={18} />
        </span>
      </button>
    </div>
  )
}
