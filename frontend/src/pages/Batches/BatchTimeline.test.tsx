import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { BatchTimeline } from './BatchTimeline'

describe('BatchTimeline', () => {
  it('подписывает создание, смену стадии и записи дневника', () => {
    render(
      <BatchTimeline
        items={[
          { kind: 'journal', at: '2026-12-02T13:00:00Z', title: 'Первые всходы', text: 'Ура', from_stage: null, to_stage: null, journal_id: 5, entry_type: 'observation', temperature_c: 21.4 },
          { kind: 'stage_change', at: '2026-12-02T12:00:00Z', title: 'Смена стадии', text: '', from_stage: 'sown', to_stage: 'germinating', journal_id: null, entry_type: null, temperature_c: null },
          { kind: 'created', at: '2026-12-01T14:00:00Z', title: 'Посадка создана', text: '', from_stage: null, to_stage: 'sown', journal_id: null, entry_type: null, temperature_c: null },
        ]}
      />,
    )
    const items = screen.getAllByRole('listitem')
    expect(items).toHaveLength(3)
    expect(items[0]).toHaveTextContent('Первые всходы')
    expect(items[0]).toHaveTextContent('21,4 °C')
    expect(items[1]).toHaveTextContent('Посев → Прорастание')
    expect(items[2]).toHaveTextContent('Посадка создана · Посев')
  })

  it('пустая история', () => {
    render(<BatchTimeline items={[]} />)
    expect(screen.getByText('Событий пока нет.')).toBeInTheDocument()
  })
})
