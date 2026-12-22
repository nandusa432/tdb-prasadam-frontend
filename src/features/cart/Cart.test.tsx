import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  configureMockApi,
  resetMockApiConfig,
  resetMockApiData,
} from '../../api/index.ts'
import { ItemsPage } from '../items/ItemsPage.tsx'
import { CartProvider } from './CartContext.tsx'
import { CART_STORAGE_KEY } from './cartStorage.ts'

function renderAppView(initialEntry = '/?temple=temple-sabarimala') {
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
          <ItemsPage />
        </MemoryRouter>
      </CartProvider>
    </QueryClientProvider>,
  )
}

describe('Cart', () => {
  beforeEach(() => {
    window.localStorage.clear()
    configureMockApi({ minDelayMs: 0, maxDelayMs: 0, failRate: 0 })
    resetMockApiData(new Date(2026, 11, 22))
  })

  afterEach(() => {
    vi.restoreAllMocks()
    resetMockApiConfig()
  })

  it('adds 2 Aravana + 1 Appam = ₹250, supports quantity changes and removal', async () => {
    const user = userEvent.setup()
    renderAppView()

    const addAravana = await screen.findByRole('button', {
      name: 'Add Aravana to cart',
    })
    const addAppam = screen.getByRole('button', { name: 'Add Appam to cart' })

    await user.click(addAravana)
    await user.click(addAravana)
    await user.click(addAppam)

    const cartSection = screen.getByRole('region', {
      name: 'Your Offering Cart',
    })

    expect(within(cartSection).getByText('₹200')).toBeInTheDocument()
    expect(within(cartSection).getByText('₹50')).toBeInTheDocument()
    expect(within(cartSection).getAllByText('₹250').length).toBeGreaterThanOrEqual(1)

    await user.click(
      within(cartSection).getByRole('button', { name: 'Remove Appam' }),
    )
    expect(within(cartSection).queryByText('Appam')).not.toBeInTheDocument()
    expect(within(cartSection).getAllByText('₹200').length).toBeGreaterThanOrEqual(1)
  })

  it('survives remount via localStorage without overwriting saved cart on first render', async () => {
    window.localStorage.setItem(
      CART_STORAGE_KEY,
      JSON.stringify({
        templeId: 'temple-sabarimala',
        items: [
          {
            itemId: 'item-sabari-aravana',
            name: 'Aravana',
            unitPrice: 100,
            quantity: 2,
            dailyLimit: 20,
          },
        ],
      }),
    )

    const { unmount } = renderAppView()

    const cartSection = screen.getByRole('region', {
      name: 'Your Offering Cart',
    })
    expect(within(cartSection).getByText('Aravana')).toBeInTheDocument()
    expect(within(cartSection).getByLabelText('Aravana quantity')).toHaveTextContent('2')

    unmount()
    renderAppView()

    const remountedCart = screen.getByRole('region', {
      name: 'Your Offering Cart',
    })
    expect(within(remountedCart).getByText('Aravana')).toBeInTheDocument()
    expect(
      within(remountedCart).getByLabelText('Aravana quantity'),
    ).toHaveTextContent('2')
  })

  it('handles corrupt localStorage and setItem failures gracefully', async () => {
    window.localStorage.setItem(CART_STORAGE_KEY, '{not-valid-json')
    const setItemSpy = vi
      .spyOn(Storage.prototype, 'setItem')
      .mockImplementation(() => {
        throw new Error('QuotaExceededError')
      })

    const user = userEvent.setup()
    renderAppView()

    expect(screen.getByText('Your cart is empty')).toBeInTheDocument()

    const addAppam = await screen.findByRole('button', {
      name: 'Add Appam to cart',
    })
    await user.click(addAppam)

    const cartSection = screen.getByRole('region', {
      name: 'Your Offering Cart',
    })
    expect(within(cartSection).getByText('Appam')).toBeInTheDocument()
    expect(setItemSpy).toHaveBeenCalled()
  })

  it('reconciles inactive items and changed prices against the cart temple even when viewing another temple', async () => {
    window.localStorage.setItem(
      CART_STORAGE_KEY,
      JSON.stringify({
        templeId: 'temple-sabarimala',
        items: [
          {
            itemId: 'item-sabari-aravana',
            name: 'Aravana',
            unitPrice: 80,
            quantity: 2,
            dailyLimit: 20,
          },
          {
            itemId: 'item-sabari-ashtadravya',
            name: 'Ashtadravya Ganapathi Kit',
            unitPrice: 250,
            quantity: 1,
            dailyLimit: 5,
          },
        ],
      }),
    )

    // Screen is viewing Guruvayur while cart belongs to Sabarimala
    renderAppView('/?temple=temple-guruvayur')

    const cartSection = screen.getByRole('region', {
      name: 'Your Offering Cart',
    })

    await waitFor(() => {
      expect(
        within(cartSection).queryByText('Ashtadravya Ganapathi Kit'),
      ).not.toBeInTheDocument()
    })

    expect(within(cartSection).getAllByText('₹200').length).toBeGreaterThanOrEqual(1)
    expect(within(cartSection).getByRole('status')).toHaveTextContent(
      'Unavailable or inactive offerings were removed',
    )
  })

  it('asks before replacing the cart when adding an item from a different temple', async () => {
    const user = userEvent.setup()
    renderAppView('/?temple=temple-sabarimala')

    await user.click(
      await screen.findByRole('button', { name: 'Add Aravana to cart' }),
    )

    const templeSelect = screen.getByLabelText('Temple')
    await user.selectOptions(templeSelect, 'temple-guruvayur')

    await user.click(
      await screen.findByRole('button', { name: 'Add Palpayasam to cart' }),
    )

    expect(
      screen.getByRole('alertdialog', {
        name: 'Replace cart with another temple?',
      }),
    ).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Replace cart' }))

    const cartSection = screen.getByRole('region', {
      name: 'Your Offering Cart',
    })
    expect(within(cartSection).getByText('Palpayasam')).toBeInTheDocument()
    expect(within(cartSection).queryByText('Aravana')).not.toBeInTheDocument()
  })

  it('clears the Replace cart prompt if the cart becomes empty while it is open', async () => {
    const user = userEvent.setup()
    renderAppView('/?temple=temple-sabarimala')

    await user.click(
      await screen.findByRole('button', { name: 'Add Aravana to cart' }),
    )

    await user.selectOptions(screen.getByLabelText('Temple'), 'temple-guruvayur')
    await user.click(
      await screen.findByRole('button', { name: 'Add Palpayasam to cart' }),
    )

    expect(
      screen.getByRole('alertdialog', {
        name: 'Replace cart with another temple?',
      }),
    ).toBeInTheDocument()

    const cartSection = screen.getByRole('region', {
      name: 'Your Offering Cart',
    })
    await user.click(
      within(cartSection).getByRole('button', { name: 'Remove Aravana' }),
    )

    expect(
      screen.queryByRole('alertdialog', {
        name: 'Replace cart with another temple?',
      }),
    ).not.toBeInTheDocument()
    expect(within(cartSection).getByText('Your cart is empty')).toBeInTheDocument()
  })
})
