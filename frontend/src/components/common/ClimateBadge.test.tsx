import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { ClimateBadge } from './ClimateBadge'

describe('ClimateBadge', () => {
  it.each([
    ['normal', 'Норма'],
    ['warning', 'Внимание'],
    ['critical', 'Критично'],
  ] as const)('%s → %s', (status, label) => {
    render(<ClimateBadge status={status} />)
    const badge = screen.getByRole('status')
    expect(badge).toHaveTextContent(label)
    expect(badge).toHaveClass(`badge-${status}`)
  })
})
