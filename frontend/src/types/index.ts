// Удобные псевдонимы для типов, сгенерированных из OpenAPI (npm run types).
import type { components } from './api'

type S = components['schemas']

export type Plant = S['PlantRead']
export type Batch = S['BatchRead']
export type BatchCreate = S['BatchCreate']
export type BatchStage = S['BatchStage']
export type ClimateStatus = S['ClimateStatus']
export type CurrentClimate = S['CurrentClimate']
export type ClimateStatusRead = S['ClimateStatusRead']
export type JournalEntry = S['JournalRead']
export type JournalCreate = S['JournalCreate']
export type EntryType = S['EntryType']
export type JournalPage = S['Page_JournalRead_']
export type ApiError = S['ErrorResponse']
