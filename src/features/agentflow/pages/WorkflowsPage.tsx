import { Box, Stack, Typography, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Paper, Button, Chip } from '@mui/material'
import { Add } from '@mui/icons-material'
import { useWorkflows } from '../api'
import { AiFlowLoadingState, AiFlowEmptyState, AiFlowErrorState } from '../components/AiFlowState'

export function WorkflowsPage() {
  const query = useWorkflows()

  if (query.isLoading) return <AiFlowLoadingState />
  if (query.isError) return <AiFlowErrorState message="Không thể tải workflows" />

  const workflows = query.data || []

  return (
    <Stack spacing={3}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Typography variant="h4">Workflows</Typography>
        <Button variant="contained" startIcon={<Add />}>Tạo Workflow</Button>
      </Box>

      {workflows.length === 0 ? (
        <AiFlowEmptyState message="Chưa có workflow nào." />
      ) : (
        <TableContainer component={Paper}>
          <Table aria-label="Workflows table">
            <TableHead>
              <TableRow>
                <TableCell>Tên</TableCell>
                <TableCell>Chế độ</TableCell>
                <TableCell>Bước</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {workflows.map((workflow) => (
                <TableRow key={workflow.id}>
                  <TableCell>{workflow.name}</TableCell>
                  <TableCell>
                    <Chip size="small" label={workflow.mode === 'manual' ? 'Manual' : 'Automated'} />
                  </TableCell>
                  <TableCell>
                    {Array.isArray(workflow.definition?.steps) ? workflow.definition.steps.length : 0}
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