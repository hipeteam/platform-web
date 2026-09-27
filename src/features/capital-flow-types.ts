export type EvidenceState = 'OBSERVED' | 'DERIVED' | 'INFERRED' | 'HYPOTHESIS'
export type EvidenceQuality = 'STRONG' | 'MODERATE' | 'LIMITED' | 'UNSUPPORTED'

export interface EvidenceRef {
  claim_id: string
  source_document_id: string
  title: string
  source_tier: 1 | 2 | 3 | 4
  url: string
  retrieved_at: string
}

export interface Insight {
  id: string
  title: string
  value: number | null
  unit: string
  evidence_state: EvidenceState
  evidence_quality: EvidenceQuality
  claim_id: string
}

export interface FlowRow {
  id: string
  label: string
  geography: string
  sector: string
  purpose: string | null
  direction: string | null
  trend: string | null
  flow_type: string
  value: number
  unit: string
  change: number
  evidence_state: EvidenceState
  evidence_quality: EvidenceQuality
  claim_id: string
  concept_type: string | null
  frequency: string | null
  source: string | null
  dataset: string | null
  series: string | null
  as_of: string | null
  retrieved_at: string | null
  method_code: string | null
  method_version: string | null
}

export interface SeriesPoint {
  period_start: string
  period_end: string
  release_date: string
  value: number | null
  unit: string
  revision: number
  status: 'CURRENT' | 'REVISED' | 'MISSING'
}

export interface GraphNode {
  id: string
  label: string
  kind: 'SOURCE' | 'DESTINATION'
}

export interface GraphRelationship {
  id: string
  source_id: string
  target_id: string
  label: string
  value: number
  unit: string
  period: string
  evidence_state: EvidenceState
  evidence_quality: EvidenceQuality
  claim_id: string
}

export interface RadarResponse {
  as_of: string
  generated_at: string
  request_id: string
  warnings: string[]
  insights: Insight[]
  flows: FlowRow[]
  evidence: EvidenceRef[]
  sources: EvidenceRef[]
  series: SeriesPoint[]
  nodes: GraphNode[]
  relationships: GraphRelationship[]
  data_mode: 'fixture' | 'database'
  is_partial: boolean
  source_status: string[]
  provenance_available: boolean
  method_code: string | null
  method_version: string | null
  concept_type: string | null
  frequency: string | null
}

export interface EvidenceDetail {
  claim_id: string
  claim_text: string
  observation_period: string
  method: string
  method_version: string
  calculation_inputs: string[]
  limitations: string[]
  supporting: EvidenceRef[]
  conflicting: EvidenceRef[]
  revisions: string[]
}

export interface ResearchClaim {
  id: string
  text: string
  citation_ids: string[]
  evidence_state: EvidenceState | null
}

export type ResearchStatus =
  | 'QUEUED'
  | 'RUNNING'
  | 'COMPLETED'
  | 'FAILED'
  | 'CANCELLED'
  | 'CONFIGURATION_REQUIRED'

export interface ResearchRequest {
  question: string
}

export interface ResearchResponse {
  question: string
  status: ResearchStatus
  claims: ResearchClaim[]
  citations: EvidenceRef[]
  contradictions: string[]
  hypotheses: string[]
  request_id: string
}

export interface ResearchRunStatus {
  run_id: string
  question: string
  status: ResearchStatus | Lowercase<ResearchStatus>
  provider: string | null
  model: string | null
  prompt_version: string | null
  started_at: string
  completed_at: string | null
  error_category: string | null
}

export interface FlowFilters {
  geography?: string
  flowType?: string
  source?: string
  dataset?: string
  series?: string
  frequency?: string
  startPeriod?: string
  endPeriod?: string
  limit?: number
  offset?: number
}
