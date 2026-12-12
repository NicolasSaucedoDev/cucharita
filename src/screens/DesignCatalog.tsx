import { useState, type ReactNode } from 'react'
import {
  applyTheme,
  getThemePreference,
  setThemePreference,
  type ThemePreference,
} from '../app/theme'
import type { RecipeStatus } from '../domain/types'
import { BottomSheet } from '../ui/BottomSheet'
import { Button, IconButton } from '../ui/Button'
import { FilterChip, TagChip } from '../ui/Chip'
import { EmptyState } from '../ui/EmptyState'
import { RecipeCard, type RecipeCardData } from '../ui/RecipeCard'
import { SegmentedControl } from '../ui/SegmentedControl'
import { RecipeCardSkeleton } from '../ui/Skeleton'
import { TextArea, TextField } from '../ui/TextField'
import { useToast } from '../ui/toast-context'

/** Living style guide (route /diseno). Used for visual review and screenshots. */

const SAMPLE_CARDS: RecipeCardData[] = [
  {
    id: 'a',
    title: 'Arroz con pollo de la abuela',
    servings: 4,
    timeMinutes: 45,
    tags: ['rápidas', 'pollo'],
    status: 'favorite',
    sourceKind: 'text',
  },
  {
    id: 'b',
    title: 'Pollo al curry',
    servings: 2,
    tags: ['picante'],
    status: 'made',
    sourceKind: 'youtube',
    matchHint: 'Lleva: arroz basmati',
  },
  {
    id: 'c',
    title:
      'Fideos con manteca, queso rallado y un huevo frito arriba para los días que no hay ganas de nada de nada',
    tags: [],
    status: 'to_try',
    sourceKind: 'tiktok',
  },
]

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-ink-muted text-sm font-bold tracking-wide uppercase">{title}</h2>
      {children}
    </section>
  )
}

