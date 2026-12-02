import AddIcon from '@mui/icons-material/Add'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import Chip from '@mui/material/Chip'
import LinearProgress from '@mui/material/LinearProgress'
import Link from '@mui/material/Link'
import Tab from '@mui/material/Tab'
import Table from '@mui/material/Table'
import TableBody from '@mui/material/TableBody'
import TableCell from '@mui/material/TableCell'
import TableContainer from '@mui/material/TableContainer'
import TableHead from '@mui/material/TableHead'
import TableRow from '@mui/material/TableRow'
import Tabs from '@mui/material/Tabs'
import Typography from '@mui/material/Typography'
import { useState } from 'react'
import { Link as RouterLink } from 'react-router-dom'
import { PageHeader } from '../../components/common/PageHeader'
import { QueryState } from '../../components/common/QueryState'
import { useBatches } from '../../hooks/queries'
import { STAGE_LABELS, formatDate, formatGrams, pluralDays, relativeDays } from '../../utils/format'
import { NewBatchDialog } from './NewBatchDialog'

type Filter = 'active' | 'all'

export function BatchesPage() {
  const [filter, setFilter] = useState<Filter>('active')
  const [dialog, setDialog] = useState(false)
  const { data, isLoading, error, refetch } = useBatches(filter === 'active' ? { active: true } : undefined)

  return (
    <>
      <PageHeader
        title="Посадки"
        subtitle="Каждый лоток — отдельная история: от семечка до урожая"
        actions={
          <Button variant="contained" startIcon={<AddIcon />} onClick={() => setDialog(true)}>
            Новая посадка
          </Button>
        }
      />
      <Card>
        <Tabs value={filter} onChange={(_, v: Filter) => setFilter(v)} sx={{ px: 2, borderBottom: 1, borderColor: 'divider' }}>
          <Tab value="active" label="Растут сейчас" />
          <Tab value="all" label="Все посадки" />
        </Tabs>
        <Box sx={{ p: 2 }}>
          <QueryState isLoading={isLoading} error={error} onRetry={refetch}>
            {data?.length === 0 ? (
              <Typography color="text.secondary" sx={{ p: 2 }}>
                Посадок пока нет — самое время посеять первую.
              </Typography>
            ) : (
              <TableContainer>
                <Table size="small" aria-label="Посадки">
                  <TableHead>
                    <TableRow>
                      <TableCell>Код</TableCell>
                      <TableCell>Культура</TableCell>
                      <TableCell>Стадия</TableCell>
                      <TableCell>Возраст</TableCell>
                      <TableCell sx={{ minWidth: 140 }}>Прогресс</TableCell>
                      <TableCell>Сбор</TableCell>
                      <TableCell align="right">Прогноз</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {data?.map((b) => (
                      <TableRow key={b.id} hover sx={{ opacity: b.is_active ? 1 : 0.6 }}>
                        <TableCell sx={{ whiteSpace: 'nowrap' }}>
                          <Link component={RouterLink} to={`/batches/${b.id}`} sx={{ fontWeight: 600 }}>
                            {b.code}
                          </Link>
                        </TableCell>
                        <TableCell>{b.plant.name}</TableCell>
                        <TableCell>
                          <Chip size="small" label={STAGE_LABELS[b.stage]} variant={b.is_active ? 'filled' : 'outlined'} />
                        </TableCell>
                        <TableCell>{pluralDays(b.age_days)}</TableCell>
                        <TableCell>
                          <LinearProgress variant="determinate" value={b.progress * 100} aria-label={`Прогресс ${b.code}`} />
                        </TableCell>
                        <TableCell>
                          {formatDate(b.planned_harvest_on)}
                          {b.is_active && (
                            <Typography variant="caption" component="div" color={b.harvest_due ? 'warning.main' : 'text.secondary'}>
                              {relativeDays(b.days_to_harvest)}
                            </Typography>
                          )}
                        </TableCell>
                        <TableCell align="right">{formatGrams(b.expected_yield_g)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            )}
          </QueryState>
        </Box>
      </Card>
      {dialog && <NewBatchDialog open onClose={() => setDialog(false)} />}
    </>
  )
}
