import { useEffect, useState, type FormEvent } from 'react'
import { FormControlLabel, Stack, Switch, TextField, Typography } from '@mui/material'
import { EntityFormDialog } from '@/features/admin'
import type { AgentFlowWorkspace } from '../types'
import type { WorkspaceCreatePayload, WorkspaceUpdatePayload } from '../api'

interface WorkspaceFormDialogProps {
  open: boolean
  workspace: AgentFlowWorkspace | null
  defaultRuntimeId?: string
  loading?: boolean
  errorMessage?: string | null
  onSubmit: (payload: WorkspaceCreatePayload | WorkspaceUpdatePayload, isEdit: boolean) => Promise<void>
  onClose: () => void
}

const DEFAULT_VALUES = {
  name: '',
  path: '',
  gitRemote: '',
  defaultBranch: '',
  isActive: true,
  runtimeId: '',
}

function toFormValues(workspace: AgentFlowWorkspace | null, defaultRuntimeId?: string) {
  if (!workspace) {
    return {
      ...DEFAULT_VALUES,
      runtimeId: defaultRuntimeId ?? '',
    }
  }
  return {
    name: workspace.name,
    path: workspace.path,
    gitRemote: workspace.git_remote ?? '',
    defaultBranch: workspace.default_branch ?? '',
    isActive: workspace.is_active,
    runtimeId: workspace.runtime_id ?? defaultRuntimeId ?? '',
  }
}

export function WorkspaceFormDialog({
  open,
  workspace,
  defaultRuntimeId,
  loading = false,
  errorMessage,
  onSubmit,
  onClose,
}: WorkspaceFormDialogProps) {
  const [values, setValues] = useState(() => toFormValues(workspace, defaultRuntimeId))
  const [errors, setErrors] = useState<Partial<Record<keyof typeof DEFAULT_VALUES, string>>>({})
  const [dirty, setDirty] = useState(false)
  const isEdit = Boolean(workspace)

  useEffect(() => {
    if (open) {
      setValues(toFormValues(workspace, defaultRuntimeId))
      setErrors({})
      setDirty(false)
    }
  }, [open, workspace, defaultRuntimeId])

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
    if (!values.name.trim()) next.name = 'Tên workspace là bắt buộc.'
    if (!values.path.trim()) next.path = 'Đường dẫn là bắt buộc.'
    if (Object.keys(next).length > 0) {
      setErrors(next)
      return
    }

    await onSubmit({
      name: values.name.trim(),
      path: values.path.trim(),
      git_remote: values.gitRemote.trim() || undefined,
      default_branch: values.defaultBranch.trim() || undefined,
      is_active: values.isActive,
      runtime_id: values.runtimeId.trim() || undefined,
    } as WorkspaceCreatePayload | WorkspaceUpdatePayload, isEdit)
  }

  return (
    <EntityFormDialog
      open={open}
      title={isEdit ? `Sửa Workspace: ${workspace?.name}` : 'Thêm Workspace'}
      submitLabel={isEdit ? 'Cập nhật' : 'Tạo Workspace'}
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
          label="Đường dẫn"
          required
          size="small"
          fullWidth
          value={values.path}
          onChange={(e) => updateField('path', e.target.value)}
          error={Boolean(errors.path)}
          helperText={errors.path}
          placeholder="vd: /repos/my-project"
          disabled={loading}
        />
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
          <TextField
            label="Git remote (tùy chọn)"
            size="small"
            fullWidth
            value={values.gitRemote}
            onChange={(e) => updateField('gitRemote', e.target.value)}
            placeholder="https://github.com/owner/repo.git"
            disabled={loading}
          />
          <TextField
            label="Nhánh mặc định"
            size="small"
            fullWidth
            value={values.defaultBranch}
            onChange={(e) => updateField('defaultBranch', e.target.value)}
            placeholder="main"
            disabled={loading}
          />
        </Stack>
        <TextField
          label="ID Runtime gán (tùy chọn)"
          size="small"
          fullWidth
          value={values.runtimeId}
          onChange={(e) => updateField('runtimeId', e.target.value)}
          placeholder="runtime uuid"
          disabled={loading}
        />
        <FormControlLabel
          control={<Switch checked={values.isActive} onChange={(e) => updateField('isActive', e.target.checked)} disabled={loading} />}
          label="Workspace đang hoạt động"
        />
        <Typography variant="caption" color="text.secondary">
          Nếu chỉnh sửa, chỉ các trường được gửi đi sẽ được cập nhật.
        </Typography>
      </Stack>
    </EntityFormDialog>
  )
}
