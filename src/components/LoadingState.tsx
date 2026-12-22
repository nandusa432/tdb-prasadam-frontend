interface LoadingStateProps {
  message?: string
}

export function LoadingState({ message = 'Loading...' }: LoadingStateProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex items-center justify-center rounded-md border border-temple-border bg-temple-surface px-4 py-8 text-sm font-medium text-temple-muted"
    >
      <span>{message}</span>
    </div>
  )
}
