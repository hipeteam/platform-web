import { Stack, Typography, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Paper, Chip } from '@mui/material'
import { useWorkspaces } from '../api'
import { AiFlowLoadingState, AiFlowEmptyState, AiFlowErrorState } from '../components/AiFlowState'

export function WorkspacesPage() {
  const query = useWorkspaces()

  if (query.isLoading) return <AiFlowLoadingState />
  if (query.isError) return <AiFlowErrorState message="Không thể tải workspaces" />

  const workspaces = query.data || []

  return (
    <Stack spacing={3}>
      <Typography variant="h4">Workspaces</Typography>

      {workspaces.length === 0 ? (
        <AiFlowEmptyState message="Chưa có workspace nào." />
      ) : (
        <TableContainer component={Paper}>
          <Table aria-label="Workspaces table">
            <TableHead>
              <TableRow>
                <TableCell>Tên</TableCell>
                <TableCell>Đường dẫn</TableCell>
                <TableCell>Chi nhánh mặc định</TableCell>
                <TableCell>Trạng thái</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {workspaces.map((workspace) => (
                <TableRow key={workspace.id}>
                  <TableCell>{workspace.name}</TableCell>
                  <TableCell>{workspace.path}</TableCell>
                  <TableCell>{workspace.default_branch ?? 'N/A'}</TableCell>
                  <TableCell>
                    <Chip size="small" label={workspace.is_active ? 'Active' : 'Inactive'} color={workspace.is_active ? 'success' : 'default'} />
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