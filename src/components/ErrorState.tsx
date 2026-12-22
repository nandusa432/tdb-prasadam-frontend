import { Button } from './Button.tsx'

interface ErrorStateProps {
  title?: string
  message: string
  onRetry: () => void
}

export function ErrorState({
  title = 'Something went wrong',
  message,
  onRetry,
}: ErrorStateProps) {
  return (
    <div
      role="alert"
      className="rounded-md border border-temple-action/40 bg-temple-surface px-4 py-6 text-center"
    >
      <h3 className="font-serif text-base font-bold text-temple-action">
        {title}
      </h3>
      <p className="mt-1 text-sm text-temple-muted">{message}</p>
      <div className="mt-4">
        <Button variant="primary" onClick={onRetry}>
          Retry
        </Button>
      </div>
    </div>
  )
}
