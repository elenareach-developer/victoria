import { useState, type FormEvent } from 'react'
import { useCreateJournalEntry } from '../../hooks/queries'
import { errorMessage } from '../../services/api'
import type { EntryType } from '../../types'
import { ENTRY_TYPE_LABELS } from '../../utils/format'

const TYPES: EntryType[] = ['observation', 'watering', 'measurement', 'problem']

export function ObservationForm({ batchId }: { batchId: number }) {
  const create = useCreateJournalEntry()
  const [entryType, setEntryType] = useState<EntryType>('observation')
  const [title, setTitle] = useState('')
  const [text, setText] = useState('')

  const submit = (e: FormEvent) => {
    e.preventDefault()
    create.mutate(
      { batch_id: batchId, entry_type: entryType, title, text },
      {
        onSuccess: () => {
          setTitle('')
          setText('')
        },
      },
    )
  }

  return (
    <form className="panel form" onSubmit={submit} aria-label="Добавить наблюдение">
      <h2>Добавить наблюдение</h2>
      <label>
        Тип записи
        <select value={entryType} onChange={(e) => setEntryType(e.target.value as EntryType)}>
          {TYPES.map((t) => (
            <option key={t} value={t}>
              {ENTRY_TYPE_LABELS[t]}
            </option>
          ))}
        </select>
      </label>
      <label>
        Заголовок
        <input required maxLength={200} value={title} onChange={(e) => setTitle(e.target.value)} />
      </label>
      <label>
        Запись
        <textarea rows={4} value={text} onChange={(e) => setText(e.target.value)} />
      </label>
      <button type="submit" disabled={create.isPending || !title.trim()}>
        {create.isPending ? 'Записываем…' : 'Записать в дневник'}
      </button>
      {create.error && (
        <p className="error" role="alert">
          {errorMessage(create.error)}
        </p>
      )}
    </form>
  )
}
