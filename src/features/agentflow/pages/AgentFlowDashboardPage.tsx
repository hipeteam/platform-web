import { Box, Stack, Typography, Grid, Card, CardContent, Chip } from '@mui/material'
import { useRuntimeStatus, useAgents, useRuns, useApprovals } from '../api'
import { AiFlowLoadingState, AiFlowEmptyState, AiFlowErrorState } from '../components/AiFlowState'

export function AgentFlowDashboardPage() {
  const runtime = useRuntimeStatus()
  const agents = useAgents()
  const runs = useRuns()
  const approvals = useApprovals()

  if (runtime.isLoading || agents.isLoading || runs.isLoading || approvals.isLoading) {
    return <AiFlowLoadingState />
  }
  if (runtime.isError || agents.isError || runs.isError || approvals.isError) {
    return <AiFlowErrorState message="Không thể tải dashboard" />
  }

  const runtimeData = runtime.data
  const agentsData = agents.data || []
  const runsData = runs.data || []
  const approvalsData = approvals.data || []

  const activeRuns = runsData.filter(r => r.status === 'running').length
  const failedRuns = runsData.filter(r => r.status === 'failed').length
  const pendingApprovals = approvalsData.filter(a => a.status === 'pending').length
  const enabledAgents = agentsData.filter(a => a.enabled).length

  return (
    <Stack spacing={3}>
      <Box>
        <Typography variant="h4">AgentFlow Dashboard</Typography>
      </Box>

      <Grid container spacing={2}>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Typography variant="body2" color="text.secondary">Runtime Status</Typography>
              <Typography variant="h6">
                <Chip
                  size="small"
                  label={runtimeData?.status === 'connected' ? 'Connected' : 'Disconnected'}
                  color={runtimeData?.status === 'connected' ? 'success' : 'default'}
                />
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Typography variant="body2" color="text.secondary">Active Runs</Typography>
              <Typography variant="h6">{activeRuns}</Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Typography variant="body2" color="text.secondary">Pending Approvals</Typography>
              <Typography variant="h6">{pendingApprovals}</Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Typography variant="body2" color="text.secondary">Failed Runs</Typography>
              <Typography variant="h6">{failedRuns}</Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      <Grid container spacing={2}>
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Typography variant="h6">Agents ({enabledAgents}/{agentsData.length})</Typography>
              {agentsData.length === 0 ? (
                <AiFlowEmptyState message="Chưa có agent nào." />
              ) : (
                <Stack spacing={1}>
                  {agentsData.map((agent) => (
                    <Box key={agent.id} sx={{ display: 'flex', justifyContent: 'space-between', p: 1, borderBottom: 1, borderColor: 'divider' }}>
                      <Typography>{agent.name}</Typography>
                      <Chip size="small" label={agent.role} />
                    </Box>
                  ))}
                </Stack>
              )}
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Typography variant="h6">Recent Runs</Typography>
              {runsData.length === 0 ? (
                <AiFlowEmptyState message="Chưa có chạy nào." />
              ) : (
                <Stack spacing={1}>
                  {runsData.slice(0, 5).map((run) => (
                    <Box key={run.id} sx={{ display: 'flex', justifyContent: 'space-between', p: 1, borderBottom: 1, borderColor: 'divider' }}>
                      <Typography>{run.workflow_id}</Typography>
                      <Chip size="small" label={run.status} />
                    </Box>
                  ))}
                </Stack>
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Stack>
  )
}