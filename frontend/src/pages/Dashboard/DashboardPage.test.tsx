import { screen, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { api } from '../../services/api'
import { dashboard } from '../../test/fixtures'
import { renderPage } from '../../test/render'
import { DashboardPage } from './DashboardPage'

vi.mock('../../services/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../services/api')>()
  return { ...actual, api: { dashboard: vi.fn() } }
})

describe('DashboardPage', () => {
  it('показывает рассчитанные backend показатели и события', async () => {
    vi.mocked(api.dashboard).mockResolvedValue(dashboard)
    renderPage(<DashboardPage />)

    expect(await screen.findByRole('heading', { name: 'Зимний сад леди Элеоноры' })).toBeInTheDocument()
    expect(screen.getByText(/леди Элеонора!/)).toBeInTheDocument()

    const card = (label: string) => within(screen.getByRole('region', { name: label }))
    expect(card('Растения').getByText('3')).toBeInTheDocument()
    expect(card('Активные посадки').getByText('4')).toBeInTheDocument()
    expect(card('Температура').getByText('20,6 °C')).toBeInTheDocument()
    expect(card('Ожидаемый урожай').getByText('760 г')).toBeInTheDocument()
    expect(card('Выручка').getByText('—')).toBeInTheDocument()

    expect(card('Требует внимания').getByText('Подсолнечник: 20,6 °C')).toBeInTheDocument()
    expect(card('Ближайшие сборы').getByText('RAD-002')).toBeInTheDocument()
    expect(card('Ближайшие сборы').getByText(/завтра/)).toBeInTheDocument()
    expect(card('Последние записи дневника').getByText('Первые всходы')).toBeInTheDocument()
  })

  it('без проблем показывает, что всё спокойно', async () => {
    vi.mocked(api.dashboard).mockResolvedValue({ ...dashboard, attention: [] })
    renderPage(<DashboardPage />)
    expect(await screen.findByText('Всё спокойно — сад в полном порядке.')).toBeInTheDocument()
  })
})
