import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '@/services/api'
import type {
  AgentFlowRuntime,
  AgentFlowRuntimePairResponse,
  AgentFlowRuntimeTools,
} from '../types'
import { AGENTFLOW_BASE, afKeys } from './keys'

export async function getRuntimeStatus(): Promise<AgentFlowRuntime> {
  const { data } = await api.get<AgentFlowRuntime>(`${AGENTFLOW_BASE}/runtime/status`)
  return data
}

export async function getRuntimes(): Promise<AgentFlowRuntime[]> {
  const { data } = await api.get<AgentFlowRuntime[]>(`${AGENTFLOW_BASE}/runtimes`)
  return data
}

export async function getRuntimeTools(runtimeId: string): Promise<AgentFlowRuntimeTools> {
  const { data } = await api.get<AgentFlowRuntimeTools>(`${AGENTFLOW_BASE}/runtimes/${runtimeId}/tools`)
  return data
}

export async function pairRuntime(name = 'local-windows'): Promise<AgentFlowRuntimePairResponse> {
  const { data } = await api.post<AgentFlowRuntimePairResponse>(`${AGENTFLOW_BASE}/runtime/pair`, { name })
  return data
}

export function useRuntimes() {
  return useQuery({
    queryKey: afKeys.runtime.all,
    queryFn: getRuntimes,
    refetchInterval: 30_000,
  })
}

export function useRuntimeTools(runtimeId: string) {
  return useQuery({
    queryKey: afKeys.runtime.tools(runtimeId),
    queryFn: () => getRuntimeTools(runtimeId),
    enabled: Boolean(runtimeId),
  })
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
    onSuccess: ({ pairing_token: _pairingToken, ...runtime }) => {
      queryClient.setQueryData(afKeys.runtime.status(), runtime)
      queryClient.invalidateQueries({ queryKey: afKeys.runtime.all })
    },
  })
}
