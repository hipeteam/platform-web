import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api as client, setAccessToken, type AuthSessionResponse } from '@/services/api'
import type { CloudPlayer } from '@/core/auth/authEvents'
import type {
  AiHubAccount,
  AiHubAccountCreateInput,
  AiHubAccountHealthResponse,
  AiHubAccountUpdateInput,
  AiHubActivityEvent,
  AiHubCombo,
  AiHubComboCreateInput,
  AiHubComboUpdateInput,
  AiHubGatewayKeyCreateResponse,
  AiHubGatewayKeySummary,
  AiHubIdentity,
  AiHubPlaygroundRequest,
  AiHubPlaygroundResponse,
  AiHubProvider,
  AiHubProviderCreateInput,
  AiHubProviderUpdateInput,
  AiHubQuota,
  AiHubRoutingMode,
  AiHubRoutingPolicy,
  AiHubSeedPresetsResponse,
  AiHubUsageAnalyticsRow,
  AiHubUsageEvent,
  PlatformQuotaReset,
  UserQuotaRecord,
  UserQuotaAgentToken,
} from './types'

export function setAiHubBearerToken(token: string | null): void {
  setAccessToken(token)
}

export interface AiHubLoginResponse {
  access_token: string
  token_type: 'bearer'
  expires_in: number
  workspace_id: number | null
  player?: AuthSessionResponse['player']
}

export function toAiHubIdentity(player: CloudPlayer): AiHubIdentity {
  const role = player.role ?? 'member'
  return {
    issuer: 'db://system-users',
    subject: player.id,
    email: player.email ?? null,
    display_name: player.display_name ?? null,
    roles: [role],
    scopes: role === 'admin' || role === 'owner' ? ['ai_hub:admin'] : [],
  }
}

export async function loginAiHubAdmin(username: string, password: string): Promise<AiHubLoginResponse> {
  const { data } = await client.post<AiHubLoginResponse>('/auth/login', { username, password })
  return data
}

function isAiHubIdentityPayload(payload: CloudPlayer | AiHubIdentity): payload is AiHubIdentity {
  return 'subject' in payload && 'roles' in payload && Array.isArray(payload.roles)
}

export async function getAiHubCurrentIdentity(): Promise<AiHubIdentity> {
  const { data } = await client.get<CloudPlayer | AiHubIdentity>('/auth/me')
  if (isAiHubIdentityPayload(data)) {
    return data
  }
  return toAiHubIdentity(data)
}

export async function logoutAiHub(): Promise<void> {
  await client.post('/auth/logout')
}

export interface AiHubRefreshResponse {
  access_token: string
  token?: string
  token_type: 'bearer'
  expires_in: number
  workspace_id?: number | null
  player?: CloudPlayer
}

export async function refreshAiHubSession(): Promise<AiHubRefreshResponse> {
  const { data } = await client.post<AiHubRefreshResponse>('/auth/refresh')
  return data
}

export async function getAiHubProviders(): Promise<AiHubProvider[]> {
  const { data } = await client.get<AiHubProvider[]>('/ai-hub/providers')
  return data
}

export async function createAiHubProvider(payload: AiHubProviderCreateInput): Promise<AiHubProvider> {
  const { data } = await client.post<AiHubProvider>('/ai-hub/providers', payload)
  return data
}

export async function updateAiHubProvider(providerId: number, payload: AiHubProviderUpdateInput): Promise<AiHubProvider> {
  const { data } = await client.put<AiHubProvider>(`/ai-hub/providers/${providerId}`, payload)
  return data
}

export async function deleteAiHubProvider(providerId: number): Promise<void> {
  await client.delete(`/ai-hub/providers/${providerId}`)
}

export async function seedAiHubPresetProviders(): Promise<AiHubSeedPresetsResponse> {
  const { data } = await client.post<AiHubSeedPresetsResponse>('/ai-hub/providers/seed-presets')
  return data
}

export async function getAiHubAccounts(workspaceId: number): Promise<AiHubAccount[]> {
  const { data } = await client.get<AiHubAccount[]>('/ai-hub/accounts', { params: { workspace_id: workspaceId } })
  return data
}

