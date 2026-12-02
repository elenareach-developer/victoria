import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { api } from '../../services/api'
import { makeBatch, radish } from '../../test/fixtures'
import { renderPage } from '../../test/render'
import { NewBatchDialog } from './NewBatchDialog'

vi.mock('../../services/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../services/api')>()
  return { ...actual, api: { plants: vi.fn(), createBatch: vi.fn() } }
})

async function pickRadish(user: ReturnType<typeof userEvent.setup>) {
  await screen.findByRole('option', { name: 'Редис (Sango), 8 дн.' })
  await user.selectOptions(screen.getByLabelText(/Культура/), 'Редис (Sango), 8 дн.')
}

describe('NewBatchDialog', () => {
  beforeEach(() => {
    vi.mocked(api.plants).mockResolvedValue([radish])
    vi.mocked(api.createBatch).mockReset()
  })

  it('создаёт посадку, подсказывает расход семян и открывает карточку', async () => {
    vi.mocked(api.createBatch).mockResolvedValue(makeBatch({ id: 42 }))
    const onClose = vi.fn()
    const user = userEvent.setup()
    renderPage(<NewBatchDialog open onClose={onClose} />)

    await pickRadish(user)
    const trays = screen.getByLabelText(/Лотков/)
    await user.clear(trays)
    await user.type(trays, '2')
    expect(screen.getByText('Семян: 50 г · ожидаемый урожай: 360 г')).toBeInTheDocument()

    const date = screen.getByLabelText(/Дата посева/)
    await user.clear(date)
    await user.type(date, '2026-12-02')
    await user.click(screen.getByRole('button', { name: 'Посадить' }))

    expect(api.createBatch).toHaveBeenCalledWith({ plant_id: 1, sown_on: '2026-12-02', trays: 2, notes: '' })
    expect(await screen.findByText('Карточка посадки')).toBeInTheDocument()
    expect(onClose).toHaveBeenCalled()
  })

  it('предвыбирает культуру со страницы растения', async () => {
    renderPage(<NewBatchDialog open onClose={() => {}} defaultPlantId={1} />)
    await screen.findByRole('option', { name: 'Редис (Sango), 8 дн.' })
    expect(screen.getByRole('button', { name: 'Посадить' })).toBeEnabled()
  })

  it('показывает ошибку backend', async () => {
    const { AxiosError } = await import('axios')
    vi.mocked(api.createBatch).mockRejectedValue(
      new AxiosError('fail', '404', undefined, undefined, {
        data: { error: { code: 'PLANT_NOT_FOUND', message: 'Plant 1 не найден(а)', details: {} } },
      } as never),
    )
    const user = userEvent.setup()
    renderPage(<NewBatchDialog open onClose={() => {}} />)
    await pickRadish(user)
    await user.click(screen.getByRole('button', { name: 'Посадить' }))
    expect(await screen.findByText('Plant 1 не найден(а)')).toBeInTheDocument()
  })
})
