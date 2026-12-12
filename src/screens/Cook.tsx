import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { now } from '../app/clock'
import { useLocalState, useRecipe, useWakeLock } from '../app/hooks'
import { updateRecipe } from '../data/repo'
import { sourceLinkLabel } from '../domain/links'
import { presentIngredient, scaledServings } from '../domain/scale'
import type { Recipe } from '../domain/types'
import { BottomSheet } from '../ui/BottomSheet'
import { Button, IconButton } from '../ui/Button'
import { cx } from '../ui/cx'
import { Icon } from '../ui/Icon'
import { useToast } from '../ui/toast-context'
import { useGoBack, useScaleFactor } from '../app/navigation'

const PROGRESS_TTL = 6 * 60 * 60 * 1000 // D-010
const FONT_SIZES = [20, 22, 24, 27, 30]

interface Progress {
  done: string[]
  at: number
}

export default function Cook() {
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
  return <CookView recipe={recipe} />
}

function CookView({ recipe }: { recipe: Recipe }) {
  const navigate = useNavigate()
  const toast = useToast()
  const [factor] = useScaleFactor()
  const { supported, active } = useWakeLock()
  const [wakeNoticeShown, setWakeNoticeShown] = useLocalState('cucharita.wakeNotice', false)
  const [fontIdx, setFontIdx] = useLocalState('cucharita.cookFont', 1)
  const [progress, setProgress] = useLocalState<Progress>(`cucharita.cook.${recipe.id}`, {
    done: [],
    at: 0,
  })
  const [finishOpen, setFinishOpen] = useState(false)

  const [openedAt] = useState(now)
  const done = useMemo(
    () =>
      new Set(openedAt - progress.at < PROGRESS_TTL || progress.at > openedAt ? progress.done : []),
    [progress, openedAt],
  )

  useEffect(() => {
    if (!supported && !wakeNoticeShown) {
      toast.show({
        message: 'Tu navegador no permite mantener la pantalla prendida. Tocala de vez en cuando.',
        duration: 6000,
      })
      setWakeNoticeShown(true)
    }
  }, [supported, wakeNoticeShown, setWakeNoticeShown, toast])

  function toggle(key: string) {
    const next = new Set(done)
    if (next.has(key)) next.delete(key)
    else next.add(key)
    setProgress({ done: [...next], at: now() })
  }

  const ingredients = recipe.ingredients.map((i) => ({
    key: `i:${i.id}`,
    p: presentIngredient(i, factor),
    i,
  }))
  const steps = recipe.steps.map((s, idx) => ({ key: `s:${s.id}`, text: s.text, n: idx + 1 }))
  const ingDone = ingredients.filter((x) => done.has(x.key)).length
  const stepsDone = steps.filter((x) => done.has(x.key)).length
  const fontSize = FONT_SIZES[Math.min(Math.max(fontIdx, 0), FONT_SIZES.length - 1)]!
  const servings = scaledServings(recipe.servings, factor)

  async function finish(made: boolean) {
    if (made && recipe.status === 'to_try') await updateRecipe(recipe.id, { status: 'made' })
    setProgress({ done: [], at: 0 })
    setFinishOpen(false)
    navigate(`/receta/${recipe.id}${factor !== 1 ? `?x=${factor}` : ''}`, { replace: true })
    if (made)
      toast.show({
        message:
          recipe.status === 'to_try' ? '¡Bien! La marcamos como “La hice”.' : '¡Que lo disfrutes!',
      })
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-2xl flex-col" style={{ fontSize }}>
      <header className="border-line bg-bg/95 sticky top-0 z-20 flex items-center gap-1 border-b px-2 pt-[max(0.5rem,env(safe-area-inset-top))] pb-2 text-base backdrop-blur">
        <IconButton icon="x" label="Salir del modo cocina" onClick={() => navigate(-1)} />
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-lg font-bold">{recipe.title}</h1>
          <p className="text-ink-muted flex items-center gap-2 overflow-hidden text-sm whitespace-nowrap">
            {recipe.ingredients.some((i) => i.scalable) && (
              <span>
                {servings.text} {servings.value === 1 ? 'porción' : 'porciones'}
              </span>
            )}
            {active && (
              <span
                className="inline-flex items-center gap-1"
                title="La pantalla se mantiene prendida"
              >
                <Icon name="sun" size={14} />
                <span className="sr-only">La pantalla se mantiene prendida</span>
                <span aria-hidden>Fija</span>
              </span>
            )}
          </p>
        </div>
        <IconButton
          icon="minus"
          label="Letra más chica"
          disabled={fontIdx <= 0}
          onClick={() => setFontIdx((i) => Math.max(0, i - 1))}
        />
        <IconButton
          icon="plus"
          label="Letra más grande"
          disabled={fontIdx >= FONT_SIZES.length - 1}
          onClick={() => setFontIdx((i) => Math.min(FONT_SIZES.length - 1, i + 1))}
        />
      </header>

      <div className="flex flex-1 flex-col gap-6 px-3 pt-4 pb-28">
        {ingredients.length > 0 && (
          <section aria-labelledby="cook-ing">
            <div className="text-ink-muted mb-2 flex items-baseline justify-between px-1 text-sm font-bold tracking-wide uppercase">
              <h2 id="cook-ing">Ingredientes</h2>
              <span>
                {ingDone} de {ingredients.length}
              </span>
            </div>
            <ul className="divide-line bg-surface shadow-card flex flex-col divide-y overflow-hidden rounded-lg">
              {ingredients.map(({ key, p }) => (
                <li key={key}>
                  <CheckRow checked={done.has(key)} onToggle={() => toggle(key)}>
                    {p.amount && <strong>{p.amount} </strong>}
                    {p.rest}
                    {p.note && <span className="text-ink-muted"> ({p.note})</span>}
                  </CheckRow>
                </li>
              ))}
            </ul>
          </section>
        )}

        {steps.length > 0 ? (
          <section aria-labelledby="cook-steps">
            <div className="text-ink-muted mb-2 flex items-baseline justify-between px-1 text-sm font-bold tracking-wide uppercase">
              <h2 id="cook-steps">Pasos</h2>
              <span>
                {stepsDone} de {steps.length}
              </span>
            </div>
            <ol className="flex flex-col gap-2">
              {steps.map((s) => (
                <li key={s.key} className="bg-surface shadow-card overflow-hidden rounded-lg">
                  <CheckRow checked={done.has(s.key)} onToggle={() => toggle(s.key)} number={s.n}>
                    {s.text}
                  </CheckRow>
                </li>
              ))}
            </ol>
          </section>
        ) : (
          recipe.sourceUrl && (
            <a
              href={recipe.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="border-line-strong bg-surface flex min-h-14 items-center justify-center gap-2 rounded-lg border px-4 text-base font-semibold"
            >
              {sourceLinkLabel(recipe.sourceUrl)}
              <Icon name="externalLink" size={18} />
            </a>
          )
        )}
      </div>

      <div className="border-line bg-bg/95 fixed inset-x-0 bottom-0 z-30 border-t px-4 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] text-base backdrop-blur">
        <div className="mx-auto max-w-2xl">
          <Button size="lg" block icon="check" onClick={() => setFinishOpen(true)}>
            Terminar
          </Button>
        </div>
      </div>

      <BottomSheet
        open={finishOpen}
        onClose={() => setFinishOpen(false)}
        title="¿La hiciste?"
        description={
          recipe.status === 'to_try'
            ? 'Marcala como “La hice” para encontrarla más fácil.'
            : undefined
        }
      >
        <div className="flex flex-col gap-2 text-base">
          <Button size="lg" block onClick={() => void finish(true)}>
            Sí, la hice
          </Button>
          <Button size="lg" block variant="ghost" onClick={() => void finish(false)}>
            Ahora no
          </Button>
        </div>
      </BottomSheet>
    </main>
  )
}

function CheckRow({
  checked,
  onToggle,
  number,
  children,
}: {
  checked: boolean
  onToggle: () => void
  number?: number
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      onClick={onToggle}
      className={cx(
        'flex min-h-14 w-full items-start gap-3 px-3 py-3 text-left leading-snug transition-colors',
        checked ? 'bg-surface-2 text-ink-muted' : 'hover:bg-surface-2',
      )}
    >
      <span
        aria-hidden
        className={cx(
          'mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full border-2 text-sm font-bold',
          checked ? 'border-accent bg-accent text-surface' : 'border-line-strong text-ink-muted',
        )}
      >
        {checked ? <Icon name="check" size={16} /> : (number ?? '')}
      </span>
      <span className={cx('min-w-0 flex-1 break-words', checked && 'line-through decoration-2')}>
        {children}
      </span>
    </button>
  )
}
