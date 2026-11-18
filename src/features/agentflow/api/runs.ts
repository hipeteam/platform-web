import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '@/services/api'
import type { AgentFlowApproval, AgentFlowRun, RunStatus, RunWithDetails, StepStatus, StepWithAgent } from '../types'
import { AGENTFLOW_BASE, afKeys } from './keys'

function isRouteUnavailableError(err: unknown): boolean {
  const status = (err as { response?: { status?: number } })?.response?.status
  return status === 404 || status === 405
}

export async function getRuns(): Promise<AgentFlowRun[]> {
  const { data } = await api.get<AgentFlowRun[]>(`${AGENTFLOW_BASE}/runs`)
  return data
}

export async function getRun(id: string): Promise<RunWithDetails> {
  const { data } = await api.get<RunWithDetails>(`${AGENTFLOW_BASE}/runs/${id}`)
  const [steps, approvals] = await Promise.all([
    Array.isArray(data.steps)
      ? Promise.resolve(data.steps)
      : getRunSteps(id).catch(() => []),
    Array.isArray(data.approvals)
      ? Promise.resolve(data.approvals)
      : api
          .get<AgentFlowApproval[]>(`${AGENTFLOW_BASE}/approvals?run_id=${encodeURIComponent(id)}`)
          .then((res) => res.data)
          .catch(() => []),
  ])
  return {
    ...data,
    steps,
    approvals,
  }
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
  try {
    const { data } = await api.post<AgentFlowRun>(`${AGENTFLOW_BASE}/runs/start`, payload)
    return data
  } catch (err) {
    if (!isRouteUnavailableError(err)) throw err
    const created = await createRun(payload)
    try {
      return await startRun(created.id)
    } catch (startErr) {
      if (isRouteUnavailableError(startErr)) return created
      throw startErr
    }
  }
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
  try {
    const { data } = await api.post<AgentFlowRun>(`${AGENTFLOW_BASE}/runs/${id}/retry`)
    return data
  } catch (err) {
    if (!isRouteUnavailableError(err)) throw err
    return startRun(id)
  }
}

export async function resumeRun(id: string, stepId: string, approved: boolean): Promise<AgentFlowRun> {
  const { data } = await api.post<AgentFlowRun>(`${AGENTFLOW_BASE}/runs/${id}/resume`, {
    step_id: stepId,
    approved,
  })
  return data
}

export async function getRunSteps(runId: string): Promise<StepWithAgent[]> {
  const { data } = await api.get<StepWithAgent[]>(`${AGENTFLOW_BASE}/runs/${runId}/steps`)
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
      const activeStatuses: RunStatus[] = [
        'pending',
        'queued',
        'running',
        'paused',
        'waiting_approval',
        'waiting_retry',
        'retrying',
      ]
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
    case 'queued':
      return 'default'
    case 'running':
      return 'primary'
    case 'paused':
      return 'warning'
    case 'waiting_approval':
      return 'info'
    case 'completed':
    case 'succeeded':
      return 'success'
    case 'failed':
      return 'error'
    case 'cancelled':
      return 'default'
    case 'waiting_retry':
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
    case 'queued':
      return 'default'
    case 'running':
      return 'primary'
    case 'waiting_approval':
      return 'info'
    case 'waiting_retry':
      return 'warning'
    case 'completed':
    case 'succeeded':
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
