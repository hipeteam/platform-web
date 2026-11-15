import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useEffect, useRef, useCallback, useState } from 'react'
import { api } from '@/services/api'
import type {
  AgentFlowRuntime,
  AgentFlowAgent,
  AgentFlowProvider,
  AgentFlowWorkflow,
  AgentFlowRun,
  AgentFlowApproval,
  AgentFlowWorkspace,
  AgentFlowMCPServer,
  AgentFlowSkill,
  AgentFlowSettings,
  RunEvent,
  RunWithDetails,
  StepWithAgent,
  RunStatus,
  StepStatus,
  ApprovalStatus,
} from './types'

const AGENTFLOW_BASE = '/api/admin/agentflow'

// ============ Runtime ============
export async function getRuntimeStatus(): Promise<AgentFlowRuntime> {
  const { data } = await api.get<AgentFlowRuntime>(`${AGENTFLOW_BASE}/runtime/status`)
  return data
}

export async function pairRuntime(): Promise<AgentFlowRuntime> {
  const { data } = await api.post<AgentFlowRuntime>(`${AGENTFLOW_BASE}/runtime/pair`, { name: 'local-windows' })
  return data
}

export function useRuntimeStatus() {
  return useQuery({
    queryKey: ['agentflow', 'runtime', 'status'],
    queryFn: getRuntimeStatus,
    refetchInterval: 30_000,
  })
}

// ============ Agents ============
export async function getAgents(): Promise<AgentFlowAgent[]> {
  const { data } = await api.get<AgentFlowAgent[]>(`${AGENTFLOW_BASE}/agents`)
  return data
}

export async function createAgent(payload: Omit<AgentFlowAgent, 'id' | 'created_at' | 'updated_at'>): Promise<AgentFlowAgent> {
  const { data } = await api.post<AgentFlowAgent>(`${AGENTFLOW_BASE}/agents`, payload)
  return data
}

export async function updateAgent(id: string, payload: Partial<AgentFlowAgent>): Promise<AgentFlowAgent> {
  const { data } = await api.patch<AgentFlowAgent>(`${AGENTFLOW_BASE}/agents/${id}`, payload)
  return data
}

export async function deleteAgent(id: string): Promise<void> {
  await api.delete(`${AGENTFLOW_BASE}/agents/${id}`)
}

export function useAgents() {
  return useQuery({
    queryKey: ['agentflow', 'agents'],
    queryFn: getAgents,
  })
}

// ============ Providers ============
export async function getProviders(): Promise<AgentFlowProvider[]> {
  const { data } = await api.get<AgentFlowProvider[]>(`${AGENTFLOW_BASE}/providers`)
  return data
}

export function useProviders() {
  return useQuery({
    queryKey: ['agentflow', 'providers'],
    queryFn: getProviders,
  })
}

// ============ Workflows ============
export async function getWorkflows(): Promise<AgentFlowWorkflow[]> {
  const { data } = await api.get<AgentFlowWorkflow[]>(`${AGENTFLOW_BASE}/workflows`)
  return data
}

export async function createWorkflow(payload: Omit<AgentFlowWorkflow, 'id' | 'created_at' | 'updated_at'>): Promise<AgentFlowWorkflow> {
  const { data } = await api.post<AgentFlowWorkflow>(`${AGENTFLOW_BASE}/workflows`, payload)
  return data
}

export function useWorkflows() {
  return useQuery({
    queryKey: ['agentflow', 'workflows'],
    queryFn: getWorkflows,
  })
}

// ============ Runs ============
export async function getRuns(): Promise<AgentFlowRun[]> {
  const { data } = await api.get<AgentFlowRun[]>(`${AGENTFLOW_BASE}/runs`)
  return data
}

export async function getRun(id: string): Promise<RunWithDetails> {
  const { data } = await api.get<RunWithDetails>(`${AGENTFLOW_BASE}/runs/${id}`)
  return data
}

export async function createRun(payload: { workflow_id: string; runtime_id?: string; workspace_id?: string }): Promise<AgentFlowRun> {
  const { data } = await api.post<AgentFlowRun>(`${AGENTFLOW_BASE}/runs`, payload)
  return data
}

export async function createAndStartRun(payload: { workflow_id: string; runtime_id?: string; workspace_id?: string }): Promise<AgentFlowRun> {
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
  const { data } = await api.post<AgentFlowRun>(`${AGENTFLOW_BASE}/runs/${id}/resume`, { step_id: stepId, approved })
  return data
}

export function useRuns() {
  return useQuery({
    queryKey: ['agentflow', 'runs'],
    queryFn: getRuns,
  })
}

