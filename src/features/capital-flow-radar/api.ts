import axios from 'axios';
import { useQuery } from '@tanstack/react-query';
import { radarData } from './fixtures';
import type { RadarData } from './types';

export interface CapitalFlowAdapter {
  getOverview(options?: { state?: FixtureState }): Promise<RadarData>;
  getFlows(params?: { geography?: string; flowType?: string }): Promise<RadarData>;
}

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
  insights?: Array<{ id: string; title: string; value: number | null; unit: string; evidence_state: RadarData['insights'][number]['evidenceState']; evidence_quality: RadarData['insights'][number]['evidenceQuality']; claim_id: string }>;
  flows?: Array<{ id: string; label: string; geography: string; sector: string; flow_type: string; value: number; unit: string; change: number; evidence_state: RadarData['flows'][number]['evidenceState']; evidence_quality: RadarData['flows'][number]['evidenceQuality']; claim_id: string }>;
  evidence?: Array<{ claim_id: string; source_document_id: string; title: string; source_tier: 1 | 2 | 3 | 4; url: string; retrieved_at: string }>;
  sources?: Array<{ claim_id: string; source_document_id: string; title: string; source_tier: 1 | 2 | 3 | 4; url: string; retrieved_at: string }>;
  series?: Array<{ period_start: string; period_end: string; release_date: string; value: number | null; unit: string; revision: number; status: 'CURRENT' | 'REVISED' | 'MISSING' }>;
};

export function normalizeRadarData(payload: BackendRadarResponse): RadarData {
  if (!payload || typeof payload.as_of !== 'string' || typeof payload.generated_at !== 'string' || typeof payload.request_id !== 'string') {
    throw new Error('Invalid Capital Flow response');
  }
  return {
    asOf: payload.as_of,
    generatedAt: payload.generated_at,
    warnings: payload.warnings ?? [],
    insights: (payload.insights ?? []).map(item => ({ id: item.id, title: item.title, value: item.value, unit: item.unit, comparison: 'Backend response', direction: 'UNKNOWN', evidenceState: item.evidence_state, evidenceQuality: item.evidence_quality, claimId: item.claim_id })),
    flows: (payload.flows ?? []).map(row => ({ id: row.id, label: row.label, geography: row.geography, sector: row.sector, flowType: row.flow_type, value: row.value, unit: row.unit, change: row.change, evidenceState: row.evidence_state, evidenceQuality: row.evidence_quality, claimId: row.claim_id })),
    evidence: (payload.evidence ?? []).map(item => ({ claimId: item.claim_id, sourceDocumentId: item.source_document_id, title: item.title, sourceTier: item.source_tier, url: item.url, retrievedAt: item.retrieved_at })),
    series: (payload.series ?? []).map(point => ({ period: point.period_start, value: point.value ?? 0, unit: point.unit })),
  };
}

const fixtureAdapter: CapitalFlowAdapter = {
  async getOverview(options) { return applyFixtureState(radarData, options?.state); },
  async getFlows(params) {
    return { ...radarData, flows: radarData.flows.filter(row => (!params?.geography || row.geography === params.geography) && (!params?.flowType || row.flowType === params.flowType)) };
  },
};

const liveAdapter: CapitalFlowAdapter = {
  async getOverview() { const { data } = await client.get<BackendRadarResponse>('/capital-flow/overview'); return normalizeRadarData(data); },
  async getFlows(params) { const { data } = await client.get<BackendRadarResponse>('/capital-flow/flows', { params }); return normalizeRadarData(data); },
};

export const capitalFlowAdapter: CapitalFlowAdapter = import.meta.env.VITE_CAPITAL_FLOW_SOURCE === 'live' ? liveAdapter : fixtureAdapter;

export function useRadarOverview(state?: FixtureState) {
  return useQuery({ queryKey: ['capital-flow', 'overview', state], queryFn: () => capitalFlowAdapter.getOverview({ state }), staleTime: 60_000, retry: 1 });
}

export function useRadarFlows(params?: { geography?: string; flowType?: string }) {
  return useQuery({ queryKey: ['capital-flow', 'flows', params], queryFn: () => capitalFlowAdapter.getFlows(params), staleTime: 60_000, retry: 1 });
}
