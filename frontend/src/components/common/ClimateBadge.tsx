import Chip from '@mui/material/Chip'
import type { ClimateStatus } from '../../types'
import { STATUS_LABELS } from '../../utils/format'

const COLOR = { normal: 'success', warning: 'warning', critical: 'error' } as const

export function ClimateBadge({ status, size = 'small' }: { status: ClimateStatus; size?: 'small' | 'medium' }) {
  return (
    <Chip
      role="status"
      aria-label={`Статус: ${STATUS_LABELS[status]}`}
      className={`badge-${status}`}
      label={STATUS_LABELS[status]}
      color={COLOR[status]}
      size={size}
      variant={status === 'normal' ? 'outlined' : 'filled'}
    />
  )
}
