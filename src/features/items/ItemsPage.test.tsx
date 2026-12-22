import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, useLocation } from 'react-router'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import {
  configureMockApi,
  resetMockApiConfig,
  resetMockApiData,
} from '../../api/index.ts'
import { CartProvider } from '../cart/CartContext.tsx'
import { ItemsPage } from './ItemsPage.tsx'

function LocationSearchDisplay() {
  const location = useLocation()
  return <div data-testid="location-search">{location.search}</div>
}

function renderItemsPage(initialEntry = '/') {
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
          <LocationSearchDisplay />
        </MemoryRouter>
      </CartProvider>
    </QueryClientProvider>,
  )
}

describe('ItemsPage', () => {
  beforeEach(() => {
    window.localStorage.clear()
    configureMockApi({ minDelayMs: 0, maxDelayMs: 0, failRate: 0 })
    resetMockApiData(new Date(2026, 11, 22))
  })

  afterEach(() => {
    resetMockApiConfig()
  })

  it('loads temples, syncs selected temple to URL, shows ₹ prices, and hides inactive items', async () => {
    const user = userEvent.setup()
    renderItemsPage()

    expect(screen.getByText('Loading temples...')).toBeInTheDocument()

    const templeSelect = await screen.findByLabelText('Temple')
    expect(templeSelect).toHaveValue('temple-sabarimala')
    await waitFor(() => {
      expect(screen.getByTestId('location-search')).toHaveTextContent(
        '?temple=temple-sabarimala',
      )
    })

    expect(await screen.findByText('Aravana')).toBeInTheDocument()
    expect(screen.getByText('₹100')).toBeInTheDocument()
    expect(
      screen.getByText('Daily quantity: 20 per date (all devotees)'),
    ).toBeInTheDocument()
    expect(screen.getByText('Appam')).toBeInTheDocument()
    expect(screen.getByText('₹50')).toBeInTheDocument()

    // Inactive item for Sabarimala must not be rendered
    expect(
      screen.queryByText('Ashtadravya Ganapathi Kit'),
    ).not.toBeInTheDocument()

    await user.selectOptions(templeSelect, 'temple-guruvayur')
    expect(screen.getByTestId('location-search')).toHaveTextContent(
      '?temple=temple-guruvayur',
    )

    expect(await screen.findByText('Palpayasam')).toBeInTheDocument()
    expect(
      screen.queryByText('Navaratri Sarkara Payasam'),
    ).not.toBeInTheDocument()
  })

  it('filters items case-insensitively by name and shows empty state when no match', async () => {
    const user = userEvent.setup()
    renderItemsPage('/?temple=temple-sabarimala')

    await screen.findByText('Aravana')

    const searchInput = screen.getByLabelText('Search prasadam')
    await user.type(searchInput, 'ara')

    expect(screen.getByText('Aravana')).toBeInTheDocument()
    expect(screen.queryByText('Appam')).not.toBeInTheDocument()
    expect(screen.queryByText('Neyyappam')).not.toBeInTheDocument()

    await user.clear(searchInput)
    await user.type(searchInput, 'zzz-no-match')

    expect(screen.getByText('No matching offerings')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Clear search' }))
    expect(screen.getByText('Appam')).toBeInTheDocument()
  })

  it('shows error state with Retry button on failure and recovers on retry', async () => {
    const user = userEvent.setup()
    configureMockApi({ minDelayMs: 0, maxDelayMs: 0, failRate: 1 })

    renderItemsPage('/')

    expect(await screen.findByRole('alert')).toBeInTheDocument()
    expect(screen.getByText('Could not load temples')).toBeInTheDocument()

    configureMockApi({ minDelayMs: 0, maxDelayMs: 0, failRate: 0 })
    await user.click(screen.getByRole('button', { name: 'Retry' }))

    await waitFor(() => {
      expect(screen.getByText('Aravana')).toBeInTheDocument()
    })
  })

  it('falls back to the first temple and corrects the URL when ?temple= does not match a loaded temple', async () => {
    renderItemsPage('/?temple=invalid-temple-id')

    const templeSelect = await screen.findByLabelText('Temple')
    expect(templeSelect).toHaveValue('temple-sabarimala')

    await waitFor(() => {
      expect(screen.getByTestId('location-search')).toHaveTextContent(
        '?temple=temple-sabarimala',
      )
    })

    expect(await screen.findByText('Aravana')).toBeInTheDocument()
  })
})