export async function createAiHubAccount(payload: AiHubAccountCreateInput): Promise<AiHubAccount> {
  const { data } = await client.post<AiHubAccount>('/ai-hub/accounts', payload)
  return data
}

export async function updateAiHubAccount(accountId: number, payload: AiHubAccountUpdateInput): Promise<AiHubAccount> {
  const { data } = await client.put<AiHubAccount>(`/ai-hub/accounts/${accountId}`, payload)
  return data
}

export async function deleteAiHubAccount(accountId: number): Promise<void> {
  await client.delete(`/ai-hub/accounts/${accountId}`)
}

export async function checkAiHubAccountHealth(accountId: number): Promise<AiHubAccountHealthResponse> {
  const { data } = await client.post<AiHubAccountHealthResponse>(`/ai-hub/accounts/${accountId}/health`)
  return data
}

export async function getAiHubUsage(workspaceId: number): Promise<AiHubUsageEvent[]> {
  const { data } = await client.get<AiHubUsageEvent[]>('/ai-hub/usage', { params: { workspace_id: workspaceId } })
  return data
}

export async function getAiHubQuota(workspaceId: number): Promise<AiHubQuota> {
  const { data } = await client.get<AiHubQuota>('/ai-hub/quota', { params: { workspace_id: workspaceId } })
  return data
}

export async function getPlatformQuotaResets(): Promise<PlatformQuotaReset[]> {
  const { data } = await client.get<PlatformQuotaReset[]>('/ai-hub/platform-quota-resets')
  return data
}

export async function savePlatformQuotaReset(item: Omit<PlatformQuotaReset, 'id' | 'updated_at' | 'source'>): Promise<PlatformQuotaReset> {
  const { data } = await client.put<PlatformQuotaReset>(`/ai-hub/platform-quota-resets/${item.platform_key}`, item)
  return data
}

export async function getUserQuotas(platformKey?: string): Promise<UserQuotaRecord[]> {
  const { data } = await client.get<UserQuotaRecord[]>('/ai-hub/user-quotas', {
    params: platformKey ? { platform_key: platformKey } : undefined,
  })
  return data
}

export async function createUserQuota(payload: Partial<UserQuotaRecord>): Promise<UserQuotaRecord> {
  const { data } = await client.post<UserQuotaRecord>('/ai-hub/user-quotas', payload)
  return data
}

export async function updateUserQuota(quotaId: number, payload: Partial<UserQuotaRecord>): Promise<UserQuotaRecord> {
  const { data } = await client.put<UserQuotaRecord>(`/ai-hub/user-quotas/${quotaId}`, payload)
  return data
}

export async function deleteUserQuota(quotaId: number): Promise<void> {
  await client.delete(`/ai-hub/user-quotas/${quotaId}`)
}

export async function rolloverUserQuotaResets(): Promise<{ ok: boolean; updated_count: number; evaluated_at: string }> {
  const { data } = await client.post<{ ok: boolean; updated_count: number; evaluated_at: string }>('/ai-hub/user-quotas/rollover-resets')
  return data
}

export async function createUserQuotaAgentToken(quotaId: number): Promise<UserQuotaAgentToken> {
  const { data } = await client.post<UserQuotaAgentToken>(`/ai-hub/user-quotas/${quotaId}/agent-token`)
  return data
}

export async function revokeUserQuotaAgentToken(quotaId: number): Promise<void> {
  await client.delete(`/ai-hub/user-quotas/${quotaId}/agent-token`)
}

export function getAiHubApiBaseUrl(): string {
  const baseUrl = String(client.defaults.baseURL ?? '/api')
  return baseUrl.startsWith('/') && typeof window !== 'undefined'
    ? new URL(baseUrl, window.location.origin).toString()
    : baseUrl
}

export async function createAiHubGatewayKey(workspaceId: number, name: string, scopes: string[]): Promise<AiHubGatewayKeyCreateResponse> {
  const { data } = await client.post<AiHubGatewayKeyCreateResponse>('/ai-hub/gateway-keys', { workspace_id: workspaceId, name, scopes })
  return data
}

