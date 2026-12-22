import { useEffect, useRef } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router'
import { Header } from './components/Header.tsx'
import { CartProvider } from './features/cart/CartContext.tsx'
import { ItemsPage } from './features/items/ItemsPage.tsx'
import { OrderConfirmationPage } from './features/order/OrderConfirmationPage.tsx'
import { OrdersPage } from './features/orders/OrdersPage.tsx'

const ROUTE_TITLES: Record<string, string> = {
  '/': 'Select Prasadam | TDB Prasadam Pre-Order',
  '/confirmation': 'Order Confirmed | TDB Prasadam Pre-Order',
  '/orders': 'Staff Orders | TDB Prasadam Pre-Order',
}

function RouteAccessibilityManager() {
  const location = useLocation()
  const prevPathnameRef = useRef<string | null>(null)

  useEffect(() => {
    document.title =
      ROUTE_TITLES[location.pathname] ?? 'TDB Prasadam Pre-Order'

    const previousPathname = prevPathnameRef.current
    prevPathnameRef.current = location.pathname

    // Move focus to the page heading only after in-app navigation between routes,
    // never on initial page load or query-param filter changes on the same route.
    if (previousPathname !== null && previousPathname !== location.pathname) {
      const frame = window.requestAnimationFrame(() => {
        const heading = document.querySelector<HTMLElement>(
          '#main-content h2[tabindex="-1"]',
        )
        heading?.focus()
      })
      return () => {
        window.cancelAnimationFrame(frame)
      }
    }
    return undefined
  }, [location.pathname])

  return null
}

export function App() {
  return (
    <CartProvider>
      <RouteAccessibilityManager />
      <div className="min-h-screen bg-temple-bg text-temple-ink">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-temple-action focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-temple-bg focus:outline-2 focus:outline-offset-2 focus:outline-temple-ink"
        >
          Skip to main content
        </a>
        <Header />
        <Routes>
          <Route path="/" element={<ItemsPage />} />
          <Route path="/confirmation" element={<OrderConfirmationPage />} />
          <Route path="/orders" element={<OrdersPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </div>
    </CartProvider>
  )
}

export default App
