export interface AiHubProvider {
  id: number
  key: string
  display_name: string
  enabled: boolean
  capabilities_json: Record<string, unknown>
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