function isNotFoundError(err: unknown): boolean {
  const status = (err as { response?: { status?: number } })?.response?.status
  return status === 404
}

export async function getAiHubRouting(workspaceId: number): Promise<AiHubRoutingPolicy[]> {
  try {
    const { data } = await client.get<AiHubRoutingPolicy[]>('/ai-hub/routing', {
      params: { workspace_id: workspaceId },
    })
    return data
  } catch (err) {
    if (isNotFoundError(err)) return []
    throw err
  }
}

export async function setAiHubRouting(payload: {
  workspace_id: number
  provider_id: number
  mode: AiHubRoutingMode
  allow_fallback: boolean
}): Promise<AiHubRoutingPolicy> {
  const { data } = await client.put<AiHubRoutingPolicy>('/ai-hub/routing', payload)
  return data
}

export async function getAiHubGatewayKeys(workspaceId: number): Promise<AiHubGatewayKeySummary[]> {
  try {
    const { data } = await client.get<AiHubGatewayKeySummary[]>('/ai-hub/gateway-keys', {
      params: { workspace_id: workspaceId },
    })
    return data
  } catch (err) {
    if (isNotFoundError(err)) return []
    throw err
  }
}

export async function revokeAiHubGatewayKey(keyId: number): Promise<void> {
  await client.delete(`/ai-hub/gateway-keys/${keyId}`)
}

export async function getAiHubActivity(workspaceId: number): Promise<AiHubActivityEvent[]> {
  try {
    const { data } = await client.get<AiHubActivityEvent[]>('/ai-hub/activity', {
      params: { workspace_id: workspaceId },
    })
    return data
  } catch (err) {
    if (isNotFoundError(err)) return []
    throw err
  }
}

export async function getAiHubCombos(workspaceId: number): Promise<AiHubCombo[]> {
  try {
    const { data } = await client.get<AiHubCombo[]>('/ai-hub/combos', {
      params: { workspace_id: workspaceId },
    })
    return data
  } catch (err) {
    if (isNotFoundError(err)) return []
    throw err
  }
}

export async function createAiHubCombo(payload: AiHubComboCreateInput): Promise<AiHubCombo> {
  const { data } = await client.post<AiHubCombo>('/ai-hub/combos', payload)
  return data
}

export async function updateAiHubCombo(comboId: number, payload: AiHubComboUpdateInput): Promise<AiHubCombo> {
  const { data } = await client.put<AiHubCombo>(`/ai-hub/combos/${comboId}`, payload)
  return data
}

export async function deleteAiHubCombo(comboId: number): Promise<void> {
  await client.delete(`/ai-hub/combos/${comboId}`)
}

export async function runAiHubPlaygroundChat(payload: AiHubPlaygroundRequest): Promise<AiHubPlaygroundResponse> {
  const { data } = await client.post<AiHubPlaygroundResponse>('/ai-hub/playground/chat', payload)
  return data
}

/**
 * Run the playground in streaming mode. Returns the raw `EventSource`-compatible
 * fetch stream. The caller is responsible for consuming and closing it.
 * Compatible with the `usePlaygroundStream` hook in components.
 */
export async function streamAiHubPlaygroundChat(
  payload: AiHubPlaygroundRequest & { stream: true },
  onChunk: (text: string) => void,
  onDone: () => void,
  onError: (err: string) => void,
): Promise<void> {
  const baseUrl = getAiHubApiBaseUrl()
  const url = `${baseUrl}/ai-hub/playground/chat`
  const token = client.defaults.headers?.common?.['Authorization'] as string | undefined

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: token } : {}),
    },
    body: JSON.stringify(payload),
  })

  if (!response.ok) {
    const text = await response.text().catch(() => `HTTP ${response.status}`)
    onError(text)
    return
  }

  const reader = response.body?.getReader()
  if (!reader) { onError('No response body'); return }

  const decoder = new TextDecoder()
  let buffer = ''

  while (true) {
    const { done, value } = await reader.read()
    if (done) { onDone(); break }
    buffer += decoder.decode(value, { stream: true })
    const lines = buffer.split('\n')
    buffer = lines.pop() ?? ''
    for (const line of lines) {
      if (line.startsWith('data: ')) {
        const data = line.slice(6).trim()
        if (data === '[DONE]') { onDone(); return }
        try {
          const json = JSON.parse(data)
          const text = json?.choices?.[0]?.delta?.content
          if (typeof text === 'string' && text.length > 0) onChunk(text)
        } catch { /* non-JSON frame, skip */ }
      }
    }
  }
}

