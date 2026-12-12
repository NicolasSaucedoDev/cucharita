import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { MemoryRouter } from 'react-router'
import { describe, expect, it, vi } from 'vitest'
import { BottomSheet } from './BottomSheet'
import { Button, IconButton } from './Button'
import { FilterChip, TagChip } from './Chip'
import { EmptyState } from './EmptyState'
import { RecipeCard } from './RecipeCard'
import { SegmentedControl } from './SegmentedControl'
import { RecipeCardSkeleton } from './Skeleton'
import { TextArea, TextField } from './TextField'
import { ToastProvider } from './Toast'
import { useToast } from './toast-context'

describe('Button', () => {
  it('renders text and handles clicks', async () => {
    const onClick = vi.fn()
    render(<Button onClick={onClick}>Guardar</Button>)
    await userEvent.click(screen.getByRole('button', { name: 'Guardar' }))
    expect(onClick).toHaveBeenCalledOnce()
  })

  it('is disabled and busy while loading', async () => {
    const onClick = vi.fn()
    render(
      <Button loading onClick={onClick}>
        Guardando
      </Button>,
    )
    const btn = screen.getByRole('button', { name: 'Guardando' })
    expect(btn).toBeDisabled()
    expect(btn).toHaveAttribute('aria-busy', 'true')
  })

  it('meets the 44px minimum touch target class', () => {
    render(<Button>Ok</Button>)
    expect(screen.getByRole('button')).toHaveClass('min-h-11')
  })

  it('icon buttons expose an accessible name', () => {
    render(<IconButton icon="x" label="Cerrar" />)
    expect(screen.getByRole('button', { name: 'Cerrar' })).toHaveClass('size-11')
  })
})

describe('TextField / TextArea', () => {
  it('associates label, hint and value', async () => {
    render(<TextField label="Título" hint="Lo podés cambiar después." />)
    const input = screen.getByLabelText('Título')
    expect(input).toHaveAccessibleDescription('Lo podés cambiar después.')
    await userEvent.type(input, 'Budín')
    expect(input).toHaveValue('Budín')
  })

  it('shows errors as alerts and marks the field invalid', () => {
    render(<TextField label="Link" error="Esto no parece un link." />)
    expect(screen.getByLabelText('Link')).toHaveAttribute('aria-invalid', 'true')
    expect(screen.getByRole('alert')).toHaveTextContent('Esto no parece un link.')
  })

  it('supports a visually hidden label', () => {
    render(<TextArea label="Pegá la receta" hideLabel />)
    expect(screen.getByLabelText('Pegá la receta').tagName).toBe('TEXTAREA')
  })
})

describe('Chips', () => {
  it('filter chips expose their pressed state', async () => {
    function Harness() {
      const [on, setOn] = useState(false)
      return (
        <FilterChip selected={on} onClick={() => setOn(!on)} icon="star">
          Favoritas
        </FilterChip>
      )
    }
    render(<Harness />)
    const chip = screen.getByRole('button', { name: 'Favoritas' })
    expect(chip).toHaveAttribute('aria-pressed', 'false')
    await userEvent.click(chip)
    expect(chip).toHaveAttribute('aria-pressed', 'true')
  })

  it('tag chips can be removed', async () => {
    const onRemove = vi.fn()
    render(<TagChip onRemove={onRemove}>pastas</TagChip>)
    expect(screen.getByText('#pastas')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Quitar etiqueta pastas' }))
    expect(onRemove).toHaveBeenCalled()
  })
})

describe('SegmentedControl', () => {
  it('works as a radio group', async () => {
    const onChange = vi.fn()
    render(
      <SegmentedControl
        label="Estado"
        value="to_try"
        onChange={onChange}
        options={[
          { value: 'to_try', label: 'Por probar' },
          { value: 'favorite', label: 'Favorita', icon: 'star' },
        ]}
      />,
    )
    expect(screen.getByRole('radio', { name: 'Por probar' })).toBeChecked()
    await userEvent.click(screen.getByRole('radio', { name: 'Favorita' }))
    expect(onChange).toHaveBeenCalledWith('favorite')
  })
})

describe('RecipeCard', () => {
  it('links to the recipe and shows meta, tags and match hint', () => {
    render(
      <MemoryRouter>
        <RecipeCard
          recipe={{
            id: 'r1',
            title: 'Pollo al curry',
            servings: 2,
            timeMinutes: 90,
            tags: ['picante'],
            status: 'favorite',
            sourceKind: 'youtube',
            matchHint: 'Lleva: arroz basmati',
          }}
        />
      </MemoryRouter>,
    )
    const link = screen.getByRole('link')
    expect(link).toHaveAttribute('href', '/receta/r1')
    expect(link).toHaveTextContent('Pollo al curry')
    expect(link).toHaveTextContent('2 porc. · 1 h 30 min')
    expect(link).toHaveTextContent('#picante')
    expect(link).toHaveTextContent('Lleva: arroz basmati')
    expect(screen.getByRole('img', { name: 'Favorita' })).toBeInTheDocument()
  })

  it('shows "La hice" badge and an image when available', () => {
    const { container } = render(
      <MemoryRouter>
        <RecipeCard
          recipe={{
            id: 'r2',
            title: 'Budín',
            tags: [],
            status: 'made',
            sourceKind: 'photo',
            thumbnailUrl: 'blob:x',
          }}
        />
      </MemoryRouter>,
    )
    expect(screen.getByText('La hice')).toBeInTheDocument()
    expect(container.querySelector('img')).toHaveAttribute('src', 'blob:x')
  })

  it('skeleton is hidden from assistive tech', () => {
    const { container } = render(<RecipeCardSkeleton />)
    expect(container.firstChild).toHaveAttribute('aria-hidden', 'true')
  })
})

describe('EmptyState', () => {
  it('renders title, text and action', () => {
    render(
      <EmptyState title="Todavía no tenés recetas" action={<Button>Guardar</Button>}>
        Guardá links.
      </EmptyState>,
    )
    expect(screen.getByRole('heading', { name: 'Todavía no tenés recetas' })).toBeInTheDocument()
    expect(screen.getByText('Guardá links.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Guardar' })).toBeInTheDocument()
  })
})

