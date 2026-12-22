import type { PrasadamItem } from '../api/index.ts'
import { formatCurrency } from '../lib/formatCurrency.ts'
import { Button } from './Button.tsx'

interface OfferingSlipProps {
  item: PrasadamItem
  quantityInCart?: number
  disabled?: boolean
  onAdd?: (item: PrasadamItem) => void
}

export function OfferingSlip({
  item,
  quantityInCart = 0,
  disabled = false,
  onAdd,
}: OfferingSlipProps) {
  const atLimit = quantityInCart >= item.dailyLimit

  return (
    <article className="relative rounded-md border border-temple-border bg-temple-surface p-4 shadow-xs">
      <div
        aria-hidden="true"
        className="mb-3 h-0.5 w-full bg-temple-brass/60"
      />
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="font-serif text-lg font-bold text-temple-ink">
            {item.name}
          </h3>
          <p className="mt-1 text-sm leading-relaxed text-temple-muted">
            {item.description}
          </p>
        </div>
        <p className="shrink-0 font-serif text-lg font-bold text-temple-action">
          {formatCurrency(item.price)}
        </p>
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-dashed border-temple-border pt-2">
        <p className="text-xs text-temple-muted">
          Daily quantity: {item.dailyLimit} per date (all devotees)
        </p>
        {onAdd ? (
          <Button
            variant="primary"
            disabled={disabled || atLimit}
            aria-label={
              atLimit
                ? `${item.name} — Limit reached`
                : quantityInCart > 0
                  ? `Add ${item.name} to cart (${quantityInCart} in cart)`
                  : `Add ${item.name} to cart`
            }
            onClick={() => {
              onAdd(item)
            }}
          >
            {atLimit
              ? 'Limit reached'
              : quantityInCart > 0
                ? `Add (${quantityInCart} in cart)`
                : 'Add to cart'}
          </Button>
        ) : null}
      </div>
    </article>
  )
}
