import { Link } from 'react-router-dom'
import { ClimatePanel } from '../../components/common/ClimatePanel'
import { QueryState } from '../../components/common/QueryState'
import { useBatches } from '../../hooks/queries'
import { STAGE_LABELS, formatDate, pluralDays } from '../../utils/format'
import { NewBatchForm } from './NewBatchForm'

export function BatchesPage() {
  const { data, isLoading, error, refetch } = useBatches()

  return (
    <div className="layout">
      <section className="panel wide">
        <h2>Посадки</h2>
        <QueryState isLoading={isLoading} error={error} onRetry={refetch}>
          {data?.length === 0 ? (
            <p className="muted">Посадок пока нет — самое время посеять первую.</p>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Код</th>
                  <th>Культура</th>
                  <th>Стадия</th>
                  <th>Возраст</th>
                  <th>Сбор</th>
                  <th>Прогноз</th>
                </tr>
              </thead>
              <tbody>
                {data?.map((b) => (
                  <tr key={b.id} className={b.is_active ? '' : 'inactive'}>
                    <td>
                      <Link to={`/batches/${b.id}`}>{b.code}</Link>
                    </td>
                    <td>{b.plant.name}</td>
                    <td>
                      {STAGE_LABELS[b.stage]}
                      {b.harvest_due && <span className="hint"> · пора собирать</span>}
                    </td>
                    <td>{pluralDays(b.age_days)}</td>
                    <td>{formatDate(b.planned_harvest_on)}</td>
                    <td>{b.expected_yield_g} г</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </QueryState>
      </section>
      <aside className="side">
        <ClimatePanel />
        <NewBatchForm />
      </aside>
    </div>
  )
}
