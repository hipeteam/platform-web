import { Box, Stack, Typography, TextField, Button, Switch, FormControlLabel } from '@mui/material'
import { useSettings, updateSettings } from '../api'
import { AiFlowLoadingState, AiFlowErrorState } from '../components/AiFlowState'
import { useMutation } from '@tanstack/react-query'

export function SettingsPage() {
  const query = useSettings()
  const mutation = useMutation({
    mutationFn: updateSettings,
  })

  if (query.isLoading) return <AiFlowLoadingState />
  if (query.isError) return <AiFlowErrorState message="Không thể tải settings" />

  const settings = query.data

  return (
    <Stack spacing={3}>
      <Typography variant="h4">Settings</Typography>

      <Box sx={{ border: 1, borderColor: 'divider', p: 3, borderRadius: 1 }}>
        <Typography variant="h6">Runtime Pairing</Typography>
        <FormControlLabel
          control={<Switch checked={settings?.runtime_pairing_enabled ?? true} onChange={() => {}} />}
          label="Enable runtime pairing"
        />
      </Box>

      <Box sx={{ border: 1, borderColor: 'divider', p: 3, borderRadius: 1 }}>
        <Typography variant="h6">Execution Defaults</Typography>
        <TextField
          label="Default timeout (seconds)"
          type="number"
          defaultValue={settings?.execution_timeout_default ?? 300}
          fullWidth
        />
        <TextField
          label="Output limit (MB)"
          type="number"
          defaultValue={settings?.output_limit_mb_default ?? 10}
          fullWidth
        />
        <TextField
          label="Max steps per workflow"
          type="number"
          defaultValue={settings?.max_steps_per_workflow ?? 50}
          fullWidth
        />
        <TextField
          label="Default max retries"
          type="number"
          defaultValue={settings?.max_retries_default ?? 3}
          fullWidth
        />
        <TextField
          label="Artifact retention (days)"
          type="number"
          defaultValue={settings?.artifact_retention_days ?? 30}
          fullWidth
        />
      </Box>

      <Button variant="contained" onClick={() => {}} disabled={mutation.isPending}>
        {mutation.isPending ? 'Saving...' : 'Save Settings'}
      </Button>
    </Stack>
  )
}