export function useRun(id: string, enabled = true) {
  return useQuery({
    queryKey: ['agentflow', 'runs', id],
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

// ============ Run Steps ============
export async function getRunSteps(runId: string): Promise<StepWithAgent[]> {
  const { data } = await api.get<StepWithAgent[]>(`${AGENTFLOW_BASE}/approvals/runs/${runId}/steps`)
  return data
}

// ============ Approvals ============
export async function getApprovals(runId?: string): Promise<AgentFlowApproval[]> {
  const params = runId ? `?run_id=${runId}` : ''
  const { data } = await api.get<AgentFlowApproval[]>(`${AGENTFLOW_BASE}/approvals${params}`)
  return data
}

export async function getPendingApprovals(): Promise<AgentFlowApproval[]> {
  const { data } = await api.get<AgentFlowApproval[]>(`${AGENTFLOW_BASE}/approvals?pending_only=true`)
  return data
}

export async function resolveApproval(id: string, status: 'approved' | 'rejected', note?: string): Promise<AgentFlowApproval> {
  const { data } = await api.post<AgentFlowApproval>(`${AGENTFLOW_BASE}/approvals/${id}/resolve`, { status, resolution_note: note })
  return data
}

export function useApprovals(runId?: string) {
  return useQuery({
    queryKey: ['agentflow', 'approvals', runId],
    queryFn: () => getApprovals(runId),
  })
}

export function usePendingApprovals() {
  return useQuery({
    queryKey: ['agentflow', 'approvals', 'pending'],
    queryFn: getPendingApprovals,
    refetchInterval: 10_000,
  })
}

// ============ Workspaces ============
export async function getWorkspaces(): Promise<AgentFlowWorkspace[]> {
  const { data } = await api.get<AgentFlowWorkspace[]>(`${AGENTFLOW_BASE}/workspaces`)
  return data
}

export function useWorkspaces() {
  return useQuery({
    queryKey: ['agentflow', 'workspaces'],
    queryFn: getWorkspaces,
  })
}

// ============ MCP ============
export async function getMCPServers(): Promise<AgentFlowMCPServer[]> {
  const { data } = await api.get<AgentFlowMCPServer[]>(`${AGENTFLOW_BASE}/mcp`)
  return data
}

export function useMCPServers() {
  return useQuery({
    queryKey: ['agentflow', 'mcp'],
    queryFn: getMCPServers,
  })
}

// ============ Skills ============
export async function getSkills(): Promise<AgentFlowSkill[]> {
  const { data } = await api.get<AgentFlowSkill[]>(`${AGENTFLOW_BASE}/skills`)
  return data
}

export function useSkills() {
  return useQuery({
    queryKey: ['agentflow', 'skills'],
    queryFn: getSkills,
  })
}

// ============ Settings ============
export async function getSettings(): Promise<AgentFlowSettings> {
  const { data } = await api.get<AgentFlowSettings>(`${AGENTFLOW_BASE}/settings`)
  return data
}

export async function updateSettings(payload: Partial<AgentFlowSettings>): Promise<AgentFlowSettings> {
  const { data } = await api.patch<AgentFlowSettings>(`${AGENTFLOW_BASE}/settings`, payload)
  return data
}

export function useSettings() {
  return useQuery({
    queryKey: ['agentflow', 'settings'],
    queryFn: getSettings,
  })
}

// ============ Real-time hooks ============

interface UseRunEventsOptions {
  runIds: string[]
  onEvent?: (event: RunEvent) => void
  enabled?: boolean
}

export function useRunWebSocket({ runIds, onEvent, enabled = true }: UseRunEventsOptions) {
  const wsRef = useRef<WebSocket | null>(null)
  const reconnectTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const [connected, setConnected] = useState(false)
  const [lastEvent, setLastEvent] = useState<RunEvent | null>(null)

  const connect = useCallback(() => {
    if (!enabled || runIds.length === 0) return

    const wsUrl = `${window.location.protocol === 'https:' ? 'wss:' : 'ws:'}//${window.location.host}/api${AGENTFLOW_BASE}/runs/events?run_ids=${runIds.join(',')}`
    const ws = new WebSocket(wsUrl)

    ws.onopen = () => {
      setConnected(true)
      console.log('[AgentFlow WS] Connected')
    }

    ws.onmessage = (event) => {
      try {
        const runEvent: RunEvent = JSON.parse(event.data)
        setLastEvent(runEvent)
        onEvent?.(runEvent)
      } catch (e) {
        console.error('[AgentFlow WS] Failed to parse message:', e)
      }
    }

    ws.onclose = () => {
      setConnected(false)
      console.log('[AgentFlow WS] Disconnected')
      if (enabled) {
        reconnectTimeoutRef.current = setTimeout(connect, 3000)
      }
    }

    ws.onerror = (error) => {
      console.error('[AgentFlow WS] Error:', error)
    }

    wsRef.current = ws
  }, [enabled, runIds, onEvent])

  useEffect(() => {
    connect()
    return () => {
      if (reconnectTimeoutRef.current) clearTimeout(reconnectTimeoutRef.current)
      if (wsRef.current) wsRef.current.close()
    }
  }, [connect])

  return { connected, lastEvent }
}

export function useRunSSE({ runIds, onEvent, enabled = true }: UseRunEventsOptions) {
  const [connected, setConnected] = useState(false)
  const [lastEvent, setLastEvent] = useState<RunEvent | null>(null)
  const esRef = useRef<EventSource | null>(null)

  useEffect(() => {
    if (!enabled || runIds.length === 0) return

    const params = runIds.map(id => `run_ids=${encodeURIComponent(id)}`).join('&')
    const es = new EventSource(`/api${AGENTFLOW_BASE}/runs/events/stream?${params}`)

    es.onopen = () => {
      setConnected(true)
      console.log('[AgentFlow SSE] Connected')
    }

    es.onmessage = (event) => {
      try {
        const runEvent: RunEvent = JSON.parse(event.data)
        setLastEvent(runEvent)
        onEvent?.(runEvent)
      } catch {
        // Ignore keepalive comments
      }
    }

    es.onerror = () => {
      setConnected(false)
      console.log('[AgentFlow SSE] Error/Disconnected')
    }

    esRef.current = es

    return () => {
      es.close()
      esRef.current = null
    }
  }, [enabled, runIds, onEvent])

  return { connected, lastEvent }
}

// Unified hook - prefers WebSocket, falls back to SSE
export function useRunRealtime({ runIds, onEvent, enabled = true, preferWebSocket = true }: UseRunEventsOptions & { preferWebSocket?: boolean }) {
  const ws = useRunWebSocket({ runIds, onEvent, enabled: enabled && preferWebSocket })
  const sse = useRunSSE({ runIds, onEvent, enabled: enabled && !preferWebSocket })

  return {
    connected: ws.connected || sse.connected,
    lastEvent: ws.lastEvent || sse.lastEvent,
  }
}

// Mutation hooks
export function useCreateRun() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: createRun,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['agentflow', 'runs'] })
    },
  })
}

