export type EvidenceState = 'OBSERVED' | 'DERIVED' | 'INFERRED' | 'HYPOTHESIS';
export type EvidenceQuality = 'STRONG' | 'MODERATE' | 'LIMITED' | 'UNSUPPORTED';
export type Direction = 'UP' | 'DOWN' | 'FLAT' | 'UNKNOWN';

export interface EvidenceRef { claimId: string; sourceDocumentId: string; title: string; sourceTier: 1 | 2 | 3 | 4; url: string; publishedAt?: string; releasedAt?: string; retrievedAt: string; }
export interface GraphNode { id: string; label: string; kind: 'SOURCE' | 'DESTINATION'; }
export interface GraphRelationship { id: string; sourceId: string; targetId: string; label: string; value: number; unit: string; period: string; evidenceState: EvidenceState; evidenceQuality: EvidenceQuality; claimId: string; }
export interface EvidenceDetail { claimId: string; claimText: string; observationPeriod: string; method: string; methodVersion: string; calculationInputs: string[]; limitations: string[]; supporting: EvidenceRef[]; conflicting: EvidenceRef[]; revisions: string[]; }
export interface Insight { id: string; title: string; value: number | null; unit: string; comparison: string; direction: Direction; evidenceState: EvidenceState; evidenceQuality: EvidenceQuality; stale?: boolean; claimId: string; }
export interface FlowRow { id: string; label: string; geography: string; sector: string; purpose?: string; direction?: string; trend?: Direction; flowType: string; value: number; unit: string; change: number; evidenceState: EvidenceState; evidenceQuality: EvidenceQuality; claimId: string; conceptType?: string; frequency?: string; source?: string; dataset?: string; series?: string; asOf?: string; retrievedAt?: string; methodCode?: string; methodVersion?: string; }
export interface RadarData { asOf: string; generatedAt: string; warnings: string[]; insights: Insight[]; flows: FlowRow[]; evidence: EvidenceRef[]; series: Array<{ period: string; value: number; unit: string }>; nodes?: GraphNode[]; relationships?: GraphRelationship[]; dataMode?: 'fixture' | 'database'; isPartial?: boolean; sourceStatus?: string[]; provenanceAvailable?: boolean; methodCode?: string; methodVersion?: string; conceptType?: string; frequency?: string; }
