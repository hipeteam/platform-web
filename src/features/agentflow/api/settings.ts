import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '@/services/api'
import type { AgentFlowSettings } from '../types'
import { AGENTFLOW_BASE, afKeys } from './keys'

export async function getSettings(): Promise<AgentFlowSettings> {
  const { data } = await api.get<AgentFlowSettings>(`${AGENTFLOW_BASE}/settings`)
  return data
}

export async function updateSettings(payload: Partial<AgentFlowSettings>): Promise<AgentFlowSettings> {
  const { data } = await api.patch<AgentFlowSettings>(`${AGENTFLOW_BASE}/settings`, payload)
  return data
}

export function useSettings() {
  return useQuery({
    queryKey: afKeys.settings.all,
    queryFn: getSettings,
  })
}

export function useUpdateSettings() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: updateSettings,
    onSuccess: (next) => {
      queryClient.setQueryData(afKeys.settings.all, next)
    },
  })
}