export async function getAiHubUsageAnalytics(
  workspaceId: number,
  days = 7,
): Promise<AiHubUsageAnalyticsRow[]> {
  const { data } = await client.get<AiHubUsageAnalyticsRow[]>('/ai-hub/usage/analytics', {
    params: { workspace_id: workspaceId, days },
  })
  return data
}

export function useAiHubUsageAnalytics(workspaceId: number | null, days = 7) {
  return useQuery({
    queryKey: ['ai-hub', 'usage-analytics', workspaceId, days],
    queryFn: () => getAiHubUsageAnalytics(workspaceId as number, days),
    enabled: workspaceId !== null,
    staleTime: 60_000,
  })
}

export function useAiHubCombos(workspaceId: number | null) {
  return useQuery({
    queryKey: ['ai-hub', 'combos', workspaceId],
    queryFn: () => getAiHubCombos(workspaceId as number),
    enabled: workspaceId !== null,
    staleTime: 30_000,
  })
}

export function useAiHubProviders() {
  return useQuery({ queryKey: ['ai-hub', 'providers'], queryFn: getAiHubProviders, staleTime: 60_000 })
}

export function useAiHubAccounts(workspaceId: number | null) {
  return useQuery({ queryKey: ['ai-hub', 'accounts', workspaceId], queryFn: () => getAiHubAccounts(workspaceId as number), enabled: workspaceId !== null, staleTime: 30_000 })
}

export function useAiHubUsage(workspaceId: number | null) {
  return useQuery({ queryKey: ['ai-hub', 'usage', workspaceId], queryFn: () => getAiHubUsage(workspaceId as number), enabled: workspaceId !== null, staleTime: 30_000 })
}

export function useAiHubQuota(workspaceId: number | null) {
  return useQuery({ queryKey: ['ai-hub', 'quota', workspaceId], queryFn: () => getAiHubQuota(workspaceId as number), enabled: workspaceId !== null, staleTime: 30_000 })
}

export function useAiHubRouting(workspaceId: number | null) {
  return useQuery({
    queryKey: ['ai-hub', 'routing', workspaceId],
    queryFn: () => getAiHubRouting(workspaceId as number),
    enabled: workspaceId !== null,
    staleTime: 30_000,
  })
}

export function useSetAiHubRouting() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: setAiHubRouting,
    onSuccess: (_policy, vars) => {
      void queryClient.invalidateQueries({ queryKey: ['ai-hub', 'routing', vars.workspace_id] })
    },
  })
}

export function useAiHubGatewayKeys(workspaceId: number | null) {
  return useQuery({
    queryKey: ['ai-hub', 'gateway-keys', workspaceId],
    queryFn: () => getAiHubGatewayKeys(workspaceId as number),
    enabled: workspaceId !== null,
    staleTime: 30_000,
  })
}

export function useRevokeAiHubGatewayKey(workspaceId: number | null) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: revokeAiHubGatewayKey,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['ai-hub', 'gateway-keys', workspaceId] })
    },
  })
}

export function useAiHubActivity(workspaceId: number | null) {
  return useQuery({
    queryKey: ['ai-hub', 'activity', workspaceId],
    queryFn: () => getAiHubActivity(workspaceId as number),
    enabled: workspaceId !== null,
    staleTime: 30_000,
  })
}

export function usePlatformQuotaResets() {
  return useQuery({ queryKey: ['ai-hub', 'platform-quota-resets'], queryFn: getPlatformQuotaResets, staleTime: 30_000 })
}

export function useUserQuotas(platformKey?: string) {
  return useQuery({
    queryKey: ['ai-hub', 'user-quotas', platformKey],
    queryFn: () => getUserQuotas(platformKey),
    staleTime: 15_000,
    refetchInterval: 30_000,
  })
}