export function useCreateAndStartRun() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: createAndStartRun,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['agentflow', 'runs'] })
    },
  })
}

export function useStartRun() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: startRun,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['agentflow', 'runs'] })
    },
  })
}

export function useCancelRun() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: cancelRun,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['agentflow', 'runs'] })
    },
  })
}

export function useRetryRun() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: retryRun,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['agentflow', 'runs'] })
    },
  })
}

export function useResumeRun() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, stepId, approved }: { id: string; stepId: string; approved: boolean }) => resumeRun(id, stepId, approved),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['agentflow', 'runs'] })
      queryClient.invalidateQueries({ queryKey: ['agentflow', 'approvals'] })
    },
  })
}

export function useResolveApproval() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, status, note }: { id: string; status: 'approved' | 'rejected'; note?: string }) => resolveApproval(id, status, note),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['agentflow', 'approvals'] })
      queryClient.invalidateQueries({ queryKey: ['agentflow', 'runs'] })
    },
  })
}

// Utility functions
export function getRunStatusColor(status: RunStatus): 'default' | 'primary' | 'secondary' | 'error' | 'info' | 'success' | 'warning' {
  switch (status) {
    case 'pending': return 'default'
    case 'running': return 'primary'
    case 'paused': return 'warning'
    case 'waiting_approval': return 'info'
    case 'completed': return 'success'
    case 'failed': return 'error'
    case 'cancelled': return 'default'
    case 'retrying': return 'warning'
    default: return 'default'
  }
}

export function getStepStatusColor(status: StepStatus): 'default' | 'primary' | 'secondary' | 'error' | 'info' | 'success' | 'warning' {
  switch (status) {
    case 'pending': return 'default'
    case 'running': return 'primary'
    case 'waiting_approval': return 'info'
    case 'completed': return 'success'
    case 'failed': return 'error'
    case 'skipped': return 'secondary'
    case 'cancelled': return 'default'
    default: return 'default'
  }
}

export function getApprovalStatusColor(status: ApprovalStatus): 'default' | 'primary' | 'secondary' | 'error' | 'info' | 'success' | 'warning' {
  switch (status) {
    case 'pending': return 'warning'
    case 'approved': return 'success'
    case 'rejected': return 'error'
    default: return 'default'
  }
}

export function getRiskLevelColor(risk: 'low' | 'medium' | 'high' | 'critical'): 'default' | 'primary' | 'secondary' | 'error' | 'info' | 'success' | 'warning' {
  switch (risk) {
    case 'low': return 'success'
    case 'medium': return 'warning'
    case 'high': return 'error'
    case 'critical': return 'error'
    default: return 'default'
  }
}