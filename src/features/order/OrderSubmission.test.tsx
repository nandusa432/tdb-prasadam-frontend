import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import * as api from '../../api/index.ts'
import type { Order } from '../../api/index.ts'
import { CartProvider } from '../cart/CartContext.tsx'
import { CART_STORAGE_KEY } from '../cart/cartStorage.ts'
import { ItemsPage } from '../items/ItemsPage.tsx'
import { OrderConfirmationPage } from './OrderConfirmationPage.tsx'

function renderOrderFlow(initialEntry = '/?temple=temple-sabarimala') {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  })

  const view = render(
    <QueryClientProvider client={queryClient}>
      <CartProvider>
        <MemoryRouter initialEntries={[initialEntry]}>
          <Routes>
            <Route path="/" element={<ItemsPage />} />
            <Route path="/confirmation" element={<OrderConfirmationPage />} />
          </Routes>
        </MemoryRouter>
      </CartProvider>
    </QueryClientProvider>,
  )

  return { ...view, queryClient }
}

async function fillValidForm(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText('Devotee name'), 'Karthik Nair')
  await user.type(screen.getByLabelText('Indian mobile number'), '9847012345')
  const counterSelect = await screen.findByLabelText('Collection counter')
  await waitFor(() => {
    expect(
      screen.getByRole('option', { name: /Sannidhanam East Nada Counter/i }),
    ).toBeInTheDocument()
  })
  await user.selectOptions(counterSelect, 'counter-sabari-east')
}

