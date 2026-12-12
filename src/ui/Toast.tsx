import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { cx } from './cx'
import { Icon } from './Icon'
import { ToastContext, type ToastApi, type ToastOptions } from './toast-context'

interface ActiveToast extends ToastOptions {
  id: number
}

/**
 * Shows one toast at a time above the bottom navigation. The live region is
 * always mounted so screen readers announce new messages reliably.
 */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<ActiveToast | null>(null)
  const timer = useRef<number | undefined>(undefined)
  const nextId = useRef(1)

  const dismiss = useCallback(() => {
    window.clearTimeout(timer.current)
    setToast(null)
  }, [])

  const show = useCallback((options: ToastOptions) => {
    window.clearTimeout(timer.current)
    const id = nextId.current++
    setToast({ ...options, id })
    const duration = options.duration ?? (options.onAction ? 5000 : 4000)
    timer.current = window.setTimeout(() => setToast((t) => (t?.id === id ? null : t)), duration)
  }, [])

  useEffect(() => () => window.clearTimeout(timer.current), [])

  const api = useMemo<ToastApi>(() => ({ show }), [show])

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div
        aria-live="polite"
        aria-atomic="true"
        className="pointer-events-none fixed inset-x-0 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-50 flex justify-center px-4"
      >
        {toast && (
          <div
            key={toast.id}
            role={toast.tone === 'error' ? 'alert' : 'status'}
            className={cx(
              'animate-toast-in shadow-raised pointer-events-auto flex w-full max-w-md items-center gap-3 rounded-lg py-2 pr-2 pl-4',
              'bg-ink text-bg',
            )}
          >
            {toast.tone === 'error' && <Icon name="alert" size={20} className="shrink-0" />}
            <p className="flex-1 py-1.5 text-sm font-medium">{toast.message}</p>
            {toast.actionLabel && toast.onAction && (
              <button
                type="button"
                className="text-primary-soft min-h-11 shrink-0 rounded-md px-3 text-sm font-bold underline-offset-2 hover:underline"
                onClick={() => {
                  toast.onAction?.()
                  dismiss()
                }}
              >
                {toast.actionLabel}
              </button>
            )}
            <button
              type="button"
              aria-label="Cerrar aviso"
              onClick={dismiss}
              className="inline-flex size-11 shrink-0 items-center justify-center rounded-full opacity-80 hover:opacity-100"
            >
              <Icon name="x" size={18} />
            </button>
          </div>
        )}
      </div>
    </ToastContext.Provider>
  )
}
