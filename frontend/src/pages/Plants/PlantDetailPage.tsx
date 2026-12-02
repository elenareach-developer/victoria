import AddIcon from '@mui/icons-material/Add'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import LinearProgress from '@mui/material/LinearProgress'
import Link from '@mui/material/Link'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { useState, type ReactNode } from 'react'
import { Link as RouterLink, useParams } from 'react-router-dom'
import { PageHeader } from '../../components/common/PageHeader'
import { PlantIllustration } from '../../components/common/PlantIllustration'
import { QueryState } from '../../components/common/QueryState'
import { useBatches, usePlant } from '../../hooks/queries'
import { STAGE_LABELS, formatDate, relativeDays } from '../../utils/format'
import { NewBatchDialog } from '../Batches/NewBatchDialog'

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <Box>
      <Typography variant="overline" color="text.secondary" component="p">
        {label}
      </Typography>
      <Typography>{children}</Typography>
    </Box>
  )
}

export function PlantDetailPage() {
  const id = Number(useParams().id)
  const plant = usePlant(id)
  const batches = useBatches({ plant_id: id, active: true })
  const [dialog, setDialog] = useState(false)
  const p = plant.data

  return (
    <QueryState isLoading={plant.isLoading} error={plant.error} onRetry={plant.refetch} skeletonRows={6}>
      {p && (
        <>
          <Link component={RouterLink} to="/plants">
            ← Каталог растений
          </Link>
          <PageHeader
            title={p.name}
            subtitle={<i>{p.variety}</i>}
            actions={
              <Button variant="contained" startIcon={<AddIcon />} onClick={() => setDialog(true)}>
                Посадить {p.name.toLowerCase()}
              </Button>
            }
          />
          <Box sx={{ display: 'grid', gap: 3, gridTemplateColumns: { xs: '1fr', md: '2fr 3fr' } }}>
            <Card>
              <Box sx={{ p: 1 }}>
                <PlantIllustration kind={p.code_prefix} height={220} />
              </Box>
              <CardContent>
                <Typography sx={{ fontStyle: 'italic' }}>{p.description}</Typography>
              </CardContent>
            </Card>

            <Stack spacing={3}>
              <Card component="section" aria-label="Условия выращивания">
                <CardContent>
                  <Typography variant="h4" component="h2" gutterBottom>
                    Условия выращивания
                  </Typography>
                  <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' } }}>
                    <Fact label="Продолжительность">
                      {p.growing_days_min}–{p.growing_days_max} дней, ориентир сбора — {p.growing_days}-й день
                    </Fact>
                    <Fact label="Температура">
                      норма {p.min_temp_c}–{p.max_temp_c} °C, комфортно {p.min_temp_c + (p.warn_margin_c ?? 1)}–
                      {p.max_temp_c - (p.warn_margin_c ?? 1)} °C
                    </Fact>
                    <Fact label="Норма высева">{p.seed_per_tray_g} г семян на лоток</Fact>
                    <Fact label="Урожайность">{p.expected_yield_per_tray_g} г с лотка</Fact>
                    <Fact label="Освещение">{p.light_requirements}</Fact>
                    <Fact label="Уход">{p.care_instructions}</Fact>
                  </Box>
                </CardContent>
              </Card>

              <Card component="section" aria-label="Активные посадки">
                <CardContent>
                  <Typography variant="h4" component="h2" gutterBottom>
                    Активные посадки
                  </Typography>
                  <QueryState isLoading={batches.isLoading} error={batches.error}>
                    {batches.data?.length === 0 ? (
                      <Typography color="text.secondary">Сейчас {p.name.toLowerCase()} не растёт.</Typography>
                    ) : (
                      <Stack spacing={2}>
                        {batches.data?.map((b) => (
                          <Box key={b.id}>
                            <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                              <Link component={RouterLink} to={`/batches/${b.id}`}>
                                <strong>{b.code}</strong> · {STAGE_LABELS[b.stage]}
                              </Link>
                              <Typography variant="body2" color="text.secondary">
                                сбор {formatDate(b.planned_harvest_on)}, {relativeDays(b.days_to_harvest)}
                              </Typography>
                            </Box>
                            <LinearProgress variant="determinate" value={b.progress * 100} sx={{ mt: 0.5 }} />
                          </Box>
                        ))}
                      </Stack>
                    )}
                  </QueryState>
                </CardContent>
              </Card>
            </Stack>
          </Box>
          <NewBatchDialog open={dialog} onClose={() => setDialog(false)} defaultPlantId={p.id} />
        </>
      )}
    </QueryState>
  )
}
