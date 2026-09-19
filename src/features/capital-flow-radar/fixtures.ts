import type { RadarData } from './types';

export const radarData: RadarData = {
  asOf: '2026-08-31', generatedAt: '2026-09-01T08:00:00Z', warnings: ['Fixture dataset: API Capital Flow endpoints are not connected.'],
  insights: [
    { id: 'global', title: 'Tracked global flows', value: 128.4, unit: 'USD bn', comparison: '+8.2% vs prior period', direction: 'UP', evidenceState: 'DERIVED', evidenceQuality: 'MODERATE', claimId: 'claim-global-flow' },
    { id: 'vietnam', title: 'Vietnam tracked flows', value: 14.8, unit: 'USD bn', comparison: '+4.1% vs prior period', direction: 'UP', evidenceState: 'OBSERVED', evidenceQuality: 'STRONG', claimId: 'claim-vietnam-flow' },
    { id: 'fdI', title: 'Vietnam FDI commitments', value: 6.7, unit: 'USD bn', comparison: 'Release: Aug 2026', direction: 'FLAT', evidenceState: 'OBSERVED', evidenceQuality: 'STRONG', claimId: 'claim-vietnam-fdi', stale: true },
    { id: 'signal', title: 'Technology signal', value: null, unit: 'signal index', comparison: 'Insufficient comparable observations', direction: 'UNKNOWN', evidenceState: 'HYPOTHESIS', evidenceQuality: 'LIMITED', claimId: 'claim-tech-signal' },
  ],
  flows: [
    { id: 'f1', label: 'Semiconductors', geography: 'Global', sector: 'Technology', purpose: 'Semiconductor manufacturing capacity', direction: 'INFLOW', trend: 'UP', flowType: 'FDI', value: 42.1, unit: 'USD bn', change: 12.4, evidenceState: 'DERIVED', evidenceQuality: 'MODERATE', claimId: 'claim-global-flow' },
    { id: 'f2', label: 'Renewable energy', geography: 'Vietnam', sector: 'Energy', purpose: 'Renewable energy investment', direction: 'INFLOW', trend: 'UP', flowType: 'FDI', value: 8.6, unit: 'USD bn', change: 7.2, evidenceState: 'OBSERVED', evidenceQuality: 'STRONG', claimId: 'claim-vietnam-fdi' },
    { id: 'f3', label: 'Electronics exports', geography: 'Vietnam', sector: 'Manufacturing', purpose: 'Electronics export activity', flowType: 'Trade', value: 31.4, unit: 'USD bn', change: -2.1, evidenceState: 'OBSERVED', evidenceQuality: 'STRONG', claimId: 'claim-vietnam-flow' },
    { id: 'f4', label: 'Cloud infrastructure', geography: 'Global', sector: 'Technology', purpose: 'Cloud infrastructure capacity', flowType: 'Capex', value: 18.2, unit: 'USD bn', change: 15.8, evidenceState: 'INFERRED', evidenceQuality: 'LIMITED', claimId: 'claim-tech-signal' },
  ],
  series: [{ period: '2026-04', value: 104, unit: 'USD bn' }, { period: '2026-05', value: 111, unit: 'USD bn' }, { period: '2026-06', value: 116, unit: 'USD bn' }, { period: '2026-07', value: 119, unit: 'USD bn' }, { period: '2026-08', value: 128, unit: 'USD bn' }],
  nodes: [{ id: 'global-capital', label: 'Global capital', kind: 'SOURCE' }, { id: 'vietnam', label: 'Vietnam', kind: 'DESTINATION' }],
  relationships: [{ id: 'r1', sourceId: 'global-capital', targetId: 'vietnam', label: 'Tracked flow', value: 8.6, unit: 'USD bn', period: 'Apr–Aug 2026', evidenceState: 'OBSERVED', evidenceQuality: 'STRONG', claimId: 'claim-vietnam-flow' }],
  evidence: [
    { claimId: 'claim-global-flow', sourceDocumentId: 'fixture-source-1', title: 'Capital Flow Radar methodology sample', sourceTier: 2, url: 'https://example.com/evidence/fixture-source-1', publishedAt: '2026-08-31', retrievedAt: '2026-09-01T08:00:00Z' },
    { claimId: 'claim-vietnam-flow', sourceDocumentId: 'fixture-source-2', title: 'Vietnam trade observation sample', sourceTier: 1, url: 'https://example.com/evidence/fixture-source-2', publishedAt: '2026-08-30', retrievedAt: '2026-09-01T08:00:00Z' },
    { claimId: 'claim-vietnam-fdi', sourceDocumentId: 'fixture-source-3', title: 'Vietnam investment release sample', sourceTier: 1, url: 'https://example.com/evidence/fixture-source-3', releasedAt: '2026-08-28', retrievedAt: '2026-09-01T08:00:00Z' },
  ],
};
