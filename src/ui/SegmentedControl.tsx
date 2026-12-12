import { useId } from 'react'
import { cx } from './cx'
import { Icon, type IconName } from './Icon'

export interface SegmentOption<T extends string> {
  value: T
  label: string
  icon?: IconName
}

interface SegmentedControlProps<T extends string> {
  label: string
  options: SegmentOption<T>[]
  value: T
  onChange: (value: T) => void
}

/** Radio-group styled as a segmented control (used for status, tabs-like choices, theme). */
export function SegmentedControl<T extends string>({
  label,
  options,
  value,
  onChange,
}: SegmentedControlProps<T>) {
  const name = useId()
  return (
    <fieldset className="min-w-0">
      <legend className="sr-only">{label}</legend>
      <div className="bg-surface-2 flex rounded-lg p-1">
        {options.map((opt) => {
          const checked = opt.value === value
          return (
            <label
              key={opt.value}
              className={cx(
                'relative flex min-h-11 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-md px-2 text-sm font-semibold',
                'has-[:focus-visible]:outline-focus transition-colors duration-150 has-[:focus-visible]:outline-3',
                checked ? 'bg-surface text-ink shadow-card' : 'text-ink-muted hover:text-ink',
              )}
            >
              <input
                type="radio"
                name={name}
                value={opt.value}
                checked={checked}
                onChange={() => onChange(opt.value)}
                className="sr-only"
              />
              {opt.icon && (
                <Icon
                  name={opt.icon}
                  size={16}
                  filled={opt.icon === 'star' && checked}
                  className={opt.icon === 'star' && checked ? 'text-fav-star' : undefined}
                />
              )}
              <span className="truncate">{opt.label}</span>
            </label>
          )
        })}
      </div>
    </fieldset>
  )
}
