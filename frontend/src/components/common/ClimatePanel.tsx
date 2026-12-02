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
    <section className="panel" aria-label="Климат оранжереи">
      <h2>Климат</h2>
      <QueryState isLoading={isLoading} error={error} onRetry={refetch}>
        {data && (
          <>
            <p className="temperature">{formatTemperature(data.temperature_c)}</p>
            <p>
              {forPlant ? `Для культуры «${forPlant.plant_name}»: ` : 'Оранжерея: '}
              <ClimateBadge status={forPlant?.status ?? data.overall} />
            </p>
            {forPlant && (
              <p className="muted">
                Норма {forPlant.thresholds.min_c}–{forPlant.thresholds.max_c} °C
              </p>
            )}
            {!forPlant && deciding && (
              <p className="muted">Строже всех сейчас: {deciding.plant_name}</p>
            )}
            <p className="muted">Измерено {formatDateTime(data.timestamp)}</p>
          </>
        )}
      </QueryState>
    </section>
  )
}
