import type { ReactNode } from 'react'
import { errorMessage } from '../../services/api'

interface Props {
  isLoading: boolean
  error: unknown
  onRetry?: () => void
  children: ReactNode
}

/** Единые состояния экрана: загрузка, ошибка с повтором, данные. */
export function QueryState({ isLoading, error, onRetry, children }: Props) {
  if (isLoading) return <p className="muted">Загрузка…</p>
  if (error)
    return (
      <p className="error" role="alert">
        {errorMessage(error)} {onRetry && <button onClick={onRetry}>Повторить</button>}
      </p>
    )
  return <>{children}</>
}
