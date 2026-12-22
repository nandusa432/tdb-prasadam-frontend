import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import {
  configureMockApi,
  resetMockApiConfig,
  resetMockApiData,
} from '../../api/index.ts'
import { CartProvider } from '../cart/CartContext.tsx'
import { ItemsPage } from '../items/ItemsPage.tsx'
import { OrderConfirmationPage } from './OrderConfirmationPage.tsx'

function renderWithProviders(initialEntry = '/?temple=temple-sabarimala') {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  })

  return render(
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
}

describe('OrderForm', () => {
  beforeEach(() => {
    window.localStorage.clear()
    configureMockApi({ minDelayMs: 0, maxDelayMs: 0, failRate: 0 })
    resetMockApiData(new Date(2026, 11, 22))
  })

  afterEach(() => {
    resetMockApiConfig()
  })

  it('is hidden when the cart is empty and appears when an item is added', async () => {
    const user = userEvent.setup()
    renderWithProviders()

    await screen.findByText('Aravana')
    expect(
      screen.queryByRole('heading', { name: /Devotee & Collection Details/i }),
    ).not.toBeInTheDocument()

    await user.click(
      screen.getByRole('button', { name: 'Add Aravana to cart' }),
    )

    expect(
      await screen.findByRole('heading', {
        name: /Devotee & Collection Details/i,
      }),
    ).toBeInTheDocument()
  })

  it('shows per-field validation messages, focuses the first invalid field, and accepts Malayalam + +91 phone', async () => {
    const user = userEvent.setup()
    renderWithProviders()

    await user.click(
      await screen.findByRole('button', { name: 'Add Aravana to cart' }),
    )

    const counterSelect = await screen.findByLabelText('Collection counter')
    await waitFor(() => {
      expect(
        screen.getByRole('option', { name: /Sannidhanam East Nada Counter/i }),
      ).toBeInTheDocument()
    })

    await user.click(screen.getByRole('button', { name: 'Place order' }))

    expect(
      screen.getByText('Name must be between 2 and 60 characters.'),
    ).toBeInTheDocument()
    expect(
      screen.getByText(
        'Enter a valid 10-digit Indian mobile number (optional +91).',
      ),
    ).toBeInTheDocument()
    expect(
      screen.getByText('Please select a collection counter.'),
    ).toBeInTheDocument()

    const nameInput = screen.getByLabelText('Devotee name')
    expect(nameInput).toHaveFocus()

    await user.type(nameInput, 'അനന്തകൃഷ്ണൻ')
    await user.type(screen.getByLabelText('Indian mobile number'), '+91 98470 12345')
    await user.selectOptions(counterSelect, 'counter-sabari-east')

    await user.click(screen.getByRole('button', { name: 'Place order' }))

    const confirmedHeading = await screen.findByRole('heading', {
      name: 'Order Confirmed',
    })
    expect(confirmedHeading).toBeInTheDocument()
    expect(confirmedHeading).toHaveFocus()
  })

  it('resets the selected counter when the cart temple is replaced', async () => {
    const user = userEvent.setup()
    renderWithProviders('/?temple=temple-sabarimala')

    await user.click(
      await screen.findByRole('button', { name: 'Add Aravana to cart' }),
    )

    const counterSelect = await screen.findByLabelText('Collection counter')
    await waitFor(() => {
      expect(
        screen.getByRole('option', { name: /Sannidhanam East Nada Counter/i }),
      ).toBeInTheDocument()
    })
    await user.selectOptions(counterSelect, 'counter-sabari-east')
    expect(counterSelect).toHaveValue('counter-sabari-east')

    await user.type(screen.getByLabelText('Devotee name'), 'Anandakrishnan')
    await user.type(screen.getByLabelText('Indian mobile number'), '9847012345')

    await user.selectOptions(screen.getByLabelText('Temple'), 'temple-guruvayur')
    await user.click(
      await screen.findByRole('button', { name: 'Add Palpayasam to cart' }),
    )
    await user.click(screen.getByRole('button', { name: 'Replace cart' }))

    const newCounterSelect = await screen.findByLabelText('Collection counter')
    await waitFor(() => {
      expect(
        screen.getByRole('option', { name: /East Gopuram Prasadam Counter/i }),
      ).toBeInTheDocument()
    })
    expect(newCounterSelect).toHaveValue('')
    expect(screen.getByLabelText('Devotee name')).toHaveValue('Anandakrishnan')
    expect(screen.getByLabelText('Indian mobile number')).toHaveValue('9847012345')
  })
})
