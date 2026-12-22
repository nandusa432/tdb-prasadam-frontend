import { useCallback, useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router'
import type { Order, OrderStatus } from '../../api/index.ts'
import { Button } from '../../components/Button.tsx'
import { EmptyState } from '../../components/EmptyState.tsx'
import { ErrorState } from '../../components/ErrorState.tsx'
import { LoadingState } from '../../components/LoadingState.tsx'
import { CancelOrderDialog } from './CancelOrderDialog.tsx'
import { OrderCard } from './OrderCard.tsx'
import { useOrders } from './useOrders.ts'

const PAGE_SIZE = 10
const VALID_STATUSES: ReadonlySet<OrderStatus> = new Set([
  'confirmed',
  'collected',
  'cancelled',
])

function parseStatusParam(raw: string | null): OrderStatus | '' {
  if (raw && VALID_STATUSES.has(raw as OrderStatus)) {
    return raw as OrderStatus
  }
  return ''
}

function parseDateParam(raw: string | null): string {
  if (!raw || !/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
    return ''
  }
  const [year, month, day] = raw.split('-').map(Number)
  const parsed = new Date(year, month - 1, day)
  if (
    parsed.getFullYear() !== year ||
    parsed.getMonth() !== month - 1 ||
    parsed.getDate() !== day
  ) {
    return ''
  }
  return raw
}

function parsePageParam(raw: string | null): number {
  if (!raw || !/^\d+$/.test(raw)) {
    return 1
  }
  const parsed = Number(raw)
  return parsed >= 1 ? parsed : 1
}

export function OrdersPage() {
  const [searchParams, setSearchParams] = useSearchParams()

  const urlDate = parseDateParam(searchParams.get('date'))
  const urlStatus = parseStatusParam(searchParams.get('status'))
  const urlPhone = searchParams.get('phone') ?? ''
  const rawPage = searchParams.get('page')
  const currentPage = parsePageParam(rawPage)

  const [phoneInput, setPhoneInput] = useState(urlPhone)
  const [orderToCancel, setOrderToCancel] = useState<Order | null>(null)
  const [statusAnnouncement, setStatusAnnouncement] = useState<string | null>(
    null,
  )

  const announcementRef = useRef<HTMLDivElement>(null)
  const headingRef = useRef<HTMLHeadingElement>(null)

  // Keep phone input synced with URL (Back/Forward/Clear filters)
  useEffect(() => {
    setPhoneInput(urlPhone)
  }, [urlPhone])

  // Debounce phone search without resetting page on initial mount or Back/Forward
  useEffect(() => {
    if (phoneInput === urlPhone) {
      return
    }
    const timer = window.setTimeout(() => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev)
          const trimmed = phoneInput.trim()
          if (trimmed) {
            next.set('phone', trimmed)
          } else {
            next.delete('phone')
          }
          next.set('page', '1')
          return next
        },
        { replace: true },
      )
    }, 300)

    return () => {
      window.clearTimeout(timer)
    }
  }, [phoneInput, urlPhone, setSearchParams])

  const ordersQuery = useOrders({
    collectionDate: urlDate || undefined,
    status: urlStatus || undefined,
    phone: urlPhone || undefined,
    page: currentPage,
    pageSize: PAGE_SIZE,
  })

  const total = ordersQuery.data?.total ?? 0
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE))

  // Correct out-of-range or invalid page only after real data for this query has loaded
  useEffect(() => {
    if (!ordersQuery.isSuccess || ordersQuery.isPlaceholderData) {
      return
    }
    const needsPageCorrection =
      currentPage > totalPages ||
      (rawPage !== null && String(currentPage) !== rawPage)

    if (needsPageCorrection) {
      const clampedPage = Math.min(currentPage, totalPages)
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev)
          next.set('page', String(clampedPage))
          return next
        },
        { replace: true },
      )
    }
  }, [
    ordersQuery.isSuccess,
    ordersQuery.isPlaceholderData,
    currentPage,
    totalPages,
    rawPage,
    setSearchParams,
  ])

  function updateFilterParam(key: 'date' | 'status', value: string): void {
    setStatusAnnouncement(null)
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev)
      if (value) {
        next.set(key, value)
      } else {
        next.delete(key)
      }
      next.set('page', '1')
      return next
    })
  }

  function handleClearFilters(): void {
    setStatusAnnouncement(null)
    setPhoneInput('')
    setSearchParams({ page: '1' })
  }

  function goToPage(nextPage: number): void {
    setStatusAnnouncement(null)
    const clamped = Math.max(1, Math.min(nextPage, totalPages))
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev)
      next.set('page', String(clamped))
      return next
    })
  }

  const handleFallbackFocus = useCallback(() => {
    if (announcementRef.current) {
      announcementRef.current.focus()
    } else {
      headingRef.current?.focus()
    }
  }, [])

  const orders = ordersQuery.data?.orders ?? []
  const hasFilters = Boolean(urlDate || urlStatus || urlPhone)

  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="mx-auto w-full max-w-6xl px-4 py-6 focus:outline-none sm:px-6"
    >
      <section aria-labelledby="orders-heading" className="min-w-0">
        <div className="mb-6">
          <h2
            ref={headingRef}
            id="orders-heading"
            tabIndex={-1}
            className="font-serif text-2xl font-bold text-temple-ink focus:outline-none"
          >
            Staff Orders
          </h2>
          <p className="mt-1 text-sm text-temple-muted">
            View pre-orders by collection date, status, or devotee phone number.
          </p>
        </div>

        <div className="mb-6 grid gap-4 rounded-md border border-temple-border bg-temple-surface p-4 sm:grid-cols-3">
          <div>
            <label
              htmlFor="orders-date-filter"
              className="block text-sm font-semibold text-temple-ink"
            >
              Collection date
            </label>
            <input
              id="orders-date-filter"
              type="date"
              value={urlDate}
              onChange={(event) => {
                updateFilterParam('date', event.target.value)
              }}
              className="mt-1.5 w-full min-h-10 rounded-md border border-temple-border bg-temple-bg px-3 py-2 text-sm text-temple-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-temple-action"
            />
          </div>

          <div>
            <label
              htmlFor="orders-status-filter"
              className="block text-sm font-semibold text-temple-ink"
            >
              Status
            </label>
            <select
              id="orders-status-filter"
              value={urlStatus}
              onChange={(event) => {
                updateFilterParam('status', event.target.value)
              }}
              className="mt-1.5 w-full min-h-10 rounded-md border border-temple-border bg-temple-bg px-3 py-2 text-sm text-temple-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-temple-action"
            >
              <option value="">All statuses</option>
              <option value="confirmed">Confirmed</option>
              <option value="collected">Collected</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="orders-phone-search"
              className="block text-sm font-semibold text-temple-ink"
            >
              Phone number
            </label>
            <input
              id="orders-phone-search"
              type="search"
              value={phoneInput}
              onChange={(event) => {
                setStatusAnnouncement(null)
                setPhoneInput(event.target.value)
              }}
              placeholder="e.g. +91 98470 12345"
              className="mt-1.5 w-full min-h-10 rounded-md border border-temple-border bg-temple-bg px-3 py-2 text-sm text-temple-ink placeholder:text-temple-muted/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-temple-action"
            />
          </div>
        </div>

        <div
          ref={announcementRef}
          role="status"
          aria-live="polite"
          tabIndex={-1}
          className={
            statusAnnouncement
              ? 'mb-4 flex items-center justify-between gap-2 rounded-md border border-temple-brass bg-temple-surface px-4 py-2.5 text-sm font-medium text-temple-ink focus:outline-none'
              : 'sr-only'
          }
        >
          {statusAnnouncement ? (
            <>
              <span>{statusAnnouncement}</span>
              <button
                type="button"
                onClick={() => {
                  setStatusAnnouncement(null)
                }}
                className="text-xs font-semibold text-temple-action underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-temple-action"
              >
                Dismiss
              </button>
            </>
          ) : null}
        </div>

        {ordersQuery.isLoading && !ordersQuery.data ? (
          <LoadingState message="Loading orders..." />
        ) : ordersQuery.isError && !ordersQuery.data ? (
          <ErrorState
            title="Could not load orders"
            message={
              ordersQuery.error instanceof Error
                ? ordersQuery.error.message
                : 'Unable to load orders right now.'
            }
            onRetry={() => {
              void ordersQuery.refetch()
            }}
          />
        ) : orders.length === 0 ? (
          <EmptyState
            title="No orders found"
            description={
              hasFilters
                ? 'No orders match the current filters.'
                : 'There are no orders recorded yet.'
            }
            actionLabel={hasFilters ? 'Clear filters' : undefined}
            onAction={hasFilters ? handleClearFilters : undefined}
          />
        ) : (
          <div className="space-y-6">
            <p className="text-xs font-medium text-temple-muted">
              Showing page {currentPage} of {totalPages} ({total} total orders)
            </p>

            <ul className="grid gap-4 sm:grid-cols-2">
              {orders.map((order) => (
                <li key={order.id}>
                  <OrderCard
                    order={order}
                    onRequestCancel={(chosen) => {
                      setOrderToCancel(chosen)
                    }}
                  />
                </li>
              ))}
            </ul>

            <nav
              aria-label="Orders pagination"
              className="flex flex-wrap items-center justify-between gap-3 border-t border-temple-border pt-4"
            >
              <Button
                variant="secondary"
                disabled={currentPage <= 1}
                onClick={() => {
                  goToPage(currentPage - 1)
                }}
              >
                Previous
              </Button>
              <span className="text-sm font-medium text-temple-ink">
                Page {currentPage} of {totalPages}
              </span>
              <Button
                variant="secondary"
                disabled={currentPage >= totalPages}
                onClick={() => {
                  goToPage(currentPage + 1)
                }}
              >
                Next
              </Button>
            </nav>
          </div>
        )}
      </section>

      <CancelOrderDialog
        order={orderToCancel}
        onClose={() => {
          setOrderToCancel(null)
        }}
        onCancelled={(cancelledOrder) => {
          setOrderToCancel(null)
          setStatusAnnouncement(`Order ${cancelledOrder.tokenNumber} cancelled`)
        }}
        onFallbackFocus={handleFallbackFocus}
      />
    </main>
  )
}
