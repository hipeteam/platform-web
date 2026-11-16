import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '@/services/api'
import type { AgentFlowApproval, ApprovalStatus } from '../types'
import { AGENTFLOW_BASE, afKeys } from './keys'

export async function getApprovals(runId?: string): Promise<AgentFlowApproval[]> {
  const params = runId ? `?run_id=${runId}` : ''
  const { data } = await api.get<AgentFlowApproval[]>(`${AGENTFLOW_BASE}/approvals${params}`)
  return data
}

export async function getPendingApprovals(): Promise<AgentFlowApproval[]> {
  const { data } = await api.get<AgentFlowApproval[]>(`${AGENTFLOW_BASE}/approvals?pending_only=true`)
  return data
}

export async function resolveApproval(
  id: string,
  status: 'approved' | 'rejected',
  note?: string,
): Promise<AgentFlowApproval> {
  const { data } = await api.post<AgentFlowApproval>(`${AGENTFLOW_BASE}/approvals/${id}/resolve`, {
    status,
    resolution_note: note,
  })
  return data
}

export function useApprovals(runId?: string) {
  return useQuery({
    queryKey: afKeys.approvals.byRun(runId),
    queryFn: () => getApprovals(runId),
  })
}

export function usePendingApprovals() {
  return useQuery({
    queryKey: afKeys.approvals.pending(),
    queryFn: getPendingApprovals,
    refetchInterval: 10_000,
  })
}

export function useResolveApproval() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, status, note }: { id: string; status: 'approved' | 'rejected'; note?: string }) =>
      resolveApproval(id, status, note),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: afKeys.approvals.all })
      queryClient.invalidateQueries({ queryKey: afKeys.runs.all })
    },
  })
}

export function getApprovalStatusColor(
  status: ApprovalStatus,
): 'default' | 'primary' | 'secondary' | 'error' | 'info' | 'success' | 'warning' {
  switch (status) {
    case 'pending':
      return 'warning'
    case 'approved':
      return 'success'
    case 'rejected':
      return 'error'
    default:
      return 'default'
  }
}
