import { describe, expect, it } from 'vitest'
import { buildWorktreeReviewWorkflow } from './templates'

describe('buildWorktreeReviewWorkflow', () => {
  const build = () =>
    buildWorktreeReviewWorkflow({
      implementer: 'agent-implementer',
      tester: 'agent-tester',
      reviewer: 'agent-reviewer',
    })

  it('creates the required acyclic review DAG', () => {
    const steps = build().definition.steps
    const byId = new Map(steps.map((step) => [step.id, step]))
    const visited = new Set<string>()
    const visiting = new Set<string>()

    const visit = (id: string) => {
      if (visiting.has(id)) throw new Error(`Cycle at ${id}`)
      if (visited.has(id)) return
      visiting.add(id)
      const step = byId.get(id)
      if (!step) throw new Error(`Missing step ${id}`)
      for (const dependency of step.depends_on) {
        expect(byId.has(dependency)).toBe(true)
        visit(dependency)
      }
      visiting.delete(id)
      visited.add(id)
    }

    for (const step of steps) visit(step.id)
    expect(steps.map((step) => step.id)).toEqual([
      'create_worktree',
      'handoff_or_auto_impl',
      'verify',
      'validate_no_git_ops',
      'review_bundle',
      'model_review',
      'human_approval',
      'merge_ready',
    ])
  })

  it('adds a deterministic diff guard for git push, merge, and rebase', () => {
    const steps = build().definition.steps
    const validate = steps.find((step) => step.id === 'validate_no_git_ops')

    expect(validate?.depends_on).toEqual(['verify'])
    expect(validate?.prompt_template).toContain('git push')
    expect(validate?.prompt_template).toContain('git merge')
    expect(validate?.prompt_template).toContain('git rebase')
    expect(validate?.prompt_template).toContain('{{steps.verify.output}}')
  })

  it('makes model review depend on deterministic gates and the bundle only', () => {
    const steps = build().definition.steps
    const review = steps.find((step) => step.id === 'model_review')

    expect(review?.depends_on).toEqual(['verify', 'review_bundle'])
    expect(review?.prompt_template).toContain('{{steps.review_bundle.output}}')
    expect(review?.prompt_template).not.toContain('{{steps.handoff_or_auto_impl.output}}')
  })

  it('can use an existing coder agent for the automatic implementation step', () => {
    const workflow = buildWorktreeReviewWorkflow({ coder: 'agent-coder', tester: 'agent-tester' }, 'auto')
    const implementation = workflow.definition.steps.find((step) => step.id === 'handoff_or_auto_impl')

    expect(implementation?.agent_id).toBe('agent-coder')
    expect(implementation?.requires_approval).toBe(false)
  })

  it('does not define an automatic git push or merge operation', () => {
    const steps = build().definition.steps

    expect(steps.map((step) => step.id)).not.toContain('git_push')
    expect(steps.map((step) => step.id)).not.toContain('git_merge')
    expect(steps.some((step) => 'tool' in step || 'command' in step)).toBe(false)
  })
})
