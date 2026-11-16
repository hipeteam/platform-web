import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '@/services/api'
import type { AgentFlowWorkflow } from '../types'
import { AGENTFLOW_BASE, afKeys } from './keys'

export type WorkflowCreatePayload = Omit<AgentFlowWorkflow, 'id' | 'created_at' | 'updated_at'>
export type WorkflowUpdatePayload = Partial<AgentFlowWorkflow>

export async function getWorkflows(): Promise<AgentFlowWorkflow[]> {
  const { data } = await api.get<AgentFlowWorkflow[]>(`${AGENTFLOW_BASE}/workflows`)
  return data
}

export async function createWorkflow(payload: WorkflowCreatePayload): Promise<AgentFlowWorkflow> {
  const { data } = await api.post<AgentFlowWorkflow>(`${AGENTFLOW_BASE}/workflows`, payload)
  return data
}

export async function updateWorkflow(id: string, payload: WorkflowUpdatePayload): Promise<AgentFlowWorkflow> {
  const { data } = await api.patch<AgentFlowWorkflow>(`${AGENTFLOW_BASE}/workflows/${id}`, payload)
  return data
}

export async function deleteWorkflow(id: string): Promise<void> {
  await api.delete(`${AGENTFLOW_BASE}/workflows/${id}`)
}

export function useWorkflows() {
  return useQuery({
    queryKey: afKeys.workflows.all,
    queryFn: getWorkflows,
  })
}

export function useCreateWorkflow() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: createWorkflow,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: afKeys.workflows.all })
    },
  })
}

export function useUpdateWorkflow() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: WorkflowUpdatePayload }) => updateWorkflow(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: afKeys.workflows.all })
    },
  })
}

export function useDeleteWorkflow() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: deleteWorkflow,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: afKeys.workflows.all })
    },
  })
}
