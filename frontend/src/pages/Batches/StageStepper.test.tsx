import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { api } from '../../services/api'
import { makeBatch } from '../../test/fixtures'
import { renderPage } from '../../test/render'
import { StageStepper } from './StageStepper'

vi.mock('../../services/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../services/api')>()
  return { ...actual, api: { changeStage: vi.fn() } }
})

describe('StageStepper', () => {
  beforeEach(() => {
    vi.mocked(api.changeStage).mockReset()
  })

  it('переводит посадку на следующую стадию', async () => {
    vi.mocked(api.changeStage).mockResolvedValue(makeBatch({ stage: 'ready' }))
    renderPage(<StageStepper batch={makeBatch()} />)
    await userEvent.click(screen.getByRole('button', { name: 'Перевести в «Готово к сбору»' }))
    expect(api.changeStage).toHaveBeenCalledWith(7, { stage: 'ready' })
  })

  it('может вернуть на шаг назад', async () => {
    vi.mocked(api.changeStage).mockResolvedValue(makeBatch({ stage: 'germinating' }))
    renderPage(<StageStepper batch={makeBatch()} />)
    await userEvent.click(screen.getByRole('button', { name: 'Вернуть на «Прорастание»' }))
    expect(api.changeStage).toHaveBeenCalledWith(7, { stage: 'germinating' })
  })

  it('на стадии «Готово к сбору» предлагает собрать урожай, а не идти дальше', () => {
    renderPage(<StageStepper batch={makeBatch({ stage: 'ready', allowed_stages: ['growing', 'completed'] })} />)
    expect(screen.queryByRole('button', { name: /Перевести/ })).not.toBeInTheDocument()
    expect(screen.getByText(/готова к сбору/)).toBeInTheDocument()
  })

  it('показывает ошибку backend', async () => {
    const { AxiosError } = await import('axios')
    vi.mocked(api.changeStage).mockRejectedValue(
      new AxiosError('fail', '409', undefined, undefined, {
        data: { error: { code: 'INVALID_STAGE_TRANSITION', message: 'Нельзя перевести посадку', details: {} } },
      } as never),
    )
    renderPage(<StageStepper batch={makeBatch()} />)
    await userEvent.click(screen.getByRole('button', { name: /Перевести/ }))
    expect(await screen.findByText('Нельзя перевести посадку')).toBeInTheDocument()
  })
})
