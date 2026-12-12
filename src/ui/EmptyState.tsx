import type { ReactNode } from 'react'
import { Icon, type IconName } from './Icon'

interface EmptyStateProps {
  icon?: IconName
  title: string
  children?: ReactNode
  action?: ReactNode
}

export function EmptyState({ icon = 'pot', title, children, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center gap-3 px-6 py-10 text-center">
      <div className="bg-primary-soft text-on-primary-soft flex size-20 items-center justify-center rounded-full">
        <Icon name={icon} size={40} />
      </div>
      <h2 className="text-ink text-xl font-bold text-balance">{title}</h2>
      {children && <div className="text-ink-muted max-w-xs text-pretty">{children}</div>}
      {action && <div className="mt-2 w-full max-w-xs">{action}</div>}
    </div>
  )
}
