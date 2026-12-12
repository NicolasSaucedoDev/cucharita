import {
  forwardRef,
  useId,
  type InputHTMLAttributes,
  type ReactNode,
  type TextareaHTMLAttributes,
} from 'react'
import { cx } from './cx'
import { Icon, type IconName } from './Icon'

const FIELD_BASE =
  'w-full rounded-md border border-line-strong bg-surface text-ink placeholder:text-ink-muted ' +
  'transition-colors duration-150 focus:border-primary focus:outline-none focus-visible:outline-3 ' +
  'focus-visible:outline-focus focus-visible:outline-offset-1 aria-invalid:border-danger'

interface FieldWrapperProps {
  id: string
  label: string
  hideLabel?: boolean
  hint?: ReactNode
  error?: string
  required?: boolean
  children: ReactNode
}

function FieldWrapper({
  id,
  label,
  hideLabel,
  hint,
  error,
  required,
  children,
}: FieldWrapperProps) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className={cx('text-ink text-sm font-semibold', hideLabel && 'sr-only')}>
        {label}
        {required && (
          <span className="text-primary" aria-hidden>
            {' '}
            *
          </span>
        )}
      </label>
      {children}
      {error ? (
        <p id={`${id}-error`} className="text-danger flex items-center gap-1 text-sm" role="alert">
          <Icon name="alert" size={16} />
          {error}
        </p>
      ) : (
        hint && (
          <p id={`${id}-hint`} className="text-ink-muted text-sm">
            {hint}
          </p>
        )
      )}
    </div>
  )
}

interface TextFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size'> {
  label: string
  hideLabel?: boolean
  hint?: ReactNode
  error?: string
  leadingIcon?: IconName
  trailing?: ReactNode
}

export const TextField = forwardRef<HTMLInputElement, TextFieldProps>(function TextField(
  { label, hideLabel, hint, error, leadingIcon, trailing, id, className, required, ...rest },
  ref,
) {
  const autoId = useId()
  const fieldId = id ?? autoId
  const describedBy = error ? `${fieldId}-error` : hint ? `${fieldId}-hint` : undefined
  return (
    <FieldWrapper
      id={fieldId}
      label={label}
      hideLabel={hideLabel}
      hint={hint}
      error={error}
      required={required}
    >
      <div className="relative">
        {leadingIcon && (
          <Icon
            name={leadingIcon}
            size={20}
            className="text-ink-muted pointer-events-none absolute top-1/2 left-3 -translate-y-1/2"
          />
        )}
        <input
          ref={ref}
          id={fieldId}
          required={required}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={cx(
            FIELD_BASE,
            'min-h-12 px-3 text-base',
            leadingIcon && 'pl-10',
            trailing != null && 'pr-12',
            className,
          )}
          {...rest}
        />
        {trailing != null && (
          <div className="absolute top-1/2 right-0.5 -translate-y-1/2">{trailing}</div>
        )}
      </div>
    </FieldWrapper>
  )
})

interface TextAreaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label: string
  hideLabel?: boolean
  hint?: ReactNode
  error?: string
}

export const TextArea = forwardRef<HTMLTextAreaElement, TextAreaProps>(function TextArea(
  { label, hideLabel, hint, error, id, className, rows = 6, required, ...rest },
  ref,
) {
  const autoId = useId()
  const fieldId = id ?? autoId
  const describedBy = error ? `${fieldId}-error` : hint ? `${fieldId}-hint` : undefined
  return (
    <FieldWrapper
      id={fieldId}
      label={label}
      hideLabel={hideLabel}
      hint={hint}
      error={error}
      required={required}
    >
      <textarea
        ref={ref}
        id={fieldId}
        rows={rows}
        required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className={cx(FIELD_BASE, 'px-3 py-2.5 text-base leading-relaxed', className)}
        {...rest}
      />
    </FieldWrapper>
  )
})
