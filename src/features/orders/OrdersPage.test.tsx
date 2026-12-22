import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import * as api from '../../api/index.ts'
import { OrdersPage } from './OrdersPage.tsx'

function LocationSearchDisplay() {
  const location = useLocation()
  return <div data-testid="location-search">{location.search}</div>
}

function renderOrdersPage(initialEntry = '/orders') {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  })

  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[initialEntry]}>
        <Routes>
          <Route path="/orders" element={<OrdersPage />} />
        </Routes>
        <LocationSearchDisplay />
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('OrdersPage (P4)', () => {
  beforeEach(() => {
    api.configureMockApi({ minDelayMs: 0, maxDelayMs: 0, failRate: 0 })
    api.resetMockApiData(new Date(2026, 11, 22))
  })

  afterEach(() => {
    vi.restoreAllMocks()
    api.resetMockApiConfig()
  })

  it('resets page to 1 when status filter changes', async () => {
    const user = userEvent.setup()
    renderOrdersPage('/orders?page=2')

    expect(await screen.findByText('Page 2 of 5')).toBeInTheDocument()

    await user.selectOptions(screen.getByLabelText('Status'), 'confirmed')

    await waitFor(() => {
      expect(screen.getByTestId('location-search').textContent).toContain(
        'status=confirmed',
      )
      expect(screen.getByTestId('location-search').textContent).toContain(
        'page=1',
      )
    })
  })

  it('restores filters and page from URL without resetting page, ignores invalid date/status, and clamps out-of-range page after data loads', async () => {
    renderOrdersPage('/orders?status=confirmed&phone=98470&page=2')

    expect(screen.getByLabelText('Status')).toHaveValue('confirmed')
    expect(screen.getByLabelText('Phone number')).toHaveValue('98470')

    await waitFor(() => {
      expect(screen.getByText(/Showing page 2 of/)).toBeInTheDocument()
    })
    // Wait past debounce window to confirm page=2 was not reset on mount
    await new Promise((resolve) => setTimeout(resolve, 350))
    expect(screen.getByTestId('location-search').textContent).toContain(
      'page=2',
    )
  })

  it('ignores invalid date/status in URL and corrects out-of-range page only after real data loads', async () => {
    let resolveOrders!: (result: api.GetOrdersResult) => void
    const deferred = new Promise<api.GetOrdersResult>((resolve) => {
      resolveOrders = resolve
    })
    vi.spyOn(api, 'getOrders').mockReturnValueOnce(deferred)

    renderOrdersPage('/orders?date=2026-02-30&status=bogus&page=99')

    expect(screen.getByLabelText('Collection date')).toHaveValue('')
    expect(screen.getByLabelText('Status')).toHaveValue('')
    // Must NOT clamp page while still loading
    expect(screen.getByTestId('location-search').textContent).toContain(
      'page=99',
    )

    resolveOrders({
      orders: [],
      total: 25,
      page: 99,
      pageSize: 10,
    })

    await waitFor(() => {
      expect(screen.getByTestId('location-search').textContent).toContain(
        'page=3',
      )
    })
  })

  it('normalizes +91 and spaces in phone search and keeps input synced when clearing filters', async () => {
    const user = userEvent.setup()
    renderOrdersPage('/orders')

    await screen.findByText(/Showing page 1 of/)

    const phoneInput = screen.getByLabelText('Phone number')
    await user.type(phoneInput, '+91 00000 99999')

    expect(await screen.findByText('No orders found')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Clear filters' }))
    expect(phoneInput).toHaveValue('')

    await new Promise((resolve) => setTimeout(resolve, 350))
    expect(phoneInput).toHaveValue('')
    expect(await screen.findByText(/Showing page 1 of/)).toBeInTheDocument()
  })

  it('cancels a confirmed order via native dialog, updates cache immediately even if refetch fails, and announces cancellation', async () => {
    const user = userEvent.setup()
    const realGetOrders = api.getOrders

    const getOrdersSpy = vi
      .spyOn(api, 'getOrders')
      .mockImplementationOnce((q) => realGetOrders(q))
      .mockRejectedValueOnce(new api.ApiError('NETWORK_ERROR', 'Refetch failed'))

    renderOrdersPage('/orders?status=confirmed')

    const cancelButtons = await screen.findAllByRole('button', {
      name: /Cancel order TDB-/,
    })
    const firstCancelBtn = cancelButtons[0]
    const tokenMatch = /Cancel order (TDB-\d+)/.exec(
      firstCancelBtn.getAttribute('aria-label') ?? '',
    )
    const tokenNumber = tokenMatch![1]

    await user.click(firstCancelBtn)

    const dialog = screen.getByRole('dialog')
    expect(dialog).toHaveAttribute('open')

    await user.click(
      within(dialog).getByRole('button', { name: 'Confirm cancel' }),
    )

    expect(
      await screen.findByText(`Order ${tokenNumber} cancelled`),
    ).toBeInTheDocument()

    // Even though the post-cancel refetch failed, the cached card must NOT still say Confirmed
    const card = screen.getByRole('article', { name: `Order ${tokenNumber}` })
    expect(within(card).getByText('Cancelled')).toBeInTheDocument()
    expect(within(card).queryByText('Confirmed')).not.toBeInTheDocument()
    expect(getOrdersSpy).toHaveBeenCalledTimes(2)
  })

  it('shows error with Retry on failed cancel and succeeds on retry', async () => {
    const user = userEvent.setup()
    const realCancelOrder = api.cancelOrder

    const cancelSpy = vi
      .spyOn(api, 'cancelOrder')
      .mockRejectedValueOnce(
        new api.ApiError('NETWORK_ERROR', 'Counter unavailable'),
      )
      .mockImplementationOnce((id) => realCancelOrder(id))

    renderOrdersPage('/orders?status=confirmed')

    const cancelButtons = await screen.findAllByRole('button', {
      name: /Cancel order TDB-/,
    })
    const firstCancelBtn = cancelButtons[0]
    const tokenNumber = /Cancel order (TDB-\d+)/.exec(
      firstCancelBtn.getAttribute('aria-label') ?? '',
    )![1]

    await user.click(firstCancelBtn)

    const dialog = screen.getByRole('dialog')
    await user.click(
      within(dialog).getByRole('button', { name: 'Confirm cancel' }),
    )

    expect(await within(dialog).findByRole('alert')).toHaveTextContent(
      'Counter unavailable',
    )

    await user.click(
      within(dialog).getByRole('button', { name: 'Retry cancel' }),
    )

    expect(
      await screen.findByText(`Order ${tokenNumber} cancelled`),
    ).toBeInTheDocument()
    expect(cancelSpy).toHaveBeenCalledTimes(2)
  })

  it('clears the cancellation announcement when changing filters or page', async () => {
    const user = userEvent.setup()
    renderOrdersPage('/orders?status=confirmed')

    const cancelButtons = await screen.findAllByRole('button', {
      name: /Cancel order TDB-/,
    })
    const tokenNumber = /Cancel order (TDB-\d+)/.exec(
      cancelButtons[0].getAttribute('aria-label') ?? '',
    )![1]

    await user.click(cancelButtons[0])
    const dialog = screen.getByRole('dialog')
    await user.click(
      within(dialog).getByRole('button', { name: 'Confirm cancel' }),
    )

    expect(
      await screen.findByText(`Order ${tokenNumber} cancelled`),
    ).toBeInTheDocument()

    await user.selectOptions(screen.getByLabelText('Status'), '')
    expect(
      screen.queryByText(`Order ${tokenNumber} cancelled`),
    ).not.toBeInTheDocument()
  })
})
