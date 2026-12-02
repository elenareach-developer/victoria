import type { Batch, ClimateStatusRead } from '../types'
import { GROWTH_STAGES } from './format'

/** Приветствие по местному часу. */
export function greeting(hour: number): string {
  if (hour < 5) return 'Доброй ночи'
  if (hour < 12) return 'Доброе утро'
  if (hour < 18) return 'Добрый день'
  return 'Добрый вечер'
}

/**
 * Зона, где комфортно всем активным культурам: пересечение их «чистых» норм.
 * Только для подсветки на графике — статус считает backend.
 */
export function comfortBand(climate?: ClimateStatusRead | null): [number, number] | null {
  if (!climate?.by_plant.length) return null
  const lo = Math.max(...climate.by_plant.map((p) => p.thresholds.min_c + p.thresholds.warn_margin_c))
  const hi = Math.min(...climate.by_plant.map((p) => p.thresholds.max_c - p.thresholds.warn_margin_c))
  return lo < hi ? [lo, hi] : null
}

/** Шаг вперёд и шаг назад по стадиям, если backend их разрешает (allowed_stages). */
export function stageMoves(batch: Pick<Batch, 'stage' | 'allowed_stages'>) {
  const i = GROWTH_STAGES.indexOf(batch.stage)
  if (i === -1) return { next: undefined, prev: undefined }
  const next = GROWTH_STAGES[i + 1]
  const prev = GROWTH_STAGES[i - 1]
  return {
    next: next && batch.allowed_stages.includes(next) ? next : undefined,
    prev: prev && batch.allowed_stages.includes(prev) ? prev : undefined,
  }
}
