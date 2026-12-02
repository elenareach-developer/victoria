import { describe, expect, it } from 'vitest'
import {
  celsiusToFahrenheit,
  formatDate,
  formatTemperature,
  pluralDays,
  todayISO,
} from './format'

describe('температура', () => {
  it('переводит °C в °F', () => {
    expect(celsiusToFahrenheit(0)).toBe(32)
    expect(celsiusToFahrenheit(21)).toBeCloseTo(69.8)
  })
  it('форматирует в выбранных единицах', () => {
    expect(formatTemperature(21)).toBe('21,0 °C')
    expect(formatTemperature(21, 'F')).toBe('69,8 °F')
  })
})

describe('даты', () => {
  it('не сдвигает дату посева из-за часового пояса', () => {
    expect(formatDate('2026-12-09')).toBe('9 декабря')
  })
  it('сегодняшняя дата в локальном формате', () => {
    expect(todayISO(new Date(2026, 11, 2, 23, 30))).toBe('2026-12-02')
  })
})

describe('склонение дней', () => {
  it.each([
    [0, '0 дней'],
    [1, '1 день'],
    [2, '2 дня'],
    [5, '5 дней'],
    [11, '11 дней'],
    [21, '21 день'],
    [-2, '-2 дня'],
  ])('%i → %s', (n, expected) => expect(pluralDays(n)).toBe(expected))
})
