import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import Stack from '@mui/material/Stack'
import TextField from '@mui/material/TextField'
import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { useCreateBatch, usePlants } from '../../hooks/queries'
import { errorMessage } from '../../services/api'
import { todayISO } from '../../utils/format'

interface Props {
  open: boolean
  onClose: () => void
  defaultPlantId?: number
}

export function NewBatchDialog({ open, onClose, defaultPlantId }: Props) {
  const plants = usePlants()
  const create = useCreateBatch()
  const navigate = useNavigate()
  const [plantId, setPlantId] = useState(defaultPlantId ? String(defaultPlantId) : '')
  const [sownOn, setSownOn] = useState(todayISO())
  const [trays, setTrays] = useState(1)
  const [notes, setNotes] = useState('')

  const plant = plants.data?.find((p) => p.id === Number(plantId))

  const submit = (e: FormEvent) => {
    e.preventDefault()
    create.mutate(
      { plant_id: Number(plantId), sown_on: sownOn, trays, notes },
      {
        onSuccess: (batch) => {
          onClose()
          navigate(`/batches/${batch.id}`)
        },
      },
    )
  }

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="xs" aria-labelledby="new-batch-title">
      <form onSubmit={submit} aria-label="Новая посадка">
        <DialogTitle id="new-batch-title">Новая посадка</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ pt: 1 }}>
            <TextField
              select
              required
              label="Культура"
              value={plantId}
              onChange={(e) => setPlantId(e.target.value)}
              slotProps={{ select: { native: true }, inputLabel: { shrink: true } }}
            >
              <option value="" disabled>
                — выберите —
              </option>
              {plants.data?.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.variety}), {p.growing_days} дн.
                </option>
              ))}
            </TextField>
            <TextField
              type="date"
              required
              label="Дата посева"
              value={sownOn}
              onChange={(e) => setSownOn(e.target.value)}
              slotProps={{ inputLabel: { shrink: true } }}
            />
            <TextField
              type="number"
              required
              label="Лотков"
              value={trays}
              onChange={(e) => setTrays(Number(e.target.value))}
              slotProps={{ htmlInput: { min: 1, max: 100 } }}
              helperText={
                plant &&
                `Семян: ${plant.seed_per_tray_g * trays} г · ожидаемый урожай: ${plant.expected_yield_per_tray_g * trays} г`
              }
            />
            <TextField label="Заметки" multiline minRows={2} value={notes} onChange={(e) => setNotes(e.target.value)} />
            {create.error && <Alert severity="error">{errorMessage(create.error)}</Alert>}
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={onClose}>Отмена</Button>
          <Button type="submit" variant="contained" disabled={create.isPending || !plantId}>
            {create.isPending ? 'Сажаем…' : 'Посадить'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  )
}
