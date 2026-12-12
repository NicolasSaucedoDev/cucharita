import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { ScreenHeader } from '../app/AppShell'
import { useRecipes } from '../app/hooks'
import { compressImage, ImageError } from '../data/images'
import { fetchLinkMeta, type LinkMeta } from '../data/linkMeta'
import { addRecipe, requestPersistentStorage, StorageFullError, type NewImage } from '../data/repo'
import { detectSourceKind, extractFirstUrl, normalizeUrl } from '../domain/links'
import { parseIngredientLines } from '../domain/parseIngredient'
import { parseRecipeText } from '../domain/parseRecipeText'
import { createRecipe } from '../domain/recipe'
import { tagCounts } from '../domain/search'
import type { RecipeStatus } from '../domain/types'
import { Button, IconButton } from '../ui/Button'
import { cx } from '../ui/cx'
import { Icon } from '../ui/Icon'
import { SegmentedControl } from '../ui/SegmentedControl'
import { Skeleton } from '../ui/Skeleton'
import { TextArea, TextField } from '../ui/TextField'
import { useToast } from '../ui/toast-context'
import { TagEditor } from './TagEditor'

type Tab = 'link' | 'text' | 'photos'

interface Draft {
  tab: Tab
  url: string
  title: string
  titleTouched: boolean
  text: string
  servings: string
  ingredientsText: string
  tags: string[]
  status: RecipeStatus
  detailsOpen: boolean
}

const DRAFT_KEY = 'cucharita.draft'

const EMPTY: Draft = {
  tab: 'link',
  url: '',
  title: '',
  titleTouched: false,
  text: '',
  servings: '',
  ingredientsText: '',
  tags: [],
  status: 'to_try',
  detailsOpen: false,
}

function loadDraft(): Draft {
  try {
    const raw = sessionStorage.getItem(DRAFT_KEY)
    return raw ? { ...EMPTY, ...(JSON.parse(raw) as Partial<Draft>) } : EMPTY
  } catch {
    return EMPTY
  }
}

export interface SharedData {
  url?: string | null
  title?: string | null
  text?: string | null
}

interface PhotoItem {
  key: string
  previewUrl: string
  status: 'processing' | 'ready' | 'error'
  image?: NewImage
}

function sharedToDraft(shared: SharedData): Draft {
  const url =
    extractFirstUrl(shared.url) ??
    extractFirstUrl(shared.text) ??
    extractFirstUrl(shared.title) ??
    ''
  const strip = (s?: string | null) => (s ?? '').replace(url, '').replace(/\s+/g, ' ').trim()
  const title = strip(shared.title) || (url ? '' : strip(shared.text).slice(0, 120))
  if (!url && shared.text && shared.text.length > 120) {
    return { ...EMPTY, tab: 'text', text: shared.text, title: strip(shared.title) }
  }
  return { ...EMPTY, tab: 'link', url, title, titleTouched: Boolean(title) }
}

