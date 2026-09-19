import axios from 'axios';
import { useQuery } from '@tanstack/react-query';
import { radarData } from './fixtures';
import type { EvidenceDetail, RadarData } from './types';

export interface CapitalFlowAdapter {
  getOverview(options?: { state?: FixtureState }): Promise<RadarData>;
  getFlows(params?: { geography?: string; flowType?: string }): Promise<RadarData>;
  getVietnam(): Promise<RadarData>;
  getTheme(slug: string): Promise<RadarData>;
  getGraph(): Promise<RadarData>;
  getEvidence(claimId: string): Promise<EvidenceDetail>;
  research(question: string): Promise<ResearchResult>;
  cancelResearch(runId: string): Promise<{ runId: string; status: string }>;
}

export interface ResearchResult { question: string; status: string; request_id?: string; claims: Array<{ id: string; text: string; citation_ids: string[] }>; citations: RadarData['evidence']; hypotheses: string[]; }

export type FixtureState = 'success' | 'empty' | 'filtered-empty' | 'partial' | 'stale' | 'error' | 'unauthorized' | 'timeout';

function applyFixtureState(data: RadarData, state: FixtureState = 'success'): Promise<RadarData> {
  if (state === 'error' || state === 'unauthorized') return Promise.reject(new Error(state === 'unauthorized' ? 'Unauthorized' : 'Fixture request failed'));
  if (state === 'timeout') return new Promise((_, reject) => globalThis.setTimeout(() => reject(new Error('Request timed out')), 250));
  if (state === 'empty' || state === 'filtered-empty') return Promise.resolve({ ...data, insights: [], flows: [], series: [], warnings: [...data.warnings, 'No observations match this view.'] });
  if (state === 'partial') return Promise.resolve({ ...data, flows: data.flows.slice(0, 1), warnings: [...data.warnings, 'PARTIAL_DATASET: one or more source series are unavailable.'] });
  if (state === 'stale') return Promise.resolve({ ...data, warnings: [...data.warnings, 'STALE_DATASET: latest retrieval is outside the freshness window.'] });
  return Promise.resolve(data);
}

const client = axios.create({ baseURL: import.meta.env.VITE_API_URL || '/api', timeout: 10_000 });

type BackendRadarResponse = {
  as_of: string;
  generated_at: string;
  request_id: string;
  warnings?: string[];
  data_mode?: 'fixture' | 'database'; is_partial?: boolean; source_status?: string[]; provenance_available?: boolean; method_code?: string; method_version?: string; concept_type?: string; frequency?: string;
  insights?: Array<{ id: string; title: string; value: number | null; unit: string; evidence_state: RadarData['insights'][number]['evidenceState']; evidence_quality: RadarData['insights'][number]['evidenceQuality']; claim_id: string }>;
  flows?: Array<{ id: string; label: string; geography: string; sector: string; purpose?: string; direction?: string; trend?: RadarData['flows'][number]['trend']; flow_type: string; value: number; unit: string; change: number; evidence_state: RadarData['flows'][number]['evidenceState']; evidence_quality: RadarData['flows'][number]['evidenceQuality']; claim_id: string; concept_type?: string; frequency?: string; source?: string; dataset?: string; series?: string; as_of?: string; retrieved_at?: string; method_code?: string; method_version?: string }>;
  evidence?: Array<{ claim_id: string; source_document_id: string; title: string; source_tier: 1 | 2 | 3 | 4; url: string; retrieved_at: string }>;
  sources?: Array<{ claim_id: string; source_document_id: string; title: string; source_tier: 1 | 2 | 3 | 4; url: string; retrieved_at: string }>;
  series?: Array<{ period_start: string; period_end: string; release_date: string; value: number | null; unit: string; revision: number; status: 'CURRENT' | 'REVISED' | 'MISSING' }>;
  nodes?: Array<{ id: string; label: string; kind: 'SOURCE' | 'DESTINATION' }>;
  relationships?: Array<{ id: string; source_id: string; target_id: string; label: string; value: number; unit: string; period: string; evidence_state: RadarData['flows'][number]['evidenceState']; evidence_quality: RadarData['flows'][number]['evidenceQuality']; claim_id: string }>;
};

