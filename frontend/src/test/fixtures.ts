import type { Batch, Dashboard, Plant } from '../types'

export const radish: Plant = {
  id: 1,
  name: 'Редис',
  variety: 'Sango',
  code_prefix: 'RAD',
  description: 'Пикантная зелень',
  image_url: null,
  growing_days: 8,
  growing_days_min: 7,
  growing_days_max: 10,
  min_temp_c: 18,
  max_temp_c: 24,
  warn_margin_c: 1,
  critical_low_c: null,
  critical_high_c: null,
  light_requirements: '',
  care_instructions: '',
  expected_yield_per_tray_g: 180,
  seed_per_tray_g: 25,
}

export function makeBatch(overrides: Partial<Batch> = {}): Batch {
  return {
    id: 7,
    code: 'RAD-002',
    plant: { id: 1, name: 'Редис', variety: 'Sango', code_prefix: 'RAD' },
    sown_on: '2026-11-25',
    stage: 'growing',
    trays: 1,
    tray_size_cm: '20×30',
    seed_amount_g: 25,
    planned_harvest_on: '2026-12-03',
    notes: '',
    created_at: '2026-11-25T14:00:00Z',
    updated_at: '2026-11-28T13:00:00Z',
    age_days: 7,
    days_to_harvest: 1,
    progress: 0.875,
    expected_yield_g: 180,
    is_active: true,
    harvest_due: false,
    allowed_stages: ['germinating', 'ready', 'completed'],
    ...overrides,
  }
}

const thresholds = (min_c: number, max_c: number) => ({
  min_c,
  max_c,
  warn_margin_c: 1,
  critical_low_c: min_c - 3,
  critical_high_c: max_c + 3,
})

export const dashboard: Dashboard = {
  greenhouse_name: 'Зимний сад леди Элеоноры',
  owner_name: 'леди Элеонора',
  now: '2026-12-02T20:00:00Z',
  today: '2026-12-02',
  cards: {
    plants_count: 3,
    active_batches: 4,
    temperature_c: 20.6,
    climate_status: 'warning',
    expected_yield_g: 760,
    revenue_cents: null,
  },
  climate: {
    sensor_id: 'TEMP-001',
    timestamp: '2026-12-02T20:00:00Z',
    temperature_c: 20.6,
    overall: 'warning',
    deciding_plant_id: 3,
    by_plant: [
      { plant_id: 1, plant_name: 'Редис', status: 'normal', thresholds: thresholds(18, 24) },
      { plant_id: 3, plant_name: 'Подсолнечник', status: 'warning', thresholds: thresholds(20, 25) },
    ],
  },
  temperature_24h: [
    { sensor_id: 'TEMP-001', timestamp: '2026-12-02T19:30:00Z', temperature_c: 20.8 },
    { sensor_id: 'TEMP-001', timestamp: '2026-12-02T20:00:00Z', temperature_c: 20.6 },
  ],
  attention: [
    {
      kind: 'climate',
      severity: 'warning',
      title: 'Подсолнечник: 20,6 °C',
      message: 'В оранжерее холоднее, чем любит подсолнечник. Посадки: SUN-001.',
      plant_id: 3,
      batch_id: null,
    },
  ],
  upcoming_harvests: [
    {
      batch_id: 7,
      code: 'RAD-002',
      plant_name: 'Редис',
      stage: 'growing',
      planned_harvest_on: '2026-12-03',
      days_to_harvest: 1,
      expected_yield_g: 180,
      progress: 0.875,
    },
  ],
  recent_journal: [
    {
      id: 10,
      batch: { id: 1, code: 'RAD-001' },
      entry_type: 'observation',
      title: 'Первые всходы',
      text: 'Хозяйка довольна своими маленькими питомцами.',
      photo_url: null,
      temperature_c: 21.4,
      occurred_at: '2026-12-02T13:00:00Z',
      created_at: '2026-12-02T13:00:00Z',
    },
  ],
}
