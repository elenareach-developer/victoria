import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { api } from '../../services/api'
import { NewBatchForm } from './NewBatchForm'

vi.mock('../../services/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../services/api')>()
  return {
    ...actual,
    api: {
      plants: vi.fn(),
      createBatch: vi.fn(),
    },
  }
})

const radish = { id: 1, name: 'Редис', variety: 'Sango', growing_days: 8 }

function renderForm() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={qc}>
      <MemoryRouter>
        <Routes>
          <Route path="/" element={<NewBatchForm />} />
          <Route path="/batches/:id" element={<p>Карточка посадки</p>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

async function pickRadish(user: ReturnType<typeof userEvent.setup>) {
  // Ждём, пока культуры загрузятся из API
  await screen.findByRole('option', { name: 'Редис (Sango), 8 дн.' })
  await user.selectOptions(screen.getByLabelText('Культура'), 'Редис (Sango), 8 дн.')
}

describe('NewBatchForm', () => {
  beforeEach(() => {
    vi.mocked(api.plants).mockResolvedValue([radish] as never)
  })

  it('создаёт посадку и открывает её карточку', async () => {
    vi.mocked(api.createBatch).mockResolvedValue({ id: 42 } as never)
    const user = userEvent.setup()
    renderForm()

    await pickRadish(user)
    await user.clear(screen.getByLabelText('Дата посева'))
    await user.type(screen.getByLabelText('Дата посева'), '2026-12-02')
    await user.click(screen.getByRole('button', { name: 'Посадить' }))

    expect(api.createBatch).toHaveBeenCalledWith({ plant_id: 1, sown_on: '2026-12-02', trays: 1 })
    expect(await screen.findByText('Карточка посадки')).toBeInTheDocument()
  })

  it('показывает ошибку backend', async () => {
    const { AxiosError } = await import('axios')
    const err = new AxiosError('fail', '404', undefined, undefined, {
      data: { error: { code: 'PLANT_NOT_FOUND', message: 'Plant 1 не найден(а)', details: {} } },
    } as never)
    vi.mocked(api.createBatch).mockRejectedValue(err)
    const user = userEvent.setup()
    renderForm()

    await pickRadish(user)
    await user.click(screen.getByRole('button', { name: 'Посадить' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Plant 1 не найден(а)')
  })
})
