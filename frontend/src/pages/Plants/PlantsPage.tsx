import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import CardActions from '@mui/material/CardActions'
import CardContent from '@mui/material/CardContent'
import Chip from '@mui/material/Chip'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { Link as RouterLink } from 'react-router-dom'
import { PageHeader } from '../../components/common/PageHeader'
import { PlantIllustration } from '../../components/common/PlantIllustration'
import { QueryState } from '../../components/common/QueryState'
import { useBatches, usePlants } from '../../hooks/queries'
import { pluralDays } from '../../utils/format'

export function PlantsPage() {
  const plants = usePlants()
  const active = useBatches({ active: true })
  const activeCount = (plantId: number) => active.data?.filter((b) => b.plant.id === plantId).length ?? 0

  return (
    <>
      <PageHeader title="Каталог растений" subtitle="Культуры, которые растут в оранжерее леди Элеоноры" />
      <QueryState isLoading={plants.isLoading} error={plants.error} onRetry={plants.refetch}>
        <Box sx={{ display: 'grid', gap: 3, gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', xl: 'repeat(3, 1fr)' } }}>
          {plants.data?.map((p) => (
            <Card key={p.id} component="article" aria-label={p.name} sx={{ display: 'flex', flexDirection: 'column' }}>
              <Box sx={{ p: 1 }}>
                <PlantIllustration kind={p.code_prefix} />
              </Box>
              <CardContent sx={{ flex: 1 }}>
                <Typography variant="h3" component="h2" color="primary">
                  {p.name}
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ fontStyle: 'italic', mb: 1 }}>
                  {p.variety}
                </Typography>
                <Typography variant="body2" sx={{ mb: 2 }}>
                  {p.description}
                </Typography>
                <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap' }}>
                  <Chip size="small" variant="outlined" label={`${p.growing_days_min}–${p.growing_days_max} дн.`} />
                  <Chip size="small" variant="outlined" label={`${p.min_temp_c}–${p.max_temp_c} °C`} />
                  <Chip size="small" variant="outlined" label={`${p.expected_yield_per_tray_g} г с лотка`} />
                </Stack>
              </CardContent>
              <CardActions sx={{ justifyContent: 'space-between', px: 2.5, pb: 2 }}>
                <Typography variant="body2" color="text.secondary">
                  Активных посадок: <strong>{activeCount(p.id)}</strong> · сбор через {pluralDays(p.growing_days)}
                </Typography>
                <Button component={RouterLink} to={`/plants/${p.id}`} size="small">
                  Подробнее
                </Button>
              </CardActions>
            </Card>
          ))}
        </Box>
      </QueryState>
    </>
  )
}
