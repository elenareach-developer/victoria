import AddAPhotoOutlined from '@mui/icons-material/AddAPhotoOutlined'
import AgricultureOutlined from '@mui/icons-material/AgricultureOutlined'
import ArchiveOutlined from '@mui/icons-material/ArchiveOutlined'
import EditOutlined from '@mui/icons-material/EditOutlined'
import NoteAddOutlined from '@mui/icons-material/NoteAddOutlined'
import WaterDropOutlined from '@mui/icons-material/WaterDropOutlined'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Chip from '@mui/material/Chip'
import LinearProgress from '@mui/material/LinearProgress'
import Link from '@mui/material/Link'
import Snackbar from '@mui/material/Snackbar'
import Stack from '@mui/material/Stack'
import Tooltip from '@mui/material/Tooltip'
import Typography from '@mui/material/Typography'
import { useState, type ReactNode } from 'react'
import { Link as RouterLink, useParams } from 'react-router-dom'
import { ClimatePanel } from '../../components/common/ClimatePanel'
import { PageHeader } from '../../components/common/PageHeader'
import { PlantIllustration } from '../../components/common/PlantIllustration'
import { QueryState } from '../../components/common/QueryState'
import { useBatch, useBatchTimeline, useCreateJournalEntry } from '../../hooks/queries'
import { errorMessage } from '../../services/api'
import { STAGE_LABELS, formatDate, formatGrams, pluralDays, relativeDays } from '../../utils/format'
import { CompleteBatchDialog, EditBatchDialog, ObservationDialog } from './BatchDialogs'
import { BatchTimeline } from './BatchTimeline'
import { StageStepper } from './StageStepper'

type DialogName = 'edit' | 'observation' | 'complete' | null

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <Box>
      <Typography variant="overline" color="text.secondary" component="p" sx={{ lineHeight: 1.6 }}>
        {label}
      </Typography>
      <Typography>{children}</Typography>
    </Box>
  )
}

/** Действие, которое появится в следующем спринте: видно, но недоступно. */
function SoonButton({ icon, label }: { icon: ReactNode; label: string }) {
  return (
    <Tooltip title="Появится вместе с бизнес-модулем">
      <span>
        <Button startIcon={icon} disabled>
          {label}
        </Button>
      </span>
    </Tooltip>
  )
}

