import { useEffect, useState } from 'react'
import { Alert, Box, Stack, Typography, TextField, Button, Switch, FormControlLabel } from '@mui/material'
import { useSettings, updateSettings } from '../api'
import type { AgentFlowSettings } from '../types'
import { AiFlowLoadingState, AiFlowErrorState } from '../components/AiFlowState'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { getApiErrorMessage } from '@/services/api'

const DEFAULT_FORM_STATE: AgentFlowSettings = {
  runtime_pairing_enabled: true,
  execution_timeout_default: 300,
  output_limit_mb_default: 10,
  max_steps_per_workflow: 50,
  max_retries_default: 3,
  artifact_retention_days: 30,
}

export function SettingsPage() {
  const query = useSettings()
  const queryClient = useQueryClient()
  const [formState, setFormState] = useState<AgentFlowSettings>(DEFAULT_FORM_STATE)
  const [saveFeedback, setSaveFeedback] = useState<{ severity: 'success' | 'error'; message: string } | null>(null)

  useEffect(() => {
    if (query.data) {
      setFormState(query.data)
    }
  }, [query.data])

  const mutation = useMutation({
    mutationFn: updateSettings,
    onSuccess: (updated) => {
      setFormState(updated)
      queryClient.invalidateQueries({ queryKey: ['agentflow', 'settings'] })
      setSaveFeedback({ severity: 'success', message: 'Đã lưu cấu hình AgentFlow.' })
    },
    onError: (error: unknown) => {
      setSaveFeedback({
        severity: 'error',
        message: getApiErrorMessage(error, 'Không thể lưu cấu hình AgentFlow.'),
      })
    },
  })

  if (query.isLoading) return <AiFlowLoadingState />
  if (query.isError) return <AiFlowErrorState message="Không thể tải settings" />

  const updateNumberField = (field: keyof Omit<AgentFlowSettings, 'runtime_pairing_enabled'>, raw: string) => {
    const parsed = Number(raw)
    setFormState((prev) => ({
      ...prev,
      [field]: Number.isFinite(parsed) ? parsed : 0,
    }))
  }

  return (
    <Stack spacing={3}>
      <Typography variant="h4">Settings</Typography>

      {saveFeedback && (
        <Alert severity={saveFeedback.severity} onClose={() => setSaveFeedback(null)}>
          {saveFeedback.message}
        </Alert>
      )}

      <Box sx={{ border: 1, borderColor: 'divider', p: 3, borderRadius: 1 }}>
        <Typography variant="h6">Runtime Pairing</Typography>
        <FormControlLabel
          control={
            <Switch
              checked={formState.runtime_pairing_enabled}
              onChange={(e) =>
                setFormState((prev) => ({ ...prev, runtime_pairing_enabled: e.target.checked }))
              }
            />
          }
          label="Enable runtime pairing"
        />
      </Box>

      <Box sx={{ border: 1, borderColor: 'divider', p: 3, borderRadius: 1, display: 'flex', flexDirection: 'column', gap: 2 }}>
        <Typography variant="h6">Execution Defaults</Typography>
        <TextField
          label="Default timeout (seconds)"
          type="number"
          value={formState.execution_timeout_default}
          onChange={(e) => updateNumberField('execution_timeout_default', e.target.value)}
          fullWidth
        />
        <TextField
          label="Output limit (MB)"
          type="number"
          value={formState.output_limit_mb_default}
          onChange={(e) => updateNumberField('output_limit_mb_default', e.target.value)}
          fullWidth
        />
        <TextField
          label="Max steps per workflow"
          type="number"
          value={formState.max_steps_per_workflow}
          onChange={(e) => updateNumberField('max_steps_per_workflow', e.target.value)}
          fullWidth
        />
        <TextField
          label="Default max retries"
          type="number"
          value={formState.max_retries_default}
          onChange={(e) => updateNumberField('max_retries_default', e.target.value)}
          fullWidth
        />
        <TextField
          label="Artifact retention (days)"
          type="number"
          value={formState.artifact_retention_days}
          onChange={(e) => updateNumberField('artifact_retention_days', e.target.value)}
          fullWidth
        />
      </Box>

      <Button
        variant="contained"
        onClick={() => {
          setSaveFeedback(null)
          mutation.mutate(formState)
        }}
        disabled={mutation.isPending}
      >
        {mutation.isPending ? 'Saving...' : 'Save Settings'}
      </Button>
    </Stack>
  )
}