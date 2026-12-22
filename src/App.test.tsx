import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { beforeEach, describe, expect, it } from 'vitest'
import { configureMockApi } from './api/index.ts'
import App from './App.tsx'

describe('App', () => {
  beforeEach(() => {
    configureMockApi({ minDelayMs: 0, maxDelayMs: 0, failRate: 0 })
  })

  it('renders the header and temple prasadam page', async () => {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    })

    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <App />
        </MemoryRouter>
      </QueryClientProvider>,
    )

    expect(
      screen.getByRole('heading', { name: 'Prasadam Pre-Order' }),
    ).toBeInTheDocument()
    expect(await screen.findByLabelText('Temple')).toBeInTheDocument()
  })
})
