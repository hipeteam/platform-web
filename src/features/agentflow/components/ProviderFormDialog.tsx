import { useEffect, useState, type FormEvent } from 'react'
import { FormControlLabel, Stack, Switch, TextField, Typography, Alert } from '@mui/material'
import { EntityFormDialog } from '@/features/admin'
import type { AgentFlowProvider } from '../types'
import type { ProviderCreatePayload, ProviderUpdatePayload } from '../api'

interface ProviderFormDialogProps {
  open: boolean
  provider: AgentFlowProvider | null
  loading?: boolean
  errorMessage?: string | null
  onSubmit: (payload: ProviderCreatePayload | ProviderUpdatePayload, isEdit: boolean) => Promise<void>
  onClose: () => void
}

const DEFAULT_VALUES = {
  name: '',
  type: '',
  configSchema: '',
  enabled: true,
}

function toFormValues(provider: AgentFlowProvider | null) {
  if (!provider) return DEFAULT_VALUES
  return {
    name: provider.name,
    type: provider.type,
    configSchema: typeof provider.config_schema === 'string' ? provider.config_schema : JSON.stringify(provider.config_schema ?? {}, null, 2),
    enabled: provider.enabled,
  }
}

const isAiHub = (type: string) => type.trim().toLowerCase() === 'ai-hub'

export function ProviderFormDialog({
  open,
  provider,
  loading = false,
  errorMessage,
  onSubmit,
  onClose,
}: ProviderFormDialogProps) {
  const [values, setValues] = useState(() => toFormValues(provider))
  const [errors, setErrors] = useState<Partial<Record<keyof typeof DEFAULT_VALUES, string>>>({})
  const [dirty, setDirty] = useState(false)
  const isEdit = Boolean(provider)

  useEffect(() => {
    if (open) {
      setValues(toFormValues(provider))
      setErrors({})
      setDirty(false)
    }
  }, [open, provider])

  const updateField = <K extends keyof typeof DEFAULT_VALUES>(key: K, val: (typeof DEFAULT_VALUES)[K]) => {
    setValues((prev) => ({ ...prev, [key]: val }))
    setDirty(true)
    if (errors[key]) {
      setErrors((prev) => ({ ...prev, [key]: undefined }))
    }
  }

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const next: Partial<Record<keyof typeof DEFAULT_VALUES, string>> = {}
    if (!values.name.trim()) next.name = 'Tên nhà cung cấp là bắt buộc.'
    if (!values.type.trim()) next.type = 'Loại nhà cung cấp là bắt buộc.'
    if (!isAiHub(values.type) && values.configSchema.trim()) {
      try { JSON.parse(values.configSchema) } catch { next.configSchema = 'config_schema phải là JSON hợp lệ.' }
    }
    if (Object.keys(next).length > 0) {
      setErrors(next)
      return
    }

    await onSubmit({
      name: values.name.trim(),
      type: values.type.trim(),
      config_schema: isAiHub(values.type) ? {} : (values.configSchema.trim() ? JSON.parse(values.configSchema) : {}),
      enabled: values.enabled,
    } as ProviderCreatePayload | ProviderUpdatePayload, isEdit)
  }

  const aiHubType = isAiHub(values.type)

  return (
    <EntityFormDialog
      open={open}
      title={isEdit ? `Sửa Nhà Cung Cấp: ${provider?.name}` : 'Thêm Nhà Cung Cấp'}
      submitLabel={isEdit ? 'Cập nhật' : 'Tạo Nhà Cung Cấp'}
      maxWidth="sm"
      loading={loading}
      dirty={dirty}
      errorMessage={errorMessage}
      onSubmit={handleSubmit}
      onClose={onClose}
    >
      <Stack spacing={2} sx={{ pt: 0.5 }}>
        <TextField
          label="Tên"
          required
          size="small"
          fullWidth
          value={values.name}
          onChange={(e) => updateField('name', e.target.value)}
          error={Boolean(errors.name)}
          helperText={errors.name}
          disabled={loading}
        />
        <TextField
          label="Loại (ví dụ: gemini, claude, openai, ai-hub)"
          required
          size="small"
          fullWidth
          value={values.type}
          onChange={(e) => updateField('type', e.target.value)}
          error={Boolean(errors.type)}
          helperText={errors.type}
          disabled={loading}
        />
        {!aiHubType && (
          <TextField
            label="Config Schema (JSON, tùy chọn)"
            size="small"
            fullWidth
            multiline
            minRows={3}
            value={values.configSchema}
            onChange={(e) => updateField('configSchema', e.target.value)}
            error={Boolean(errors.configSchema)}
            helperText={errors.configSchema}
            disabled={loading}
          />
        )}
        {aiHubType && (
          <Alert severity="info" variant="filled" sx={{ mb: 1 }}>
            Loại "ai-hub" sử dụng AI Hub nội bộ. Config schema và API key không cần thiết.
          </Alert>
        )}
        <FormControlLabel
          control={<Switch checked={values.enabled} onChange={(e) => updateField('enabled', e.target.checked)} disabled={loading} />}
          label="Kích hoạt nhà cung cấp"
        />
        <Typography variant="caption" color="text.secondary">
          Nếu chỉnh sửa, chỉ các trường được gửi đi sẽ được cập nhật.
        </Typography>
      </Stack>
    </EntityFormDialog>
  )
}
