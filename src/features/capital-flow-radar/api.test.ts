import { describe, expect, it } from 'vitest';
import { capitalFlowAdapter, normalizeRadarData } from './api';

describe('capital flow adapter', () => {
  it('returns a provenance-labelled overview', async () => {
    const data = await capitalFlowAdapter.getOverview();
    expect(data.asOf).toBe('2026-08-31');
    expect(data.warnings[0]).toContain('Fixture dataset');
    expect(data.insights.every(item => item.claimId)).toBe(true);
  });

  it('applies shared geography and flow filters', async () => {
    const data = await capitalFlowAdapter.getFlows({ geography: 'Vietnam', flowType: 'FDI' });
    expect(data.flows).toHaveLength(1);
    expect(data.flows[0].geography).toBe('Vietnam');
    expect(data.flows[0].flowType).toBe('FDI');
  });

  it('normalizes the backend snake_case contract at the boundary', () => {
    const data = normalizeRadarData({
      as_of: '2026-08-31', generated_at: '2026-09-01T08:00:00Z', request_id: 'req-1',
      warnings: ['fixture'],
      insights: [{ id: 'i1', title: 'Flow', value: 1, unit: 'USD bn', evidence_state: 'OBSERVED', evidence_quality: 'STRONG', claim_id: 'c1' }],
      flows: [{ id: 'f1', label: 'Trade', geography: 'Vietnam', sector: 'Manufacturing', flow_type: 'Trade', value: 1, unit: 'USD bn', change: 1, evidence_state: 'OBSERVED', evidence_quality: 'STRONG', claim_id: 'c1' }],
      evidence: [],
    });
    expect(data.asOf).toBe('2026-08-31');
    expect(data.flows[0].flowType).toBe('Trade');
    expect(data.insights[0].evidenceState).toBe('OBSERVED');
  });

  it('reproduces required non-success states through the fixture adapter', async () => {
    const empty = await capitalFlowAdapter.getOverview({ state: 'empty' });
    const partial = await capitalFlowAdapter.getOverview({ state: 'partial' });
    expect(empty.flows).toHaveLength(0);
    expect(partial.flows).toHaveLength(1);
    await expect(capitalFlowAdapter.getOverview({ state: 'unauthorized' })).rejects.toThrow('Unauthorized');
    await expect(capitalFlowAdapter.getOverview({ state: 'timeout' })).rejects.toThrow('Request timed out');
  });
});
