import { Route, Routes } from 'react-router'

function HomePage() {
  return (
    <main className="min-h-screen bg-white text-slate-900 flex items-center justify-center p-6">
      <h1 className="text-2xl font-semibold">tdb-prasadam-frontend</h1>
    </main>
  )
}

export function App() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
    </Routes>
  )
}

export default App
