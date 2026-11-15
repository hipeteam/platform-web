import { Stack, Typography, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Paper, Chip } from '@mui/material'
import { useMCPServers } from '../api'
import { AiFlowLoadingState, AiFlowEmptyState, AiFlowErrorState } from '../components/AiFlowState'

export function MCPPage() {
  const query = useMCPServers()

  if (query.isLoading) return <AiFlowLoadingState />
  if (query.isError) return <AiFlowErrorState message="Không thể tải MCP servers" />

  const servers = query.data || []

  return (
    <Stack spacing={3}>
      <Typography variant="h4">MCP Servers</Typography>

      {servers.length === 0 ? (
        <AiFlowEmptyState message="Chưa có MCP server nào." />
      ) : (
        <TableContainer component={Paper}>
          <Table aria-label="MCP servers table">
            <TableHead>
              <TableRow>
                <TableCell>Tên</TableCell>
                <TableCell>Giao thức</TableCell>
                <TableCell>Công cụ được phép</TableCell>
                <TableCell>Trạng thái</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {servers.map((server) => (
                <TableRow key={server.id}>
                  <TableCell>{server.name}</TableCell>
                  <TableCell>{server.transport}</TableCell>
                  <TableCell>{server.allowed_tools.length}</TableCell>
                  <TableCell>
                    <Chip size="small" label={server.enabled ? 'Enabled' : 'Disabled'} color={server.enabled ? 'success' : 'default'} />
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