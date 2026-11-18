export interface AiHubProviderCapabilities {
  base_url?: string
  models?: string[]
  tier?: 'free' | 'freemium' | 'paid' | 'local' | string
  rate_limit_note?: string
  signup_url?: string
  preset?: boolean
  [key: string]: unknown
}

export interface AiHubProvider {
  id: number
  key: string
  display_name: string
  enabled: boolean
  capabilities_json: AiHubProviderCapabilities
}

export interface AiHubProviderCreateInput {
  key: string
  display_name: string
  enabled?: boolean
  capabilities_json: AiHubProviderCapabilities
}

export interface AiHubProviderUpdateInput {
  display_name?: string
  enabled?: boolean
  capabilities_json?: AiHubProviderCapabilities
}

export interface AiHubSeedPresetsResponse {
  seeded_count: number
  providers: AiHubProvider[]
}

export interface AiHubAccount {
  id: number
  workspace_id: number
  provider_id: number
  name: string
  state: string
  enabled: boolean
  credential_status: string
}

export interface AiHubAccountCreateInput {
  workspace_id: number
  provider_id: number
  name: string
  api_key?: string
  secret_ref?: string
  enabled?: boolean
}

export interface AiHubAccountUpdateInput {
  name?: string
  state?: string
  enabled?: boolean
  api_key?: string
  secret_ref?: string
}

export interface AiHubAccountHealthResponse {
  account_id: number
  provider_id: number
  provider_key: string
  state: string
  credential_status: string
  healthy: boolean
  latency_ms: number
  detail: string | null
  checked_at: string
}

export interface AiHubCombo {
  id: number
  workspace_id: number
  name: string
  description: string
  targets: string[]
  enabled: boolean
  created_at: string
  updated_at: string
}

export interface AiHubComboCreateInput {
  workspace_id: number
  name: string
  description?: string
  targets: string[]
  enabled?: boolean
}

export interface AiHubComboUpdateInput {
  name?: string
  description?: string
  targets?: string[]
  enabled?: boolean
}

export interface AiHubPlaygroundRequest {
  workspace_id: number
  model: string
  prompt: string
  system_prompt?: string
  token_saver?: 'off' | 'rtk' | 'caveman'
}

export interface AiHubPlaygroundResponse {
  reply: string
  requested_model: string
  resolved_model: string
  provider_key: string
  account_id: number
  latency_ms: number
  input_tokens: number
  output_tokens: number
}

export interface AiHubUsageEvent {
  id: number
  workspace_id: number
  provider_id: number | null
  account_id: number | null
  model: string
  source: string
  input_tokens: number | null
  output_tokens: number | null
  estimated_cost: number | null
  status: string
  request_id: string | null
}

export interface AiHubQuota {
  source: string
  status: string
  quota: number | null
  reset_at: string | null
}

export interface AiHubGatewayKeyCreateResponse {
  id: number
  name: string
  key: string
  scopes: string[]
}

export interface AiHubIdentity {
  issuer: string
  subject: string
  email: string | null
  display_name: string | null
  roles: string[]
  scopes: string[]
}

export interface PlatformQuotaReset {
  id: number
  platform_key: string
  platform_name: string
  reset_at: string | null
  timezone: string
  note: string
  source: 'MANUAL' | 'AUTOMATIC'
  updated_at: string
}

export interface UserQuotaWindow {
  limit_id?: string | null
  label: string
  scope?: string | null
  used_percent?: number | null
  remaining_percent?: number | null
  remaining_fraction?: number | null
  usage_known?: boolean
  window_duration_minutes?: number | null
  resets_at?: string | null
}

export interface UserQuotaRecord {
  id: number
  platform_key: string
  account_name: string
  user_email: string | null
  plan_tier: string
  quota_remaining: number | null
  quota_limit: number | null
  quota_unit: string
  reset_at: string | null
  status: 'ACTIVE' | 'COOLDOWN' | 'EXHAUSTED'
  note: string | null
  source: 'MANUAL' | 'PASSIVE_SYNC'
  updated_at: string | null
  quota_windows?: UserQuotaWindow[]
  telemetry_json?: {
    provider: string
    account_email: string | null
    collector_version: string
    observed_at: string
  } | null
  agent_paired?: boolean
  agent_last_seen_at?: string | null
}

export interface UserQuotaAgentToken {
  pairing_token: string
  quota_id: number
}

export type AiHubRoutingMode =
  | 'MANUAL'
  | 'STICKY'
  | 'HEALTH_AWARE'
  | 'POLICY_AWARE'
  | 'ROUND_ROBIN'
  | 'LEAST_USED'

export interface AiHubRoutingPolicy {
  id: number
  workspace_id: number
  provider_id: number
  mode: AiHubRoutingMode
  allow_fallback: boolean
}

export interface AiHubGatewayKeySummary {
  id: number
  workspace_id: number
  name: string
  scopes: string[]
  expires_at: string | null
  revoked_at: string | null
  created_at: string
  is_active: boolean
}

export interface AiHubActivityEvent {
  id: number
  workspace_id: number
  action: string
  resource_type: string
  resource_id: string | null
  request_id: string | null
  created_at: string
}

// ── Usage Analytics ──────────────────────────────────────────────────────────

export interface AiHubUsageAnalyticsRow {
  day: string            // ISO date string, e.g. "2026-11-18"
  provider_id: number | null
  model: string
  request_count: number
  total_input_tokens: number
  total_output_tokens: number
  total_cost: number
}

// ── Gateway key create extended ──────────────────────────────────────────────

export type AiHubProviderTier = 'free' | 'freemium' | 'paid' | 'local'
export type AiHubProviderProtocol = 'openai' | 'anthropic'

// Extended capabilities including the new protocol field added to preset providers.
export interface AiHubProviderCapabilitiesV2 extends AiHubProviderCapabilities {
  protocol?: AiHubProviderProtocol
  rpm_limit?: number
}
