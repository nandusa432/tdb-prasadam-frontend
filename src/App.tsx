import { Route, Routes } from 'react-router'
import { Header } from './components/Header.tsx'
import { ItemsPage } from './features/items/ItemsPage.tsx'

export function App() {
  return (
    <div className="min-h-screen bg-temple-bg text-temple-ink">
      <Header />
      <Routes>
        <Route path="/" element={<ItemsPage />} />
      </Routes>
    </div>
  )
}

export default App
