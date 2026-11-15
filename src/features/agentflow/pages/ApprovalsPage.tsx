import { Box, Stack, Typography, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Paper, Chip, Button } from '@mui/material'
import { useApprovals, resolveApproval } from '../api'
import { AiFlowLoadingState, AiFlowEmptyState, AiFlowErrorState } from '../components/AiFlowState'
import { ApprovalActionDialog } from '../components/ApprovalActionDialog'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'

export function ApprovalsPage() {
  const query = useApprovals()
  const queryClient = useQueryClient()
  const [dialogOpen, setDialogOpen] = useState(false)
  const [selectedApproval, setSelectedApproval] = useState<import('../types').AgentFlowApproval | null>(null)
  const [dialogLoading, setDialogLoading] = useState(false)

  const resolveMut = useMutation({
    mutationFn: ({ id, status, note }: { id: string; status: 'approved' | 'rejected'; note?: string }) => 
      resolveApproval(id, status, note),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['agentflow', 'approvals'] })
      queryClient.invalidateQueries({ queryKey: ['agentflow', 'runs'] })
      setDialogOpen(false)
      setSelectedApproval(null)
    },
    onError: () => {
      setDialogLoading(false)
    },
  })

  if (query.isLoading) return <AiFlowLoadingState />
  if (query.isError) return <AiFlowErrorState message="Không thể tải approvals" />

  const approvals = query.data || []

  const pending = approvals.filter(a => a.status === 'pending')

  const handleApprove = (approval: import('../types').AgentFlowApproval) => {
    setSelectedApproval(approval)
    setDialogOpen(true)
  }

  const handleConfirm = (status: 'approved' | 'rejected', note?: string) => {
    if (selectedApproval) {
      setDialogLoading(true)
      resolveMut.mutate({ id: selectedApproval.id, status, note })
    }
  }

  return (
    <Stack spacing={3}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Typography variant="h4">Approvals</Typography>
        <Chip size="small" label={pending.length} />
      </Box>

      {approvals.length === 0 ? (
        <AiFlowEmptyState message="Chưa có yêu cầu duyệt nào." />
      ) : (
        <TableContainer component={Paper}>
          <Table aria-label="Approvals table">
            <TableHead>
              <TableRow>
                <TableCell>Run</TableCell>
                <TableCell>Step</TableCell>
                <TableCell>Hành động</TableCell>
                <TableCell>Mức độ rủi ro</TableCell>
                <TableCell>Trạng thái</TableCell>
                <TableCell>Thời gian yêu cầu</TableCell>
                <TableCell>Hành động</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {approvals.map((approval) => (
                <TableRow key={approval.id}>
                  <TableCell>{approval.run_id}</TableCell>
                  <TableCell>{approval.step_id}</TableCell>
                  <TableCell>{approval.action}</TableCell>
                  <TableCell>
                    <Chip size="small" label={approval.risk_level} />
                  </TableCell>
                  <TableCell>
                    <Chip size="small" label={approval.status} />
                  </TableCell>
                  <TableCell>{new Date(approval.requested_at).toLocaleString()}</TableCell>
                  <TableCell>
                    {approval.status === 'pending' && (
                      <Button size="small" onClick={() => handleApprove(approval)}>
                        Duyệt
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      <ApprovalActionDialog
        open={dialogOpen}
        approval={selectedApproval}
        onClose={() => setDialogOpen(false)}
        onConfirm={handleConfirm}
        loading={dialogLoading}
      />
    </Stack>
  )
}