import { useEffect, useState, type FormEvent } from 'react'
import {
  Alert,
  Box,
  Button,
  FormControlLabel,
  IconButton,
  MenuItem,
  Paper,
  Stack,
  Switch,
  TextField,
  Typography,
} from '@mui/material'
import { Add, ArrowDownward, ArrowUpward, DeleteOutline } from '@mui/icons-material'
import { EntityFormDialog } from '@/features/admin'
import type { AgentFlowAgent, AgentFlowWorkflow } from '../types'
import type { WorkflowCreatePayload } from '../api'
import {
  validateWorkflowDryRun,
  validateWorkflowForm,
  type WorkflowDryRunReport,
  type WorkflowFormErrors,
  type WorkflowFormValues,
  type WorkflowStepDraft,
} from '../schemas'

interface WorkflowFormDialogProps {
  open: boolean
  workflow: AgentFlowWorkflow | null
  initialMode?: 'create' | 'edit' | 'duplicate'
  agents: AgentFlowAgent[]
  loading?: boolean
  errorMessage?: string | null
  onSubmit: (payload: WorkflowCreatePayload) => Promise<void>
  onClose: () => void
}

function makeStep(index: number): WorkflowStepDraft {
  return {
    id: `step_${index + 1}`,
    name: `Bước ${index + 1}`,
    agent_id: '',
    prompt_template: '',
    requires_approval: false,
  }
}

function parseSteps(workflow: AgentFlowWorkflow | null): WorkflowStepDraft[] {
  const rawSteps = workflow?.definition?.steps
  if (!Array.isArray(rawSteps) || rawSteps.length === 0) {
    return [makeStep(0)]
  }
  return rawSteps.map((s, idx) => {
    const obj = (s && typeof s === 'object' ? s : {}) as Record<string, unknown>
    return {
      id: typeof obj.id === 'string' && obj.id ? obj.id : `step_${idx + 1}`,
      name: typeof obj.name === 'string' ? obj.name : `Bước ${idx + 1}`,
      agent_id: typeof obj.agent_id === 'string' ? obj.agent_id : '',
      prompt_template: typeof obj.prompt_template === 'string' ? obj.prompt_template : '',
      requires_approval: Boolean(obj.requires_approval),
      condition: typeof obj.condition === 'string' ? obj.condition : '',
      parallel_group: typeof obj.parallel_group === 'string' ? obj.parallel_group : '',
      on_fail_goto: typeof obj.on_fail_goto === 'string' ? obj.on_fail_goto : '',
      max_loops: typeof obj.max_loops === 'number' ? obj.max_loops : 2,
    }
  })
}

function toFormValues(
  workflow: AgentFlowWorkflow | null,
  initialMode: 'create' | 'edit' | 'duplicate',
): WorkflowFormValues {
  if (!workflow) {
    return {
      name: '',
      mode: 'manual',
      description: '',
      steps: [makeStep(0)],
    }
  }
  const desc = typeof workflow.definition?.description === 'string' ? workflow.definition.description : ''
  return {
    name: initialMode === 'duplicate' ? `${workflow.name} (bản sao)` : workflow.name,
    mode: workflow.mode,
    description: desc,
    steps: parseSteps(workflow),
  }
}