export default function Save() {
  const location = useLocation()
  const navigate = useNavigate()
  const toast = useToast()
  const recipes = useRecipes()
  const shared = (location.state as { shared?: SharedData } | null)?.shared
  const [draft, setDraft] = useState<Draft>(() => (shared ? sharedToDraft(shared) : loadDraft()))
  const [photos, setPhotos] = useState<PhotoItem[]>([])
  const [coverKey, setCoverKey] = useState<string>()
  const [meta, setMeta] = useState<LinkMeta & { forUrl?: string }>({})
  const [loadingMeta, setLoadingMeta] = useState(false)
  const [thumbLoaded, setThumbLoaded] = useState<string>()
  const [clipboardMsg, setClipboardMsg] = useState<string>()
  const [error, setError] = useState<string>()
  const [saving, setSaving] = useState(false)
  const urlRef = useRef<HTMLInputElement>(null)
  const titleRef = useRef<HTMLInputElement>(null)
  const cameraRef = useRef<HTMLInputElement>(null)
  const galleryRef = useRef<HTMLInputElement>(null)
  const detailsId = useId()

  const patch = (p: Partial<Draft>) => setDraft((d) => ({ ...d, ...p }))
  const isDirty =
    draft.url ||
    draft.title ||
    draft.text ||
    draft.ingredientsText ||
    draft.tags.length ||
    photos.length

  // Persist the draft for this browser session (D-016).
  useEffect(() => {
    try {
      sessionStorage.setItem(DRAFT_KEY, JSON.stringify(draft))
    } catch {
      // ignore
    }
  }, [draft])

  // Clear shared state from history so a reload does not re-apply it.
  useEffect(() => {
    if (shared) navigate(location.pathname, { replace: true, state: null })
  }, [shared, navigate, location.pathname])

  const normalizedUrl = draft.url.trim() ? normalizeUrl(draft.url) : null
  const urlInvalid = draft.tab === 'link' && draft.url.trim() !== '' && normalizedUrl === null

  // Fetch title/thumbnail for the link, at most once per URL (D-014).
  useEffect(() => {
    if (draft.tab !== 'link' || !normalizedUrl || meta.forUrl === normalizedUrl) return
    let cancelled = false
    const t = setTimeout(async () => {
      setLoadingMeta(true)
      const m = await fetchLinkMeta(normalizedUrl)
      if (cancelled) return
      setMeta({ ...m, forUrl: normalizedUrl })
      setLoadingMeta(false)
      setDraft((d) => (!d.titleTouched && m.title ? { ...d, title: m.title } : d))
      if (!m.title) titleRef.current?.focus({ preventScroll: true })
    }, 350)
    return () => {
      cancelled = true
      clearTimeout(t)
      setLoadingMeta(false)
    }
  }, [draft.tab, normalizedUrl, meta.forUrl])

  const parsedText = useMemo(
    () => (draft.text.trim() ? parseRecipeText(draft.text) : null),
    [draft.text],
  )
  const tagSuggestions = useMemo(
    () => (recipes ? tagCounts(recipes).map((t) => t.tag) : []),
    [recipes],
  )

  async function pasteLink() {
    setClipboardMsg(undefined)
    try {
      const text = await navigator.clipboard.readText()
      const url = extractFirstUrl(text) ?? normalizeUrl(text)
      if (url) {
        patch({ url })
        return
      }
      setClipboardMsg('No encontramos un link en el portapapeles. Pegalo a mano o escribilo.')
    } catch {
      setClipboardMsg('No pudimos leer el portapapeles. Mantené apretado el campo y elegí “Pegar”.')
    }
    urlRef.current?.focus()
  }

  async function pasteText() {
    try {
      const text = await navigator.clipboard.readText()
      if (text.trim()) patch({ text })
    } catch {
      toast.show({
        message: 'No pudimos leer el portapapeles. Pegá el texto a mano.',
        tone: 'error',
      })
    }
  }

  function addFiles(files: FileList | null) {
    if (!files?.length) return
    const items: PhotoItem[] = [...files].map((f, i) => ({
      key: `${Date.now()}-${i}-${f.name}`,
      previewUrl: URL.createObjectURL(f),
      status: 'processing',
    }))
    setPhotos((p) => [...p, ...items])
    items.forEach((item, i) => {
      compressImage(files[i]!)
        .then((image) =>
          setPhotos((p) =>
            p.map((x) => (x.key === item.key ? { ...x, status: 'ready', image } : x)),
          ),
        )
        .catch((e: unknown) => {
          setPhotos((p) => p.map((x) => (x.key === item.key ? { ...x, status: 'error' } : x)))
          toast.show({
            message: e instanceof ImageError ? e.message : 'No pudimos leer una de las fotos.',
            tone: 'error',
          })
        })
    })
    setTimeout(() => titleRef.current?.focus({ preventScroll: true }), 50)
  }

  function removePhoto(key: string) {
    setPhotos((p) => {
      const item = p.find((x) => x.key === key)
      if (item) URL.revokeObjectURL(item.previewUrl)
      return p.filter((x) => x.key !== key)
    })
    if (coverKey === key) setCoverKey(undefined)
  }

  useEffect(
    () => () => photos.forEach((p) => URL.revokeObjectURL(p.previewUrl)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  )

  function discard() {
    photos.forEach((p) => URL.revokeObjectURL(p.previewUrl))
    setPhotos([])
    setMeta({})
    setError(undefined)
    setDraft({ ...EMPTY, tab: draft.tab })
  }

  async function save() {
    setError(undefined)
    if (draft.tab === 'link') {
      if (urlInvalid) {
        setError('Revisá el link: no parece válido.')
        urlRef.current?.focus()
        return
      }
      if (!normalizedUrl && !draft.title.trim()) {
        setError('Pegá un link o escribí un título.')
        urlRef.current?.focus()
        return
      }
    }
    if (draft.tab === 'text' && !draft.text.trim() && !draft.title.trim()) {
      setError('Pegá el texto de la receta o escribí un título.')
      return
    }
    if (draft.tab === 'photos') {
      if (photos.length === 0) {
        setError('Elegí al menos una foto.')
        return
      }
      if (photos.some((p) => p.status === 'processing')) {
        setError('Esperá un segundo: estamos preparando las fotos.')
        return
      }
    }

    setSaving(true)
    try {
      const servings = Number(draft.servings) || undefined
      const common = { servings, tags: draft.tags, status: draft.status }
      let recipe
      let images: NewImage[] = []
      if (draft.tab === 'link') {
        // If the user taps Guardar before the link lookup finished, wait for it (max 3 s).
        let linkMeta: LinkMeta = meta.forUrl === normalizedUrl ? meta : {}
        if (normalizedUrl && meta.forUrl !== normalizedUrl) {
          linkMeta = await fetchLinkMeta(normalizedUrl)
        }
        recipe = createRecipe({
          ...common,
          title: draft.title.trim() || linkMeta.title,
          sourceKind: normalizedUrl ? detectSourceKind(normalizedUrl) : 'text',
          ...(normalizedUrl ? { sourceUrl: normalizedUrl } : {}),
          ...(linkMeta.thumbnailUrl ? { remoteThumbnailUrl: linkMeta.thumbnailUrl } : {}),
          ingredients: parseIngredientLines(draft.ingredientsText),
        })
      } else if (draft.tab === 'text') {
        const parsed = parsedText ?? { ingredients: [], steps: [] }
        recipe = createRecipe({
          ...common,
          title: draft.title || parsedText?.titleGuess,
          sourceKind: 'text',
          ingredients: parsed.ingredients,
          steps: parsed.steps,
          rawText: draft.text,
        })
      } else {
        const ready = photos.filter((p) => p.status === 'ready' && p.image)
        const cover = ready.findIndex((p) => p.key === coverKey)
        const ordered = cover > 0 ? [ready[cover]!, ...ready.filter((_, i) => i !== cover)] : ready
        images = ordered.map((p) => p.image!)
        recipe = createRecipe({
          ...common,
          title: draft.title,
          sourceKind: 'photo',
          ingredients: parseIngredientLines(draft.ingredientsText),
        })
      }
      const stored = await addRecipe(recipe, images)
      void requestPersistentStorage()
      try {
        sessionStorage.removeItem(DRAFT_KEY)
      } catch {
        // ignore
      }
      photos.forEach((p) => URL.revokeObjectURL(p.previewUrl))
      setDraft(EMPTY)
      setPhotos([])
      navigate(`/receta/${stored.id}`, { replace: true })
      toast.show({
        message: 'Receta guardada',
        actionLabel: 'Completar',
        onAction: () => navigate(`/receta/${stored.id}/editar`),
      })
    } catch (e) {
      setSaving(false)
      toast.show({
        message:
          e instanceof StorageFullError
            ? e.message
            : 'No pudimos guardar la receta. Probá de nuevo.',
        tone: 'error',
      })
    }
  }

  const metaForThisUrl = meta.forUrl === normalizedUrl ? meta : {}
  const textSummary = parsedText
    ? `Detectamos ${parsedText.ingredients.length} ${parsedText.ingredients.length === 1 ? 'ingrediente' : 'ingredientes'} y ${parsedText.steps.length} ${parsedText.steps.length === 1 ? 'paso' : 'pasos'}. Podés corregirlos después.`
    : undefined

  return (
    <main className="mx-auto flex max-w-lg flex-col pb-40">
      <ScreenHeader title="Nueva receta">
        {isDirty ? (
          <Button variant="ghost" onClick={discard}>
            Descartar
          </Button>
        ) : null}
      </ScreenHeader>

      <div className="flex flex-col gap-5 px-4">
        <SegmentedControl<Tab>
          label="Cómo querés guardarla"
          value={draft.tab}
          onChange={(tab) => {
            setError(undefined)
            patch({ tab })
          }}
          options={[
            { value: 'link', label: 'Link', icon: 'link' },
            { value: 'text', label: 'Texto', icon: 'text' },
            { value: 'photos', label: 'Fotos', icon: 'camera' },
          ]}
        />

        {draft.tab === 'link' && (
          <>
            <Button
              size="lg"
              variant="secondary"
              icon="clipboard"
              block
              onClick={() => void pasteLink()}
            >
              Pegar link
            </Button>
            {clipboardMsg && (
              <p className="text-ink-muted -mt-3 text-sm" role="status">
                {clipboardMsg}
              </p>
            )}
            <TextField
              ref={urlRef}
              label="Link"
              type="url"
              inputMode="url"
              autoComplete="off"
              placeholder="https://www.tiktok.com/…"
              value={draft.url}
              onChange={(e) => {
                setClipboardMsg(undefined)
                patch({ url: e.target.value })
              }}
              error={urlInvalid ? 'Esto no parece un link. Revisalo o pegalo de nuevo.' : undefined}
              trailing={
                draft.url ? (
                  <IconButton icon="x" label="Borrar link" onClick={() => patch({ url: '' })} />
                ) : undefined
              }
            />
            {(loadingMeta || metaForThisUrl.thumbnailUrl) && (
              <div className="flex items-center gap-3" aria-live="polite">
                {loadingMeta ? (
                  <>
                    <Skeleton className="h-16 w-24 shrink-0" />
                    <p className="text-ink-muted text-sm">Buscando datos del link…</p>
                  </>
                ) : (
                  <>
                    <img
                      src={metaForThisUrl.thumbnailUrl}
                      alt=""
                      referrerPolicy="no-referrer"
                      className={cx(
                        'h-16 w-24 shrink-0 rounded-md object-cover',
                        thumbLoaded !== metaForThisUrl.thumbnailUrl && 'hidden',
                      )}
                      onLoad={() => setThumbLoaded(metaForThisUrl.thumbnailUrl)}
                    />
                    {thumbLoaded === metaForThisUrl.thumbnailUrl && (
                      <p className="text-ink-muted text-sm">Encontramos la miniatura del video.</p>
                    )}
                  </>
                )}
              </div>
            )}
          </>
        )}

        {draft.tab === 'photos' && (
          <>
            <div className="grid grid-cols-2 gap-3">
              <Button
                size="lg"
                variant="secondary"
                icon="camera"
                onClick={() => cameraRef.current?.click()}
              >
                Cámara
              </Button>
              <Button
                size="lg"
                variant="secondary"
                icon="image"
                onClick={() => galleryRef.current?.click()}
              >
                Galería
              </Button>
            </div>
            <input
              ref={cameraRef}
              type="file"
              accept="image/*"
              capture="environment"
              className="sr-only"
              tabIndex={-1}
              aria-label="Sacar foto"
              onChange={(e) => {
                addFiles(e.target.files)
                e.target.value = ''
              }}
            />
            <input
              ref={galleryRef}
              type="file"
              accept="image/*"
              multiple
              className="sr-only"
              tabIndex={-1}
              aria-label="Elegir fotos de la galería"
              data-testid="gallery-input"
              onChange={(e) => {
                addFiles(e.target.files)
                e.target.value = ''
              }}
            />
            {photos.length > 0 && (
              <ul className="flex flex-wrap gap-3" aria-label="Fotos elegidas">
                {photos.map((p, i) => {
                  const isCover = coverKey ? coverKey === p.key : i === 0
                  return (
                    <li
                      key={p.key}
                      className="bg-surface-2 relative size-24 overflow-hidden rounded-md"
                    >
                      <img
                        src={p.previewUrl}
                        alt={`Foto ${i + 1}`}
                        className="size-full object-cover"
                      />
                      {p.status === 'processing' && (
                        <div className="bg-scrim absolute inset-0 flex items-center justify-center text-xs font-bold text-white">
                          Preparando…
                        </div>
                      )}
                      {p.status === 'error' && (
                        <div className="bg-danger/80 absolute inset-0 flex items-center justify-center p-1 text-center text-xs font-bold text-white">
                          No se pudo leer
                        </div>
                      )}
                      <button
                        type="button"
                        onClick={() => setCoverKey(p.key)}
                        aria-pressed={isCover}
                        aria-label={isCover ? 'Es la portada' : 'Usar de portada'}
                        className={cx(
                          'absolute bottom-0 left-0 flex size-11 items-center justify-center',
                          isCover ? 'text-fav-star' : 'text-white/90',
                        )}
                      >
                        <span className="rounded-full bg-black/45 p-1">
                          <Icon name="star" size={18} filled={isCover} />
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => removePhoto(p.key)}
                        aria-label={`Quitar foto ${i + 1}`}
                        className="absolute top-0 right-0 flex size-11 items-center justify-center text-white"
                      >
                        <span className="rounded-full bg-black/45 p-1">
                          <Icon name="x" size={18} />
                        </span>
                      </button>
                    </li>
                  )
                })}
              </ul>
            )}
          </>
        )}

        <TextField
          ref={titleRef}
          label="Título"
          required={draft.tab !== 'text'}
          value={draft.title}
          maxLength={200}
          placeholder={
            draft.tab === 'text' && parsedText?.titleGuess
              ? parsedText.titleGuess
              : 'Ej: Fideos con manteca y queso'
          }
          onChange={(e) => patch({ title: e.target.value, titleTouched: true })}
          hint={
            draft.tab === 'link' && normalizedUrl && !draft.title && !loadingMeta
              ? 'Si lo dejás vacío, le ponemos un nombre y lo cambiás después.'
              : undefined
          }
        />

        {draft.tab === 'text' && (
          <>
            <TextArea
              label="Pegá la receta"
              rows={9}
              value={draft.text}
              onChange={(e) => patch({ text: e.target.value })}
              placeholder={
                'Ingredientes:\n3 huevos\n1 taza de azúcar\n\nPreparación:\nBatir los huevos…'
              }
              hint={textSummary}
            />
            <Button variant="secondary" icon="clipboard" onClick={() => void pasteText()}>
              Pegar del portapapeles
            </Button>
          </>
        )}

        <details
          className="group border-line bg-surface rounded-lg border"
          open={draft.detailsOpen}
          onToggle={(e) => patch({ detailsOpen: e.currentTarget.open })}
        >
          <summary
            aria-controls={detailsId}
            className="flex min-h-12 cursor-pointer list-none items-center gap-2 px-4 font-semibold [&::-webkit-details-marker]:hidden"
          >
            <Icon
              name="chevronRight"
              size={20}
              className="transition-transform group-open:rotate-90"
            />
            Más detalles <span className="text-ink-muted font-normal">(opcional)</span>
          </summary>
          <div id={detailsId} className="flex flex-col gap-4 px-4 pt-1 pb-4">
            <TextField
              label="Porciones"
              type="number"
              inputMode="numeric"
              min={1}
              max={100}
              value={draft.servings}
              placeholder="4"
              onChange={(e) => patch({ servings: e.target.value })}
            />
            {draft.tab !== 'text' && (
              <TextArea
                label="Ingredientes"
                rows={5}
                value={draft.ingredientsText}
                onChange={(e) => patch({ ingredientsText: e.target.value })}
                placeholder={'Uno por línea:\n2 tazas de arroz\n1/2 cdita de sal\nsal a gusto'}
              />
            )}
            <TagEditor
              tags={draft.tags}
              onChange={(tags) => patch({ tags })}
              suggestions={tagSuggestions}
            />
            <SegmentedControl<RecipeStatus>
              label="Estado"
              value={draft.status}
              onChange={(status) => patch({ status })}
              options={[
                { value: 'to_try', label: 'Por probar' },
                { value: 'made', label: 'La hice', icon: 'check' },
                { value: 'favorite', label: 'Favorita', icon: 'star' },
              ]}
            />
          </div>
        </details>

        {error && (
          <p role="alert" className="text-danger flex items-center gap-2 font-medium">
            <Icon name="alert" size={20} />
            {error}
          </p>
        )}
      </div>

      <div className="border-line bg-bg/95 fixed inset-x-0 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-30 border-t px-4 py-2 backdrop-blur">
        <div className="mx-auto max-w-lg">
          <Button size="lg" block onClick={() => void save()} loading={saving}>
            Guardar
          </Button>
        </div>
      </div>
    </main>
  )
}
