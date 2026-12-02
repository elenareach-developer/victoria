import { Link, useParams } from 'react-router-dom'
import { ClimatePanel } from '../../components/common/ClimatePanel'
import { QueryState } from '../../components/common/QueryState'
import { useBatch, useJournal } from '../../hooks/queries'
import {
  ENTRY_TYPE_LABELS,
  STAGE_LABELS,
  formatDate,
  formatDateTime,
  formatTemperature,
  pluralDays,
} from '../../utils/format'
import { ObservationForm } from './ObservationForm'

export function BatchPage() {
  const id = Number(useParams().id)
  const batch = useBatch(id)
  const journal = useJournal(id)
  const b = batch.data

  return (
    <div className="layout">
      <div className="wide">
        <p>
          <Link to="/">← Все посадки</Link>
        </p>
        <QueryState isLoading={batch.isLoading} error={batch.error} onRetry={batch.refetch}>
          {b && (
            <section className="panel">
              <h2>
                Посадка {b.code} · {b.plant.name} {b.plant.variety}
              </h2>
              <progress value={b.progress} max={1} aria-label="Прогресс роста" />
              <dl className="facts">
                <dt>Стадия</dt>
                <dd>{STAGE_LABELS[b.stage]}</dd>
                <dt>Дата посева</dt>
                <dd>{formatDate(b.sown_on)}</dd>
                <dt>Возраст</dt>
                <dd>{pluralDays(b.age_days)}</dd>
                <dt>Планируемый сбор</dt>
                <dd>
                  {formatDate(b.planned_harvest_on)}
                  {b.is_active &&
                    (b.days_to_harvest > 0
                      ? ` (через ${pluralDays(b.days_to_harvest)})`
                      : ' — пора собирать')}
                </dd>
                <dt>Семена</dt>
                <dd>{b.seed_amount_g} г</dd>
                <dt>Лотки</dt>
                <dd>
                  {b.trays} × {b.tray_size_cm} см
                </dd>
                <dt>Ожидаемый урожай</dt>
                <dd>{b.expected_yield_g} г</dd>
              </dl>
            </section>
          )}
        </QueryState>

        <section className="panel">
          <h2>Дневник посадки</h2>
          <QueryState isLoading={journal.isLoading} error={journal.error} onRetry={journal.refetch}>
            {journal.data?.items.length === 0 && <p className="muted">Записей пока нет.</p>}
            <ul className="journal">
              {journal.data?.items.map((e) => (
                <li key={e.id}>
                  <strong>{e.title}</strong>{' '}
                  <span className="muted">
                    · {ENTRY_TYPE_LABELS[e.entry_type]} · {formatDateTime(e.occurred_at)}
                    {e.temperature_c != null && ` · ${formatTemperature(e.temperature_c)}`}
                  </span>
                  {e.text && <p>{e.text}</p>}
                </li>
              ))}
            </ul>
          </QueryState>
        </section>
      </div>
      <aside className="side">
        <ClimatePanel plantId={b?.plant.id} />
        <ObservationForm batchId={id} />
      </aside>
    </div>
  )
}
