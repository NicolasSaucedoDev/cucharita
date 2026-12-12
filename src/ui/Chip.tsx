import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { cx } from './cx'
import { Icon, type IconName } from './Icon'

interface FilterChipProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  selected?: boolean
  icon?: IconName
  children: ReactNode
}

/** Toggleable chip used for quick filters (status, tags) and quick scaling (×½). */
export function FilterChip({
  selected = false,
  icon,
  className,
  children,
  ...rest
}: FilterChipProps) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      className={cx(
        'inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border px-4 text-sm font-semibold whitespace-nowrap',
        'transition-colors duration-150',
        selected
          ? 'border-primary bg-primary text-on-primary'
          : 'border-line-strong bg-surface text-ink hover:bg-surface-2',
        className,
      )}
      {...rest}
    >
      {icon && <Icon name={icon} size={16} filled={icon === 'star' && selected} />}
      {children}
    </button>
  )
}

interface TagChipProps {
  children: ReactNode
  onRemove?: () => void
  size?: 'sm' | 'md'
}

/** Non-interactive tag label; with onRemove it shows a 44px remove target. */
export function TagChip({ children, onRemove, size = 'sm' }: TagChipProps) {
  return (
    <span
      className={cx(
        'bg-primary-soft text-on-primary-soft inline-flex max-w-full items-center rounded-full font-medium',
        size === 'sm' ? 'px-2.5 py-0.5 text-xs' : 'py-1 pl-3 text-sm',
        onRemove ? 'pr-0' : size === 'md' && 'pr-3',
      )}
    >
      <span className="truncate">#{children}</span>
      {onRemove && (
        <button
          type="button"
          onClick={onRemove}
          aria-label={`Quitar etiqueta ${String(children)}`}
          className="-my-2 inline-flex size-11 items-center justify-center rounded-full hover:bg-black/5 dark:hover:bg-white/10"
        >
          <Icon name="x" size={16} />
        </button>
      )}
    </span>
  )
}
