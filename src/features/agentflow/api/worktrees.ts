import { useMutation, useQuery } from '@tanstack/react-query'
import { api } from '@/services/api'
import type {
  AgentFlowWorktree,
  AgentFlowWorktreeAction,
  AgentFlowWorktreeActionKind,
} from '../types'
import { AGENTFLOW_BASE, afKeys } from './keys'

export async function getWorktrees(): Promise<AgentFlowWorktree[]> {
  const { data } = await api.get<AgentFlowWorktree[]>(`${AGENTFLOW_BASE}/worktrees`)
  return data
}

export async function createWorktreeAction(
  worktreeId: string,
  kind: AgentFlowWorktreeActionKind,
  args: Record<string, unknown> = {},
): Promise<AgentFlowWorktreeAction> {
  const { data } = await api.post<AgentFlowWorktreeAction>(
    `${AGENTFLOW_BASE}/worktrees/${worktreeId}/actions`,
    { kind, args },
  )
  return data
}

export async function getWorktreeAction(
  worktreeId: string,
  actionId: string,
): Promise<AgentFlowWorktreeAction> {
  const { data } = await api.get<AgentFlowWorktreeAction>(
    `${AGENTFLOW_BASE}/worktrees/${worktreeId}/actions/${actionId}`,
  )
  return data
}

export function useWorktrees() {
  return useQuery({
    queryKey: afKeys.worktrees.all,
    queryFn: getWorktrees,
    refetchInterval: 30_000,
  })
}

export function useCreateWorktreeAction() {
  return useMutation({
    mutationFn: ({
      worktreeId,
      kind,
      args,
    }: {
      worktreeId: string
      kind: AgentFlowWorktreeActionKind
      args?: Record<string, unknown>
    }) => createWorktreeAction(worktreeId, kind, args),
  })
}

export function useWorktreeAction(worktreeId: string, actionId: string | null) {
  return useQuery({
    queryKey: afKeys.worktrees.action(worktreeId, actionId ?? ''),
    queryFn: () => getWorktreeAction(worktreeId, actionId ?? ''),
    enabled: Boolean(worktreeId && actionId),
    refetchInterval: (query) => {
      const status = query.state.data?.status
      if (status === 'succeeded' || status === 'failed') {
        return false
      }
      return 1_000
    },
  })
}
