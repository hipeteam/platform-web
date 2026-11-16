import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '@/services/api'
import type { AgentFlowAgent } from '../types'
import { AGENTFLOW_BASE, afKeys } from './keys'

export type AgentCreatePayload = Omit<AgentFlowAgent, 'id' | 'created_at' | 'updated_at'>
export type AgentUpdatePayload = Partial<AgentFlowAgent>

export async function getAgents(): Promise<AgentFlowAgent[]> {
  const { data } = await api.get<AgentFlowAgent[]>(`${AGENTFLOW_BASE}/agents`)
  return data
}

export async function createAgent(payload: AgentCreatePayload): Promise<AgentFlowAgent> {
  const { data } = await api.post<AgentFlowAgent>(`${AGENTFLOW_BASE}/agents`, payload)
  return data
}

export async function updateAgent(id: string, payload: AgentUpdatePayload): Promise<AgentFlowAgent> {
  const { data } = await api.patch<AgentFlowAgent>(`${AGENTFLOW_BASE}/agents/${id}`, payload)
  return data
}

export async function deleteAgent(id: string): Promise<void> {
  await api.delete(`${AGENTFLOW_BASE}/agents/${id}`)
}

export function useAgents() {
  return useQuery({
    queryKey: afKeys.agents.all,
    queryFn: getAgents,
  })
}

export function useCreateAgent() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: createAgent,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: afKeys.agents.all })
    },
  })
}

export function useUpdateAgent() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: AgentUpdatePayload }) => updateAgent(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: afKeys.agents.all })
    },
  })
}

export function useDeleteAgent() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: deleteAgent,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: afKeys.agents.all })
    },
  })
}
