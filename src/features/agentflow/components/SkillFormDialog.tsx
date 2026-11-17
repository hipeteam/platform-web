import { useEffect, useState, type FormEvent } from 'react'
import { FormControlLabel, Stack, Switch, TextField, Typography } from '@mui/material'
import { EntityFormDialog } from '@/features/admin'
import type { AgentFlowSkill } from '../types'
import type { SkillCreatePayload, SkillUpdatePayload } from '../api'

interface SkillFormDialogProps {
  open: boolean
  skill: AgentFlowSkill | null
  loading?: boolean
  errorMessage?: string | null
  onSubmit: (payload: SkillCreatePayload | SkillUpdatePayload, isEdit: boolean) => Promise<void>
  onClose: () => void
}

const DEFAULT_VALUES = {
  name: '',
  description: '',
  version: '',
  config: '',
  enabled: true,
  sourcePath: '',
}

function toFormValues(skill: AgentFlowSkill | null) {
  if (!skill) return DEFAULT_VALUES
  return {
    name: skill.name,
    description: skill.description ?? '',
    version: skill.version ?? '',
    config: typeof skill.config === 'string' ? skill.config : JSON.stringify(skill.config ?? {}, null, 2),
    enabled: skill.enabled,
    sourcePath: skill.source_path ?? '',
  }
}

export function SkillFormDialog({
  open,
  skill,
  loading = false,
  errorMessage,
  onSubmit,
  onClose,
}: SkillFormDialogProps) {
  const [values, setValues] = useState(() => toFormValues(skill))
  const [errors, setErrors] = useState<Partial<Record<keyof typeof DEFAULT_VALUES, string>>>({})
  const [dirty, setDirty] = useState(false)
  const isEdit = Boolean(skill)

  useEffect(() => {
    if (open) {
      setValues(toFormValues(skill))
      setErrors({})
      setDirty(false)
    }
  }, [open, skill])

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
    if (!values.name.trim()) next.name = 'Tên kỹ năng là bắt buộc.'
    if (values.config.trim()) {
      try { JSON.parse(values.config) } catch { next.config = 'config phải là JSON hợp lệ.' }
    }
    if (Object.keys(next).length > 0) {
      setErrors(next)
      return
    }

    await onSubmit({
      name: values.name.trim(),
      description: values.description.trim() || undefined,
      version: values.version.trim() || undefined,
      config: values.config.trim() ? JSON.parse(values.config) : {},
      enabled: values.enabled,
      source_path: values.sourcePath.trim() || undefined,
    } as SkillCreatePayload | SkillUpdatePayload, isEdit)
  }

  return (
    <EntityFormDialog
      open={open}
      title={isEdit ? `Sửa Kỹ Năng: ${skill?.name}` : 'Thêm Kỹ Năng'}
      submitLabel={isEdit ? 'Cập nhật' : 'Tạo Kỹ Năng'}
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
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
          <TextField
            label="Mô tả"
            size="small"
            fullWidth
            value={values.description}
            onChange={(e) => updateField('description', e.target.value)}
            disabled={loading}
          />
          <TextField
            label="Phiên bản"
            size="small"
            fullWidth
            value={values.version}
            onChange={(e) => updateField('version', e.target.value)}
            placeholder="1.0.0"
            disabled={loading}
          />
        </Stack>
        <TextField
          label="Config (JSON, tùy chọn)"
          size="small"
          fullWidth
          multiline
          minRows={3}
          value={values.config}
          onChange={(e) => updateField('config', e.target.value)}
          error={Boolean(errors.config)}
          helperText={errors.config}
          disabled={loading}
        />
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
          <TextField
            label="Source path (tùy chọn)"
            size="small"
            fullWidth
            value={values.sourcePath}
            onChange={(e) => updateField('sourcePath', e.target.value)}
            placeholder="/skills/my-skill"
            disabled={loading}
          />
          <FormControlLabel
            control={<Switch checked={values.enabled} onChange={(e) => updateField('enabled', e.target.checked)} disabled={loading} />}
            label="Kích hoạt kỹ năng"
          />
        </Stack>
        <Typography variant="caption" color="text.secondary">
          Nếu chỉnh sửa, chỉ các trường được gửi đi sẽ được cập nhật.
        </Typography>
      </Stack>
    </EntityFormDialog>
  )
}
