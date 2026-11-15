import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { Stack, Typography, Box, Paper, Alert, AlertTitle, Button, Chip } from '@mui/material'
import { useRun, useRunRealtime, useResolveApproval, startRun, cancelRun, retryRun } from '../api'
import { StepLogPanel } from '../components/StepLogPanel'
import { RunControlPanel } from '../components/RunControlPanel'
import { ApprovalActionDialog } from '../components/ApprovalActionDialog'
import { AiFlowLoadingState, AiFlowErrorState } from '../components/AiFlowState'
import type { RunStatus, AgentFlowApproval } from '../types'

export function RunDetailPage({ runId: propRunId }: { runId?: string } = {}) {
  const params = useParams<{ runId: string }>()
  const runId = propRunId ?? params.runId ?? ''
  const [approvalDialogOpen, setApprovalDialogOpen] = useState(false)
  const [selectedApproval, setSelectedApproval] = useState<AgentFlowApproval | null>(null)
  const [approvalLoading, setApprovalLoading] = useState(false)

  const runQuery = useRun(runId, true)
  const resolveApprovalMut = useResolveApproval()

  const run = runQuery.data

  const activeStatuses: RunStatus[] = ['pending', 'running', 'paused', 'waiting_approval', 'retrying']
  const isActive = Boolean(run && activeStatuses.includes(run.status as RunStatus))

  useRunRealtime({
    runIds: run ? [run.id] : [],
    enabled: isActive,
    onEvent: () => {
      runQuery.refetch()
    },
  })

  const handleStart = () => startRun(runId)
  const handleCancel = () => cancelRun(runId)
  const handleRetry = () => retryRun(runId)

  const handleApprove = async (status: 'approved' | 'rejected', note?: string) => {
    if (!selectedApproval) return
    setApprovalLoading(true)
    try {
      await resolveApprovalMut.mutateAsync({ id: selectedApproval.id, status, note })
      setApprovalDialogOpen(false)
      setSelectedApproval(null)
    } finally {
      setApprovalLoading(false)
    }
  }

  const handleApprovalClick = (approval: AgentFlowApproval) => {
    setSelectedApproval(approval)
    setApprovalDialogOpen(true)
  }

  if (runQuery.isLoading) return <AiFlowLoadingState />
  if (runQuery.isError) return <AiFlowErrorState message="Không thể tải chi tiết run" />
  if (!run) return <AiFlowErrorState message="Run không tồn tại" />

  return (
    <Stack spacing={3} sx={{ width: '100%' }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 2 }}>
        <Box>
          <Typography variant="h5" gutterBottom>
            Run: {run.id.slice(0, 8)}...
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Workflow: {run.workflow_id} {run.workflow && `(${run.workflow.name})`}
          </Typography>
        </Box>
        <Box>
          <Chip
            size="medium"
            label={run.status}
            color={
              run.status === 'completed' ? 'success' :
              run.status === 'failed' ? 'error' :
              run.status === 'running' ? 'primary' :
              run.status === 'waiting_approval' ? 'info' :
              'default'
            }
          />
        </Box>
      </Box>

      <RunControlPanel
        run={{ id: run.id, status: run.status as RunStatus }}
        onStart={handleStart}
        onCancel={handleCancel}
        onRetry={handleRetry}
        loading={runQuery.isFetching}
      />

      {run.status === 'waiting_approval' && run.approvals && run.approvals.length > 0 && (
        <Alert severity="info" sx={{ mb: 2 }}>
          <AlertTitle>Chờ duyệt</AlertTitle>
          <Stack spacing={1}>
            {run.approvals.filter(a => a.status === 'pending').map((approval) => (
              <Box key={approval.id} sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', p: 1, borderRadius: 1, bgcolor: 'action.hover' }}>
                <Box>
                  <Typography variant="body2">
                    Step: <strong>{approval.step_id}</strong> - Hành động: <strong>{approval.action}</strong>
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    Mức độ rủi ro: {approval.risk_level}
                  </Typography>
                </Box>
                <Button size="small" onClick={() => handleApprovalClick(approval)}>
                  Duyệt
                </Button>
              </Box>
            ))}
          </Stack>
        </Alert>
      )}

      <Paper elevation={1} sx={{ p: 2 }}>
        <Typography variant="h6" gutterBottom>
          Các bước thực thi
        </Typography>
        {run.steps && run.steps.length > 0 ? (
          <Stack spacing={0}>
            {run.steps.map((step, index) => (
              <StepLogPanel key={step.id} step={step} index={index} />
            ))}
          </Stack>
        ) : (
          <Typography color="text.secondary">Chưa có bước nào được tạo.</Typography>
        )}
      </Paper>

      <ApprovalActionDialog
        open={approvalDialogOpen}
        approval={selectedApproval}
        onClose={() => setApprovalDialogOpen(false)}
        onConfirm={handleApprove}
        loading={approvalLoading}
      />
    </Stack>
  )
}