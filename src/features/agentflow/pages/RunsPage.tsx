import { Stack, Typography, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Paper, Button, Chip } from '@mui/material'
import { useRuns, useCancelRun, useRetryRun } from '../api'
import { AiFlowLoadingState, AiFlowEmptyState, AiFlowErrorState } from '../components/AiFlowState'
import { useNavigate } from 'react-router-dom'

export function RunsPage() {
  const query = useRuns()
  const cancelMutation = useCancelRun()
  const retryMutation = useRetryRun()
  const navigate = useNavigate()

  if (query.isLoading) return <AiFlowLoadingState />
  if (query.isError) return <AiFlowErrorState message="Không thể tải runs" />

  const runs = query.data || []

  const handleView = (runId: string) => {
    navigate(`/admin/agentflow/runs/${runId}`)
  }

  return (
    <Stack spacing={3}>
      <Typography variant="h4">Runs</Typography>

      {runs.length === 0 ? (
        <AiFlowEmptyState message="Chưa có chạy nào." />
      ) : (
        <TableContainer component={Paper}>
          <Table aria-label="Runs table">
            <TableHead>
              <TableRow>
                <TableCell>Workflow</TableCell>
                <TableCell>Trạng thái</TableCell>
                <TableCell>Bước hiện tại</TableCell>
                <TableCell>Thời gian</TableCell>
                <TableCell>Hành động</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {runs.map((run) => (
                <TableRow key={run.id} hover onClick={() => handleView(run.id)} style={{ cursor: 'pointer' }}>
                  <TableCell>{run.workflow_id}</TableCell>
                  <TableCell>
                    <Chip size="small" label={run.status} />
                  </TableCell>
                  <TableCell>{run.current_step_id ?? 'N/A'}</TableCell>
                  <TableCell>{new Date(run.created_at).toLocaleString()}</TableCell>
                  <TableCell>
                    <Button
                      size="small"
                      disabled={cancelMutation.isPending}
                      onClick={(e) => {
                        e.stopPropagation();
                        cancelMutation.mutate(run.id);
                      }}
                    >
                      Hủy
                    </Button>
                    <Button
                      size="small"
                      disabled={retryMutation.isPending}
                      onClick={(e) => {
                        e.stopPropagation();
                        retryMutation.mutate(run.id);
                      }}
                    >
                      Thử lại
                    </Button>
                    <Button size="small" onClick={(e) => { e.stopPropagation(); handleView(run.id); }}>Xem</Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}
    </Stack>
  )
}