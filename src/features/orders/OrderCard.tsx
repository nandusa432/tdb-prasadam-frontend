import type { Order, OrderStatus } from '../../api/index.ts'
import { Button } from '../../components/Button.tsx'
import { formatCurrency } from '../../lib/formatCurrency.ts'
import { formatLocalDisplayDate } from '../../lib/formatDate.ts'

interface OrderCardProps {
  order: Order
  onRequestCancel: (order: Order) => void
}

const STATUS_LABELS: Record<OrderStatus, string> = {
  confirmed: 'Confirmed',
  collected: 'Collected',
  cancelled: 'Cancelled',
}

const STATUS_CLASSES: Record<OrderStatus, string> = {
  confirmed: 'border-temple-brass bg-temple-bg text-temple-ink',
  collected: 'border-temple-border bg-temple-bg text-temple-muted',
  cancelled: 'border-temple-action/40 bg-temple-bg text-temple-action',
}

export function OrderCard({ order, onRequestCancel }: OrderCardProps) {
  return (
    <article
      aria-label={`Order ${order.tokenNumber}`}
      className="rounded-md border border-temple-border bg-temple-surface p-4 shadow-xs"
    >
      <div className="flex flex-wrap items-start justify-between gap-2 border-b border-dashed border-temple-border pb-3">
        <div className="min-w-0">
          <p className="font-serif text-lg font-bold text-temple-ink">
            {order.devoteeName}
          </p>
          <p className="text-xs text-temple-muted">
            {order.tokenNumber} · {order.devoteePhone}
          </p>
        </div>

        <span
          className={`inline-flex items-center rounded-md border px-2.5 py-0.5 text-xs font-semibold ${STATUS_CLASSES[order.status]}`}
        >
          {STATUS_LABELS[order.status]}
        </span>
      </div>

      <div className="mt-3 space-y-2 text-sm">
        <p className="text-xs font-medium text-temple-muted">
          Collection date:{' '}
          <span className="font-semibold text-temple-ink">
            {formatLocalDisplayDate(order.collectionDate)}
          </span>
        </p>

        <ul className="space-y-1 text-sm text-temple-ink">
          {order.items.map((item) => (
            <li
              key={item.itemId}
              className="flex items-center justify-between gap-2"
            >
              <span>
                {item.name} × {item.quantity}
              </span>
              <span className="text-temple-muted">
                {formatCurrency(item.lineTotal)}
              </span>
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-temple-border pt-3">
        <p className="font-serif text-base font-bold text-temple-action">
          Total: {formatCurrency(order.totalAmount)}
        </p>

        {order.status === 'confirmed' ? (
          <Button
            variant="secondary"
            aria-label={`Cancel order ${order.tokenNumber}`}
            onClick={() => {
              onRequestCancel(order)
            }}
          >
            Cancel order
          </Button>
        ) : null}
      </div>
    </article>
  )
}
