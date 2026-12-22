import type { Order } from '../api/index.ts'
import { formatCurrency } from '../lib/formatCurrency.ts'
import { formatLocalDisplayDate } from '../lib/formatDate.ts'

interface CounterTokenProps {
  order: Order
  templeName: string
  counterName: string
  counterTimings?: string
}

export function CounterToken({
  order,
  templeName,
  counterName,
  counterTimings,
}: CounterTokenProps) {
  return (
    <article
      aria-label={`Counter token ${order.tokenNumber}`}
      className="mx-auto max-w-lg rounded-md border-2 border-temple-brass bg-temple-surface shadow-xs"
    >
      <div className="border-b-2 border-dashed border-temple-brass/70 bg-temple-bg px-5 py-4 text-center">
        <p className="text-xs font-semibold tracking-widest uppercase text-temple-muted">
          Prasadam Counter Token
        </p>
        <p className="mt-1 font-serif text-3xl font-bold tracking-wide text-temple-action">
          {order.tokenNumber}
        </p>
        <p className="mt-1 text-xs font-semibold uppercase text-temple-ink">
          Status: {order.status}
        </p>
      </div>

      <div className="space-y-4 px-5 py-4">
        <dl className="grid gap-2 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-xs font-semibold uppercase text-temple-muted">
              Temple
            </dt>
            <dd className="font-medium text-temple-ink">{templeName}</dd>
          </div>
          <div>
            <dt className="text-xs font-semibold uppercase text-temple-muted">
              Collection counter
            </dt>
            <dd className="font-medium text-temple-ink">
              {counterName}
              {counterTimings ? ` (${counterTimings})` : ''}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-semibold uppercase text-temple-muted">
              Collection date
            </dt>
            <dd className="font-medium text-temple-ink">
              {formatLocalDisplayDate(order.collectionDate)}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-semibold uppercase text-temple-muted">
              Devotee
            </dt>
            <dd className="font-medium text-temple-ink">
              {order.devoteeName} ({order.devoteePhone})
            </dd>
          </div>
        </dl>

        <div className="border-t border-dashed border-temple-border pt-3">
          <h3 className="font-serif text-sm font-bold text-temple-ink">
            Offerings
          </h3>
          <ul className="mt-2 space-y-1.5 text-sm">
            {order.items.map((item) => (
              <li
                key={item.itemId}
                className="flex items-center justify-between gap-2"
              >
                <span className="text-temple-ink">
                  {item.name} × {item.quantity}
                </span>
                <span className="font-medium text-temple-ink">
                  {formatCurrency(item.lineTotal)}
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className="flex items-center justify-between border-t-2 border-temple-border pt-3">
          <span className="text-sm font-semibold text-temple-ink">
            Order total
          </span>
          <span className="font-serif text-xl font-bold text-temple-action">
            {formatCurrency(order.totalAmount)}
          </span>
        </div>
      </div>
    </article>
  )
}
