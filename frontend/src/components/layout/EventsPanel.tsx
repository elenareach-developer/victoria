import Alert from '@mui/material/Alert'
import AlertTitle from '@mui/material/AlertTitle'
import Box from '@mui/material/Box'
import Link from '@mui/material/Link'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { Link as RouterLink } from 'react-router-dom'
import { useDashboard } from '../../hooks/queries'
import type { AttentionItem } from '../../types'
import { ENTRY_TYPE_LABELS, formatDateTime, formatTemperature } from '../../utils/format'
import { ClimateBadge } from '../common/ClimateBadge'
import { QueryState } from '../common/QueryState'

const SEVERITY = { normal: 'success', warning: 'warning', critical: 'error' } as const

export function AttentionAlert({ item }: { item: AttentionItem }) {
  const to = item.batch_id ? `/batches/${item.batch_id}` : item.plant_id ? `/plants/${item.plant_id}` : undefined
  return (
    <Alert severity={SEVERITY[item.severity]} variant="outlined" sx={{ bgcolor: 'background.paper' }}>
      <AlertTitle sx={{ mb: 0.25 }}>
        {to ? (
          <Link component={RouterLink} to={to} color="inherit">
            {item.title}
          </Link>
        ) : (
          item.title
        )}
      </AlertTitle>
      {item.message}
    </Alert>
  )
}

/** Правая панель: климат сейчас, что требует внимания, последние записи. */
export function EventsPanel() {
  const { data, isLoading, error, refetch } = useDashboard()

  return (
    <QueryState isLoading={isLoading} error={error} onRetry={refetch} skeletonRows={6}>
      {data && (
        <Stack spacing={3}>
          {data.climate && (
            <Box>
              <Typography variant="overline" color="text.secondary">
                Сейчас в оранжерее
              </Typography>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                <Typography variant="h3" component="p" color="primary">
                  {formatTemperature(data.climate.temperature_c)}
                </Typography>
                <ClimateBadge status={data.climate.overall} />
              </Box>
            </Box>
          )}

          <Box>
            <Typography variant="h5" component="h2" gutterBottom>
              Требует внимания
            </Typography>
            {data.attention.length === 0 ? (
              <Typography variant="body2" color="text.secondary">
                Всё спокойно — сад в полном порядке.
              </Typography>
            ) : (
              <Stack spacing={1}>
                {data.attention.map((a, i) => (
                  <AttentionAlert key={i} item={a} />
                ))}
              </Stack>
            )}
          </Box>

          <Box>
            <Typography variant="h5" component="h2" gutterBottom>
              События
            </Typography>
            <Stack spacing={1.5}>
              {data.recent_journal.map((e) => (
                <Box key={e.id} sx={{ borderLeft: 2, borderColor: 'secondary.main', pl: 1.5 }}>
                  <Typography variant="caption" color="text.secondary" component="p">
                    {formatDateTime(e.occurred_at)} · {ENTRY_TYPE_LABELS[e.entry_type]}
                    {e.batch && ` · ${e.batch.code}`}
                  </Typography>
                  <Typography variant="body2">{e.title}</Typography>
                </Box>
              ))}
            </Stack>
          </Box>
        </Stack>
      )}
    </QueryState>
  )
}
