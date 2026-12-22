import { Route, Routes } from 'react-router'
import { Header } from './components/Header.tsx'
import { CartProvider } from './features/cart/CartContext.tsx'
import { ItemsPage } from './features/items/ItemsPage.tsx'
import { OrderConfirmationPage } from './features/order/OrderConfirmationPage.tsx'

export function App() {
  return (
    <CartProvider>
      <div className="min-h-screen bg-temple-bg text-temple-ink">
        <Header />
        <Routes>
          <Route path="/" element={<ItemsPage />} />
          <Route path="/confirmation" element={<OrderConfirmationPage />} />
        </Routes>
      </div>
    </CartProvider>
  )
}

export default App
