import type { BatchStage, ClimateStatus, EntryType } from '../types'

export type TemperatureUnit = 'C' | 'F'

export const STAGE_LABELS: Record<BatchStage, string> = {
  preparing: 'Подготовка',
  sown: 'Посев',
  germinating: 'Прорастание',
  growing: 'Рост',
  ready: 'Готово к сбору',
  harvested: 'Собрано',
  completed: 'Завершено',
}

export const STATUS_LABELS: Record<ClimateStatus, string> = {
  normal: 'Норма',
  warning: 'Внимание',
  critical: 'Критично',
}

export const ENTRY_TYPE_LABELS: Record<EntryType, string> = {
  sowing: 'Посев',
  watering: 'Полив',
  measurement: 'Измерение',
  observation: 'Наблюдение',
  problem: 'Проблема',
  photo: 'Фотография',
  harvest: 'Сбор урожая',
  finance: 'Финансовая заметка',
}

/** Конвертация — это форматирование, поэтому живёт на фронте; хранится всегда °C. */
export const celsiusToFahrenheit = (c: number) => (c * 9) / 5 + 32

export function formatTemperature(celsius: number, unit: TemperatureUnit = 'C'): string {
  const value = unit === 'C' ? celsius : celsiusToFahrenheit(celsius)
  return `${value.toLocaleString('ru-RU', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} °${unit}`
}

/** Дата без времени ('2026-12-09') — без сдвига часового пояса. */
export function formatDate(isoDate: string): string {
  const [y, m, d] = isoDate.split('-').map(Number)
  return new Date(y, m - 1, d).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' })
}

/** Момент времени из API (UTC) — в локальном времени пользователя. */
export function formatDateTime(isoDateTime: string, timeZone?: string): string {
  return new Date(isoDateTime).toLocaleString('ru-RU', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    timeZone,
  })
}

export function pluralDays(n: number): string {
  const abs = Math.abs(n) % 100
  const last = abs % 10
  if (abs > 10 && abs < 20) return `${n} дней`
  if (last === 1) return `${n} день`
  if (last >= 2 && last <= 4) return `${n} дня`
  return `${n} дней`
}

/** Локальная сегодняшняя дата в формате YYYY-MM-DD (для input[type=date]). */
export function todayISO(now = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}

/** Только время из момента API (UTC) — в локальном времени. */
export function formatTime(isoDateTime: string): string {
  return new Date(isoDateTime).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })
}

export function formatGrams(g: number): string {
  return g >= 1000 ? `${(g / 1000).toLocaleString('ru-RU', { maximumFractionDigits: 2 })} кг` : `${g} г`
}

/** «через 3 дня» / «сегодня» / «просрочено на 2 дня». */
export function relativeDays(days: number): string {
  if (days === 0) return 'сегодня'
  if (days === 1) return 'завтра'
  if (days > 0) return `через ${pluralDays(days)}`
  return `просрочено на ${pluralDays(-days)}`
}

/** Длинная дата для приветствия: «среда, 2 декабря 2026». */
export function formatLongDate(isoDate: string): string {
  const [y, m, d] = isoDate.split('-').map(Number)
  return new Date(y, m - 1, d).toLocaleDateString('ru-RU', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

export const GROWTH_STAGES: BatchStage[] = ['preparing', 'sown', 'germinating', 'growing', 'ready']
