import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '../services/api'
import type { BatchCreate, JournalCreate } from '../types'

export const keys = {
  plants: ['plants'] as const,
  batches: ['batches'] as const,
  batch: (id: number) => ['batches', id] as const,
  climate: ['climate'] as const,
  journal: (batchId?: number) => ['journal', batchId ?? 'all'] as const,
}

export const usePlants = () => useQuery({ queryKey: keys.plants, queryFn: api.plants })

export const useBatches = () => useQuery({ queryKey: keys.batches, queryFn: () => api.batches() })

export const useBatch = (id: number) =>
  useQuery({ queryKey: keys.batch(id), queryFn: () => api.batch(id) })

/** Климат-статус обновляется каждые 30 секунд. */
export const useClimateStatus = () =>
  useQuery({ queryKey: keys.climate, queryFn: api.climateStatus, refetchInterval: 30_000 })

export const useJournal = (batchId?: number) =>
  useQuery({
    queryKey: keys.journal(batchId),
    queryFn: () => api.journal({ batch_id: batchId, limit: 50 }),
  })

export function useCreateBatch() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body: BatchCreate) => api.createBatch(body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: keys.batches })
      // Новая посадка может изменить общий климат-статус (самая строгая культура).
      qc.invalidateQueries({ queryKey: keys.climate })
    },
  })
}

export function useCreateJournalEntry() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body: JournalCreate) => api.createJournalEntry(body),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['journal'] }),
  })
}
