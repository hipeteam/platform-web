import { useEffect, useState, type FormEvent } from 'react'
import { FormControlLabel, MenuItem, Stack, Switch, TextField, Typography } from '@mui/material'
import { EntityFormDialog } from '@/features/admin'
import type { AgentFlowMCPServer } from '../types'
import type { MCPServerCreatePayload, MCPServerUpdatePayload } from '../api'

interface MCPServerFormDialogProps {
  open: boolean
  server: AgentFlowMCPServer | null
  loading?: boolean
  errorMessage?: string | null
  onSubmit: (payload: MCPServerCreatePayload | MCPServerUpdatePayload, isEdit: boolean) => Promise<void>
  onClose: () => void
}

const DEFAULT_VALUES = {
  name: '',
  transport: 'stdio',
  config: '',
  enabled: true,
  allowedTools: '',
}

const TRANSPORT_OPTIONS: { value: 'stdio' | 'sse' | 'http'; label: string }[] = [
  { value: 'stdio', label: 'stdio' },
  { value: 'sse', label: 'sse' },
  { value: 'http', label: 'http' },
]

function toFormValues(server: AgentFlowMCPServer | null) {
  if (!server) return DEFAULT_VALUES
  return {
    name: server.name,
    transport: server.transport,
    config: typeof server.config === 'string' ? server.config : JSON.stringify(server.config ?? {}, null, 2),
    enabled: server.enabled,
    allowedTools: Array.isArray(server.allowed_tools) ? server.allowed_tools.join(', ') : '',
  }
}

export function MCPServerFormDialog({
  open,
  server,
  loading = false,
  errorMessage,
  onSubmit,
  onClose,
}: MCPServerFormDialogProps) {
  const [values, setValues] = useState(() => toFormValues(server))
  const [errors, setErrors] = useState<Partial<Record<keyof typeof DEFAULT_VALUES, string>>>({})
  const [dirty, setDirty] = useState(false)
  const isEdit = Boolean(server)

  useEffect(() => {
    if (open) {
      setValues(toFormValues(server))
      setErrors({})
      setDirty(false)
    }
  }, [open, server])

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
    if (!values.name.trim()) next.name = 'Tên máy chủ là bắt buộc.'
    if (values.config.trim()) {
      try { JSON.parse(values.config) } catch { next.config = 'config phải là JSON hợp lệ.' }
    }
    if (Object.keys(next).length > 0) {
      setErrors(next)
      return
    }

    await onSubmit({
      name: values.name.trim(),
      transport: values.transport,
      config: values.config.trim() ? JSON.parse(values.config) : {},
      enabled: values.enabled,
      allowed_tools: values.allowedTools.split(',').map((t) => t.trim()).filter(Boolean),
    } as MCPServerCreatePayload | MCPServerUpdatePayload, isEdit)
  }

  return (
    <EntityFormDialog
      open={open}
      title={isEdit ? `Sửa MCP Server: ${server?.name}` : 'Thêm MCP Server'}
      submitLabel={isEdit ? 'Cập nhật' : 'Tạo MCP Server'}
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
          select
          label="Giao thức"
          required
          size="small"
          fullWidth
          value={values.transport as string}
          onChange={(e) => updateField('transport', e.target.value as 'stdio' | 'sse' | 'http')}
          disabled={loading}
        >
          {TRANSPORT_OPTIONS.map((opt) => (
            <MenuItem key={opt.value} value={opt.value}>
              {opt.label}
            </MenuItem>
          ))}
        </TextField>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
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
          <TextField
            label="Allowed tools (cách nhau bằng dấu phẩy)"
            size="small"
            fullWidth
            value={values.allowedTools}
            onChange={(e) => updateField('allowedTools', e.target.value)}
            placeholder="read_file, list_directory"
            disabled={loading}
          />
        </Stack>
        <FormControlLabel
          control={<Switch checked={values.enabled} onChange={(e) => updateField('enabled', e.target.checked)} disabled={loading} />}
          label="Kích hoạt MCP server"
        />
        <Typography variant="caption" color="text.secondary">
          Nếu chỉnh sửa, chỉ các trường được gửi đi sẽ được cập nhật.
        </Typography>
      </Stack>
    </EntityFormDialog>
  )
}
