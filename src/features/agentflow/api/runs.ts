import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '@/services/api'
import type { AgentFlowRun, RunStatus, RunWithDetails, StepStatus, StepWithAgent } from '../types'
import { AGENTFLOW_BASE, afKeys } from './keys'

export async function getRuns(): Promise<AgentFlowRun[]> {
  const { data } = await api.get<AgentFlowRun[]>(`${AGENTFLOW_BASE}/runs`)
  return data
}

export async function getRun(id: string): Promise<RunWithDetails> {
  const { data } = await api.get<RunWithDetails>(`${AGENTFLOW_BASE}/runs/${id}`)
  return data
}

export async function createRun(payload: {
  workflow_id: string
  runtime_id?: string
  workspace_id?: string
}): Promise<AgentFlowRun> {
  const { data } = await api.post<AgentFlowRun>(`${AGENTFLOW_BASE}/runs`, payload)
  return data
}

export async function createAndStartRun(payload: {
  workflow_id: string
  runtime_id?: string
  workspace_id?: string
}): Promise<AgentFlowRun> {
  const { data } = await api.post<AgentFlowRun>(`${AGENTFLOW_BASE}/runs/start`, payload)
  return data
}

export async function startRun(id: string): Promise<AgentFlowRun> {
  const { data } = await api.post<AgentFlowRun>(`${AGENTFLOW_BASE}/runs/${id}/start`)
  return data
}

export async function cancelRun(id: string): Promise<AgentFlowRun> {
  const { data } = await api.post<AgentFlowRun>(`${AGENTFLOW_BASE}/runs/${id}/cancel`)
  return data
}

export async function retryRun(id: string): Promise<AgentFlowRun> {
  const { data } = await api.post<AgentFlowRun>(`${AGENTFLOW_BASE}/runs/${id}/retry`)
  return data
}

export async function resumeRun(id: string, stepId: string, approved: boolean): Promise<AgentFlowRun> {
  const { data } = await api.post<AgentFlowRun>(`${AGENTFLOW_BASE}/runs/${id}/resume`, {
    step_id: stepId,
    approved,
  })
  return data
}

export async function getRunSteps(runId: string): Promise<StepWithAgent[]> {
  const { data } = await api.get<StepWithAgent[]>(`${AGENTFLOW_BASE}/approvals/runs/${runId}/steps`)
  return data
}

export function useRuns() {
  return useQuery({
    queryKey: afKeys.runs.all,
    queryFn: getRuns,
  })
}

export function useRun(id: string, enabled = true) {
  return useQuery({
    queryKey: afKeys.runs.detail(id),
    queryFn: () => getRun(id),
    enabled: enabled && !!id,
    refetchInterval: (query) => {
      const run = query.state.data
      if (!run) return 5000
      const activeStatuses: RunStatus[] = ['pending', 'running', 'paused', 'waiting_approval', 'retrying']
      return activeStatuses.includes(run.status as RunStatus) ? 3000 : false
    },
  })
}

export function useCreateRun() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: createRun,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: afKeys.runs.all })
    },
  })
}

export function useCreateAndStartRun() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: createAndStartRun,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: afKeys.runs.all })
    },
  })
}

export function useStartRun() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: startRun,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: afKeys.runs.all })
    },
  })
}

export function useCancelRun() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: cancelRun,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: afKeys.runs.all })
    },
  })
}

export function useRetryRun() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: retryRun,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: afKeys.runs.all })
    },
  })
}

export function useResumeRun() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, stepId, approved }: { id: string; stepId: string; approved: boolean }) =>
      resumeRun(id, stepId, approved),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: afKeys.runs.all })
      queryClient.invalidateQueries({ queryKey: afKeys.approvals.all })
    },
  })
}

export function getRunStatusColor(
  status: RunStatus,
): 'default' | 'primary' | 'secondary' | 'error' | 'info' | 'success' | 'warning' {
  switch (status) {
    case 'pending':
      return 'default'
    case 'running':
      return 'primary'
    case 'paused':
      return 'warning'
    case 'waiting_approval':
      return 'info'
    case 'completed':
      return 'success'
    case 'failed':
      return 'error'
    case 'cancelled':
      return 'default'
    case 'retrying':
      return 'warning'
    default:
      return 'default'
  }
}

export function getStepStatusColor(
  status: StepStatus,
): 'default' | 'primary' | 'secondary' | 'error' | 'info' | 'success' | 'warning' {
  switch (status) {
    case 'pending':
      return 'default'
    case 'running':
      return 'primary'
    case 'waiting_approval':
      return 'info'
    case 'completed':
      return 'success'
    case 'failed':
      return 'error'
    case 'skipped':
      return 'secondary'
    case 'cancelled':
      return 'default'
    default:
      return 'default'
  }
}
