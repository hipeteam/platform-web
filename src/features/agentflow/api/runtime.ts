import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '@/services/api'
import type { AgentFlowRuntime } from '../types'
import { AGENTFLOW_BASE, afKeys } from './keys'

export async function getRuntimeStatus(): Promise<AgentFlowRuntime> {
  const { data } = await api.get<AgentFlowRuntime>(`${AGENTFLOW_BASE}/runtime/status`)
  return data
}

export async function pairRuntime(name = 'local-windows'): Promise<AgentFlowRuntime> {
  const { data } = await api.post<AgentFlowRuntime>(`${AGENTFLOW_BASE}/runtime/pair`, { name })
  return data
}

export function useRuntimeStatus() {
  return useQuery({
    queryKey: afKeys.runtime.status(),
    queryFn: getRuntimeStatus,
    refetchInterval: 30_000,
  })
}

export function usePairRuntime() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (name?: string) => pairRuntime(name),
    onSuccess: (runtime) => {
      queryClient.setQueryData(afKeys.runtime.status(), runtime)
      queryClient.invalidateQueries({ queryKey: afKeys.runtime.all })
    },
  })
}
