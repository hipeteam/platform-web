import { Box, Stack, Typography, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Paper, Button, Chip, IconButton } from '@mui/material'
import { Add } from '@mui/icons-material'
import { useAgents } from '../api'
import { AiFlowLoadingState, AiFlowEmptyState, AiFlowErrorState } from '../components/AiFlowState'

export function AgentsPage() {
  const query = useAgents()

  if (query.isLoading) return <AiFlowLoadingState />
  if (query.isError) return <AiFlowErrorState message="Không thể tải agents" />

  const agents = query.data || []

  return (
    <Stack spacing={3}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Typography variant="h4">Agents</Typography>
        <Button variant="contained" startIcon={<Add />}>Thêm Agent</Button>
      </Box>

      {agents.length === 0 ? (
        <AiFlowEmptyState message="Chưa có agent nào." />
      ) : (
        <TableContainer component={Paper}>
          <Table aria-label="Agents table">
            <TableHead>
              <TableRow>
                <TableCell>Tên</TableCell>
                <TableCell>Vai trò</TableCell>
                <TableCell>Engine</TableCell>
                <TableCell>Model</TableCell>
                <TableCell>Trạng thái</TableCell>
                <TableCell>Hành động</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {agents.map((agent) => (
                <TableRow key={agent.id}>
                  <TableCell>{agent.name}</TableCell>
                  <TableCell>{agent.role}</TableCell>
                  <TableCell>{agent.engine}</TableCell>
                  <TableCell>{agent.model ?? 'N/A'}</TableCell>
                  <TableCell>
                    <Chip size="small" label={agent.enabled ? 'Enabled' : 'Disabled'} color={agent.enabled ? 'success' : 'default'} />
                  </TableCell>
                  <TableCell>
                    <IconButton size="small">
                      <span>✏️</span>
                    </IconButton>
                    <IconButton size="small" color="error">
                      <span>🗑️</span>
                    </IconButton>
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