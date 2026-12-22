import { useEffect, useRef, useState } from 'react'
import type { Order } from '../../api/index.ts'
import { Button } from '../../components/Button.tsx'
import { formatCurrency } from '../../lib/formatCurrency.ts'
import { useCancelOrder } from './useCancelOrder.ts'

interface CancelOrderDialogProps {
  order: Order | null
  onClose: () => void
  onCancelled: (cancelledOrder: Order) => void
  onFallbackFocus?: () => void
}

export function CancelOrderDialog({
  order,
  onClose,
  onCancelled,
  onFallbackFocus,
}: CancelOrderDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const previousFocusRef = useRef<HTMLElement | null>(null)
  const isCancellingRef = useRef(false)
  const cancelOrderMutation = useCancelOrder()

  const [isPending, setIsPending] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) {
      return
    }

    if (order) {
      previousFocusRef.current =
        document.activeElement instanceof HTMLElement
          ? document.activeElement
          : null
      setErrorMessage(null)
      setIsPending(false)
      isCancellingRef.current = false
      if (!dialog.open) {
        dialog.showModal()
      }
      return
    }

    if (dialog.open) {
      dialog.close()
    }
    const previous = previousFocusRef.current
    if (previous && document.contains(previous)) {
      previous.focus()
    } else {
      onFallbackFocus?.()
    }
    previousFocusRef.current = null
  }, [order, onFallbackFocus])

  async function handleConfirmCancel(): Promise<void> {
    if (!order || isCancellingRef.current) {
      return
    }
    isCancellingRef.current = true
    setIsPending(true)
    setErrorMessage(null)

    try {
      const updated = await cancelOrderMutation.mutateAsync(order.id)
      isCancellingRef.current = false
      setIsPending(false)
      onCancelled(updated)
    } catch (error) {
      isCancellingRef.current = false
      setIsPending(false)
      setErrorMessage(
        error instanceof Error && error.message
          ? error.message
          : 'Unable to cancel this order. Please try again.',
      )
    }
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="cancel-dialog-title"
      onCancel={(event) => {
        if (isPending) {
          event.preventDefault()
          return
        }
        event.preventDefault()
        onClose()
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-md rounded-md border-2 border-temple-brass bg-temple-surface p-5 text-temple-ink shadow-lg backdrop:bg-temple-ink/40"
    >
      {order ? (
        <div>
          <h3
            id="cancel-dialog-title"
            className="font-serif text-lg font-bold text-temple-ink"
          >
            Cancel order {order.tokenNumber}?
          </h3>
          <p className="mt-2 text-sm text-temple-muted">
            This will cancel the order for {order.devoteeName} (
            {formatCurrency(order.totalAmount)}). This action cannot be undone.
          </p>

          {errorMessage ? (
            <div
              role="alert"
              className="mt-3 rounded-md border border-temple-action/40 bg-temple-bg px-3 py-2 text-xs font-medium text-temple-action"
            >
              {errorMessage}
            </div>
          ) : null}

          <div className="mt-5 flex flex-wrap justify-end gap-2">
            <Button
              variant="secondary"
              disabled={isPending}
              onClick={onClose}
            >
              Keep order
            </Button>
            <Button
              variant="primary"
              disabled={isPending}
              onClick={() => {
                void handleConfirmCancel()
              }}
            >
              {isPending
                ? 'Cancelling...'
                : errorMessage
                  ? 'Retry cancel'
                  : 'Confirm cancel'}
            </Button>
          </div>
        </div>
      ) : null}
    </dialog>
  )
}
