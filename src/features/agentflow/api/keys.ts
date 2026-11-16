export const AGENTFLOW_BASE = '/admin/agentflow'

export const afKeys = {
  all: ['agentflow'] as const,
  runtime: {
    all: ['agentflow', 'runtime'] as const,
    status: () => ['agentflow', 'runtime', 'status'] as const,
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
