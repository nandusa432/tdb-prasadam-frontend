import type { PrasadamItem } from '../api/index.ts'

interface OfferingSlipProps {
  item: PrasadamItem
}

export function OfferingSlip({ item }: OfferingSlipProps) {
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
          ₹{item.price}
        </p>
      </div>
      <p className="mt-3 border-t border-dashed border-temple-border pt-2 text-xs text-temple-muted">
        Daily quantity: {item.dailyLimit} per date (all devotees)
      </p>
    </article>
  )
}
