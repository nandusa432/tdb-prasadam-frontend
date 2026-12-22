import type { Temple } from '../../api/index.ts'
import { Button } from '../../components/Button.tsx'
import { EmptyState } from '../../components/EmptyState.tsx'
import { formatCurrency } from '../../lib/formatCurrency.ts'
import { useCart } from './CartContext.tsx'

interface CartPanelProps {
  temples: Temple[]
}

export function CartPanel({ temples }: CartPanelProps) {
  const {
    cart,
    totalAmount,
    isPlacingOrder,
    pendingReplace,
    reconcileNotice,
    dismissReconcileNotice,
    confirmReplaceTemple,
    cancelReplaceTemple,
    updateQuantity,
    removeItem,
  } = useCart()

  const cartTemple = temples.find((t) => t.id === cart.templeId)
  const pendingTemple = pendingReplace
    ? temples.find((t) => t.id === pendingReplace.templeId)
    : undefined

  return (
    <section
      aria-labelledby="cart-heading"
      className="rounded-md border border-temple-border bg-temple-surface p-4"
    >
      <div className="flex items-center justify-between gap-2 border-b border-temple-border pb-3">
        <div>
          <h2
            id="cart-heading"
            className="font-serif text-xl font-bold text-temple-ink"
          >
            Your Offering Cart
          </h2>
          {cartTemple ? (
            <p className="mt-0.5 text-xs text-temple-muted">
              {cartTemple.name}
            </p>
          ) : null}
        </div>
        {cart.items.length > 0 ? (
          <p className="font-serif text-lg font-bold text-temple-action">
            {formatCurrency(totalAmount)}
          </p>
        ) : null}
      </div>

      {reconcileNotice ? (
        <div
          role="status"
          className="mt-3 flex items-start justify-between gap-2 rounded-md border border-temple-brass bg-temple-bg p-3 text-xs text-temple-ink"
        >
          <p>{reconcileNotice}</p>
          <button
            type="button"
            onClick={dismissReconcileNotice}
            className="shrink-0 font-semibold text-temple-action underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-temple-action"
          >
            Dismiss
          </button>
        </div>
      ) : null}

      {pendingReplace ? (
        <div
          role="alertdialog"
          aria-labelledby="replace-cart-title"
          className="mt-3 rounded-md border border-temple-action bg-temple-bg p-3"
        >
          <h3
            id="replace-cart-title"
            className="font-serif text-sm font-bold text-temple-action"
          >
            Replace cart with another temple?
          </h3>
          <p className="mt-1 text-xs text-temple-muted">
            Your cart currently has items from{' '}
            {cartTemple?.name ?? 'another temple'}. Replace it with{' '}
            {pendingReplace.item.name} from{' '}
            {pendingTemple?.name ?? 'the selected temple'}?
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button
              variant="primary"
              disabled={isPlacingOrder}
              onClick={confirmReplaceTemple}
            >
              Replace cart
            </Button>
            <Button
              variant="secondary"
              disabled={isPlacingOrder}
              onClick={cancelReplaceTemple}
            >
              Keep current cart
            </Button>
          </div>
        </div>
      ) : null}

      {cart.items.length === 0 ? (
        <div className="mt-4">
          <EmptyState
            title="Your cart is empty"
            description="Add prasadam offerings from the list to begin your pre-order."
          />
        </div>
      ) : (
        <div className="mt-4 space-y-4">
          <ul className="divide-y divide-dashed divide-temple-border">
            {cart.items.map((item) => (
              <li key={item.itemId} className="py-3 first:pt-0 last:pb-0">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-serif text-base font-bold text-temple-ink">
                      {item.name}
                    </p>
                    <p className="text-xs text-temple-muted">
                      {formatCurrency(item.unitPrice)} each (limit{' '}
                      {item.dailyLimit})
                    </p>
                  </div>
                  <p className="shrink-0 font-serif text-base font-bold text-temple-ink">
                    {formatCurrency(item.unitPrice * item.quantity)}
                  </p>
                </div>

                <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Button
                      variant="secondary"
                      aria-label={`Decrease ${item.name} quantity`}
                      disabled={isPlacingOrder || item.quantity <= 1}
                      onClick={() => {
                        updateQuantity(item.itemId, item.quantity - 1)
                      }}
                    >
                      −
                    </Button>
                    <span
                      aria-label={`${item.name} quantity`}
                      className="min-w-6 text-center text-sm font-semibold text-temple-ink"
                    >
                      {item.quantity}
                    </span>
                    <Button
                      variant="secondary"
                      aria-label={`Increase ${item.name} quantity`}
                      disabled={isPlacingOrder || item.quantity >= item.dailyLimit}
                      onClick={() => {
                        updateQuantity(item.itemId, item.quantity + 1)
                      }}
                    >
                      +
                    </Button>
                  </div>

                  <Button
                    variant="secondary"
                    aria-label={`Remove ${item.name}`}
                    disabled={isPlacingOrder}
                    onClick={() => {
                      removeItem(item.itemId)
                    }}
                  >
                    Remove
                  </Button>
                </div>
              </li>
            ))}
          </ul>

          <div className="flex items-center justify-between border-t border-temple-border pt-3">
            <span className="text-sm font-semibold text-temple-ink">Total</span>
            <span className="font-serif text-xl font-bold text-temple-action">
              {formatCurrency(totalAmount)}
            </span>
          </div>
        </div>
      )}
    </section>
  )
}
