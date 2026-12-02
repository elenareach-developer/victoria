import axios, { AxiosError } from 'axios'
import type {
  ApiError,
  Batch,
  BatchCreate,
  BatchUpdate,
  Dashboard,
  StageChangeRequest,
  TimelineItem,
  ClimateStatusRead,
  CurrentClimate,
  JournalCreate,
  JournalEntry,
  JournalPage,
  Plant,
} from '../types'

export const http = axios.create({ baseURL: '/api/v1' })

/** Достаёт человекочитаемое сообщение из единого формата ошибок backend. */
export function errorMessage(err: unknown): string {
  if (err instanceof AxiosError) {
    const body = err.response?.data as ApiError | undefined
    if (body?.error) {
      const fields = (body.error.details as { errors?: { field: string; message: string }[] })
        ?.errors
      return fields?.length
        ? `${body.error.message}: ${fields.map((f) => `${f.field} — ${f.message}`).join('; ')}`
        : body.error.message
    }
    return err.message
  }
  return err instanceof Error ? err.message : String(err)
}

export const api = {
  dashboard: () => http.get<Dashboard>('/dashboard').then((r) => r.data),

  plants: () => http.get<Plant[]>('/plants').then((r) => r.data),
  plant: (id: number) => http.get<Plant>(`/plants/${id}`).then((r) => r.data),

  batches: (params?: { active?: boolean; plant_id?: number }) =>
    http.get<Batch[]>('/batches', { params }).then((r) => r.data),
  batch: (id: number) => http.get<Batch>(`/batches/${id}`).then((r) => r.data),
  createBatch: (body: BatchCreate) => http.post<Batch>('/batches', body).then((r) => r.data),
  updateBatch: (id: number, body: BatchUpdate) =>
    http.put<Batch>(`/batches/${id}`, body).then((r) => r.data),
  changeStage: (id: number, body: StageChangeRequest) =>
    http.patch<Batch>(`/batches/${id}/status`, body).then((r) => r.data),
  batchTimeline: (id: number) =>
    http.get<TimelineItem[]>(`/batches/${id}/timeline`).then((r) => r.data),

  climateCurrent: () => http.get<CurrentClimate>('/climate/current').then((r) => r.data),
  climateStatus: () => http.get<ClimateStatusRead>('/climate/status').then((r) => r.data),

  journal: (params?: { batch_id?: number; limit?: number; offset?: number }) =>
    http.get<JournalPage>('/journal', { params }).then((r) => r.data),
  createJournalEntry: (body: JournalCreate) =>
    http.post<JournalEntry>('/journal', body).then((r) => r.data),
}