export function normalizeRadarData(payload: BackendRadarResponse): RadarData {
  if (!payload || typeof payload.as_of !== 'string' || typeof payload.generated_at !== 'string' || typeof payload.request_id !== 'string') {
    throw new Error('Invalid Capital Flow response');
  }
  return {
    asOf: payload.as_of,
    generatedAt: payload.generated_at,
    warnings: payload.warnings ?? [],
    dataMode: payload.data_mode, isPartial: payload.is_partial, sourceStatus: payload.source_status, provenanceAvailable: payload.provenance_available, methodCode: payload.method_code, methodVersion: payload.method_version, conceptType: payload.concept_type, frequency: payload.frequency,
    insights: (payload.insights ?? []).map(item => ({ id: item.id, title: item.title, value: item.value, unit: item.unit, comparison: 'Backend response', direction: 'UNKNOWN', evidenceState: item.evidence_state, evidenceQuality: item.evidence_quality, claimId: item.claim_id })),
    flows: (payload.flows ?? []).map(row => ({ id: row.id, label: row.label, geography: row.geography, sector: row.sector, purpose: row.purpose ?? row.sector, direction: row.direction, trend: row.trend, flowType: row.flow_type, value: row.value, unit: row.unit, change: row.change, evidenceState: row.evidence_state, evidenceQuality: row.evidence_quality, claimId: row.claim_id, conceptType: row.concept_type, frequency: row.frequency, source: row.source, dataset: row.dataset, series: row.series, asOf: row.as_of, retrievedAt: row.retrieved_at, methodCode: row.method_code, methodVersion: row.method_version })),
    evidence: (payload.evidence ?? []).map(item => ({ claimId: item.claim_id, sourceDocumentId: item.source_document_id, title: item.title, sourceTier: item.source_tier, url: item.url, retrievedAt: item.retrieved_at })),
    series: (payload.series ?? []).map(point => ({ period: point.period_start, value: point.value ?? 0, unit: point.unit })),
    nodes: payload.nodes,
    relationships: payload.relationships?.map(item => ({ id: item.id, sourceId: item.source_id, targetId: item.target_id, label: item.label, value: item.value, unit: item.unit, period: item.period, evidenceState: item.evidence_state, evidenceQuality: item.evidence_quality, claimId: item.claim_id })),
  };
}

const fixtureAdapter: CapitalFlowAdapter = {
  async getOverview(options) { return applyFixtureState(radarData, options?.state); },
  async getFlows(params) {
    return { ...radarData, flows: radarData.flows.filter(row => (!params?.geography || row.geography === params.geography) && (!params?.flowType || row.flowType === params.flowType)) };
  },
  async getVietnam() { return { ...radarData, flows: radarData.flows.filter(row => row.geography === 'Vietnam') }; },
  async getTheme(slug) { return { ...radarData, flows: radarData.flows.filter(row => slug === 'semiconductors' ? row.label === 'Semiconductors' : row.label === 'Renewable energy') }; },
  async getGraph() { return radarData; },
  async getEvidence(claimId) { const ref = radarData.evidence.filter(item => item.claimId === claimId); if (!ref.length) throw new Error('Evidence not found'); return { claimId, claimText: 'Fixture evidence claim.', observationPeriod: 'Apr–Aug 2026', method: 'Deterministic source aggregation', methodVersion: 'fixture-v1', calculationInputs: ['Published flow observations'], limitations: ['Non-production fixture; no causal inference'], supporting: ref, conflicting: [], revisions: ['Revision 1: current observation'] }; },
  async research(question) { return { question, status: 'COMPLETED', request_id: 'fixture-research', claims: [{ id: 'claim-vietnam-flow', text: 'Vietnam tracked flows are represented by fixture observations.', citation_ids: ['claim-vietnam-flow'] }], citations: radarData.evidence, hypotheses: ['Causal interpretation is unsupported by the fixture dataset.'] }; },
  async cancelResearch() { return { runId: 'fixture-research', status: 'CANCELLED' }; },
};

