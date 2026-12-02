import { lazy } from 'react'
import { Route, Routes } from 'react-router-dom'
import { AppLayout } from './components/layout/AppLayout'

// Страницы грузятся по требованию: Recharts нужен только главной.
const DashboardPage = lazy(() => import('./pages/Dashboard/DashboardPage').then((m) => ({ default: m.DashboardPage })))
const PlantsPage = lazy(() => import('./pages/Plants/PlantsPage').then((m) => ({ default: m.PlantsPage })))
const PlantDetailPage = lazy(() => import('./pages/Plants/PlantDetailPage').then((m) => ({ default: m.PlantDetailPage })))
const BatchesPage = lazy(() => import('./pages/Batches/BatchesPage').then((m) => ({ default: m.BatchesPage })))
const BatchPage = lazy(() => import('./pages/Batches/BatchPage').then((m) => ({ default: m.BatchPage })))
const NotFoundPage = lazy(() => import('./pages/NotFoundPage').then((m) => ({ default: m.NotFoundPage })))

export default function App() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route index element={<DashboardPage />} />
        <Route path="plants" element={<PlantsPage />} />
        <Route path="plants/:id" element={<PlantDetailPage />} />
        <Route path="batches" element={<BatchesPage />} />
        <Route path="batches/:id" element={<BatchPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  )
}
