import Box from '@mui/material/Box'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Typography from '@mui/material/Typography'
import { useClimateStatus } from '../../hooks/queries'
import { formatDateTime, formatTemperature } from '../../utils/format'
import { ClimateBadge } from './ClimateBadge'
import { QueryState } from './QueryState'

/** Текущая температура и статус оранжереи. С plantId — статус для конкретной культуры. */
export function ClimatePanel({ plantId }: { plantId?: number }) {
  const { data, isLoading, error, refetch } = useClimateStatus()
  const forPlant = plantId ? data?.by_plant.find((p) => p.plant_id === plantId) : undefined
  const deciding = data?.by_plant.find((p) => p.plant_id === data.deciding_plant_id)

  return (
    <Card component="section" aria-label="Климат оранжереи">
      <CardContent>
        <Typography variant="h4" component="h2" gutterBottom>
          Климат
        </Typography>
        <QueryState isLoading={isLoading} error={error} onRetry={refetch}>
          {data && (
            <>
              <Typography variant="h2" component="p" color="primary">
                {formatTemperature(data.temperature_c)}
              </Typography>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, my: 1 }}>
                <Typography>{forPlant ? `Для культуры «${forPlant.plant_name}»:` : 'Оранжерея:'}</Typography>
                <ClimateBadge status={forPlant?.status ?? data.overall} />
              </Box>
              {forPlant && (
                <Typography variant="body2" color="text.secondary">
                  Норма {forPlant.thresholds.min_c}–{forPlant.thresholds.max_c} °C
                </Typography>
              )}
              {!forPlant && deciding && (
                <Typography variant="body2" color="text.secondary">
                  Строже всех сейчас: {deciding.plant_name}
                </Typography>
              )}
              <Typography variant="caption" color="text.secondary">
                Измерено {formatDateTime(data.timestamp)}
              </Typography>
            </>
          )}
        </QueryState>
      </CardContent>
    </Card>
  )
}
