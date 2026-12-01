export interface AgentFlowRuntime {
  id: string
  name: string
  status: 'disconnected' | 'connected' | 'error'
  last_heartbeat: string | null
  created_at: string
  updated_at: string
}

export interface AgentFlowRuntimePairResponse extends AgentFlowRuntime {
  pairing_token: string
}

export interface AgentFlowRuntimeTools {
  tools: string[]
}

export interface AgentFlowWorktree {
  id: string
  runtime_id: string
  repo_path: string
  worktree_path: string
  branch: string
  slug: string
  status: string
  dirty: boolean
  verify_status: string
  verify_result: Record<string, unknown> | null
  verify_updated_at: string | null
  created_at: string
  updated_at: string
}

export type AgentFlowWorktreeActionKind = 'verify' | 'build_review_bundle' | 'open_ide'
export type AgentFlowWorktreeActionStatus = 'pending' | 'running' | 'succeeded' | 'failed'

export interface AgentFlowWorktreeAction {
  id: string
  runtime_id: string
  worktree_id: string
  kind: AgentFlowWorktreeActionKind
  status: AgentFlowWorktreeActionStatus
  args: Record<string, unknown>
  result: Record<string, unknown> | null
  error: string | null
  created_at: string
  started_at: string | null
  completed_at: string | null
}

export interface AgentFlowAgent {
  id: string
  name: string
  description: string | null
  role: string
  engine: string
  provider_id: string | null
  model: string | null
  system_instructions: string | null
  capabilities: string[]
  permissions: Record<string, unknown>
  workspace_permissions: Record<string, unknown>
  timeout_seconds: number
  retry_policy: Record<string, unknown>
  enabled: boolean
  created_at: string
  updated_at: string
}

export interface AgentFlowProvider {
  id: string
  name: string
  type: string
  config_schema: Record<string, unknown>
  enabled: boolean
  created_at: string
  updated_at: string
}

export interface AgentFlowWorkflow {
  id: string
  name: string
  mode: 'manual' | 'automated' | 'dag'
  definition: Record<string, unknown>
  created_at: string
  updated_at: string
}

export interface AgentFlowRun {
  id: string
  workflow_id: string
  runtime_id: string | null
  workspace_id: string | null
  status: string
  current_step_id: string | null
  input_artifact_ref: string | null
  output_artifact_ref: string | null
  created_at: string
  updated_at: string
  completed_at: string | null
}

export interface AgentFlowRunStep {
  id: string
  run_id: string
  step_id: string
  agent_id: string | null
  status: string
  input_artifact_ref: string | null
  output_artifact_ref: string | null
  error_summary: string | null
  started_at: string | null
  completed_at: string | null
  retry_count: number
}

export interface AgentFlowApproval {
  id: string
  run_id: string
  step_id: string
  action: string
  risk_level: 'low' | 'medium' | 'high' | 'critical'
  status: string
  requested_at: string
  resolved_at: string | null
  resolved_by: string | null
  resolution_note: string | null
}

export interface AgentFlowWorkspace {
  id: string
  runtime_id: string
  name: string
  path: string
  git_remote: string | null
  default_branch: string | null
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface AgentFlowMCPServer {
  id: string
  name: string
  transport: 'stdio' | 'sse' | 'http'
  config: Record<string, unknown>
  enabled: boolean
  allowed_tools: string[]
  created_at: string
  updated_at: string
}

export interface AgentFlowSkill {
  id: string
  name: string
  description: string | null
  version: string | null
  config: Record<string, unknown>
  permissions: Record<string, unknown>
  enabled: boolean
  source_path: string | null
  created_at: string
  updated_at: string
}

export interface AgentFlowSettings {
  runtime_pairing_enabled: boolean
  execution_timeout_default: number
  output_limit_mb_default: number
  max_steps_per_workflow: number
  max_retries_default: number
  artifact_retention_days: number
}

// Real-time event types
export type RunEventType =
  | 'run.started'
  | 'run.status_changed'
  | 'run.cancelled'
  | 'step.created'
  | 'step.status_changed'
  | 'approval.requested'
  | 'approval.resolved'
  | 'workflow.advanced'
  | 'workflow.completed'
  | 'connected'

export interface RunEvent {
  type: RunEventType
  run_id: string
  timestamp: string
  data: Record<string, unknown>
}

export interface RunStartedEventData {
  workflow_id: string
  initial_step_id: string
}

export interface RunStatusChangedEventData {
  old_status: string
  new_status: string
  current_step_id: string | null
}

export interface StepCreatedEventData {
  step_id: string
  step_db_id: string
  agent_id: string | null
}

export interface StepStatusChangedEventData {
  step_id: string
  step_db_id: string
  old_status: string
  new_status: string
  error_summary: string | null
  retry_count: number
}

export interface ApprovalRequestedEventData {
  approval_id: string
  step_id: string
  action: string
  risk_level: 'low' | 'medium' | 'high' | 'critical'
}

export interface ApprovalResolvedEventData {
  step_id: string
  approved: boolean
}

export interface WorkflowAdvancedEventData {
  completed_step_id: string
  next_step_ids: string[]
}

export interface WorkflowCompletedEventData {
  output_artifact_ref: string | null
}

export type RunCancelledEventData = Record<string, never>

export interface ConnectedEventData {
  run_ids: string[]
}

// Run status enum for UI
export type RunStatus =
  | 'pending'
  | 'queued'
  | 'running'
  | 'paused'
  | 'waiting_approval'
  | 'waiting_retry'
  | 'retrying'
  | 'completed'
  | 'succeeded'
  | 'failed'
  | 'cancelled'

export type StepStatus =
  | 'pending'
  | 'queued'
  | 'running'
  | 'waiting_approval'
  | 'waiting_retry'
  | 'completed'
  | 'succeeded'
  | 'failed'
  | 'skipped'
  | 'cancelled'

export type ApprovalStatus = 'pending' | 'approved' | 'rejected'

// Extended types for UI
export interface RunWithDetails extends AgentFlowRun {
  steps: AgentFlowRunStep[]
  approvals: AgentFlowApproval[]
  workflow?: AgentFlowWorkflow
}

export interface StepWithAgent extends AgentFlowRunStep {
  agent?: AgentFlowAgent
}