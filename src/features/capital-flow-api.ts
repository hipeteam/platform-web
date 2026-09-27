import { api } from '@/services/api'
import type {
  EvidenceDetail,
  FlowFilters,
  RadarResponse,
  ResearchRequest,
  ResearchResponse,
  ResearchRunStatus,
} from './capital-flow-types'

export async function getCapitalFlowOverview(): Promise<RadarResponse> {
  const { data } = await api.get<RadarResponse>('/capital-flow/overview')
  return data
}

export async function getCapitalFlows(filters: FlowFilters = {}): Promise<RadarResponse> {
  const { data } = await api.get<RadarResponse>('/capital-flow/flows', { params: filters })
  return data
}

export async function getCapitalFlowTheme(slug: string): Promise<RadarResponse> {
  const { data } = await api.get<RadarResponse>(`/capital-flow/themes/${encodeURIComponent(slug)}`)
  return data
}

export async function getVietnamCapitalFlow(): Promise<RadarResponse> {
  const { data } = await api.get<RadarResponse>('/capital-flow/countries/VN')
  return data
}

export async function getCapitalFlowGraph(limit = 100): Promise<RadarResponse> {
  const { data } = await api.get<RadarResponse>('/capital-flow/graph', { params: { limit } })
  return data
}

export async function getCapitalFlowEvidence(claimId: string): Promise<EvidenceDetail> {
  const { data } = await api.get<EvidenceDetail>(`/capital-flow/evidence/${encodeURIComponent(claimId)}`)
  return data
}

export async function submitCapitalFlowResearch(payload: ResearchRequest): Promise<ResearchResponse> {
  const { data } = await api.post<ResearchResponse>('/capital-flow/research', payload, { timeout: 30_000 })
  return data
}

export async function getCapitalFlowResearchStatus(runId: string): Promise<ResearchRunStatus> {
  const { data } = await api.get<ResearchRunStatus>(`/capital-flow/research/${encodeURIComponent(runId)}`)
  return data
}

export async function cancelCapitalFlowResearch(runId: string): Promise<ResearchRunStatus> {
  const { data } = await api.post<ResearchRunStatus>(
    `/capital-flow/research/${encodeURIComponent(runId)}/cancel`,
  )
  return data
}
