import { Box, Button, Tooltip } from '@mui/material'
import { PlayArrow, Stop, Refresh } from '@mui/icons-material'
import type { RunStatus } from '../types'

interface RunControlPanelProps {
  run: { id: string; status: RunStatus }
  onStart: () => void
  onCancel: () => void
  onRetry: () => void
  loading?: boolean
}

export function RunControlPanel({ run, onStart, onCancel, onRetry, loading }: RunControlPanelProps) {
  const canStart = run.status === 'pending' || run.status === 'queued'
  const canCancel = ['pending', 'queued', 'running', 'paused', 'waiting_approval', 'waiting_retry', 'retrying'].includes(run.status)
  const canRetry = ['failed', 'cancelled'].includes(run.status)

  return (
    <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
      {canStart && (
        <Tooltip title="Bắt đầu chạy">
          <Button
            variant="contained"
            startIcon={<PlayArrow />}
            onClick={onStart}
            disabled={loading}
            size="small"
          >
            Chạy
          </Button>
        </Tooltip>
      )}

      {canCancel && (
        <Tooltip title="Hủy chạy">
          <Button
            variant="outlined"
            color="error"
            startIcon={<Stop />}
            onClick={onCancel}
            disabled={loading}
            size="small"
          >
            Hủy
          </Button>
        </Tooltip>
      )}

      {canRetry && (
        <Tooltip title="Thử lại từ đầu">
          <Button
            variant="outlined"
            startIcon={<Refresh />}
            onClick={onRetry}
            disabled={loading}
            size="small"
          >
            Thử lại
          </Button>
        </Tooltip>
      )}
    </Box>
  )
}