import { useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  Alert,
  AlertTitle,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  MenuItem,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material'
import { ArrowBackOutlined, CompareArrowsOutlined, DownloadOutlined } from '@mui/icons-material'
import {
  PageHeader,
  QueryErrorState,
  QueryLoadingState,
  StatusChip,
  extractApiErrorMessage,
  useAdminToast,
} from '@/features/admin'
import {
  useCancelRun,
  useResolveApproval,
  useRetryRun,
  useRun,
  useRunRealtime,
  useRuns,
  useStartRun,
} from '../api'
import { StepLogPanel } from '../components/StepLogPanel'
import { RunControlPanel } from '../components/RunControlPanel'
import { ApprovalActionDialog } from '../components/ApprovalActionDialog'
import type { AgentFlowApproval, RunStatus } from '../types'

const ACTIVE_STATUSES: RunStatus[] = [
  'pending',
  'queued',
  'running',
  'paused',
  'waiting_approval',
  'waiting_retry',
  'retrying',
]

function formatDuration(startIso: string | null | undefined, endIso: string | null | undefined): string {
  if (!startIso || !endIso) return '—'
  const diffMs = Math.max(0, new Date(endIso).getTime() - new Date(startIso).getTime())
  if (diffMs < 1000) return `${diffMs} ms`
  const secs = diffMs / 1000
  if (secs < 60) return `${secs.toFixed(1)}s`
  const mins = Math.floor(secs / 60)
  const rem = Math.round(secs % 60)
  return `${mins}m ${rem}s`
}

export function RunDetailPage({ runId: propRunId }: { runId?: string } = {}) {
  const navigate = useNavigate()
  const params = useParams<{ runId: string }>()
  const runId = propRunId ?? params.runId ?? ''
  const { showSuccess, showError } = useAdminToast()

  const [approvalDialogOpen, setApprovalDialogOpen] = useState(false)
  const [selectedApproval, setSelectedApproval] = useState<AgentFlowApproval | null>(null)
  const [compareOpen, setCompareOpen] = useState(false)
  const [compareRunId, setCompareRunId] = useState('')

  const runQuery = useRun(runId, true)
  const runsQuery = useRuns()
  const compareQuery = useRun(compareRunId, compareOpen && Boolean(compareRunId))
  const startMut = useStartRun()
  const cancelMut = useCancelRun()
  const retryMut = useRetryRun()
  const resolveApprovalMut = useResolveApproval()

  const run = runQuery.data
  const isActive = Boolean(run && ACTIVE_STATUSES.includes(run.status as RunStatus))

  useRunRealtime({
    runIds: run ? [run.id] : [],
    enabled: isActive,
    onEvent: () => {
      runQuery.refetch()
    },
  })

  const peerRuns = useMemo(
    () => (runsQuery.data ?? []).filter((r) => r.id !== runId && (!run || r.workflow_id === run.workflow_id)),
    [runsQuery.data, runId, run],
  )

  const handleStart = async () => {
    try {
      await startMut.mutateAsync(runId)
      showSuccess('Đã bắt đầu lượt chạy.')
    } catch (err) {
      showError(extractApiErrorMessage(err, 'Không thể bắt đầu lượt chạy.'))
    }
  }

  const handleCancel = async () => {
    try {
      await cancelMut.mutateAsync(runId)
      showSuccess('Đã hủy lượt chạy.')
    } catch (err) {
      showError(extractApiErrorMessage(err, 'Không thể hủy lượt chạy.'))
    }
  }

  const handleRetry = async () => {
    try {
      await retryMut.mutateAsync(runId)
      showSuccess('Đã thử lại lượt chạy.')
    } catch (err) {
      showError(extractApiErrorMessage(err, 'Không thể thử lại lượt chạy.'))
    }
  }

  const handleApprove = async (status: 'approved' | 'rejected', note?: string) => {
    if (!selectedApproval) return
    try {
      await resolveApprovalMut.mutateAsync({ id: selectedApproval.id, status, note })
      showSuccess(status === 'approved' ? 'Đã duyệt bước.' : 'Đã từ chối bước.')
      setApprovalDialogOpen(false)
      setSelectedApproval(null)
    } catch (err) {
      showError(extractApiErrorMessage(err, 'Không thể xử lý phê duyệt.'))
    }
  }

  const handleExportJson = () => {
    if (!run) return
    const blob = new Blob([JSON.stringify(run, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `run-${run.id.slice(0, 8)}.json`
    a.click()
    URL.revokeObjectURL(url)
    showSuccess('Đã xuất log JSON.')
  }

  if (runQuery.isLoading) return <QueryLoadingState />
  if (runQuery.isError) {
    return (
      <QueryErrorState
        message="Không thể tải chi tiết lượt chạy."
        onRetry={() => runQuery.refetch()}
      />
    )
  }
  if (!run) return <QueryErrorState message="Lượt chạy không tồn tại." />

  const pendingApprovals = (run.approvals ?? []).filter((a) => a.status === 'pending')
  const mutating = startMut.isPending || cancelMut.isPending || retryMut.isPending

  return (
    <Stack spacing={2.5} sx={{ width: '100%' }}>
      <Box>
        <Button
          size="small"
          startIcon={<ArrowBackOutlined />}
          onClick={() => navigate('/admin/agentflow/runs')}
          sx={{ mb: 1 }}
        >
          Danh sách lượt chạy
        </Button>
        <PageHeader
          title={`Lượt chạy ${run.id.slice(0, 8)}`}
          description={`Workflow: ${run.workflow?.name ?? run.workflow_id} · Thời lượng: ${formatDuration(run.created_at, run.completed_at)}`}
          actions={
            <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap">
              <StatusChip status={run.status} size="medium" />
              <Button
                size="small"
                variant="outlined"
                startIcon={<CompareArrowsOutlined />}
                disabled={peerRuns.length === 0}
                onClick={() => {
                  setCompareRunId(peerRuns[0]?.id ?? '')
                  setCompareOpen(true)
                }}
              >
                So sánh
              </Button>
              <Button
                size="small"
                variant="outlined"
                startIcon={<DownloadOutlined />}
                onClick={handleExportJson}
              >
                Xuất JSON
              </Button>
            </Stack>
          }
        />
      </Box>

      <RunControlPanel
        run={{ id: run.id, status: run.status as RunStatus }}
        onStart={handleStart}
        onCancel={handleCancel}
        onRetry={handleRetry}
        loading={runQuery.isFetching || mutating}
      />

      {run.status === 'waiting_approval' && pendingApprovals.length > 0 && (
        <Alert severity="warning">
          <AlertTitle>Đang chờ phê duyệt</AlertTitle>
          <Stack spacing={1} sx={{ mt: 1 }}>
            {pendingApprovals.map((approval) => (
              <Box
                key={approval.id}
                sx={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 1,
                  flexWrap: 'wrap',
                  p: 1,
                  borderRadius: 1,
                  bgcolor: 'action.hover',
                }}
              >
                <Box>
                  <Typography variant="body2">
                    Bước: <strong>{approval.step_id}</strong> — Hành động:{' '}
                    <strong>{approval.action}</strong>
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    Mức rủi ro: {approval.risk_level}
                  </Typography>
                </Box>
                <Button
                  size="small"
                  variant="contained"
                  onClick={() => {
                    setSelectedApproval(approval)
                    setApprovalDialogOpen(true)
                  }}
                >
                  Xử lý
                </Button>
              </Box>
            ))}
          </Stack>
        </Alert>
      )}

      <Paper variant="outlined" sx={{ p: 2, borderRadius: 1.5 }}>
        <Typography variant="h6" fontWeight={700} gutterBottom>
          Các bước thực thi
        </Typography>
        {run.steps && run.steps.length > 0 ? (
          <Stack spacing={0}>
            {run.steps.map((step, index) => (
              <StepLogPanel key={step.id} step={step} index={index} />
            ))}
          </Stack>
        ) : (
          <Typography variant="body2" color="text.secondary">
            Chưa có bước nào được tạo.
          </Typography>
        )}
      </Paper>

      <ApprovalActionDialog
        open={approvalDialogOpen}
        approval={selectedApproval}
        onClose={() => setApprovalDialogOpen(false)}
        onConfirm={handleApprove}
        loading={resolveApprovalMut.isPending}
      />

      <Dialog open={compareOpen} onClose={() => setCompareOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle>So sánh lượt chạy</DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2}>
            <TextField
              select
              size="small"
              label="Chọn lượt chạy đối chiếu"
              value={compareRunId}
              onChange={(e) => setCompareRunId(e.target.value)}
              fullWidth
            >
              {peerRuns.map((pr) => (
                <MenuItem key={pr.id} value={pr.id}>
                  {pr.id.slice(0, 8)} — {pr.status} ({new Date(pr.created_at).toLocaleString('vi-VN')})
                </MenuItem>
              ))}
            </TextField>

            {compareQuery.data && (
              <Table size="small" aria-label="Bảng so sánh bước">
                <TableHead>
                  <TableRow>
                    <TableCell>Bước</TableCell>
                    <TableCell>Hiện tại ({run.id.slice(0, 8)})</TableCell>
                    <TableCell>Đối chiếu ({compareQuery.data.id.slice(0, 8)})</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {(run.steps ?? []).map((st) => {
                    const peerStep = (compareQuery.data.steps ?? []).find((p) => p.step_id === st.step_id)
                    return (
                      <TableRow key={st.id}>
                        <TableCell sx={{ fontFamily: 'monospace', fontSize: '0.8rem' }}>
                          {st.step_id}
                        </TableCell>
                        <TableCell>
                          <Stack direction="row" spacing={1} alignItems="center">
                            <StatusChip status={st.status} />
                            <Typography variant="caption" sx={{ fontVariantNumeric: 'tabular-nums' }}>
                              {formatDuration(st.started_at, st.completed_at)}
                            </Typography>
                          </Stack>
                        </TableCell>
                        <TableCell>
                          {peerStep ? (
                            <Stack direction="row" spacing={1} alignItems="center">
                              <StatusChip status={peerStep.status} />
                              <Typography variant="caption" sx={{ fontVariantNumeric: 'tabular-nums' }}>
                                {formatDuration(peerStep.started_at, peerStep.completed_at)}
                              </Typography>
                            </Stack>
                          ) : (
                            '—'
                          )}
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            )}
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setCompareOpen(false)}>Đóng</Button>
        </DialogActions>
      </Dialog>
    </Stack>
  )
}
