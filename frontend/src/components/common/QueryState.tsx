import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import Skeleton from '@mui/material/Skeleton'
import Stack from '@mui/material/Stack'
import type { ReactNode } from 'react'
import { errorMessage } from '../../services/api'

interface Props {
  isLoading: boolean
  error: unknown
  onRetry?: () => void
  skeletonRows?: number
  children: ReactNode
}

/** Единые состояния экрана: загрузка, ошибка с повтором, данные. */
export function QueryState({ isLoading, error, onRetry, skeletonRows = 3, children }: Props) {
  if (isLoading)
    return (
      <Stack spacing={1} aria-busy="true" aria-label="Загрузка">
        {Array.from({ length: skeletonRows }, (_, i) => (
          <Skeleton key={i} variant="rounded" height={28} />
        ))}
      </Stack>
    )
  if (error)
    return (
      <Alert
        severity="error"
        action={
          onRetry && (
            <Button color="inherit" size="small" onClick={onRetry}>
              Повторить
            </Button>
          )
        }
      >
        {errorMessage(error)}
      </Alert>
    )
  return <>{children}</>
}