describe('OrderSubmission (P3)', () => {
  beforeEach(() => {
    window.localStorage.clear()
    api.configureMockApi({ minDelayMs: 0, maxDelayMs: 0, failRate: 0 })
    api.resetMockApiData(new Date(2026, 11, 22))
  })

  afterEach(() => {
    vi.restoreAllMocks()
    api.resetMockApiConfig()
  })

  it('prevents double submit, disables cart mutations while placing order, and shows counter token on success', async () => {
    const user = userEvent.setup()
    let resolveOrder!: (order: Order) => void
    const deferredOrder = new Promise<Order>((resolve) => {
      resolveOrder = resolve
    })

    const createOrderSpy = vi
      .spyOn(api, 'createOrder')
      .mockReturnValueOnce(deferredOrder)

    renderOrderFlow()

    await user.click(
      await screen.findByRole('button', { name: 'Add Aravana to cart' }),
    )
    await fillValidForm(user)

    const placeOrderBtn = screen.getByRole('button', { name: 'Place order' })
    await user.click(placeOrderBtn)
    await user.click(placeOrderBtn)

    expect(createOrderSpy).toHaveBeenCalledTimes(1)
    expect(
      screen.getByRole('button', { name: 'Placing order...' }),
    ).toBeDisabled()
    expect(screen.getByLabelText('Devotee name')).toBeDisabled()
    expect(screen.getByLabelText('Indian mobile number')).toBeDisabled()
    expect(screen.getByLabelText('Collection counter')).toBeDisabled()
    expect(screen.getByLabelText('Collection date')).toBeDisabled()

    // Cart controls are disabled while order is being placed
    const cartSection = screen.getByRole('region', {
      name: 'Your Offering Cart',
    })
    expect(
      within(cartSection).getByRole('button', { name: 'Increase Aravana quantity' }),
    ).toBeDisabled()
    expect(
      within(cartSection).getByRole('button', { name: 'Remove Aravana' }),
    ).toBeDisabled()
    expect(
      screen.getByRole('button', { name: 'Add Appam to cart' }),
    ).toBeDisabled()

    resolveOrder({
      id: 'order-1051',
      tokenNumber: 'TDB-1051',
      requestId: 'req-1',
      templeId: 'temple-sabarimala',
      counterId: 'counter-sabari-east',
      devoteeName: 'Karthik Nair',
      devoteePhone: '9847012345',
      collectionDate: '2026-12-22',
      items: [
        {
          itemId: 'item-sabari-aravana',
          name: 'Aravana',
          unitPrice: 100,
          quantity: 1,
          lineTotal: 100,
        },
      ],
      totalAmount: 100,
      status: 'confirmed',
      createdAt: new Date().toISOString(),
    })

    const confirmedHeading = await screen.findByRole('heading', {
      name: 'Order Confirmed',
    })
    expect(confirmedHeading).toHaveFocus()
    expect(screen.getByText('TDB-1051')).toBeInTheDocument()
    expect(
      screen.getByText(/Sannidhanam East Nada Counter/),
    ).toBeInTheDocument()
    expect(screen.getByText('22 Dec 2026')).toBeInTheDocument()
    expect(screen.getByText('Order total')).toBeInTheDocument()
    expect(screen.getAllByText('₹100').length).toBeGreaterThanOrEqual(1)
    expect(window.localStorage.getItem(CART_STORAGE_KEY)).toBeNull()
  })

  it('keeps cart and form values on failure, releases lock, and reuses requestId on retry', async () => {
    const user = userEvent.setup()
    const capturedRequestIds: string[] = []
    const realCreateOrder = api.createOrder

    const spy = vi
      .spyOn(api, 'createOrder')
      .mockImplementationOnce(async (req) => {
        capturedRequestIds.push(req.requestId)
        throw new api.ApiError('NETWORK_ERROR', 'Temporary counter outage')
      })
      .mockImplementationOnce(async (req) => {
        capturedRequestIds.push(req.requestId)
        return realCreateOrder(req)
      })

    renderOrderFlow()

    await user.click(
      await screen.findByRole('button', { name: 'Add Aravana to cart' }),
    )
    await fillValidForm(user)

    await user.click(screen.getByRole('button', { name: 'Place order' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Temporary counter outage',
    )

    // Cart and form values remain intact after failure
    expect(screen.getByLabelText('Devotee name')).toHaveValue('Karthik Nair')
    expect(screen.getByLabelText('Indian mobile number')).toHaveValue('9847012345')
    expect(screen.getByLabelText('Collection counter')).toHaveValue(
      'counter-sabari-east',
    )
    expect(
      screen.getByRole('region', { name: 'Your Offering Cart' }),
    ).toHaveTextContent('Aravana')

    // Lock released so retry succeeds with the exact same requestId
    const retryBtn = screen.getByRole('button', { name: 'Place order' })
    expect(retryBtn).toBeEnabled()
    await user.click(retryBtn)

    expect(
      await screen.findByRole('heading', { name: 'Order Confirmed' }),
    ).toBeInTheDocument()
    expect(spy).toHaveBeenCalledTimes(2)
    expect(capturedRequestIds[0]).toBe(capturedRequestIds[1])
  })

  it('does not replace the form when a background refetch of counters fails', async () => {
    const user = userEvent.setup()
    const { queryClient } = renderOrderFlow()

    await user.click(
      await screen.findByRole('button', { name: 'Add Aravana to cart' }),
    )
    await fillValidForm(user)

    api.configureMockApi({ minDelayMs: 0, maxDelayMs: 0, failRate: 1 })
    await queryClient.invalidateQueries({ queryKey: ['counters'] })

    await waitFor(() => {
      const state = queryClient.getQueryState([
        'counters',
        'temple-sabarimala',
      ])
      expect(state?.status).toBe('error')
    })

    // Form remains visible with its data intact
    expect(screen.getByLabelText('Devotee name')).toHaveValue('Karthik Nair')
    expect(screen.getByRole('button', { name: 'Place order' })).toBeInTheDocument()
    expect(screen.queryByText('Could not load counters')).not.toBeInTheDocument()
  })

  it('redirects /confirmation to / when opened directly without an order', async () => {
    renderOrderFlow('/confirmation')

    expect(
      await screen.findByRole('heading', { name: /Select Temple & Prasadam/i }),
    ).toBeInTheDocument()
  })
})
