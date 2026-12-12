import { cx } from './cx'

export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden className={cx('animate-pulse-soft bg-surface-2 rounded-md', className)} />
}

/** Placeholder with the same footprint as a RecipeCard. */
export function RecipeCardSkeleton() {
  return (
    <div className="bg-surface shadow-card flex gap-3 rounded-lg p-2" aria-hidden>
      <Skeleton className="size-20 shrink-0 rounded-md" />
      <div className="flex flex-1 flex-col justify-center gap-2">
        <Skeleton className="h-4 w-3/4" />
        <Skeleton className="h-3 w-1/2" />
        <Skeleton className="h-3 w-1/3" />
      </div>
    </div>
  )
}