export default function DesignCatalog() {
  const toast = useToast()
  const [theme, setTheme] = useState<ThemePreference>(getThemePreference)
  const [status, setStatus] = useState<RecipeStatus>('to_try')
  const [filter, setFilter] = useState('all')
  const [sheetOpen, setSheetOpen] = useState(false)

  return (
    <main className="mx-auto flex max-w-lg flex-col gap-8 px-4 pt-6 pb-32">
      <header className="flex items-center gap-3">
        <img src={`${import.meta.env.BASE_URL}favicon.svg`} alt="" className="size-12" />
        <div>
          <h1 className="text-2xl font-extrabold">Cucharita</h1>
          <p className="text-ink-muted">Sistema de diseño</p>
        </div>
      </header>

      <Section title="Tema">
        <SegmentedControl<ThemePreference>
          label="Tema"
          value={theme}
          onChange={(v) => {
            setTheme(v)
            setThemePreference(v)
            applyTheme(v)
          }}
          options={[
            { value: 'system', label: 'Automático' },
            { value: 'light', label: 'Claro', icon: 'sun' },
            { value: 'dark', label: 'Oscuro', icon: 'moon' },
          ]}
        />
      </Section>

      <Section title="Colores">
        <div className="grid grid-cols-4 gap-2 text-center text-xs">
          {[
            ['bg-bg border border-line', 'Fondo'],
            ['bg-surface border border-line', 'Superficie'],
            ['bg-surface-2', 'Superficie 2'],
            ['bg-primary', 'Primario'],
            ['bg-primary-soft', 'Primario suave'],
            ['bg-accent', 'Albahaca'],
            ['bg-fav-star', 'Miel'],
            ['bg-danger', 'Peligro'],
          ].map(([cls, name]) => (
            <div key={name} className="flex flex-col items-center gap-1">
              <div className={`h-12 w-full rounded-md ${cls}`} />
              <span className="text-ink-muted">{name}</span>
            </div>
          ))}
        </div>
      </Section>

      <Section title="Tipografía">
        <p className="text-3xl font-extrabold">Título 30</p>
        <p className="text-2xl font-bold">Título de pantalla 24</p>
        <p className="text-lg font-semibold">Subtítulo 18</p>
        <p>Texto 16: 1 ½ taza de harina 0000, ¾ cdita de sal.</p>
        <p className="text-ink-muted text-sm">Secundario 14: guardada el 12/12/2026</p>
        <p className="text-[1.375rem] leading-snug">Modo cocina 22: 250 g de lentejas</p>
      </Section>

      <Section title="Botones">
        <Button size="lg" block icon="plus">
          Guardar
        </Button>
        <div className="flex flex-wrap gap-2">
          <Button icon="pan">Cocinar</Button>
          <Button variant="secondary" icon="clipboard">
            Pegar link
          </Button>
          <Button variant="ghost">Cancelar</Button>
          <Button variant="danger" icon="trash">
            Borrar
          </Button>
          <Button loading>Guardando</Button>
          <Button disabled>Deshabilitado</Button>
        </div>
        <div className="flex gap-2">
          <IconButton icon="chevronLeft" label="Volver" />
          <IconButton icon="edit" label="Editar" variant="secondary" />
          <IconButton icon="plus" label="Sumar porción" variant="primary" />
        </div>
      </Section>

      <Section title="Campos">
        <TextField
          label="Buscar"
          hideLabel
          leadingIcon="search"
          placeholder="Buscá por nombre o ingrediente"
          type="search"
        />
        <TextField
          label="Título"
          required
          defaultValue="Budín de limón"
          hint="Lo podés cambiar después."
        />
        <TextField
          label="Link"
          error="Esto no parece un link. Revisalo o pegalo de nuevo."
          defaultValue="htps:/hola"
        />
        <TextArea
          label="Pegá la receta"
          placeholder={'2 tazas de arroz\n1/2 cdita de sal\n3 huevos'}
          rows={4}
        />
      </Section>

      <Section title="Chips">
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
          {[
            ['all', 'Todas'],
            ['fav', 'Favoritas'],
            ['made', 'La hice'],
            ['to_try', 'Por probar'],
            ['pastas', '#pastas'],
          ].map(([v, l]) => (
            <FilterChip
              key={v}
              selected={filter === v}
              icon={v === 'fav' ? 'star' : undefined}
              onClick={() => setFilter(v!)}
            >
              {l}
            </FilterChip>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          <TagChip>rápidas</TagChip>
          <TagChip>invierno</TagChip>
          <TagChip size="md" onRemove={() => toast.show({ message: 'Etiqueta quitada' })}>
            pastas
          </TagChip>
        </div>
      </Section>

      <Section title="Selector de estado">
        <SegmentedControl<RecipeStatus>
          label="Estado de la receta"
          value={status}
          onChange={setStatus}
          options={[
            { value: 'to_try', label: 'Por probar' },
            { value: 'made', label: 'La hice', icon: 'check' },
            { value: 'favorite', label: 'Favorita', icon: 'star' },
          ]}
        />
      </Section>

      <Section title="Tarjetas de receta">
        {SAMPLE_CARDS.map((r) => (
          <RecipeCard key={r.id} recipe={r} />
        ))}
        <RecipeCardSkeleton />
      </Section>

      <Section title="Avisos">
        <div className="bg-warning-bg text-warning-ink flex items-start gap-3 rounded-lg p-3">
          <span className="mt-0.5">⚠</span>
          <p className="flex-1 text-sm">Hace un tiempo que no hacés una copia de seguridad.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="secondary"
            onClick={() =>
              toast.show({ message: 'Receta borrada', actionLabel: 'Deshacer', onAction: () => {} })
            }
          >
            Mostrar toast
          </Button>
          <Button
            variant="secondary"
            onClick={() =>
              toast.show({ message: 'Este archivo está dañado. No se cambió nada.', tone: 'error' })
            }
          >
            Toast de error
          </Button>
          <Button variant="secondary" onClick={() => setSheetOpen(true)}>
            Abrir hoja
          </Button>
        </div>
      </Section>

      <Section title="Estado vacío">
        <div className="bg-surface shadow-card rounded-lg">
          <EmptyState
            title="Todavía no tenés recetas"
            action={
              <Button block icon="plus">
                Guardar mi primera receta
              </Button>
            }
          >
            Guardá links de videos, recetas escritas o fotos del cuaderno.
          </EmptyState>
        </div>
      </Section>

      <BottomSheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title="¿Cuánto tenés de carne picada?"
        description="La receta pide 1 kg."
      >
        <div className="flex flex-col gap-4">
          <TextField label="Cantidad en gramos" inputMode="decimal" defaultValue="300" />
          <p className="text-ink-muted">Vas a cocinar ×0,3 (~2 porciones)</p>
          <Button size="lg" block onClick={() => setSheetOpen(false)}>
            Aplicar
          </Button>
        </div>
      </BottomSheet>
    </main>
  )
}
