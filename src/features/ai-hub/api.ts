import { useQuery } from '@tanstack/react-query'
import { api as client } from '@/services/api'
import type { AiHubAccount, AiHubGatewayKeyCreateResponse, AiHubIdentity, AiHubProvider, AiHubQuota, AiHubUsageEvent, PlatformQuotaReset } from './types'

let aiHubBearerToken: string | null = null
client.interceptors.request.use((config) => {
  if (config.url?.startsWith('/ai-hub/') && aiHubBearerToken) {
    config.headers.Authorization = `Bearer ${aiHubBearerToken}`
  }
  return config
})

export function setAiHubBearerToken(token: string | null): void {
  aiHubBearerToken = token
}

export interface AiHubDevLoginResponse {
  access_token: string
  token_type: 'bearer'
  expires_in: number
  workspace_id: number
}

export async function loginAiHubDevAdmin(username: string, password: string): Promise<AiHubDevLoginResponse> {
  const { data } = await client.post<AiHubDevLoginResponse>('/ai-hub/auth/login', { username, password })
  return data
}

export async function getAiHubCurrentIdentity(): Promise<AiHubIdentity> {
  const { data } = await client.get<AiHubIdentity>('/ai-hub/auth/me')
  return data
}

export async function logoutAiHub(): Promise<void> {
  await client.post('/ai-hub/auth/logout')
}

export async function getAiHubProviders(): Promise<AiHubProvider[]> {
  const { data } = await client.get<AiHubProvider[]>('/ai-hub/providers')
  return data
}

export async function getAiHubAccounts(workspaceId: number): Promise<AiHubAccount[]> {
  const { data } = await client.get<AiHubAccount[]>('/ai-hub/accounts', { params: { workspace_id: workspaceId } })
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

export async function createAiHubGatewayKey(workspaceId: number, name: string, scopes: string[]): Promise<AiHubGatewayKeyCreateResponse> {
  const { data } = await client.post<AiHubGatewayKeyCreateResponse>('/ai-hub/gateway-keys', { workspace_id: workspaceId, name, scopes })
  return data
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

export function usePlatformQuotaResets() {
  return useQuery({ queryKey: ['ai-hub', 'platform-quota-resets'], queryFn: getPlatformQuotaResets, staleTime: 30_000 })
}