export function WorkflowFormDialog({
  open,
  workflow,
  initialMode = 'create',
  agents,
  loading = false,
  errorMessage,
  onSubmit,
  onClose,
}: WorkflowFormDialogProps) {
  const [values, setValues] = useState<WorkflowFormValues>(() => toFormValues(workflow, initialMode))
  const [errors, setErrors] = useState<WorkflowFormErrors>({ stepErrors: {} })
  const [dirty, setDirty] = useState(false)
  const [dryRunReport, setDryRunReport] = useState<WorkflowDryRunReport | null>(null)

  useEffect(() => {
    if (open) {
      setValues(toFormValues(workflow, initialMode))
      setErrors({ stepErrors: {} })
      setDirty(initialMode === 'duplicate')
      setDryRunReport(null)
    }
  }, [open, workflow, initialMode])

  const updateStep = (index: number, patch: Partial<WorkflowStepDraft>) => {
    setValues((prev) => ({
      ...prev,
      steps: prev.steps.map((s, i) => (i === index ? { ...s, ...patch } : s)),
    }))
    setDirty(true)
    if (errors.stepErrors[index]) {
      setErrors((prev) => {
        const nextStepErrors = { ...prev.stepErrors }
        delete nextStepErrors[index]
        return { ...prev, stepErrors: nextStepErrors }
      })
    }
  }

  const moveStep = (index: number, dir: -1 | 1) => {
    const target = index + dir
    if (target < 0 || target >= values.steps.length) return
    setValues((prev) => {
      const next = [...prev.steps]
      const [item] = next.splice(index, 1)
      next.splice(target, 0, item)
      return { ...prev, steps: next }
    })
    setDirty(true)
  }

  const removeStep = (index: number) => {
    setValues((prev) => ({
      ...prev,
      steps: prev.steps.filter((_, i) => i !== index),
    }))
    setDirty(true)
  }

  const addStep = () => {
    setValues((prev) => ({
      ...prev,
      steps: [...prev.steps, makeStep(prev.steps.length)],
    }))
    setDirty(true)
  }

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const check = validateWorkflowForm(values)
    if (!check.valid) {
      setErrors(check.errors)
      return
    }

    await onSubmit({
      name: values.name.trim(),
      mode: values.mode,
      definition: {
        ...(workflow?.definition ?? {}),
        description: values.description.trim() || undefined,
        steps: values.steps.map((s, idx) => ({
          id: s.id.trim() || `step_${idx + 1}`,
          name: s.name.trim(),
          agent_id: s.agent_id || null,
          prompt_template: s.prompt_template.trim() || undefined,
          requires_approval: s.requires_approval,
          condition: s.condition?.trim() || undefined,
          parallel_group: s.parallel_group?.trim() || undefined,
          on_fail_goto: s.on_fail_goto?.trim() || undefined,
          max_loops: s.on_fail_goto?.trim() ? s.max_loops ?? 2 : undefined,
        })),
      },
    })
  }

  const dialogTitle =
    initialMode === 'edit' && workflow
      ? `Sửa Workflow: ${workflow.name}`
      : initialMode === 'duplicate'
        ? 'Nhân bản Workflow'
        : 'Tạo Workflow'

  return (
    <EntityFormDialog
      open={open}
      title={dialogTitle}
      submitLabel={initialMode === 'edit' ? 'Cập nhật' : 'Tạo Workflow'}
      maxWidth="md"
      loading={loading}
      dirty={dirty}
      errorMessage={errorMessage}
      onSubmit={handleSubmit}
      onClose={onClose}
    >
      <Stack spacing={2} sx={{ pt: 0.5 }}>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
          <TextField
            label="Tên Workflow"
            required
            size="small"
            fullWidth
            value={values.name}
            onChange={(e) => {
              setValues((p) => ({ ...p, name: e.target.value }))
              setDirty(true)
              if (errors.name) setErrors((p) => ({ ...p, name: undefined }))
            }}
            error={Boolean(errors.name)}
            helperText={errors.name}
            disabled={loading}
          />
          <TextField
            select
            label="Chế độ"
            size="small"
            sx={{ minWidth: { sm: 180 } }}
            value={values.mode}
            onChange={(e) => {
              setValues((p) => ({ ...p, mode: e.target.value as 'manual' | 'automated' | 'dag' }))
              setDirty(true)
            }}
            disabled={loading}
          >
            <MenuItem value="manual">Thủ công</MenuItem>
            <MenuItem value="automated">Tự động</MenuItem>
            <MenuItem value="dag">DAG</MenuItem>
          </TextField>
        </Stack>

        <TextField
          label="Mô tả"
          size="small"
          fullWidth
          value={values.description}
          onChange={(e) => {
            setValues((p) => ({ ...p, description: e.target.value }))
            setDirty(true)
          }}
          disabled={loading}
        />

        <Box>
          <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1 }}>
            <Typography variant="subtitle2" fontWeight={700}>
              Các bước thực thi ({values.steps.length})
            </Typography>
            <Button size="small" startIcon={<Add />} onClick={addStep} disabled={loading}>
              Thêm bước
            </Button>
          </Stack>

          {errors.steps && (
            <Alert severity="error" sx={{ mb: 1.5 }}>
              {errors.steps}
            </Alert>
          )}

          <Stack spacing={1.5}>
            {values.steps.map((step, index) => (
              <Paper
                key={`${step.id}-${index}`}
                variant="outlined"
                sx={{ p: 1.5, borderRadius: 1.5 }}
              >
                <Stack spacing={1.5}>
                  <Stack direction="row" justifyContent="space-between" alignItems="center">
                    <Typography variant="caption" fontWeight={700} color="text.secondary">
                      Bước #{index + 1}
                    </Typography>
                    <Stack direction="row" spacing={0.5}>
                      <IconButton
                        size="small"
                        aria-label={`Di chuyển bước ${index + 1} lên`}
                        disabled={index === 0 || loading}
                        onClick={() => moveStep(index, -1)}
                      >
                        <ArrowUpward fontSize="small" />
                      </IconButton>
                      <IconButton
                        size="small"
                        aria-label={`Di chuyển bước ${index + 1} xuống`}
                        disabled={index === values.steps.length - 1 || loading}
                        onClick={() => moveStep(index, 1)}
                      >
                        <ArrowDownward fontSize="small" />
                      </IconButton>
                      <IconButton
                        size="small"
                        color="error"
                        aria-label={`Xóa bước ${index + 1}`}
                        disabled={values.steps.length <= 1 || loading}
                        onClick={() => removeStep(index)}
                      >
                        <DeleteOutline fontSize="small" />
                      </IconButton>
                    </Stack>
                  </Stack>

                  <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
                    <TextField
                      label="Tên bước"
                      required
                      size="small"
                      fullWidth
                      value={step.name}
                      onChange={(e) => updateStep(index, { name: e.target.value })}
                      error={Boolean(errors.stepErrors[index])}
                      helperText={errors.stepErrors[index]}
                      disabled={loading}
                    />
                    <TextField
                      select
                      label="Agent thực thi"
                      size="small"
                      fullWidth
                      value={step.agent_id}
                      onChange={(e) => updateStep(index, { agent_id: e.target.value })}
                      disabled={loading}
                    >
                      <MenuItem value="">Chưa chọn</MenuItem>
                      {agents.map((a) => (
                        <MenuItem key={a.id} value={a.id}>
                          {a.name} ({a.role})
                        </MenuItem>
                      ))}
                    </TextField>
                  </Stack>

                  <TextField
                    label="Prompt / Input template"
                    size="small"
                    fullWidth
                    multiline
                    minRows={2}
                    value={step.prompt_template}
                    onChange={(e) => updateStep(index, { prompt_template: e.target.value })}
                    placeholder="Nhập hướng dẫn hoặc {{steps.prev.output}}"
                    disabled={loading}
                  />

                  <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
                    <TextField
                      label="Điều kiện rẽ nhánh (tùy chọn)"
                      size="small"
                      fullWidth
                      value={step.condition ?? ''}
                      onChange={(e) => updateStep(index, { condition: e.target.value })}
                      placeholder="vd: steps.step_1.status == 'completed'"
                      disabled={loading}
                    />
                    <TextField
                      label="Nhóm song song (tùy chọn)"
                      size="small"
                      fullWidth
                      value={step.parallel_group ?? ''}
                      onChange={(e) => updateStep(index, { parallel_group: e.target.value })}
                      placeholder="vd: lint-and-test"
                      disabled={loading}
                    />
                  </Stack>

                  <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
                    <TextField
                      select
                      label="Nếu lỗi quay về bước (tùy chọn)"
                      size="small"
                      fullWidth
                      value={step.on_fail_goto ?? ''}
                      onChange={(e) => updateStep(index, { on_fail_goto: e.target.value })}
                      disabled={loading}
                    >
                      <MenuItem value="">Không lặp</MenuItem>
                      {values.steps.slice(0, index + 1).map((prevStep) => (
                        <MenuItem key={prevStep.id} value={prevStep.id}>
                          {prevStep.name} ({prevStep.id})
                        </MenuItem>
                      ))}
                    </TextField>
                    {Boolean(step.on_fail_goto) && (
                      <TextField
                        label="Số vòng lặp tối đa"
                        type="number"
                        size="small"
                        sx={{ width: { sm: 180 } }}
                        value={step.max_loops ?? 2}
                        onChange={(e) => updateStep(index, { max_loops: Number(e.target.value) })}
                        disabled={loading}
                      />
                    )}
                  </Stack>

                  <FormControlLabel
                    control={
                      <Switch
                        size="small"
                        checked={step.requires_approval}
                        onChange={(e) => updateStep(index, { requires_approval: e.target.checked })}
                        disabled={loading}
                      />
                    }
                    label="Yêu cầu phê duyệt trước khi tiếp tục"
                  />
                </Stack>
              </Paper>
            ))}
          </Stack>

          <Stack direction="row" spacing={1} alignItems="center" sx={{ mt: 2 }}>
            <Button
              size="small"
              variant="outlined"
              onClick={() =>
                setDryRunReport(
                  validateWorkflowDryRun(values, new Set(agents.map((a) => a.id))),
                )
              }
              disabled={loading}
            >
              Kiểm tra luồng (Dry-run)
            </Button>
          </Stack>

          {dryRunReport && (
            <Alert
              severity={dryRunReport.errors.length > 0 ? 'error' : dryRunReport.warnings.length > 0 ? 'warning' : 'success'}
              sx={{ mt: 1.5 }}
            >
              <Typography variant="body2" fontWeight={600}>
                {dryRunReport.ok
                  ? `Hợp lệ — ${dryRunReport.stages.length} chặng thực thi`
                  : 'Phát hiện lỗi cấu hình luồng'}
              </Typography>
              {dryRunReport.errors.map((err, i) => (
                <Typography key={`err-${i}`} variant="caption" display="block">
                  • Lỗi: {err}
                </Typography>
              ))}
              {dryRunReport.warnings.map((w, i) => (
                <Typography key={`warn-${i}`} variant="caption" display="block">
                  • Cảnh báo: {w}
                </Typography>
              ))}
              {dryRunReport.stages.length > 0 && (
                <Typography variant="caption" display="block" sx={{ mt: 0.5, fontFamily: 'monospace' }}>
                  {dryRunReport.stages.map((st) => `[${st.label}: ${st.stepIds.join(', ')}]`).join(' → ')}
                </Typography>
              )}
            </Alert>
          )}
        </Box>
      </Stack>
    </EntityFormDialog>
  )
}