export function BatchPage() {
  const id = Number(useParams().id)
  const batch = useBatch(id)
  const timeline = useBatchTimeline(id)
  const water = useCreateJournalEntry()
  const [dialog, setDialog] = useState<DialogName>(null)
  const [toast, setToast] = useState<string | null>(null)
  const b = batch.data

  const recordWatering = () =>
    water.mutate(
      { batch_id: id, entry_type: 'watering', title: 'Полив' },
      { onSuccess: () => setToast('Полив записан в дневник'), onError: (e) => setToast(errorMessage(e)) },
    )

  return (
    <QueryState isLoading={batch.isLoading} error={batch.error} onRetry={batch.refetch} skeletonRows={8}>
      {b && (
        <>
          <Link component={RouterLink} to="/batches">
            ← Все посадки
          </Link>
          <PageHeader
            title={
              <>
                Посадка {b.code}{' '}
                <Chip label={STAGE_LABELS[b.stage]} color={b.is_active ? 'primary' : 'default'} sx={{ verticalAlign: 'middle' }} />
              </>
            }
            subtitle={
              <>
                <Link component={RouterLink} to={`/plants/${b.plant.id}`}>
                  {b.plant.name}
                </Link>{' '}
                <i>{b.plant.variety}</i> · посеяно {formatDate(b.sown_on)}
              </>
            }
          />

          {b.is_active && (
            <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap', mb: 3 }} aria-label="Действия">
              <Button startIcon={<EditOutlined />} onClick={() => setDialog('edit')}>
                Изменить
              </Button>
              <Button startIcon={<NoteAddOutlined />} onClick={() => setDialog('observation')}>
                Добавить наблюдение
              </Button>
              <Button startIcon={<WaterDropOutlined />} onClick={recordWatering} disabled={water.isPending}>
                Записать полив
              </Button>
              <SoonButton icon={<AddAPhotoOutlined />} label="Добавить фото" />
              <SoonButton icon={<AgricultureOutlined />} label="Собрать урожай" />
              <Button startIcon={<ArchiveOutlined />} color="error" onClick={() => setDialog('complete')}>
                Завершить посадку
              </Button>
            </Stack>
          )}
          {b.stage === 'harvested' && (
            <Button startIcon={<ArchiveOutlined />} sx={{ mb: 3 }} onClick={() => setDialog('complete')}>
              Завершить посадку
            </Button>
          )}

          <Box sx={{ display: 'grid', gap: 3, gridTemplateColumns: { xs: '1fr', md: '2fr 1fr' }, alignItems: 'start' }}>
            <Stack spacing={3}>
              <Card component="section" aria-label="Стадия роста">
                <CardContent>
                  <StageStepper batch={b} />
                </CardContent>
              </Card>

              <Card component="section" aria-label="Сведения о посадке">
                <CardContent>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                    <Typography variant="h4" component="h2">
                      Срок выращивания
                    </Typography>
                    <Typography color="text.secondary">прошло {Math.round(b.progress * 100)}% срока</Typography>
                  </Box>
                  <LinearProgress variant="determinate" value={b.progress * 100} aria-label="Прошедшая часть срока выращивания" />
                  <Box sx={{ display: 'grid', gap: 2, mt: 2, gridTemplateColumns: { xs: '1fr 1fr', sm: 'repeat(3, 1fr)' } }}>
                    <Fact label="Возраст">{pluralDays(b.age_days)}</Fact>
                    <Fact label="Планируемый сбор">
                      {formatDate(b.planned_harvest_on)}
                      {b.is_active && (
                        <Typography component="span" color={b.harvest_due ? 'warning.main' : 'text.secondary'}>
                          {' '}
                          · {relativeDays(b.days_to_harvest)}
                        </Typography>
                      )}
                    </Fact>
                    <Fact label="Ожидаемый урожай">{formatGrams(b.expected_yield_g)}</Fact>
                    <Fact label="Семена">{b.seed_amount_g} г</Fact>
                    <Fact label="Лотки">
                      {b.trays} × {b.tray_size_cm} см
                    </Fact>
                    <Fact label="Дата посева">{formatDate(b.sown_on)}</Fact>
                  </Box>
                  {b.notes && (
                    <Typography sx={{ mt: 2, fontStyle: 'italic' }} color="text.secondary">
                      {b.notes}
                    </Typography>
                  )}
                </CardContent>
              </Card>

              <Card component="section" aria-label="История посадки">
                <CardContent>
                  <Typography variant="h4" component="h2" gutterBottom>
                    История
                  </Typography>
                  <QueryState isLoading={timeline.isLoading} error={timeline.error} onRetry={timeline.refetch}>
                    <BatchTimeline items={timeline.data ?? []} />
                  </QueryState>
                </CardContent>
              </Card>
            </Stack>

            <Stack spacing={3}>
              <Card>
                <Box sx={{ p: 1 }}>
                  <PlantIllustration kind={b.plant.code_prefix} height={160} />
                </Box>
              </Card>
              <ClimatePanel plantId={b.plant.id} />
            </Stack>
          </Box>

          {dialog === 'edit' && <EditBatchDialog batch={b} open onClose={() => setDialog(null)} />}
          {dialog === 'observation' && <ObservationDialog batch={b} open onClose={() => setDialog(null)} />}
          {dialog === 'complete' && <CompleteBatchDialog batch={b} open onClose={() => setDialog(null)} />}
          <Snackbar open={!!toast} autoHideDuration={3000} onClose={() => setToast(null)} message={toast} />
        </>
      )}
    </QueryState>
  )
}
