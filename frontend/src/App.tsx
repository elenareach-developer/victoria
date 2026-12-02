import { Link, Route, Routes } from 'react-router-dom'
import { BatchPage } from './pages/Batches/BatchPage'
import { BatchesPage } from './pages/Batches/BatchesPage'

export default function App() {
  return (
    <>
      <header className="header">
        <Link to="/">
          <h1>Winter Garden · Зимний сад</h1>
        </Link>
        <span className="muted">Спринт 1 — вертикальный срез</span>
      </header>
      <main>
        <Routes>
          <Route path="/" element={<BatchesPage />} />
          <Route path="/batches/:id" element={<BatchPage />} />
          <Route path="*" element={<p>Такой страницы в оранжерее нет.</p>} />
        </Routes>
      </main>
    </>
  )
}
