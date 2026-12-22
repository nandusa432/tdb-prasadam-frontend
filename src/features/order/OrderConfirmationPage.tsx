import { useEffect, useRef } from 'react'
import { Link, Navigate, useLocation } from 'react-router'
import type { Order } from '../../api/index.ts'
import { CounterToken } from '../../components/CounterToken.tsx'

export interface OrderConfirmationState {
  order: Order
  counterName: string
  counterTimings?: string
  templeName: string
}

function isConfirmationState(value: unknown): value is OrderConfirmationState {
  if (typeof value !== 'object' || value === null) {
    return false
  }
  const record = value as Record<string, unknown>
  if (
    typeof record.counterName !== 'string' ||
    typeof record.templeName !== 'string' ||
    typeof record.order !== 'object' ||
    record.order === null
  ) {
    return false
  }
  const order = record.order as Record<string, unknown>
  return (
    typeof order.id === 'string' &&
    typeof order.tokenNumber === 'string' &&
    typeof order.totalAmount === 'number' &&
    Array.isArray(order.items)
  )
}

export function OrderConfirmationPage() {
  const location = useLocation()
  const headingRef = useRef<HTMLHeadingElement>(null)
  const valid = isConfirmationState(location.state)

  useEffect(() => {
    if (valid) {
      headingRef.current?.focus()
    }
  }, [valid])

  if (!valid) {
    return <Navigate to="/" replace />
  }

  const { order, counterName, counterTimings, templeName } = location.state

  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-6 sm:px-6">
      <div className="mb-6 text-center">
        <h2
          ref={headingRef}
          tabIndex={-1}
          className="font-serif text-2xl font-bold text-temple-ink focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-temple-action"
        >
          Order Confirmed
        </h2>
        <p className="mt-1 text-sm text-temple-muted">
          Present this counter token at the temple prasadam counter on your
          collection date.
        </p>
      </div>

      <CounterToken
        order={order}
        templeName={templeName}
        counterName={counterName}
        counterTimings={counterTimings}
      />

      <div className="mt-6 text-center">
        <Link
          to="/"
          className="inline-flex min-h-10 items-center justify-center rounded-md border border-temple-action bg-temple-action px-4 py-2 text-sm font-semibold text-temple-bg transition-colors hover:bg-temple-action-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-temple-action"
        >
          Book another offering
        </Link>
      </div>
    </main>
  )
}
