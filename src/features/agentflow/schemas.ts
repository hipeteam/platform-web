const RUNTIME_ONLINE_WINDOW_MS = 30_000

export function isRuntimeOnline(lastHeartbeat: string | null, now = new Date()): boolean {
  if (!lastHeartbeat) return false
  const heartbeatTime = Date.parse(lastHeartbeat)
  return Number.isFinite(heartbeatTime) && now.getTime() - heartbeatTime <= RUNTIME_ONLINE_WINDOW_MS
}

export interface AgentFormValues {
  name: string
  description: string
  role: string
  engine: string
  provider_id: string
  model: string
  system_instructions: string
  capabilitiesText: string
  timeout_seconds: number
  enabled: boolean
}

export type AgentFormErrors = Partial<Record<keyof AgentFormValues, string>>

export function validateAgentForm(values: AgentFormValues): {
  valid: boolean
  errors: AgentFormErrors
} {
  const errors: AgentFormErrors = {}

  if (!values.name.trim()) {
    errors.name = 'Tên agent là bắt buộc.'
  } else if (values.name.trim().length < 2) {
    errors.name = 'Tên agent tối thiểu 2 ký tự.'
  }

  if (!values.role.trim()) {
    errors.role = 'Vai trò là bắt buộc.'
  }

  if (!values.engine.trim()) {
    errors.engine = 'Engine là bắt buộc.'
  }

  if (!Number.isFinite(values.timeout_seconds) || values.timeout_seconds < 5 || values.timeout_seconds > 3600) {
    errors.timeout_seconds = 'Timeout phải từ 5 đến 3600 giây.'
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  }
}

export interface ProviderFormValues {
  name: string
  type: string
  configSchema: string
  enabled: boolean
}

export type ProviderFormErrors = Partial<Record<keyof ProviderFormValues, string>>

export function validateProviderForm(values: ProviderFormValues): {
  valid: boolean
  errors: ProviderFormErrors
} {
  const errors: ProviderFormErrors = {}

  if (!values.name.trim()) {
    errors.name = 'Tên nhà cung cấp là bắt buộc.'
  }

  if (!values.type.trim()) {
    errors.type = 'Loại nhà cung cấp là bắt buộc.'
  }

  const isAiHub = values.type.trim().toLowerCase() === 'ai-hub'
  if (!isAiHub && values.configSchema.trim()) {
    try {
      JSON.parse(values.configSchema)
    } catch {
      errors.configSchema = 'config_schema phải là JSON hợp lệ.'
    }
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  }
}

export interface WorkflowStepDraft {
  id: string
  name: string
  agent_id: string
  prompt_template: string
  requires_approval: boolean
  condition?: string
  parallel_group?: string
  on_fail_goto?: string
  max_loops?: number
}

export interface WorkflowDryRunReport {
  ok: boolean
  warnings: string[]
  errors: string[]
  stages: { label: string; stepIds: string[] }[]
}

export interface WorkflowFormValues {
  name: string
  mode: 'manual' | 'automated' | 'dag'
  description: string
  steps: WorkflowStepDraft[]
}

export type WorkflowFormErrors = {
  name?: string
  steps?: string
  stepErrors: Record<number, string>
}

export function validateWorkflowForm(values: WorkflowFormValues): {
  valid: boolean
  errors: WorkflowFormErrors
} {
  const errors: WorkflowFormErrors = { stepErrors: {} }

  if (!values.name.trim()) {
    errors.name = 'Tên workflow là bắt buộc.'
  }

  if (values.steps.length === 0) {
    errors.steps = 'Workflow cần ít nhất 1 bước.'
  } else {
    values.steps.forEach((step, idx) => {
      if (!step.name.trim()) {
        errors.stepErrors[idx] = 'Tên bước không được để trống.'
      }
    })
  }

  const hasStepErrors = Object.keys(errors.stepErrors).length > 0
  return {
    valid: !errors.name && !errors.steps && !hasStepErrors,
    errors,
  }
}

export function validateWorkflowDryRun(
  values: WorkflowFormValues,
  knownAgentIds: ReadonlySet<string>,
): WorkflowDryRunReport {
  const errors: string[] = []
  const warnings: string[] = []
  const base = validateWorkflowForm(values)
  if (!base.valid) {
    if (base.errors.name) errors.push(base.errors.name)
    if (base.errors.steps) errors.push(base.errors.steps)
    for (const msg of Object.values(base.errors.stepErrors)) {
      errors.push(msg)
    }
  }

  const seenIds = new Set<string>()
  const stages: { label: string; stepIds: string[] }[] = []

  values.steps.forEach((step, idx) => {
    const stepId = step.id.trim() || `step_${idx + 1}`
    if (seenIds.has(stepId)) {
      errors.push(`Trùng mã bước "${stepId}" tại bước #${idx + 1}.`)
    }

    if (step.agent_id && knownAgentIds.size > 0 && !knownAgentIds.has(step.agent_id)) {
      warnings.push(`Bước "${step.name || stepId}" tham chiếu agent không còn tồn tại.`)
    }
    if (!step.agent_id) {
      warnings.push(`Bước "${step.name || stepId}" chưa gán agent thực thi.`)
    }

    const matches = step.prompt_template.matchAll(/\{\{\s*steps\.([a-zA-Z0-9_-]+)\./g)
    for (const m of matches) {
      const refId = m[1]
      if (!seenIds.has(refId)) {
        warnings.push(`Bước "${step.name || stepId}" tham chiếu biến từ "${refId}" chưa chạy trước đó.`)
      }
    }

    if (step.on_fail_goto?.trim()) {
      const targetId = step.on_fail_goto.trim()
      if (!seenIds.has(targetId) && targetId !== stepId) {
        errors.push(`Bước "${step.name || stepId}" cấu hình quay về bước "${targetId}" chưa chạy trước đó.`)
      }
      const loops = step.max_loops ?? 2
      if (!Number.isFinite(loops) || loops < 1 || loops > 10) {
        errors.push(`Số vòng lặp tối đa tại bước "${step.name || stepId}" phải từ 1 đến 10.`)
      }
    }

    seenIds.add(stepId)

    const group = step.parallel_group?.trim()
    if (group) {
      const last = stages[stages.length - 1]
      if (last && last.label === `Song song: ${group}`) {
        last.stepIds.push(stepId)
      } else {
        stages.push({ label: `Song song: ${group}`, stepIds: [stepId] })
      }
    } else {
      stages.push({ label: `Tuần tự #${stages.length + 1}`, stepIds: [stepId] })
    }
  })

  return {
    ok: errors.length === 0,
    warnings,
    errors,
    stages,
  }
}
