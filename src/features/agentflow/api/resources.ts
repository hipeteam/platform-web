import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '@/services/api'
import type { AgentFlowMCPServer, AgentFlowSkill, AgentFlowWorkspace } from '../types'
import { AGENTFLOW_BASE, afKeys } from './keys'

export type WorkspaceCreatePayload = Omit<AgentFlowWorkspace, 'id' | 'created_at' | 'updated_at'>
export type WorkspaceUpdatePayload = Partial<AgentFlowWorkspace>
export type MCPServerCreatePayload = Omit<AgentFlowMCPServer, 'id' | 'created_at' | 'updated_at'>
export type MCPServerUpdatePayload = Partial<AgentFlowMCPServer>
export type SkillCreatePayload = Omit<AgentFlowSkill, 'id' | 'created_at' | 'updated_at'>
export type SkillUpdatePayload = Partial<AgentFlowSkill>

export async function getWorkspaces(): Promise<AgentFlowWorkspace[]> {
  const { data } = await api.get<AgentFlowWorkspace[]>(`${AGENTFLOW_BASE}/workspaces`)
  return data
}

export async function createWorkspace(payload: WorkspaceCreatePayload): Promise<AgentFlowWorkspace> {
  const { data } = await api.post<AgentFlowWorkspace>(`${AGENTFLOW_BASE}/workspaces`, payload)
  return data
}

export async function updateWorkspace(id: string, payload: WorkspaceUpdatePayload): Promise<AgentFlowWorkspace> {
  const { data } = await api.patch<AgentFlowWorkspace>(`${AGENTFLOW_BASE}/workspaces/${id}`, payload)
  return data
}

export async function deleteWorkspace(id: string): Promise<void> {
  await api.delete(`${AGENTFLOW_BASE}/workspaces/${id}`)
}

export function useWorkspaces() {
  return useQuery({
    queryKey: afKeys.workspaces.all,
    queryFn: getWorkspaces,
  })
}

export function useCreateWorkspace() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: createWorkspace,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: afKeys.workspaces.all })
    },
  })
}

export function useUpdateWorkspace() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: WorkspaceUpdatePayload }) => updateWorkspace(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: afKeys.workspaces.all })
    },
  })
}

export function useDeleteWorkspace() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: deleteWorkspace,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: afKeys.workspaces.all })
    },
  })
}

export async function getMCPServers(): Promise<AgentFlowMCPServer[]> {
  const { data } = await api.get<AgentFlowMCPServer[]>(`${AGENTFLOW_BASE}/mcp`)
  return data
}

export async function createMCPServer(payload: MCPServerCreatePayload): Promise<AgentFlowMCPServer> {
  const { data } = await api.post<AgentFlowMCPServer>(`${AGENTFLOW_BASE}/mcp`, payload)
  return data
}

export async function updateMCPServer(id: string, payload: MCPServerUpdatePayload): Promise<AgentFlowMCPServer> {
  const { data } = await api.patch<AgentFlowMCPServer>(`${AGENTFLOW_BASE}/mcp/${id}`, payload)
  return data
}

export async function deleteMCPServer(id: string): Promise<void> {
  await api.delete(`${AGENTFLOW_BASE}/mcp/${id}`)
}

export function useMCPServers() {
  return useQuery({
    queryKey: afKeys.mcp.all,
    queryFn: getMCPServers,
  })
}

export function useCreateMCPServer() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: createMCPServer,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: afKeys.mcp.all })
    },
  })
}

export function useUpdateMCPServer() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: MCPServerUpdatePayload }) => updateMCPServer(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: afKeys.mcp.all })
    },
  })
}

export function useDeleteMCPServer() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: deleteMCPServer,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: afKeys.mcp.all })
    },
  })
}

export async function getSkills(): Promise<AgentFlowSkill[]> {
  const { data } = await api.get<AgentFlowSkill[]>(`${AGENTFLOW_BASE}/skills`)
  return data
}

export async function createSkill(payload: SkillCreatePayload): Promise<AgentFlowSkill> {
  const { data } = await api.post<AgentFlowSkill>(`${AGENTFLOW_BASE}/skills`, payload)
  return data
}

export async function updateSkill(id: string, payload: SkillUpdatePayload): Promise<AgentFlowSkill> {
  const { data } = await api.patch<AgentFlowSkill>(`${AGENTFLOW_BASE}/skills/${id}`, payload)
  return data
}

export async function deleteSkill(id: string): Promise<void> {
  await api.delete(`${AGENTFLOW_BASE}/skills/${id}`)
}

export function useSkills() {
  return useQuery({
    queryKey: afKeys.skills.all,
    queryFn: getSkills,
  })
}

export function useCreateSkill() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: createSkill,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: afKeys.skills.all })
    },
  })
}

export function useUpdateSkill() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: SkillUpdatePayload }) => updateSkill(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: afKeys.skills.all })
    },
  })
}

export function useDeleteSkill() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: deleteSkill,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: afKeys.skills.all })
    },
  })
}
