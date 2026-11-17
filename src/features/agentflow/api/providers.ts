import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '@/services/api'
import type { AgentFlowProvider } from '../types'
import { AGENTFLOW_BASE, afKeys } from './keys'

export type ProviderCreatePayload = Omit<AgentFlowProvider, 'id' | 'created_at' | 'updated_at'>
export type ProviderUpdatePayload = Partial<AgentFlowProvider>

export async function getProviders(): Promise<AgentFlowProvider[]> {
  const { data } = await api.get<AgentFlowProvider[]>(`${AGENTFLOW_BASE}/providers`)
  return data
}

export async function createProvider(payload: ProviderCreatePayload): Promise<AgentFlowProvider> {
  const { data } = await api.post<AgentFlowProvider>(`${AGENTFLOW_BASE}/providers`, payload)
  return data
}

export async function updateProvider(id: string, payload: ProviderUpdatePayload): Promise<AgentFlowProvider> {
  const { data } = await api.patch<AgentFlowProvider>(`${AGENTFLOW_BASE}/providers/${id}`, payload)
  return data
}

export async function deleteProvider(id: string): Promise<void> {
  await api.delete(`${AGENTFLOW_BASE}/providers/${id}`)
}

export function useProviders() {
  return useQuery({
    queryKey: afKeys.providers.all,
    queryFn: getProviders,
  })
}

export function useCreateProvider() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: createProvider,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: afKeys.providers.all })
    },
  })
}

export function useUpdateProvider() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: ProviderUpdatePayload }) => updateProvider(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: afKeys.providers.all })
    },
  })
}

export function useDeleteProvider() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: deleteProvider,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: afKeys.providers.all })
    },
  })
}
