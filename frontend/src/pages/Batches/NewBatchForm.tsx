import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { useCreateBatch, usePlants } from '../../hooks/queries'
import { errorMessage } from '../../services/api'
import { todayISO } from '../../utils/format'

export function NewBatchForm() {
  const plants = usePlants()
  const create = useCreateBatch()
  const navigate = useNavigate()
  const [plantId, setPlantId] = useState('')
  const [sownOn, setSownOn] = useState(todayISO())
  const [trays, setTrays] = useState(1)

  const submit = (e: FormEvent) => {
    e.preventDefault()
    create.mutate(
      { plant_id: Number(plantId), sown_on: sownOn, trays },
      { onSuccess: (batch) => navigate(`/batches/${batch.id}`) },
    )
  }

  return (
    <form className="panel form" onSubmit={submit} aria-label="Новая посадка">
      <h2>Новая посадка</h2>
      <label>
        Культура
        <select required value={plantId} onChange={(e) => setPlantId(e.target.value)}>
          <option value="" disabled>
            — выберите —
          </option>
          {plants.data?.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name} ({p.variety}), {p.growing_days} дн.
            </option>
          ))}
        </select>
      </label>
      <label>
        Дата посева
        <input type="date" required value={sownOn} onChange={(e) => setSownOn(e.target.value)} />
      </label>
      <label>
        Лотков
        <input
          type="number"
          min={1}
          max={100}
          required
          value={trays}
          onChange={(e) => setTrays(Number(e.target.value))}
        />
      </label>
      <button type="submit" disabled={create.isPending || !plantId}>
        {create.isPending ? 'Сажаем…' : 'Посадить'}
      </button>
      {create.error && (
        <p className="error" role="alert">
          {errorMessage(create.error)}
        </p>
      )}
    </form>
  )
}
