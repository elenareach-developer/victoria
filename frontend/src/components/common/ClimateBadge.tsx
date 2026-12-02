import type { ClimateStatus } from '../../types'
import { STATUS_LABELS } from '../../utils/format'

export function ClimateBadge({ status }: { status: ClimateStatus }) {
  return (
    <span className={`badge badge-${status}`} role="status" aria-label={`Статус: ${STATUS_LABELS[status]}`}>
      {STATUS_LABELS[status]}
    </span>
  )
}
