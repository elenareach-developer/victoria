import AutorenewIcon from '@mui/icons-material/Autorenew'
import EditNoteIcon from '@mui/icons-material/EditNote'
import ReportProblemOutlined from '@mui/icons-material/ReportProblemOutlined'
import SpaOutlined from '@mui/icons-material/SpaOutlined'
import WaterDropOutlined from '@mui/icons-material/WaterDropOutlined'
import Box from '@mui/material/Box'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import type { TimelineItem } from '../../types'
import { ENTRY_TYPE_LABELS, STAGE_LABELS, formatDateTime, formatTemperature } from '../../utils/format'

function icon(item: TimelineItem) {
  if (item.kind === 'created') return <SpaOutlined fontSize="small" />
  if (item.kind === 'stage_change') return <AutorenewIcon fontSize="small" />
  if (item.entry_type === 'watering') return <WaterDropOutlined fontSize="small" />
  if (item.entry_type === 'problem') return <ReportProblemOutlined fontSize="small" />
  return <EditNoteIcon fontSize="small" />
}

function title(item: TimelineItem): string {
  if (item.kind === 'created') return `Посадка создана · ${STAGE_LABELS[item.to_stage!]}`
  if (item.kind === 'stage_change') return `${STAGE_LABELS[item.from_stage!]} → ${STAGE_LABELS[item.to_stage!]}`
  return item.title
}

export function BatchTimeline({ items }: { items: TimelineItem[] }) {
  if (!items.length) return <Typography color="text.secondary">Событий пока нет.</Typography>
  return (
    <Stack component="ol" spacing={0} sx={{ listStyle: 'none', p: 0, m: 0 }} aria-label="История посадки">
      {items.map((item, i) => (
        <Box component="li" key={`${item.kind}-${item.at}-${i}`} sx={{ display: 'flex', gap: 1.5 }}>
          <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <Box
              sx={{
                width: 32,
                height: 32,
                borderRadius: '50%',
                display: 'grid',
                placeItems: 'center',
                border: 1,
                borderColor: 'secondary.main',
                color: item.entry_type === 'problem' ? 'error.main' : 'primary.main',
                bgcolor: 'background.paper',
              }}
            >
              {icon(item)}
            </Box>
            {i < items.length - 1 && <Box sx={{ flex: 1, width: '1px', bgcolor: 'secondary.light', minHeight: 16 }} />}
          </Box>
          <Box sx={{ pb: 2, minWidth: 0 }}>
            <Typography variant="caption" color="text.secondary">
              {formatDateTime(item.at)}
              {item.entry_type && ` · ${ENTRY_TYPE_LABELS[item.entry_type]}`}
              {item.temperature_c != null && ` · ${formatTemperature(item.temperature_c)}`}
            </Typography>
            <Typography sx={{ fontWeight: 600 }}>{title(item)}</Typography>
            {item.text && (
              <Typography variant="body2" color="text.secondary" sx={{ fontStyle: 'italic' }}>
                {item.text}
              </Typography>
            )}
          </Box>
        </Box>
      ))}
    </Stack>
  )
}
