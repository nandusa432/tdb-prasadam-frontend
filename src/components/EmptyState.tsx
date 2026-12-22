import { Button } from './Button.tsx'

interface EmptyStateProps {
  title: string
  description?: string
  actionLabel?: string
  onAction?: () => void
}

export function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
}: EmptyStateProps) {
  return (
    <div className="rounded-md border border-dashed border-temple-brass bg-temple-surface px-4 py-8 text-center">
      <h3 className="font-serif text-base font-bold text-temple-ink">{title}</h3>
      {description ? (
        <p className="mt-1 text-sm text-temple-muted">{description}</p>
      ) : null}
      {actionLabel && onAction ? (
        <div className="mt-4">
          <Button variant="secondary" onClick={onAction}>
            {actionLabel}
          </Button>
        </div>
      ) : null}
    </div>
  )
}
