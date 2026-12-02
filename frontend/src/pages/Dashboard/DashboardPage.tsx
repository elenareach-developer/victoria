import GrassOutlined from '@mui/icons-material/GrassOutlined'
import LocalFloristOutlined from '@mui/icons-material/LocalFloristOutlined'
import PaidOutlined from '@mui/icons-material/PaidOutlined'
import ScaleOutlined from '@mui/icons-material/ScaleOutlined'
import ThermostatOutlined from '@mui/icons-material/ThermostatOutlined'
import Box from '@mui/material/Box'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import LinearProgress from '@mui/material/LinearProgress'
import Link from '@mui/material/Link'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import type { ReactNode } from 'react'
import { Link as RouterLink } from 'react-router-dom'
import { StatCard } from '../../components/cards/StatCard'
import { TemperatureChart } from '../../components/charts/TemperatureChart'
import { ClimateBadge } from '../../components/common/ClimateBadge'
import { PageHeader } from '../../components/common/PageHeader'
import { QueryState } from '../../components/common/QueryState'
import { AttentionAlert } from '../../components/layout/EventsPanel'
import { useDashboard } from '../../hooks/queries'
import {
  ENTRY_TYPE_LABELS,
  STAGE_LABELS,
  formatDate,
  formatDateTime,
  formatGrams,
  formatLongDate,
  formatTemperature,
  relativeDays,
} from '../../utils/format'
import { greeting } from '../../utils/garden'

function Section({ title, children, action }: { title: string; children: ReactNode; action?: ReactNode }) {
  return (
    <Card component="section" aria-label={title} sx={{ height: '100%' }}>
      <CardContent>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', mb: 1.5 }}>
          <Typography variant="h4" component="h2">
            {title}
          </Typography>
          {action}
        </Box>
        {children}
      </CardContent>
    </Card>
  )
}

export function DashboardPage() {
  const { data, isLoading, error, refetch } = useDashboard()

  return (
    <QueryState isLoading={isLoading} error={error} onRetry={refetch} skeletonRows={8}>
      {data && (
        <>
          <PageHeader
            title={data.greenhouse_name}
            subtitle={
              <>
                {greeting(new Date(data.now).getHours())}, {data.owner_name}! Сегодня {formatLongDate(data.today)}
              </>
            }
            actions={
              data.climate && (
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <Typography color="text.secondary">Состояние оранжереи:</Typography>
                  <ClimateBadge status={data.climate.overall} size="medium" />
                </Box>
              )
            }
          />

          <Box
            sx={{
              display: 'grid',
              gap: 2,
              gridTemplateColumns: { xs: '1fr 1fr', sm: 'repeat(3, 1fr)', xl: 'repeat(5, 1fr)' },
              mb: 3,
            }}
          >
            <StatCard label="Растения" value={data.cards.plants_count} hint="видов в каталоге" icon={<LocalFloristOutlined />} />
            <StatCard label="Активные посадки" value={data.cards.active_batches} hint="растут сейчас" icon={<GrassOutlined />} />
            <StatCard
              label="Температура"
              value={data.cards.temperature_c != null ? formatTemperature(data.cards.temperature_c) : '—'}
              hint={data.cards.climate_status && <ClimateBadge status={data.cards.climate_status} />}
              icon={<ThermostatOutlined />}
            />
            <StatCard
              label="Ожидаемый урожай"
              value={formatGrams(data.cards.expected_yield_g)}
              hint="по активным посадкам"
              icon={<ScaleOutlined />}
            />
            <StatCard
              label="Выручка"
              value={data.cards.revenue_cents != null ? `$${(data.cards.revenue_cents / 100).toFixed(2)}` : '—'}
              hint="появится с первыми продажами"
              icon={<PaidOutlined />}
            />
          </Box>

          <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', md: '3fr 2fr' } }}>
            <Section title="Температура за 24 часа">
              {data.temperature_24h.length ? (
                <TemperatureChart readings={data.temperature_24h} climate={data.climate} />
              ) : (
                <Typography color="text.secondary">Показаний пока нет.</Typography>
              )}
              <Typography variant="caption" color="text.secondary">
                Зелёная полоса — температура, комфортная для всех активных посадок.
              </Typography>
            </Section>

            <Section title="Требует внимания">
              {data.attention.length === 0 ? (
                <Typography color="text.secondary">Всё спокойно — сад в полном порядке.</Typography>
              ) : (
                <Stack spacing={1}>
                  {data.attention.map((a, i) => (
                    <AttentionAlert key={i} item={a} />
                  ))}
                </Stack>
              )}
            </Section>

            <Section
              title="Ближайшие сборы"
              action={
                <Link component={RouterLink} to="/batches">
                  Все посадки
                </Link>
              }
            >
              <Stack spacing={2}>
                {data.upcoming_harvests.map((u) => (
                  <Box key={u.batch_id}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 1 }}>
                      <Link component={RouterLink} to={`/batches/${u.batch_id}`} underline="hover">
                        <strong>{u.code}</strong> · {u.plant_name}
                      </Link>
                      <Typography variant="body2" color={u.days_to_harvest <= 0 ? 'warning.main' : 'text.secondary'}>
                        {formatDate(u.planned_harvest_on)} · {relativeDays(u.days_to_harvest)}
                      </Typography>
                    </Box>
                    <LinearProgress
                      variant="determinate"
                      value={u.progress * 100}
                      sx={{ my: 0.5 }}
                      aria-label={`Прогресс ${u.code}`}
                    />
                    <Typography variant="caption" color="text.secondary">
                      {STAGE_LABELS[u.stage]} · ожидается {formatGrams(u.expected_yield_g)}
                    </Typography>
                  </Box>
                ))}
              </Stack>
            </Section>

            <Section title="Последние записи дневника">
              <Stack spacing={1.5}>
                {data.recent_journal.map((e) => (
                  <Box key={e.id}>
                    <Typography variant="caption" color="text.secondary">
                      {formatDateTime(e.occurred_at)} · {ENTRY_TYPE_LABELS[e.entry_type]}
                      {e.batch && (
                        <>
                          {' · '}
                          <Link component={RouterLink} to={`/batches/${e.batch.id}`}>
                            {e.batch.code}
                          </Link>
                        </>
                      )}
                    </Typography>
                    <Typography sx={{ fontWeight: 600 }}>{e.title}</Typography>
                    {e.text && (
                      <Typography variant="body2" color="text.secondary" sx={{ fontStyle: 'italic' }}>
                        {e.text}
                      </Typography>
                    )}
                  </Box>
                ))}
              </Stack>
            </Section>
          </Box>
        </>
      )}
    </QueryState>
  )
}
