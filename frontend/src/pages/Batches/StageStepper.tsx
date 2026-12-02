import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import ArrowForwardIcon from '@mui/icons-material/ArrowForward'
import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Step from '@mui/material/Step'
import StepLabel from '@mui/material/StepLabel'
import Stepper from '@mui/material/Stepper'
import { useChangeStage } from '../../hooks/queries'
import { errorMessage } from '../../services/api'
import type { Batch, BatchStage } from '../../types'
import { GROWTH_STAGES, STAGE_LABELS } from '../../utils/format'
import { stageMoves } from '../../utils/garden'

const STEPS: BatchStage[] = [...GROWTH_STAGES, 'harvested']

export function StageStepper({ batch }: { batch: Batch }) {
  const change = useChangeStage(batch.id)
  const active = batch.stage === 'completed' ? STEPS.length : STEPS.indexOf(batch.stage)
  const { next, prev } = stageMoves(batch)

  return (
    <Box>
      <Stepper activeStep={active} alternativeLabel aria-label="Стадии роста">
        {STEPS.map((s) => (
          <Step key={s} completed={STEPS.indexOf(s) < active || batch.stage === 'completed'}>
            <StepLabel>{STAGE_LABELS[s]}</StepLabel>
          </Step>
        ))}
      </Stepper>
      {(next || prev) && (
        <Box sx={{ display: 'flex', justifyContent: 'center', gap: 1, mt: 2, flexWrap: 'wrap' }}>
          {prev && (
            <Button size="small" startIcon={<ArrowBackIcon />} disabled={change.isPending} onClick={() => change.mutate({ stage: prev })}>
              Вернуть на «{STAGE_LABELS[prev]}»
            </Button>
          )}
          {next && (
            <Button variant="contained" endIcon={<ArrowForwardIcon />} disabled={change.isPending} onClick={() => change.mutate({ stage: next })}>
              Перевести в «{STAGE_LABELS[next]}»
            </Button>
          )}
        </Box>
      )}
      {batch.stage === 'ready' && (
        <Alert severity="success" sx={{ mt: 2 }}>
          Посадка готова к сбору. Запись урожая появится вместе с бизнес-модулем.
        </Alert>
      )}
      {change.error != null && (
        <Alert severity="error" sx={{ mt: 2 }}>
          {errorMessage(change.error)}
        </Alert>
      )}
    </Box>
  )
}
