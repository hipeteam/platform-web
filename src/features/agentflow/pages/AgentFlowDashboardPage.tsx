import { useMemo } from 'react'
import { Alert, Box, Button, Card, CardActionArea, CardContent, Grid, Stack, Typography } from '@mui/material'
import { Link as RouterLink, useNavigate } from 'react-router-dom'
import {
  PageHeader,
  QueryErrorState,
  QueryLoadingState,
  StatusChip,
  extractApiErrorMessage,
  useAdminToast,
} from '@/features/admin'
import { useAgents, useApprovals, usePairRuntime, useRuns, useRuntimeStatus, useWorkflows } from '../api'

export function AgentFlowDashboardPage() {
  const navigate = useNavigate()
  const { showSuccess, showError } = useAdminToast()
  const runtime = useRuntimeStatus()
  const pairMut = usePairRuntime()
  const agents = useAgents()
  const workflows = useWorkflows()
  const runs = useRuns()
  const approvals = useApprovals()

  const workflowNameById = useMemo(() => {
    const map = new Map<string, string>()
    for (const wf of workflows.data ?? []) map.set(wf.id, wf.name)
    return map
  }, [workflows.data])

  if (agents.isLoading || runs.isLoading) {
    return <QueryLoadingState />
  }
  if (agents.isError || runs.isError) {
    return (
      <QueryErrorState
        message="Không thể tải tổng quan AgentFlow."
        onRetry={() => {
          runtime.refetch()
          agents.refetch()
          workflows.refetch()
          runs.refetch()
          approvals.refetch()
        }}
      />
    )
  }

  const runtimeData = runtime.data
  const agentsData = agents.data ?? []
  const runsData = runs.data ?? []
  const approvalsData = approvals.data ?? []

  const activeRuns = runsData.filter((r) =>
    ['running', 'queued', 'retrying', 'waiting_retry'].includes(r.status),
  ).length
  const failedRuns = runsData.filter((r) => r.status === 'failed').length
  const pendingApprovals = approvalsData.filter((a) => a.status === 'pending').length
  const enabledAgents = agentsData.filter((a) => a.enabled).length
  const isConnected = runtimeData?.status === 'connected'

  const recentRuns = [...runsData]
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    .slice(0, 10)

  const handlePair = async () => {
    try {
      await pairMut.mutateAsync('local-windows')
      showSuccess('Đã ghép nối runtime thành công.')
    } catch (err) {
      showError(extractApiErrorMessage(err, 'Không thể ghép nối runtime.'))
    }
  }

  return (
    <Stack spacing={2.5}>
      <PageHeader
        title="Tổng quan AgentFlow"
        description="Giám sát runtime, lượt chạy và hàng đợi phê duyệt."
        actions={
          <Button
            variant={isConnected ? 'outlined' : 'contained'}
            size="small"
            disabled={pairMut.isPending}
            onClick={handlePair}
          >
            {pairMut.isPending ? 'Đang ghép nối…' : isConnected ? 'Ghép nối lại Runtime' : 'Ghép nối Runtime'}
          </Button>
        }
      />

      {(runtime.isError || approvals.isError) && (
        <Alert severity="info">
          Dịch vụ runtime hoặc phê duyệt hiện chưa phản hồi — dữ liệu Agents &amp; Runs vẫn hiển thị bình thường.
        </Alert>
      )}

      <Grid container spacing={2}>
        <Grid item xs={12} sm={6} md={3}>
          <Card variant="outlined" sx={{ borderRadius: 1.5, height: '100%' }}>
            <CardContent>
              <Typography variant="caption" color="text.secondary" fontWeight={700}>
                Trạng thái Runtime
              </Typography>
              <Box sx={{ mt: 1 }}>
                <StatusChip status={isConnected ? 'connected' : 'disconnected'} />
              </Box>
              {runtimeData?.last_heartbeat && (
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1 }}>
                  Heartbeat: {new Date(runtimeData.last_heartbeat).toLocaleTimeString('vi-VN')}
                </Typography>
              )}
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <Card variant="outlined" sx={{ borderRadius: 1.5, height: '100%' }}>
            <CardActionArea component={RouterLink} to="/admin/agentflow/runs?status=running" sx={{ height: '100%' }}>
              <CardContent>
                <Typography variant="caption" color="text.secondary" fontWeight={700}>
                  Đang chạy
                </Typography>
                <Typography variant="h4" fontWeight={700} sx={{ mt: 0.5, fontVariantNumeric: 'tabular-nums' }}>
                  {activeRuns}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  {agentsData.length} agents ({enabledAgents} đang bật)
                </Typography>
              </CardContent>
            </CardActionArea>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <Card variant="outlined" sx={{ borderRadius: 1.5, height: '100%' }}>
            <CardActionArea component={RouterLink} to="/admin/agentflow/approvals?status=pending" sx={{ height: '100%' }}>
              <CardContent>
                <Typography variant="caption" color="text.secondary" fontWeight={700}>
                  Chờ phê duyệt
                </Typography>
                <Typography variant="h4" fontWeight={700} sx={{ mt: 0.5, fontVariantNumeric: 'tabular-nums' }}>
                  {pendingApprovals}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  Nhấn để xử lý ngay
                </Typography>
              </CardContent>
            </CardActionArea>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <Card variant="outlined" sx={{ borderRadius: 1.5, height: '100%' }}>
            <CardActionArea component={RouterLink} to="/admin/agentflow/runs?status=failed" sx={{ height: '100%' }}>
              <CardContent>
                <Typography variant="caption" color="text.secondary" fontWeight={700}>
                  Lượt chạy lỗi
                </Typography>
                <Typography variant="h4" fontWeight={700} sx={{ mt: 0.5, fontVariantNumeric: 'tabular-nums' }}>
                  {failedRuns}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  Tổng {runsData.length} lượt chạy
                </Typography>
              </CardContent>
            </CardActionArea>
          </Card>
        </Grid>
      </Grid>

      <Card variant="outlined" sx={{ borderRadius: 1.5 }}>
        <CardContent>
          <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1.5 }}>
            <Typography variant="subtitle1" fontWeight={700}>
              10 lượt chạy gần nhất
            </Typography>
            <Button size="small" component={RouterLink} to="/admin/agentflow/runs">
              Xem tất cả
            </Button>
          </Stack>

          {recentRuns.length === 0 ? (
            <Typography variant="body2" color="text.secondary">
              Chưa có lượt chạy nào.
            </Typography>
          ) : (
            <Stack divider={<Box sx={{ borderBottom: '1px solid', borderColor: 'divider' }} />}>
              {recentRuns.map((run) => (
                <Stack
                  key={run.id}
                  direction={{ xs: 'column', sm: 'row' }}
                  justifyContent="space-between"
                  alignItems={{ xs: 'flex-start', sm: 'center' }}
                  spacing={1}
                  onClick={() => navigate(`/admin/agentflow/runs/${run.id}`)}
                  sx={{
                    py: 1,
                    px: 1,
                    cursor: 'pointer',
                    borderRadius: 1,
                    '&:hover': { bgcolor: 'action.hover' },
                  }}
                >
                  <Stack direction="row" spacing={1.5} alignItems="center" sx={{ minWidth: 0 }}>
                    <Typography variant="body2" sx={{ fontFamily: 'monospace' }}>
                      {run.id.slice(0, 8)}
                    </Typography>
                    <Typography variant="body2" fontWeight={600} noWrap>
                      {workflowNameById.get(run.workflow_id) ?? run.workflow_id}
                    </Typography>
                  </Stack>
                  <Stack direction="row" spacing={1.5} alignItems="center">
                    <StatusChip status={run.status} />
                    <Typography variant="caption" color="text.secondary" sx={{ fontVariantNumeric: 'tabular-nums' }}>
                      {new Date(run.created_at).toLocaleString('vi-VN')}
                    </Typography>
                  </Stack>
                </Stack>
              ))}
            </Stack>
          )}
        </CardContent>
      </Card>
    </Stack>
  )
}
