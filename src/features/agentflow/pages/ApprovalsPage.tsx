import { useMemo, useState } from 'react'
import { Button, Checkbox, MenuItem, Paper, Stack, TextField, Typography } from '@mui/material'
import { useNavigate } from 'react-router-dom'
import {
  ConfirmDialog,
  DataTable,
  PageHeader,
  StatusChip,
  extractApiErrorMessage,
  hasAdminPermission,
  useAdminToast,
  useUrlFilters,
  type DataTableColumn,
} from '@/features/admin'
import { useAiHubAuth } from '@/features/ai-hub/auth-context'
import { useApprovals, useResolveApproval } from '../api'
import { ApprovalActionDialog } from '../components/ApprovalActionDialog'
import type { AgentFlowApproval } from '../types'

export function ApprovalsPage() {
  const navigate = useNavigate()
  const { identity } = useAiHubAuth()
  const canResolve = hasAdminPermission(identity, 'agentflow.approvals.resolve')
  const { showSuccess, showError } = useAdminToast()

  const query = useApprovals()
  const resolveMut = useResolveApproval()
  const { filters, setFilter } = useUrlFilters({ q: '', status: 'all' })

  const [dialogOpen, setDialogOpen] = useState(false)
  const [selectedApproval, setSelectedApproval] = useState<AgentFlowApproval | null>(null)
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [bulkAction, setBulkAction] = useState<'approved' | 'rejected' | null>(null)
  const [bulkLoading, setBulkLoading] = useState(false)

  const filteredApprovals = useMemo(() => {
    const list = query.data ?? []
    const q = filters.q.trim().toLowerCase()
    return list.filter((a) => {
      if (filters.status !== 'all' && a.status !== filters.status) return false
      if (!q) return true
      return (
        a.action.toLowerCase().includes(q) ||
        a.step_id.toLowerCase().includes(q) ||
        a.run_id.toLowerCase().includes(q)
      )
    })
  }, [query.data, filters])

  const pendingApprovals = useMemo(
    () => (query.data ?? []).filter((a) => a.status === 'pending'),
    [query.data],
  )

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const handleConfirm = async (status: 'approved' | 'rejected', note?: string) => {
    if (!selectedApproval) return
    try {
      await resolveMut.mutateAsync({ id: selectedApproval.id, status, note })
      showSuccess(status === 'approved' ? 'Đã duyệt yêu cầu.' : 'Đã từ chối yêu cầu.')
      setDialogOpen(false)
      setSelectedApproval(null)
    } catch (err) {
      showError(extractApiErrorMessage(err, 'Không thể xử lý yêu cầu phê duyệt.'))
    }
  }

  const handleBulkConfirm = async () => {
    if (!bulkAction || selectedIds.size === 0) return
    setBulkLoading(true)
    const ids = Array.from(selectedIds)
    try {
      const results = await Promise.allSettled(
        ids.map((id) => resolveMut.mutateAsync({ id, status: bulkAction })),
      )
      const succeeded = results.filter((r) => r.status === 'fulfilled').length
      const failed = results.length - succeeded
      if (succeeded > 0) {
        showSuccess(
          `Đã ${bulkAction === 'approved' ? 'duyệt' : 'từ chối'} ${succeeded}/${results.length} yêu cầu.`,
        )
      }
      if (failed > 0) {
        showError(`${failed} yêu cầu xử lý thất bại.`)
      }
      setSelectedIds(new Set())
      setBulkAction(null)
    } finally {
      setBulkLoading(false)
    }
  }

  const columns: DataTableColumn<AgentFlowApproval>[] = [
    ...(canResolve
      ? [
          {
            key: 'select',
            label: '',
            width: 44,
            hideOnMobile: true,
            render: (a: AgentFlowApproval) =>
              a.status === 'pending' ? (
                <Checkbox
                  size="small"
                  checked={selectedIds.has(a.id)}
                  onChange={() => toggleSelect(a.id)}
                  inputProps={{ 'aria-label': `Chọn yêu cầu ${a.action}` }}
                />
              ) : null,
          },
        ]
      : []),
    {
      key: 'action',
      label: 'Yêu cầu',
      sortValue: (a) => a.action.toLowerCase(),
      render: (a) => (
        <Stack spacing={0.25}>
          <Typography variant="body2" fontWeight={600}>
            {a.action}
          </Typography>
          <Typography variant="caption" color="text.secondary" sx={{ fontFamily: 'monospace' }}>
            Run {a.run_id.slice(0, 8)} · Step {a.step_id}
          </Typography>
        </Stack>
      ),
    },
    {
      key: 'risk',
      label: 'Rủi ro',
      sortValue: (a) => a.risk_level,
      render: (a) => <StatusChip status={a.risk_level} />,
    },
    {
      key: 'status',
      label: 'Trạng thái',
      sortValue: (a) => a.status,
      render: (a) => <StatusChip status={a.status} />,
    },
    {
      key: 'requested_at',
      label: 'Thời gian',
      numeric: true,
      sortValue: (a) => new Date(a.requested_at).getTime(),
      render: (a) => new Date(a.requested_at).toLocaleString('vi-VN'),
    },
    {
      key: 'actions',
      label: 'Thao tác',
      align: 'right',
      render: (a) => (
        <Stack direction="row" spacing={0.5} justifyContent="flex-end">
          <Button
            size="small"
            onClick={(e) => {
              e.stopPropagation()
              navigate(`/admin/agentflow/runs/${a.run_id}`)
            }}
          >
            Xem Run
          </Button>
          {a.status === 'pending' && canResolve && (
            <Button
              size="small"
              variant="contained"
              onClick={(e) => {
                e.stopPropagation()
                setSelectedApproval(a)
                setDialogOpen(true)
              }}
            >
              Xử lý
            </Button>
          )}
        </Stack>
      ),
    },
  ]

  return (
    <Stack spacing={2.5}>
      <PageHeader
        title="Phê duyệt"
        description={
          pendingApprovals.length > 0
            ? `Có ${pendingApprovals.length} yêu cầu đang chờ duyệt.`
            : 'Hàng đợi phê duyệt các bước có rủi ro.'
        }
      />

      {canResolve && selectedIds.size > 0 && (
        <Paper
          variant="outlined"
          sx={{
            p: 1.5,
            borderRadius: 1.5,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 1,
          }}
        >
          <Typography variant="body2" fontWeight={600}>
            Đã chọn {selectedIds.size} yêu cầu
          </Typography>
          <Stack direction="row" spacing={1}>
            <Button size="small" color="inherit" onClick={() => setSelectedIds(new Set())}>
              Bỏ chọn
            </Button>
            <Button
              size="small"
              variant="outlined"
              color="error"
              onClick={() => setBulkAction('rejected')}
            >
              Từ chối hàng loạt
            </Button>
            <Button
              size="small"
              variant="contained"
              color="primary"
              onClick={() => setBulkAction('approved')}
            >
              Duyệt hàng loạt
            </Button>
          </Stack>
        </Paper>
      )}

      <DataTable
        ariaLabel="Bảng danh sách Phê duyệt"
        rows={filteredApprovals}
        columns={columns}
        getRowId={(a) => a.id}
        loading={query.isLoading}
        error={query.isError}
        errorMessage="Không thể tải danh sách phê duyệt."
        onRetry={() => query.refetch()}
        emptyMessage="Chưa có yêu cầu phê duyệt nào."
        searchValue={filters.q}
        onSearchChange={(val) => setFilter('q', val)}
        searchPlaceholder="Tìm theo hành động, step hoặc run…"
        defaultSortKey="requested_at"
        defaultSortDir="desc"
        toolbarExtra={
          <TextField
            select
            size="small"
            label="Trạng thái"
            value={filters.status}
            onChange={(e) => setFilter('status', e.target.value)}
            sx={{ minWidth: 150 }}
          >
            <MenuItem value="all">Tất cả</MenuItem>
            <MenuItem value="pending">Chờ duyệt</MenuItem>
            <MenuItem value="approved">Đã duyệt</MenuItem>
            <MenuItem value="rejected">Từ chối</MenuItem>
          </TextField>
        }
      />

      <ApprovalActionDialog
        open={dialogOpen}
        approval={selectedApproval}
        onClose={() => setDialogOpen(false)}
        onConfirm={handleConfirm}
        loading={resolveMut.isPending}
      />

      <ConfirmDialog
        open={bulkAction !== null}
        title={bulkAction === 'approved' ? 'Duyệt hàng loạt?' : 'Từ chối hàng loạt?'}
        description={`Xác nhận ${bulkAction === 'approved' ? 'duyệt' : 'từ chối'} ${selectedIds.size} yêu cầu đang chọn.`}
        confirmLabel={bulkAction === 'approved' ? 'Duyệt tất cả' : 'Từ chối tất cả'}
        destructive={bulkAction === 'rejected'}
        loading={bulkLoading}
        onConfirm={handleBulkConfirm}
        onClose={() => setBulkAction(null)}
      />
    </Stack>
  )
}
