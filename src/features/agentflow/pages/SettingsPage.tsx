import { useEffect, useMemo, useState } from 'react'
import { Button, Card, CardContent, FormControlLabel, Stack, Switch, TextField, Typography } from '@mui/material'
import {
  PageHeader,
  QueryErrorState,
  QueryLoadingState,
  extractApiErrorMessage,
  hasAdminPermission,
  useAdminToast,
} from '@/features/admin'
import { useAiHubAuth } from '@/features/ai-hub/auth-context'
import { useSettings, useUpdateSettings } from '../api'
import type { AgentFlowSettings } from '../types'

const DEFAULT_FORM_STATE: AgentFlowSettings = {
  runtime_pairing_enabled: true,
  execution_timeout_default: 300,
  output_limit_mb_default: 10,
  max_steps_per_workflow: 50,
  max_retries_default: 3,
  artifact_retention_days: 30,
}

export function SettingsPage() {
  const { identity } = useAiHubAuth()
  const canWrite = hasAdminPermission(identity, 'agentflow.settings.write')
  const { showSuccess, showError } = useAdminToast()

  const query = useSettings()
  const updateMut = useUpdateSettings()
  const [formState, setFormState] = useState<AgentFlowSettings>(DEFAULT_FORM_STATE)

  useEffect(() => {
    if (query.data) {
      setFormState(query.data)
    }
  }, [query.data])

  const isDirty = useMemo(() => {
    const base = query.data ?? DEFAULT_FORM_STATE
    return (
      formState.runtime_pairing_enabled !== base.runtime_pairing_enabled ||
      formState.execution_timeout_default !== base.execution_timeout_default ||
      formState.output_limit_mb_default !== base.output_limit_mb_default ||
      formState.max_steps_per_workflow !== base.max_steps_per_workflow ||
      formState.max_retries_default !== base.max_retries_default ||
      formState.artifact_retention_days !== base.artifact_retention_days
    )
  }, [formState, query.data])

  if (query.isLoading) return <QueryLoadingState />
  if (query.isError) {
    return (
      <QueryErrorState
        message="Không thể tải cấu hình AgentFlow."
        onRetry={() => query.refetch()}
      />
    )
  }

  const updateNumberField = (field: keyof Omit<AgentFlowSettings, 'runtime_pairing_enabled'>, raw: string) => {
    const parsed = Number(raw)
    setFormState((prev) => ({
      ...prev,
      [field]: Number.isFinite(parsed) ? parsed : 0,
    }))
  }

  const handleSave = async () => {
    try {
      const updated = await updateMut.mutateAsync(formState)
      setFormState(updated)
      showSuccess('Đã lưu cấu hình AgentFlow.')
    } catch (err) {
      showError(extractApiErrorMessage(err, 'Không thể lưu cấu hình AgentFlow.'))
    }
  }

  return (
    <Stack spacing={2.5}>
      <PageHeader
        title="Cài đặt"
        description="Thiết lập giới hạn thực thi và kết nối runtime mặc định."
        actions={
          <Button
            variant="contained"
            size="small"
            disabled={!canWrite || !isDirty || updateMut.isPending}
            onClick={handleSave}
          >
            {updateMut.isPending ? 'Đang lưu…' : 'Lưu cấu hình'}
          </Button>
        }
      />

      <Card variant="outlined" sx={{ borderRadius: 1.5 }}>
        <CardContent sx={{ p: 2.5 }}>
          <Typography variant="subtitle1" fontWeight={700} sx={{ mb: 1 }}>
            Kết nối Runtime
          </Typography>
          <FormControlLabel
            control={
              <Switch
                checked={formState.runtime_pairing_enabled}
                disabled={!canWrite || updateMut.isPending}
                onChange={(e) =>
                  setFormState((prev) => ({ ...prev, runtime_pairing_enabled: e.target.checked }))
                }
              />
            }
            label="Cho phép ghép nối runtime cục bộ"
          />
        </CardContent>
      </Card>

      <Card variant="outlined" sx={{ borderRadius: 1.5 }}>
        <CardContent sx={{ p: 2.5, display: 'flex', flexDirection: 'column', gap: 2 }}>
          <Typography variant="subtitle1" fontWeight={700}>
            Giới hạn thực thi mặc định
          </Typography>
          <TextField
            size="small"
            label="Timeout mặc định (giây)"
            type="number"
            value={formState.execution_timeout_default}
            onChange={(e) => updateNumberField('execution_timeout_default', e.target.value)}
            disabled={!canWrite || updateMut.isPending}
            fullWidth
          />
          <TextField
            size="small"
            label="Giới hạn output (MB)"
            type="number"
            value={formState.output_limit_mb_default}
            onChange={(e) => updateNumberField('output_limit_mb_default', e.target.value)}
            disabled={!canWrite || updateMut.isPending}
            fullWidth
          />
          <TextField
            size="small"
            label="Số bước tối đa mỗi workflow"
            type="number"
            value={formState.max_steps_per_workflow}
            onChange={(e) => updateNumberField('max_steps_per_workflow', e.target.value)}
            disabled={!canWrite || updateMut.isPending}
            fullWidth
          />
          <TextField
            size="small"
            label="Số lần thử lại mặc định"
            type="number"
            value={formState.max_retries_default}
            onChange={(e) => updateNumberField('max_retries_default', e.target.value)}
            disabled={!canWrite || updateMut.isPending}
            fullWidth
          />
          <TextField
            size="small"
            label="Thời gian lưu artifact (ngày)"
            type="number"
            value={formState.artifact_retention_days}
            onChange={(e) => updateNumberField('artifact_retention_days', e.target.value)}
            disabled={!canWrite || updateMut.isPending}
            fullWidth
          />
        </CardContent>
      </Card>
    </Stack>
  )
}
