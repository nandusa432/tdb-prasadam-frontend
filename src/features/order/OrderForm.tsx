import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { formatLocalDate } from '../../api/index.ts'
import { Button } from '../../components/Button.tsx'
import { EmptyState } from '../../components/EmptyState.tsx'
import { ErrorState } from '../../components/ErrorState.tsx'
import { LoadingState } from '../../components/LoadingState.tsx'
import {
  normalizeIndianPhone,
  validateOrderForm,
} from '../../lib/orderValidation.ts'
import type {
  OrderFormErrors,
  OrderFormField,
} from '../../lib/orderValidation.ts'
import { useCart } from '../cart/CartContext.tsx'
import { useCreateOrder } from './useCreateOrder.ts'
import { useTempleCounters } from './useTempleCounters.ts'

interface OrderFormProps {
  templeId: string
  templeName?: string
}

const FIELD_ORDER: OrderFormField[] = [
  'devoteeName',
  'devoteePhone',
  'counterId',
  'collectionDate',
]

function generateRequestId(): string {
  if (
    typeof crypto !== 'undefined' &&
    typeof crypto.randomUUID === 'function'
  ) {
    return crypto.randomUUID()
  }
  return `req-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
}

export function OrderForm({ templeId, templeName }: OrderFormProps) {
  const navigate = useNavigate()
  const { cart, clearCart, setIsPlacingOrder } = useCart()
  const todayLocal = formatLocalDate(new Date())
  const countersQuery = useTempleCounters(templeId)
  const createOrderMutation = useCreateOrder()

  const [devoteeName, setDevoteeName] = useState('')
  const [devoteePhone, setDevoteePhone] = useState('')
  const [counterId, setCounterId] = useState('')
  const [collectionDate, setCollectionDate] = useState(todayLocal)
  const [errors, setErrors] = useState<OrderFormErrors>({})
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const isSubmittingRef = useRef(false)
  const requestRef = useRef<{ signature: string; id: string } | null>(null)

  const nameRef = useRef<HTMLInputElement>(null)
  const phoneRef = useRef<HTMLInputElement>(null)
  const counterRef = useRef<HTMLSelectElement>(null)
  const dateRef = useRef<HTMLInputElement>(null)
  const submitErrorRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    setCounterId('')
    setErrors((prev) => ({ ...prev, counterId: undefined }))
    setSubmitError(null)
  }, [templeId])

  useEffect(() => {
    if (submitError) {
      submitErrorRef.current?.focus()
    }
  }, [submitError])

  const counters = countersQuery.data ?? []

  function focusFirstInvalidField(nextErrors: OrderFormErrors): void {
    const refMap: Record<OrderFormField, HTMLElement | null> = {
      devoteeName: nameRef.current,
      devoteePhone: phoneRef.current,
      counterId: counterRef.current,
      collectionDate: dateRef.current,
    }
    for (const field of FIELD_ORDER) {
      if (nextErrors[field]) {
        refMap[field]?.focus()
        return
      }
    }
  }

  function buildRequestSignature(normalizedPhone: string): string {
    const sortedItems = cart.items
      .map((item) => ({ itemId: item.itemId, quantity: item.quantity }))
      .sort((a, b) => a.itemId.localeCompare(b.itemId))

    return JSON.stringify({
      templeId,
      counterId,
      devoteeName: devoteeName.trim(),
      devoteePhone: normalizedPhone,
      collectionDate,
      items: sortedItems,
    })
  }

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>,
  ): Promise<void> {
    event.preventDefault()

    if (isSubmittingRef.current) {
      return
    }

    const nextErrors = validateOrderForm({
      devoteeName,
      devoteePhone,
      counterId,
      collectionDate,
    })

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors)
      setSubmitError(null)
      focusFirstInvalidField(nextErrors)
      return
    }

    setErrors({})
    setSubmitError(null)

    const normalizedPhone = normalizeIndianPhone(devoteePhone)
    const signature = buildRequestSignature(normalizedPhone)
    if (!requestRef.current || requestRef.current.signature !== signature) {
      requestRef.current = { signature, id: generateRequestId() }
    }

    isSubmittingRef.current = true
    setIsSubmitting(true)
    setIsPlacingOrder(true)

    try {
      const order = await createOrderMutation.mutateAsync({
        requestId: requestRef.current.id,
        templeId,
        counterId,
        devoteeName: devoteeName.trim(),
        devoteePhone: normalizedPhone,
        collectionDate,
        items: cart.items.map((item) => ({
          itemId: item.itemId,
          quantity: item.quantity,
        })),
      })

      const selectedCounter = counters.find((c) => c.id === counterId)
      navigate('/confirmation', {
        state: {
          order,
          counterName: selectedCounter?.name ?? counterId,
          counterTimings: selectedCounter?.timings ?? '',
          templeName: templeName ?? templeId,
        },
        replace: true,
      })
      clearCart()
    } catch (error) {
      isSubmittingRef.current = false
      setIsSubmitting(false)
      setIsPlacingOrder(false)
      setSubmitError(
        error instanceof Error && error.message
          ? error.message
          : 'Unable to place your order. Please try again.',
      )
    }
  }

  return (
    <section
      aria-labelledby="order-form-heading"
      className="rounded-md border border-temple-border bg-temple-surface p-4"
    >
      <h2
        id="order-form-heading"
        className="font-serif text-xl font-bold text-temple-ink"
      >
        Devotee &amp; Collection Details
      </h2>
      <p className="mt-1 text-xs text-temple-muted">
        Enter your details and choose a counter for prasadam collection.
      </p>

      {countersQuery.isLoading && counters.length === 0 ? (
        <div className="mt-4">
          <LoadingState message="Loading collection counters..." />
        </div>
      ) : countersQuery.isError && counters.length === 0 ? (
        <div className="mt-4">
          <ErrorState
            title="Could not load counters"
            message={
              countersQuery.error instanceof Error
                ? countersQuery.error.message
                : 'Unable to load counters for this temple.'
            }
            onRetry={() => {
              void countersQuery.refetch()
            }}
          />
        </div>
      ) : counters.length === 0 ? (
        <div className="mt-4">
          <EmptyState
            title="No counters available"
            description="No collection counters are open for this temple right now."
          />
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="mt-4">
          <fieldset disabled={isSubmitting} className="min-w-0 space-y-4">
          <div>
            <label
              htmlFor="devotee-name"
              className="block text-sm font-semibold text-temple-ink"
            >
              Devotee name
            </label>
            <input
              ref={nameRef}
              id="devotee-name"
              name="devoteeName"
              type="text"
              value={devoteeName}
              onChange={(event) => {
                setDevoteeName(event.target.value)
                if (errors.devoteeName) {
                  setErrors((prev) => ({ ...prev, devoteeName: undefined }))
                }
              }}
              aria-invalid={Boolean(errors.devoteeName)}
              aria-describedby={
                errors.devoteeName ? 'devotee-name-error' : undefined
              }
              placeholder="e.g. Anandakrishnan or അനന്തകൃഷ്ണൻ"
              className="mt-1.5 w-full min-h-10 rounded-md border border-temple-border bg-temple-bg px-3 py-2 text-sm text-temple-ink placeholder:text-temple-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-temple-action"
            />
            {errors.devoteeName ? (
              <p
                id="devotee-name-error"
                className="mt-1 text-xs font-medium text-temple-action"
              >
                {errors.devoteeName}
              </p>
            ) : null}
          </div>

          <div>
            <label
              htmlFor="devotee-phone"
              className="block text-sm font-semibold text-temple-ink"
            >
              Indian mobile number
            </label>
            <input
              ref={phoneRef}
              id="devotee-phone"
              name="devoteePhone"
              type="tel"
              value={devoteePhone}
              onChange={(event) => {
                setDevoteePhone(event.target.value)
                if (errors.devoteePhone) {
                  setErrors((prev) => ({ ...prev, devoteePhone: undefined }))
                }
              }}
              aria-invalid={Boolean(errors.devoteePhone)}
              aria-describedby={
                errors.devoteePhone ? 'devotee-phone-error' : undefined
              }
              placeholder="e.g. +91 98470 12345"
              className="mt-1.5 w-full min-h-10 rounded-md border border-temple-border bg-temple-bg px-3 py-2 text-sm text-temple-ink placeholder:text-temple-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-temple-action"
            />
            {errors.devoteePhone ? (
              <p
                id="devotee-phone-error"
                className="mt-1 text-xs font-medium text-temple-action"
              >
                {errors.devoteePhone}
              </p>
            ) : null}
          </div>

          <div>
            <label
              htmlFor="collection-counter"
              className="block text-sm font-semibold text-temple-ink"
            >
              Collection counter
            </label>
            <select
              ref={counterRef}
              id="collection-counter"
              name="counterId"
              value={counterId}
              onChange={(event) => {
                setCounterId(event.target.value)
                if (errors.counterId) {
                  setErrors((prev) => ({ ...prev, counterId: undefined }))
                }
              }}
              aria-invalid={Boolean(errors.counterId)}
              aria-describedby={
                errors.counterId ? 'collection-counter-error' : undefined
              }
              className="mt-1.5 w-full min-h-10 rounded-md border border-temple-border bg-temple-bg px-3 py-2 text-sm text-temple-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-temple-action"
            >
              <option value="">Select a counter</option>
              {counters.map((counter) => (
                <option key={counter.id} value={counter.id}>
                  {counter.name} ({counter.timings})
                </option>
              ))}
            </select>
            {errors.counterId ? (
              <p
                id="collection-counter-error"
                className="mt-1 text-xs font-medium text-temple-action"
              >
                {errors.counterId}
              </p>
            ) : null}
          </div>

          <div>
            <label
              htmlFor="collection-date"
              className="block text-sm font-semibold text-temple-ink"
            >
              Collection date
            </label>
            <input
              ref={dateRef}
              id="collection-date"
              name="collectionDate"
              type="date"
              min={todayLocal}
              value={collectionDate}
              onChange={(event) => {
                setCollectionDate(event.target.value)
                if (errors.collectionDate) {
                  setErrors((prev) => ({ ...prev, collectionDate: undefined }))
                }
              }}
              aria-invalid={Boolean(errors.collectionDate)}
              aria-describedby={
                errors.collectionDate ? 'collection-date-error' : undefined
              }
              className="mt-1.5 w-full min-h-10 rounded-md border border-temple-border bg-temple-bg px-3 py-2 text-sm text-temple-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-temple-action"
            />
            {errors.collectionDate ? (
              <p
                id="collection-date-error"
                className="mt-1 text-xs font-medium text-temple-action"
              >
                {errors.collectionDate}
              </p>
            ) : null}
          </div>

          {Object.values(errors).some(Boolean) ? (
            <div role="status" aria-live="polite" className="sr-only">
              Please fix the highlighted form errors before placing your order.
            </div>
          ) : null}

          {submitError ? (
            <div
              ref={submitErrorRef}
              role="alert"
              tabIndex={-1}
              className="rounded-md border border-temple-action/40 bg-temple-bg px-3 py-2 text-xs font-medium text-temple-action focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-temple-action"
            >
              {submitError}
            </div>
          ) : null}

          <Button
            type="submit"
            variant="primary"
            disabled={isSubmitting}
            className="w-full"
          >
            {isSubmitting ? 'Placing order...' : 'Place order'}
          </Button>
          </fieldset>
        </form>
      )}
    </section>
  )
}