const apiAdapter: CapitalFlowAdapter = {
  async getOverview() { const { data } = await client.get<BackendRadarResponse>('/capital-flow/overview'); return normalizeRadarData(data); },
  async getFlows(params) { const { data } = await client.get<BackendRadarResponse>('/capital-flow/flows', { params }); return normalizeRadarData(data); },
  async getVietnam() { const { data } = await client.get<BackendRadarResponse>('/capital-flow/countries/VN'); return normalizeRadarData(data); },
  async getTheme(slug) { const { data } = await client.get<BackendRadarResponse>(`/capital-flow/themes/${slug}`); return normalizeRadarData(data); },
  async getGraph() { const { data } = await client.get<BackendRadarResponse>('/capital-flow/graph'); return normalizeRadarData(data); },
  async getEvidence(claimId) { const { data } = await client.get<{ claim_id: string; claim_text: string; observation_period: string; method: string; method_version: string; calculation_inputs: string[]; limitations: string[]; supporting: BackendRadarResponse['evidence']; conflicting: BackendRadarResponse['evidence']; revisions: string[] }>(`/capital-flow/evidence/${claimId}`); const ref = (item: NonNullable<BackendRadarResponse['evidence']>[number]) => ({ claimId: item.claim_id, sourceDocumentId: item.source_document_id, title: item.title, sourceTier: item.source_tier, url: item.url, retrievedAt: item.retrieved_at }); return { claimId: data.claim_id, claimText: data.claim_text, observationPeriod: data.observation_period, method: data.method, methodVersion: data.method_version, calculationInputs: data.calculation_inputs, limitations: data.limitations, supporting: (data.supporting ?? []).map(ref), conflicting: (data.conflicting ?? []).map(ref), revisions: data.revisions }; },
  async research(question) { const { data } = await client.post<Omit<ResearchResult, 'citations'> & { citations: NonNullable<BackendRadarResponse['evidence']> }>('/capital-flow/research', { question }); return { ...data, citations: (data.citations ?? []).map(item => ({ claimId: item.claim_id, sourceDocumentId: item.source_document_id, title: item.title, sourceTier: item.source_tier, url: item.url, retrievedAt: item.retrieved_at })) }; },
  async cancelResearch(runId) { const { data } = await client.post<{ run_id: string; status: string }>(`/capital-flow/research/${runId}/cancel`); return { runId: data.run_id, status: data.status }; },
};

const configuredSource = (import.meta.env.VITE_CAPITAL_FLOW_SOURCE ?? 'fixture').toLowerCase();
export const CAPITAL_FLOW_SOURCE = configuredSource === 'live' ? 'api' : configuredSource;
const invalidAdapter: CapitalFlowAdapter = { getOverview: async () => { throw new Error(`Unsupported VITE_CAPITAL_FLOW_SOURCE: ${configuredSource}`); }, getFlows: async () => { throw new Error(`Unsupported VITE_CAPITAL_FLOW_SOURCE: ${configuredSource}`); }, getVietnam: async () => { throw new Error('Unsupported source mode'); }, getTheme: async () => { throw new Error('Unsupported source mode'); }, getGraph: async () => { throw new Error('Unsupported source mode'); }, getEvidence: async () => { throw new Error('Unsupported source mode'); }, research: async () => { throw new Error('Unsupported source mode'); }, cancelResearch: async () => { throw new Error('Unsupported source mode'); } };
export const capitalFlowAdapter: CapitalFlowAdapter = CAPITAL_FLOW_SOURCE === 'api' ? apiAdapter : CAPITAL_FLOW_SOURCE === 'fixture' ? fixtureAdapter : invalidAdapter;

export function useRadarOverview(state?: FixtureState) {
  return useQuery({ queryKey: ['capital-flow', 'overview', state], queryFn: () => capitalFlowAdapter.getOverview({ state }), staleTime: 60_000, retry: 1 });
}

export function useRadarFlows(params?: { geography?: string; flowType?: string }) {
  return useQuery({ queryKey: ['capital-flow', 'flows', params], queryFn: () => capitalFlowAdapter.getFlows(params), staleTime: 60_000, retry: 1 });
}

export function useRadarVietnam() { return useQuery({ queryKey: ['capital-flow', 'vietnam'], queryFn: () => capitalFlowAdapter.getVietnam(), staleTime: 60_000, retry: 1 }); }
export function useRadarTheme(slug: string) { return useQuery({ queryKey: ['capital-flow', 'theme', slug], queryFn: () => capitalFlowAdapter.getTheme(slug), staleTime: 60_000, retry: 1, enabled: Boolean(slug) }); }
export function useRadarGraph() { return useQuery({ queryKey: ['capital-flow', 'graph'], queryFn: () => capitalFlowAdapter.getGraph(), staleTime: 60_000, retry: 1 }); }
export function useRadarEvidence(claimId: string) { return useQuery({ queryKey: ['capital-flow', 'evidence', claimId], queryFn: () => capitalFlowAdapter.getEvidence(claimId), staleTime: 60_000, retry: 1, enabled: Boolean(claimId) }); }
