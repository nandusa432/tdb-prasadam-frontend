import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router'
import { EmptyState } from '../../components/EmptyState.tsx'
import { ErrorState } from '../../components/ErrorState.tsx'
import { LoadingState } from '../../components/LoadingState.tsx'
import { OfferingSlip } from '../../components/OfferingSlip.tsx'
import { useCart } from '../cart/CartContext.tsx'
import { CartPanel } from '../cart/CartPanel.tsx'
import { OrderForm } from '../order/OrderForm.tsx'
import { useTempleItems } from './useTempleItems.ts'
import { useTemples } from './useTemples.ts'

function getErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof Error && error.message) {
    return error.message
  }
  return fallback
}

export function ItemsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [searchQuery, setSearchQuery] = useState('')
  const { cart, isPlacingOrder, addItem } = useCart()

  const templesQuery = useTemples()
  const temples = templesQuery.data ?? []
  const templeParam = searchParams.get('temple') ?? ''
  const hasValidTemple = temples.some((t) => t.id === templeParam)
  const selectedTempleId = hasValidTemple ? templeParam : (temples[0]?.id ?? '')

  useEffect(() => {
    if (temples.length > 0 && !hasValidTemple) {
      setSearchParams({ temple: temples[0].id }, { replace: true })
    }
  }, [temples, hasValidTemple, setSearchParams])

  const itemsQuery = useTempleItems(selectedTempleId)

  const selectedTemple = temples.find((t) => t.id === selectedTempleId)
  const normalizedSearch = searchQuery.trim().toLowerCase()
  const activeItems = (itemsQuery.data ?? []).filter((item) => item.isActive)
  const filteredItems = normalizedSearch
    ? activeItems.filter((item) =>
        item.name.toLowerCase().includes(normalizedSearch),
      )
    : activeItems

  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="mx-auto w-full max-w-6xl px-4 py-6 focus:outline-none sm:px-6"
    >
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start">
        <section aria-labelledby="offerings-heading" className="min-w-0">
        <div className="mb-6">
          <h2
            id="offerings-heading"
            tabIndex={-1}
            className="font-serif text-2xl font-bold text-temple-ink focus:outline-none"
          >
            Select Temple &amp; Prasadam
          </h2>
          <p className="mt-1 text-sm text-temple-muted">
            Choose a temple to browse available prasadam offerings for pre-order.
          </p>
        </div>

        {templesQuery.isLoading ? (
          <LoadingState message="Loading temples..." />
        ) : templesQuery.isError ? (
          <ErrorState
            title="Could not load temples"
            message={getErrorMessage(
              templesQuery.error,
              'Unable to load temples right now.',
            )}
            onRetry={() => {
              void templesQuery.refetch()
            }}
          />
        ) : temples.length === 0 ? (
          <EmptyState
            title="No temples available"
            description="There are no temples open for pre-order at the moment."
          />
        ) : (
          <div className="space-y-6">
            <div className="grid gap-4 rounded-md border border-temple-border bg-temple-surface p-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="temple-select"
                  className="block text-sm font-semibold text-temple-ink"
                >
                  Temple
                </label>
                <select
                  id="temple-select"
                  value={selectedTempleId}
                  onChange={(event) => {
                    setSearchParams({ temple: event.target.value })
                  }}
                  className="mt-1.5 w-full min-h-10 rounded-md border border-temple-border bg-temple-bg px-3 py-2 text-sm text-temple-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-temple-action"
                >
                  {temples.map((temple) => (
                    <option key={temple.id} value={temple.id}>
                      {temple.name}
                    </option>
                  ))}
                </select>
                {selectedTemple ? (
                  <p className="mt-1.5 text-xs text-temple-muted">
                    {selectedTemple.location}
                  </p>
                ) : null}
              </div>

              <div>
                <label
                  htmlFor="item-search"
                  className="block text-sm font-semibold text-temple-ink"
                >
                  Search prasadam
                </label>
                <input
                  id="item-search"
                  type="search"
                  value={searchQuery}
                  onChange={(event) => {
                    setSearchQuery(event.target.value)
                  }}
                  placeholder="e.g. Aravana, Appam"
                  className="mt-1.5 w-full min-h-10 rounded-md border border-temple-border bg-temple-bg px-3 py-2 text-sm text-temple-ink placeholder:text-temple-muted/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-temple-action"
                />
              </div>
            </div>

            {itemsQuery.isLoading ? (
              <LoadingState message="Loading prasadam offerings..." />
            ) : itemsQuery.isError ? (
              <ErrorState
                title="Could not load prasadam items"
                message={getErrorMessage(
                  itemsQuery.error,
                  'Unable to load prasadam offerings.',
                )}
                onRetry={() => {
                  void itemsQuery.refetch()
                }}
              />
            ) : filteredItems.length === 0 ? (
              <EmptyState
                title="No matching offerings"
                description={
                  normalizedSearch
                    ? `No active prasadam items match "${searchQuery.trim()}".`
                    : 'No active prasadam items are available for this temple.'
                }
                actionLabel={normalizedSearch ? 'Clear search' : undefined}
                onAction={
                  normalizedSearch
                    ? () => {
                        setSearchQuery('')
                      }
                    : undefined
                }
              />
            ) : (
              <ul className="grid gap-4 sm:grid-cols-2">
                {filteredItems.map((item) => {
                  const inCartQty =
                    cart.templeId === selectedTempleId
                      ? (cart.items.find((entry) => entry.itemId === item.id)
                          ?.quantity ?? 0)
                      : 0
                  return (
                    <li key={item.id}>
                      <OfferingSlip
                        item={item}
                        quantityInCart={inCartQty}
                        disabled={isPlacingOrder}
                        onAdd={(chosen) => {
                          addItem(selectedTempleId, chosen)
                        }}
                      />
                    </li>
                  )
                })}
              </ul>
            )}
          </div>
        )}
        </section>

        <aside className="min-w-0 space-y-6">
          <CartPanel temples={temples} />
          {cart.items.length > 0 ? (
            <OrderForm
              templeId={cart.templeId}
              templeName={
                temples.find((t) => t.id === cart.templeId)?.name
              }
            />
          ) : null}
        </aside>
      </div>
    </main>
  )
}
