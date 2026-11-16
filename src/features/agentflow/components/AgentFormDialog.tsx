import { useEffect, useState, type FormEvent } from 'react'
import { FormControlLabel, MenuItem, Stack, Switch, TextField } from '@mui/material'
import { EntityFormDialog } from '@/features/admin'
import type { AgentFlowAgent, AgentFlowProvider } from '../types'
import { validateAgentForm, type AgentFormErrors, type AgentFormValues } from '../schemas'
import type { AgentCreatePayload } from '../api'

interface AgentFormDialogProps {
  open: boolean
  agent: AgentFlowAgent | null
  providers: AgentFlowProvider[]
  loading?: boolean
  errorMessage?: string | null
  onSubmit: (payload: AgentCreatePayload) => Promise<void>
  onClose: () => void
}

const DEFAULT_VALUES: AgentFormValues = {
  name: '',
  description: '',
  role: 'executor',
  engine: 'gemini',
  provider_id: '',
  model: '',
  system_instructions: '',
  capabilitiesText: '',
  timeout_seconds: 300,
  enabled: true,
}

function toFormValues(agent: AgentFlowAgent | null): AgentFormValues {
  if (!agent) return DEFAULT_VALUES
  return {
    name: agent.name,
    description: agent.description ?? '',
    role: agent.role,
    engine: agent.engine,
    provider_id: agent.provider_id ?? '',
    model: agent.model ?? '',
    system_instructions: agent.system_instructions ?? '',
    capabilitiesText: agent.capabilities.join(', '),
    timeout_seconds: agent.timeout_seconds ?? 300,
    enabled: agent.enabled,
  }
}

export function AgentFormDialog({
  open,
  agent,
  providers,
  loading = false,
  errorMessage,
  onSubmit,
  onClose,
}: AgentFormDialogProps) {
  const [values, setValues] = useState<AgentFormValues>(() => toFormValues(agent))
  const [errors, setErrors] = useState<AgentFormErrors>({})
  const [dirty, setDirty] = useState(false)

  useEffect(() => {
    if (open) {
      setValues(toFormValues(agent))
      setErrors({})
      setDirty(false)
    }
  }, [open, agent])

  const updateField = <K extends keyof AgentFormValues>(key: K, val: AgentFormValues[K]) => {
    setValues((prev) => ({ ...prev, [key]: val }))
    setDirty(true)
    if (errors[key]) {
      setErrors((prev) => ({ ...prev, [key]: undefined }))
    }
  }

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const check = validateAgentForm(values)
    if (!check.valid) {
      setErrors(check.errors)
      return
    }

    const capabilities = values.capabilitiesText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)

    await onSubmit({
      name: values.name.trim(),
      description: values.description.trim() || null,
      role: values.role.trim(),
      engine: values.engine.trim(),
      provider_id: values.provider_id || null,
      model: values.model.trim() || null,
      system_instructions: values.system_instructions.trim() || null,
      capabilities,
      permissions: agent?.permissions ?? {},
      workspace_permissions: agent?.workspace_permissions ?? {},
      timeout_seconds: Number(values.timeout_seconds) || 300,
      retry_policy: agent?.retry_policy ?? {},
      enabled: values.enabled,
    })
  }

  return (
    <EntityFormDialog
      open={open}
      title={agent ? `Sửa Agent: ${agent.name}` : 'Thêm Agent'}
      submitLabel={agent ? 'Cập nhật' : 'Tạo Agent'}
      maxWidth="sm"
      loading={loading}
      dirty={dirty}
      errorMessage={errorMessage}
      onSubmit={handleSubmit}
      onClose={onClose}
    >
      <Stack spacing={2} sx={{ pt: 0.5 }}>
        <TextField
          label="Tên Agent"
          required
          size="small"
          fullWidth
          value={values.name}
          onChange={(e) => updateField('name', e.target.value)}
          error={Boolean(errors.name)}
          helperText={errors.name}
          disabled={loading}
        />

        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
          <TextField
            label="Vai trò"
            required
            size="small"
            fullWidth
            value={values.role}
            onChange={(e) => updateField('role', e.target.value)}
            error={Boolean(errors.role)}
            helperText={errors.role}
            placeholder="vd: planner, coder, reviewer"
            disabled={loading}
          />
          <TextField
            select
            label="Engine"
            required
            size="small"
            fullWidth
            value={values.engine}
            onChange={(e) => updateField('engine', e.target.value)}
            error={Boolean(errors.engine)}
            helperText={errors.engine}
            disabled={loading}
          >
            <MenuItem value="gemini">Gemini</MenuItem>
            <MenuItem value="claude">Claude</MenuItem>
            <MenuItem value="codex">Codex</MenuItem>
            <MenuItem value="custom">Custom</MenuItem>
          </TextField>
        </Stack>

        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
          <TextField
            select
            label="Provider"
            size="small"
            fullWidth
            value={values.provider_id}
            onChange={(e) => updateField('provider_id', e.target.value)}
            disabled={loading}
          >
            <MenuItem value="">Mặc định</MenuItem>
            {providers.map((p) => (
              <MenuItem key={p.id} value={p.id}>
                {p.name} ({p.type})
              </MenuItem>
            ))}
          </TextField>
          <TextField
            label="Model"
            size="small"
            fullWidth
            value={values.model}
            onChange={(e) => updateField('model', e.target.value)}
            placeholder="vd: gemini-2.5-pro"
            disabled={loading}
          />
        </Stack>

        <TextField
          label="Mô tả"
          size="small"
          fullWidth
          value={values.description}
          onChange={(e) => updateField('description', e.target.value)}
          disabled={loading}
        />

        <TextField
          label="System Instructions"
          size="small"
          fullWidth
          multiline
          minRows={3}
          maxRows={6}
          value={values.system_instructions}
          onChange={(e) => updateField('system_instructions', e.target.value)}
          disabled={loading}
        />

        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
          <TextField
            label="Capabilities (cách nhau bằng dấu phẩy)"
            size="small"
            fullWidth
            value={values.capabilitiesText}
            onChange={(e) => updateField('capabilitiesText', e.target.value)}
            placeholder="read, edit, test"
            disabled={loading}
          />
          <TextField
            label="Timeout (giây)"
            type="number"
            size="small"
            sx={{ width: { sm: 160 } }}
            value={values.timeout_seconds}
            onChange={(e) => updateField('timeout_seconds', Number(e.target.value))}
            error={Boolean(errors.timeout_seconds)}
            helperText={errors.timeout_seconds}
            disabled={loading}
          />
        </Stack>

        <FormControlLabel
          control={
            <Switch
              checked={values.enabled}
              onChange={(e) => updateField('enabled', e.target.checked)}
              disabled={loading}
            />
          }
          label="Kích hoạt Agent"
        />
      </Stack>
    </EntityFormDialog>
  )
}
