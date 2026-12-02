import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogContentText from '@mui/material/DialogContentText'
import DialogTitle from '@mui/material/DialogTitle'
import Stack from '@mui/material/Stack'
import TextField from '@mui/material/TextField'
import { useState, type FormEvent, type ReactNode } from 'react'
import { useChangeStage, useCreateJournalEntry, useUpdateBatch } from '../../hooks/queries'
import { errorMessage } from '../../services/api'
import type { Batch, EntryType } from '../../types'
import { ENTRY_TYPE_LABELS } from '../../utils/format'

interface FormDialogProps {
  open: boolean
  title: string
  submitLabel: string
  pending: boolean
  error: unknown
  canSubmit?: boolean
  danger?: boolean
  onClose: () => void
  onSubmit: () => void
  children: ReactNode
}

function FormDialog({ open, title, submitLabel, pending, error, canSubmit = true, danger, onClose, onSubmit, children }: FormDialogProps) {
  const submit = (e: FormEvent) => {
    e.preventDefault()
    onSubmit()
  }
  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="xs">
      <form onSubmit={submit} aria-label={title}>
        <DialogTitle>{title}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ pt: 1 }}>
            {children}
            {error != null && <Alert severity="error">{errorMessage(error)}</Alert>}
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={onClose}>Отмена</Button>
          <Button type="submit" variant="contained" color={danger ? 'error' : 'primary'} disabled={pending || !canSubmit}>
            {submitLabel}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  )
}

interface DialogProps {
  batch: Batch
  open: boolean
  onClose: () => void
}

export function EditBatchDialog({ batch, open, onClose }: DialogProps) {
  const update = useUpdateBatch(batch.id)
  const [form, setForm] = useState({
    sown_on: batch.sown_on,
    planned_harvest_on: batch.planned_harvest_on,
    trays: batch.trays,
    seed_amount_g: batch.seed_amount_g,
    tray_size_cm: batch.tray_size_cm,
    notes: batch.notes,
  })
  const set = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) => setForm((f) => ({ ...f, [key]: value }))

  const submit = () => {
    // Отправляем только изменённые поля: так backend сам сдвинет дату сбора при смене посева.
    // Семена тоже: если их не трогали, backend пересчитает их под новое число лотков.
    const changes = Object.fromEntries(
      Object.entries(form).filter(([k, v]) => v !== batch[k as keyof typeof form]),
    )
    update.mutate(changes, { onSuccess: onClose })
  }

  return (
    <FormDialog open={open} title={`Изменить посадку ${batch.code}`} submitLabel="Сохранить" pending={update.isPending} error={update.error} onClose={onClose} onSubmit={submit}>
      <TextField type="date" label="Дата посева" required value={form.sown_on} onChange={(e) => set('sown_on', e.target.value)} slotProps={{ inputLabel: { shrink: true } }} helperText="Дата сбора сдвинется вместе с посевом, если её не менять" />
      <TextField type="date" label="Планируемый сбор" required value={form.planned_harvest_on} onChange={(e) => set('planned_harvest_on', e.target.value)} slotProps={{ inputLabel: { shrink: true } }} />
      <Stack direction="row" spacing={2}>
        <TextField type="number" label="Лотков" value={form.trays} onChange={(e) => set('trays', Number(e.target.value))} slotProps={{ htmlInput: { min: 1, max: 100 } }} />
        <TextField type="number" label="Семян, г" value={form.seed_amount_g} onChange={(e) => set('seed_amount_g', Number(e.target.value))} slotProps={{ htmlInput: { min: 0 } }} />
      </Stack>
      <TextField label="Размер лотка, см" value={form.tray_size_cm} onChange={(e) => set('tray_size_cm', e.target.value)} />
      <TextField label="Заметки" multiline minRows={2} value={form.notes} onChange={(e) => set('notes', e.target.value)} />
    </FormDialog>
  )
}

const OBSERVATION_TYPES: EntryType[] = ['observation', 'watering', 'measurement', 'problem']

export function ObservationDialog({ batch, open, onClose }: DialogProps) {
  const create = useCreateJournalEntry()
  const [entryType, setEntryType] = useState<EntryType>('observation')
  const [title, setTitle] = useState('')
  const [text, setText] = useState('')

  const submit = () =>
    create.mutate(
      { batch_id: batch.id, entry_type: entryType, title, text },
      {
        onSuccess: () => {
          setTitle('')
          setText('')
          onClose()
        },
      },
    )

  return (
    <FormDialog open={open} title="Добавить наблюдение" submitLabel="Записать в дневник" pending={create.isPending} error={create.error} canSubmit={!!title.trim()} onClose={onClose} onSubmit={submit}>
      <TextField select label="Тип записи" value={entryType} onChange={(e) => setEntryType(e.target.value as EntryType)} slotProps={{ select: { native: true } }}>
        {OBSERVATION_TYPES.map((t) => (
          <option key={t} value={t}>
            {ENTRY_TYPE_LABELS[t]}
          </option>
        ))}
      </TextField>
      <TextField label="Заголовок" required value={title} onChange={(e) => setTitle(e.target.value)} slotProps={{ htmlInput: { maxLength: 200 } }} />
      <TextField label="Запись" multiline minRows={4} value={text} onChange={(e) => setText(e.target.value)} placeholder="Что вы заметили сегодня?" />
    </FormDialog>
  )
}

export function CompleteBatchDialog({ batch, open, onClose }: DialogProps) {
  const change = useChangeStage(batch.id)
  const [note, setNote] = useState('')
  const harvested = batch.stage === 'harvested'

  return (
    <FormDialog
      open={open}
      title={`Завершить посадку ${batch.code}`}
      submitLabel="Завершить"
      danger={!harvested}
      pending={change.isPending}
      error={change.error}
      canSubmit={harvested || !!note.trim()}
      onClose={onClose}
      onSubmit={() => change.mutate({ stage: 'completed', note }, { onSuccess: onClose })}
    >
      <DialogContentText>
        {harvested
          ? 'Урожай собран — посадка уйдёт в архив.'
          : 'Урожай ещё не собран. Завершённая посадка не вернётся к росту — опишите, что случилось.'}
      </DialogContentText>
      <TextField label="Причина или итог" required={!harvested} multiline minRows={2} value={note} onChange={(e) => setNote(e.target.value)} slotProps={{ htmlInput: { maxLength: 500 } }} />
    </FormDialog>
  )
}
