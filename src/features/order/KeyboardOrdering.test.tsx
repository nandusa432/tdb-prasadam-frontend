import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import * as api from '../../api/index.ts'
import App from '../../App.tsx'

function renderApp(initialEntry = '/') {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  })

  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[initialEntry]}>
        <App />
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('Accessibility & Keyboard Ordering (P5)', () => {
  beforeEach(() => {
    window.localStorage.clear()
    api.configureMockApi({ minDelayMs: 0, maxDelayMs: 0, failRate: 0 })
    api.resetMockApiData(new Date(2026, 11, 22))
  })

  afterEach(() => {
    vi.restoreAllMocks()
    api.resetMockApiConfig()
  })

  it('supports full keyboard-only ordering, skip link on first Tab, route titles, and in-app route focus', async () => {
    const user = userEvent.setup()
    renderApp('/')

    // First load must NOT focus the heading so first Tab reaches the skip link
    await screen.findByText('Aravana')
    expect(document.title).toBe('Select Prasadam | TDB Prasadam Pre-Order')
    expect(
      screen.getByRole('heading', { name: 'Select Temple & Prasadam' }),
    ).not.toHaveFocus()

    await user.tab()
    const skipLink = screen.getByRole('link', { name: 'Skip to main content' })
    expect(skipLink).toHaveFocus()

    // Changing URL query params (temple select) must NOT steal focus to the heading
    const templeSelect = screen.getByLabelText('Temple')
    templeSelect.focus()
    await user.selectOptions(templeSelect, 'temple-guruvayur')
    expect(await screen.findByText('Palpayasam')).toBeInTheDocument()
    expect(templeSelect).toHaveFocus()

    // Keyboard add to cart
    const addPalpayasam = screen.getByRole('button', {
      name: 'Add Palpayasam to cart',
    })
    addPalpayasam.focus()
    await user.keyboard('{Enter}')

    // Fill order form using label queries and keyboard
    const nameInput = await screen.findByLabelText('Devotee name')
    nameInput.focus()
    await user.keyboard('Karthik Nair')

    await user.tab()
    expect(screen.getByLabelText('Indian mobile number')).toHaveFocus()
    await user.keyboard('9847012345')

    const counterSelect = screen.getByLabelText('Collection counter')
    await waitFor(() => {
      expect(
        screen.getByRole('option', { name: /East Gopuram Prasadam Counter/i }),
      ).toBeInTheDocument()
    })
    await user.selectOptions(counterSelect, 'counter-guru-main')

    const placeOrderBtn = screen.getByRole('button', { name: 'Place order' })
    placeOrderBtn.focus()
    await user.keyboard('{Enter}')

    const confirmedHeading = await screen.findByRole('heading', {
      name: 'Order Confirmed',
    })
    expect(document.title).toBe('Order Confirmed | TDB Prasadam Pre-Order')
    expect(confirmedHeading).toHaveFocus()
  })

  it('moves focus into Replace cart dialog and restores focus after keeping current cart', async () => {
    const user = userEvent.setup()
    renderApp('/?temple=temple-sabarimala')

    await user.click(
      await screen.findByRole('button', { name: 'Add Aravana to cart' }),
    )

    await user.selectOptions(screen.getByLabelText('Temple'), 'temple-guruvayur')
    const addPalpayasam = await screen.findByRole('button', {
      name: 'Add Palpayasam to cart',
    })
    addPalpayasam.focus()
    await user.keyboard('{Enter}')

    const replaceBtn = screen.getByRole('button', { name: 'Replace cart' })
    expect(replaceBtn).toHaveFocus()

    await user.click(screen.getByRole('button', { name: 'Keep current cart' }))
    expect(addPalpayasam).toHaveFocus()
  })

  it('preserves focus when removing cart items and moves focus to cart heading when emptied', async () => {
    const user = userEvent.setup()
    renderApp('/?temple=temple-sabarimala')

    await user.click(
      await screen.findByRole('button', { name: 'Add Aravana to cart' }),
    )
    await user.click(
      screen.getByRole('button', { name: 'Add Appam to cart' }),
    )

    const cartSection = screen.getByRole('region', {
      name: 'Your Offering Cart',
    })
    await user.click(
      within(cartSection).getByRole('button', { name: 'Remove Aravana' }),
    )

    await waitFor(() => {
      expect(
        within(cartSection).getByRole('button', { name: 'Remove Appam' }),
      ).toHaveFocus()
    })

    await user.click(
      within(cartSection).getByRole('button', { name: 'Remove Appam' }),
    )

    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: 'Your Offering Cart' }),
      ).toHaveFocus()
    })
  })

  it('moves focus to the error message after a failed order submission', async () => {
    const user = userEvent.setup()
    vi.spyOn(api, 'createOrder').mockRejectedValueOnce(
      new api.ApiError('NETWORK_ERROR', 'Counter offline'),
    )

    renderApp('/?temple=temple-sabarimala')

    await user.click(
      await screen.findByRole('button', { name: 'Add Aravana to cart' }),
    )
    await user.type(screen.getByLabelText('Devotee name'), 'Karthik Nair')
    await user.type(screen.getByLabelText('Indian mobile number'), '9847012345')
    const counterSelect = await screen.findByLabelText('Collection counter')
    await waitFor(() => {
      expect(
        screen.getByRole('option', { name: /Sannidhanam East Nada Counter/i }),
      ).toBeInTheDocument()
    })
    await user.selectOptions(counterSelect, 'counter-sabari-east')

    await user.click(screen.getByRole('button', { name: 'Place order' }))

    const errorAlert = await screen.findByRole('alert')
    expect(errorAlert).toHaveTextContent('Counter offline')
    expect(errorAlert).toHaveFocus()
  })

  it('includes Limit reached in the Add to cart accessible name and redirects unknown routes to /', async () => {
    const user = userEvent.setup()
    renderApp('/unknown-route')

    expect(
      await screen.findByRole('heading', { name: 'Select Temple & Prasadam' }),
    ).toBeInTheDocument()

    // Adiyashishta Ney has dailyLimit 8; click 8 times
    const addBtn = await screen.findByRole('button', {
      name: 'Add Adiyashishta Ney to cart',
    })
    for (let i = 0; i < 8; i++) {
      await user.click(addBtn)
    }

    const limitBtn = screen.getByRole('button', {
      name: /Adiyashishta Ney — Limit reached/,
    })
    expect(limitBtn).toBeDisabled()
  })

  it('keeps the form error status live region mounted before submit and populates it on invalid submit', async () => {
    const user = userEvent.setup()
    renderApp('/?temple=temple-sabarimala')

    await user.click(
      await screen.findByRole('button', { name: 'Add Aravana to cart' }),
    )

    const liveRegion = await screen.findByRole('status')
    expect(liveRegion).toHaveTextContent('')

    await user.click(screen.getByRole('button', { name: 'Place order' }))

    expect(liveRegion).toHaveTextContent(
      'Please fix the highlighted form errors before placing your order.',
    )
  })
})
