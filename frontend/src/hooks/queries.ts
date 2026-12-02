import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '../services/api'
import type { BatchCreate, BatchUpdate, JournalCreate, StageChangeRequest } from '../types'

export const keys = {
  dashboard: ['dashboard'] as const,
  plants: ['plants'] as const,
  plant: (id: number) => ['plants', id] as const,
  batches: ['batches'] as const,
  batchList: (params?: object) => ['batches', 'list', params ?? {}] as const,
  batch: (id: number) => ['batches', id] as const,
  timeline: (id: number) => ['batches', id, 'timeline'] as const,
  climate: ['climate'] as const,
  journal: (batchId?: number) => ['journal', batchId ?? 'all'] as const,
}

const LIVE = 30_000

export const useDashboard = () =>
  useQuery({ queryKey: keys.dashboard, queryFn: api.dashboard, refetchInterval: LIVE })

export const usePlants = () => useQuery({ queryKey: keys.plants, queryFn: api.plants })

export const usePlant = (id: number) =>
  useQuery({ queryKey: keys.plant(id), queryFn: () => api.plant(id) })

export const useBatches = (params?: { active?: boolean; plant_id?: number }) =>
  useQuery({ queryKey: keys.batchList(params), queryFn: () => api.batches(params) })

export const useBatch = (id: number) =>
  useQuery({ queryKey: keys.batch(id), queryFn: () => api.batch(id) })

export const useBatchTimeline = (id: number) =>
  useQuery({ queryKey: keys.timeline(id), queryFn: () => api.batchTimeline(id) })

/** Климат-статус обновляется каждые 30 секунд. */
export const useClimateStatus = () =>
  useQuery({ queryKey: keys.climate, queryFn: api.climateStatus, refetchInterval: LIVE })

export const useJournal = (batchId?: number) =>
  useQuery({
    queryKey: keys.journal(batchId),
    queryFn: () => api.journal({ batch_id: batchId, limit: 50 }),
  })

/** После любых изменений посадок пересчитываются список, главная и климат-статус. */
function useInvalidateGarden() {
  const qc = useQueryClient()
  return () => {
    qc.invalidateQueries({ queryKey: keys.batches })
    qc.invalidateQueries({ queryKey: keys.dashboard })
    // Новая или завершённая посадка меняет «самую строгую» культуру.
    qc.invalidateQueries({ queryKey: keys.climate })
  }
}

export function useCreateBatch() {
  const invalidate = useInvalidateGarden()
  return useMutation({ mutationFn: (body: BatchCreate) => api.createBatch(body), onSuccess: invalidate })
}

export function useUpdateBatch(id: number) {
  const invalidate = useInvalidateGarden()
  return useMutation({ mutationFn: (body: BatchUpdate) => api.updateBatch(id, body), onSuccess: invalidate })
}

export function useChangeStage(id: number) {
  const invalidate = useInvalidateGarden()
  return useMutation({
    mutationFn: (body: StageChangeRequest) => api.changeStage(id, body),
    onSuccess: invalidate,
  })
}

export function useCreateJournalEntry() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body: JournalCreate) => api.createJournalEntry(body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['journal'] })
      qc.invalidateQueries({ queryKey: keys.batches }) // история посадки
      qc.invalidateQueries({ queryKey: keys.dashboard })
    },
  })
}
