import { useQuery } from '@tanstack/react-query'
import { api } from '@/services/api'
import type { AgentFlowMCPServer, AgentFlowSkill, AgentFlowWorkspace } from '../types'
import { AGENTFLOW_BASE, afKeys } from './keys'

export async function getWorkspaces(): Promise<AgentFlowWorkspace[]> {
  const { data } = await api.get<AgentFlowWorkspace[]>(`${AGENTFLOW_BASE}/workspaces`)
  return data
}

export function useWorkspaces() {
  return useQuery({
    queryKey: afKeys.workspaces.all,
    queryFn: getWorkspaces,
  })
}

export async function getMCPServers(): Promise<AgentFlowMCPServer[]> {
  const { data } = await api.get<AgentFlowMCPServer[]>(`${AGENTFLOW_BASE}/mcp`)
  return data
}

export function useMCPServers() {
  return useQuery({
    queryKey: afKeys.mcp.all,
    queryFn: getMCPServers,
  })
}

export async function getSkills(): Promise<AgentFlowSkill[]> {
  const { data } = await api.get<AgentFlowSkill[]>(`${AGENTFLOW_BASE}/skills`)
  return data
}

export function useSkills() {
  return useQuery({
    queryKey: afKeys.skills.all,
    queryFn: getSkills,
  })
}
