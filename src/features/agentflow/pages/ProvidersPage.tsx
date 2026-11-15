import { Stack, Typography, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Paper, Chip } from '@mui/material'
import { useProviders } from '../api'
import { AiFlowLoadingState, AiFlowEmptyState, AiFlowErrorState } from '../components/AiFlowState'

export function ProvidersPage() {
  const query = useProviders()

  if (query.isLoading) return <AiFlowLoadingState />
  if (query.isError) return <AiFlowErrorState message="Không thể tải providers" />

  const providers = query.data || []

  return (
    <Stack spacing={3}>
      <Typography variant="h4">Providers</Typography>

      {providers.length === 0 ? (
        <AiFlowEmptyState message="Chưa có provider nào." />
      ) : (
        <TableContainer component={Paper}>
          <Table aria-label="Providers table">
            <TableHead>
              <TableRow>
                <TableCell>Tên</TableCell>
                <TableCell>Loại</TableCell>
                <TableCell>Trạng thái</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {providers.map((provider) => (
                <TableRow key={provider.id}>
                  <TableCell>{provider.name}</TableCell>
                  <TableCell>{provider.type}</TableCell>
                  <TableCell>
                    <Chip size="small" label={provider.enabled ? 'Enabled' : 'Disabled'} color={provider.enabled ? 'success' : 'default'} />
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