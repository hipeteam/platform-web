export const AGENTFLOW_BASE = '/admin/agentflow'

export const afKeys = {
  all: ['agentflow'] as const,
  runtime: {
    all: ['agentflow', 'runtime'] as const,
    status: () => ['agentflow', 'runtime', 'status'] as const,
    tools: (runtimeId: string) => ['agentflow', 'runtime', runtimeId, 'tools'] as const,
  },
  worktrees: {
    all: ['agentflow', 'worktrees'] as const,
    action: (worktreeId: string, actionId: string) =>
      ['agentflow', 'worktrees', worktreeId, 'actions', actionId] as const,
  },
  agents: {
    all: ['agentflow', 'agents'] as const,
    detail: (id: string) => ['agentflow', 'agents', id] as const,
  },
  providers: {
    all: ['agentflow', 'providers'] as const,
  },
  workflows: {
    all: ['agentflow', 'workflows'] as const,
    detail: (id: string) => ['agentflow', 'workflows', id] as const,
  },
  runs: {
    all: ['agentflow', 'runs'] as const,
    detail: (id: string) => ['agentflow', 'runs', id] as const,
    steps: (runId: string) => ['agentflow', 'runs', runId, 'steps'] as const,
  },
  approvals: {
    all: ['agentflow', 'approvals'] as const,
    byRun: (runId?: string) => ['agentflow', 'approvals', runId] as const,
    pending: () => ['agentflow', 'approvals', 'pending'] as const,
  },
  workspaces: {
    all: ['agentflow', 'workspaces'] as const,
  },
  mcp: {
    all: ['agentflow', 'mcp'] as const,
  },
  skills: {
    all: ['agentflow', 'skills'] as const,
  },
  settings: {
    all: ['agentflow', 'settings'] as const,
  },
}

export function toUpdatePayload<
  T extends { id?: string; created_at?: string; updated_at?: string },
>(entity: T, patch: Partial<T>): Partial<T> {
  const copy = { ...entity, ...patch } as Record<string, unknown>
  delete copy.id
  delete copy.created_at
  delete copy.updated_at
  return copy as Partial<T>
}
