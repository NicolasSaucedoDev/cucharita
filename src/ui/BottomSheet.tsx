import { useEffect, useId, useRef, type ReactNode } from 'react'
import { IconButton } from './Button'

interface BottomSheetProps {
  open: boolean
  onClose: () => void
  title: string
  description?: string
  children: ReactNode
}

/**
 * Modal bottom sheet built on the native <dialog>: focus trapping, Esc to close
 * and the top layer come for free. Tapping the scrim closes it.
 */
export function BottomSheet({ open, onClose, title, description, children }: BottomSheetProps) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  const descId = useId()

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      aria-describedby={description ? descId : undefined}
      onClose={onClose}
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      onClick={(e) => {
        // Clicks on the backdrop land on the <dialog> element itself.
        if (e.target === e.currentTarget) onClose()
      }}
      className="bg-surface text-ink shadow-raised backdrop:bg-scrim open:animate-sheet-in backdrop:open:animate-fade-in fixed inset-x-0 top-auto bottom-0 m-0 mx-auto max-h-[85dvh] w-full max-w-lg overflow-y-auto rounded-t-xl p-0"
    >
      <div className="px-5 pt-2 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
        <div className="bg-line-strong/60 mx-auto mb-2 h-1.5 w-10 rounded-full" aria-hidden />
        <div className="flex items-start gap-2">
          <div className="flex-1 pt-2">
            <h2 id={titleId} className="text-lg font-bold text-balance">
              {title}
            </h2>
            {description && (
              <p id={descId} className="text-ink-muted mt-1">
                {description}
              </p>
            )}
          </div>
          <IconButton icon="x" label="Cerrar" onClick={onClose} className="-mr-2" />
        </div>
        <div className="mt-4">{open && children}</div>
      </div>
    </dialog>
  )
}
