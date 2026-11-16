import { useQuery } from '@tanstack/react-query'
import { api } from '@/services/api'
import type { AgentFlowProvider } from '../types'
import { AGENTFLOW_BASE, afKeys } from './keys'

export async function getProviders(): Promise<AgentFlowProvider[]> {
  const { data } = await api.get<AgentFlowProvider[]>(`${AGENTFLOW_BASE}/providers`)
  return data
}

export function useProviders() {
  return useQuery({
    queryKey: afKeys.providers.all,
    queryFn: getProviders,
  })
}
