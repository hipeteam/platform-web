import { describe, expect, it } from 'vitest'
import { isRuntimeOnline, validateAgentForm, validateProviderForm, validateWorkflowDryRun, validateWorkflowForm } from './schemas'
import { buildMiniDevDepartmentWorkflow } from './templates'

describe('isRuntimeOnline', () => {
  const now = new Date('2026-12-01T10:00:00.000Z')

  it('treats a heartbeat within 30 seconds as online', () => {
    expect(isRuntimeOnline('2026-12-01T09:59:30.000Z', now)).toBe(true)
  })

  it('treats missing, invalid, and stale heartbeats as offline', () => {
    expect(isRuntimeOnline(null, now)).toBe(false)
    expect(isRuntimeOnline('not-a-date', now)).toBe(false)
    expect(isRuntimeOnline('2026-12-01T09:59:29.000Z', now)).toBe(false)
  })
})

describe('validateAgentForm', () => {
  it('accepts valid agent payload', () => {
    const result = validateAgentForm({
      name: 'Planner',
      description: '',
      role: 'planner',
      engine: 'gemini',
      provider_id: '',
      model: 'gemini-2.5-pro',
      system_instructions: '',
      capabilitiesText: 'read, plan',
      timeout_seconds: 300,
      enabled: true,
    })
    expect(result.valid).toBe(true)
    expect(result.errors).toEqual({})
  })

  it('rejects missing name, role, or invalid timeout', () => {
    const result = validateAgentForm({
      name: ' ',
      description: '',
      role: '',
      engine: 'gemini',
      provider_id: '',
      model: '',
      system_instructions: '',
      capabilitiesText: '',
      timeout_seconds: 1,
      enabled: true,
    })
    expect(result.valid).toBe(false)
    expect(result.errors.name).toBeTruthy()
    expect(result.errors.role).toBeTruthy()
    expect(result.errors.timeout_seconds).toBeTruthy()
  })
})

describe('validateProviderForm', () => {
  it('accepts type "ai-hub" without config schema', () => {
    const result = validateProviderForm({
      name: 'AI Hub',
      type: 'ai-hub',
      configSchema: '',
      enabled: true,
    })
    expect(result.valid).toBe(true)
    expect(result.errors).toEqual({})
  })

  it('accepts type "ai-hub" case-insensitive', () => {
    const result = validateProviderForm({
      name: 'AI Hub',
      type: 'AI-HUB',
      configSchema: '',
      enabled: true,
    })
    expect(result.valid).toBe(true)
  })

  it('rejects missing name or type', () => {
    const result = validateProviderForm({
      name: '',
      type: '',
      configSchema: '',
      enabled: true,
    })
    expect(result.valid).toBe(false)
    expect(result.errors.name).toBeTruthy()
    expect(result.errors.type).toBeTruthy()
  })

  it('validates config schema JSON for non-ai-hub types', () => {
    const result = validateProviderForm({
      name: 'Gemini',
      type: 'gemini',
      configSchema: 'not-json',
      enabled: true,
    })
    expect(result.valid).toBe(false)
    expect(result.errors.configSchema).toBeTruthy()
  })
})

describe('validateWorkflowForm', () => {
  it('requires name and at least one named step', () => {
    const empty = validateWorkflowForm({
      name: '',
      mode: 'manual',
      description: '',
      steps: [],
    })
    expect(empty.valid).toBe(false)
    expect(empty.errors.name).toBeTruthy()
    expect(empty.errors.steps).toBeTruthy()

    const badStep = validateWorkflowForm({
      name: 'Deploy',
      mode: 'automated',
      description: '',
      steps: [
        { id: 'step_1', name: ' ', agent_id: '', prompt_template: '', requires_approval: false },
      ],
    })
    expect(badStep.valid).toBe(false)
    expect(badStep.errors.stepErrors[0]).toBeTruthy()
  })
})

describe('validateWorkflowDryRun', () => {
  it('detects duplicate step IDs and groups parallel stages', () => {
    const dup = validateWorkflowDryRun(
      {
        name: 'CI',
        mode: 'automated',
        description: '',
        steps: [
          { id: 's1', name: 'Lint', agent_id: 'a1', prompt_template: '', requires_approval: false, parallel_group: 'checks' },
          { id: 's1', name: 'Test', agent_id: 'a1', prompt_template: '{{steps.missing.output}}', requires_approval: false, parallel_group: 'checks' },
        ],
      },
      new Set(['a1']),
    )
    expect(dup.ok).toBe(false)
    expect(dup.errors.some((e) => e.includes('s1'))).toBe(true)
    expect(dup.warnings.some((w) => w.includes('missing'))).toBe(true)
    expect(dup.stages).toEqual([{ label: 'Song song: checks', stepIds: ['s1', 's1'] }])
  })

  it('validates mini dev department template with loop and approval', () => {
    const wf = buildMiniDevDepartmentWorkflow({
      planner: 'a1',
      coder: 'a2',
      tester: 'a3',
      reviewer: 'a4',
    })
    const report = validateWorkflowDryRun(
      {
        name: wf.name,
        mode: wf.mode,
        description: wf.definition.description,
        steps: wf.definition.steps.map((s) => ({
          id: s.id,
          name: s.name,
          agent_id: s.agent_id ?? '',
          prompt_template: s.prompt_template ?? '',
          requires_approval: s.requires_approval,
          on_fail_goto: s.on_fail_goto,
          max_loops: s.max_loops,
        })),
      },
      new Set(['a1', 'a2', 'a3', 'a4']),
    )
    expect(report.ok).toBe(true)
    expect(report.errors).toEqual([])
    expect(report.warnings).toEqual([])
    expect(report.stages).toHaveLength(4)
  })
})
