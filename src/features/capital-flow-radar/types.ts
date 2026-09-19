export type EvidenceState = 'OBSERVED' | 'DERIVED' | 'INFERRED' | 'HYPOTHESIS';
export type EvidenceQuality = 'STRONG' | 'MODERATE' | 'LIMITED' | 'UNSUPPORTED';
export type Direction = 'UP' | 'DOWN' | 'FLAT' | 'UNKNOWN';

export interface EvidenceRef { claimId: string; sourceDocumentId: string; title: string; sourceTier: 1 | 2 | 3 | 4; url: string; publishedAt?: string; releasedAt?: string; retrievedAt: string; }
export interface Insight { id: string; title: string; value: number | null; unit: string; comparison: string; direction: Direction; evidenceState: EvidenceState; evidenceQuality: EvidenceQuality; stale?: boolean; claimId: string; }
export interface FlowRow { id: string; label: string; geography: string; sector: string; flowType: string; value: number; unit: string; change: number; evidenceState: EvidenceState; evidenceQuality: EvidenceQuality; claimId: string; }
export interface RadarData { asOf: string; generatedAt: string; warnings: string[]; insights: Insight[]; flows: FlowRow[]; evidence: EvidenceRef[]; series: Array<{ period: string; value: number; unit: string }>; }
