import { describe, expect, it } from 'vitest'
import { dashboard } from '../test/fixtures'
import { comfortBand, greeting, stageMoves } from './garden'

describe('greeting', () => {
  it.each([
    [3, 'Доброй ночи'],
    [9, 'Доброе утро'],
    [15, 'Добрый день'],
    [21, 'Добрый вечер'],
  ])('%i ч → %s', (h, text) => expect(greeting(h)).toBe(text))
})

describe('comfortBand', () => {
  it('пересекает комфортные зоны культур', () => {
    // редис 19–23, подсолнечник 21–24 → 21–23
    expect(comfortBand(dashboard.climate)).toEqual([21, 23])
  })
  it('нет пересечения или данных — нет полосы', () => {
    expect(comfortBand(null)).toBeNull()
    const apart = structuredClone(dashboard.climate!)
    apart.by_plant[1].thresholds = { ...apart.by_plant[1].thresholds, min_c: 25, max_c: 30 }
    expect(comfortBand(apart)).toBeNull()
  })
})

describe('stageMoves', () => {
  it('предлагает соседние стадии, только если backend разрешил', () => {
    expect(stageMoves({ stage: 'growing', allowed_stages: ['germinating', 'ready', 'completed'] })).toEqual({
      next: 'ready',
      prev: 'germinating',
    })
    expect(stageMoves({ stage: 'growing', allowed_stages: ['completed'] })).toEqual({ next: undefined, prev: undefined })
  })
  it('после сбора по стадиям не ходим', () => {
    expect(stageMoves({ stage: 'harvested', allowed_stages: ['completed'] })).toEqual({ next: undefined, prev: undefined })
  })
})