describe('BottomSheet', () => {
  function Harness({ onClose }: { onClose?: () => void }) {
    const [open, setOpen] = useState(false)
    return (
      <>
        <Button onClick={() => setOpen(true)}>Abrir</Button>
        <BottomSheet
          open={open}
          title="¿Cuánto tenés?"
          description="La receta pide 1 kg."
          onClose={() => {
            setOpen(false)
            onClose?.()
          }}
        >
          <p>Contenido</p>
        </BottomSheet>
      </>
    )
  }

  it('opens as a labelled dialog and closes with the close button', async () => {
    const onClose = vi.fn()
    render(<Harness onClose={onClose} />)
    expect(screen.queryByText('Contenido')).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Abrir' }))
    const dialog = screen.getByRole('dialog', { name: '¿Cuánto tenés?' })
    expect(dialog).toHaveAttribute('open')
    expect(dialog).toHaveAccessibleDescription('La receta pide 1 kg.')
    expect(screen.getByText('Contenido')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Cerrar' }))
    expect(onClose).toHaveBeenCalled()
    expect(dialog).not.toHaveAttribute('open')
  })
})

describe('Toast', () => {
  function Trigger({ withAction }: { withAction?: () => void }) {
    const toast = useToast()
    return (
      <Button
        onClick={() =>
          toast.show(
            withAction
              ? { message: 'Receta borrada', actionLabel: 'Deshacer', onAction: withAction }
              : { message: 'Receta guardada' },
          )
        }
      >
        Mostrar
      </Button>
    )
  }

  it('announces a message and hides it after the timeout', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    render(
      <ToastProvider>
        <Trigger />
      </ToastProvider>,
    )
    await userEvent.click(screen.getByRole('button', { name: 'Mostrar' }))
    expect(screen.getByRole('status')).toHaveTextContent('Receta guardada')
    act(() => {
      vi.advanceTimersByTime(4100)
    })
    expect(screen.queryByText('Receta guardada')).not.toBeInTheDocument()
    vi.useRealTimers()
  })

  it('runs the action and dismisses', async () => {
    const undo = vi.fn()
    render(
      <ToastProvider>
        <Trigger withAction={undo} />
      </ToastProvider>,
    )
    await userEvent.click(screen.getByRole('button', { name: 'Mostrar' }))
    await userEvent.click(screen.getByRole('button', { name: 'Deshacer' }))
    expect(undo).toHaveBeenCalled()
    expect(screen.queryByText('Receta borrada')).not.toBeInTheDocument()
  })

  it('throws a helpful error outside the provider', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {})
    expect(() => render(<Trigger />)).toThrow(/ToastProvider/)
    spy.mockRestore()
  })
})
