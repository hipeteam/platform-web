import { useMemo, useState, type FormEvent } from 'react'
import { Button, MenuItem, Stack, TextField, Typography } from '@mui/material'
import { PlayArrowOutlined } from '@mui/icons-material'
import { useNavigate } from 'react-router-dom'
import {
  DataTable,
  EntityFormDialog,
  PageHeader,
  StatusChip,
  extractApiErrorMessage,
  hasAdminPermission,
  useAdminToast,
  useUrlFilters,
  type DataTableColumn,
} from '@/features/admin'
import { useAiHubAuth } from '@/features/ai-hub/auth-context'
import {
  useCancelRun,
  useCreateAndStartRun,
  useRetryRun,
  useRunRealtime,
  useRuns,
  useWorkflows,
  useWorkspaces,
} from '../api'
import type { AgentFlowRun } from '../types'

const ACTIVE_STATUSES = new Set([
  'pending',
  'queued',
  'running',
  'paused',
  'waiting_approval',
  'waiting_retry',
  'retrying',
])

export function RunsPage() {
  const navigate = useNavigate()
  const { identity } = useAiHubAuth()
  const canRun = hasAdminPermission(identity, 'agentflow.runs.write')
  const { showSuccess, showError } = useAdminToast()

  const runsQuery = useRuns()
  const workflowsQuery = useWorkflows()
  const workspacesQuery = useWorkspaces()
  const cancelMut = useCancelRun()
  const retryMut = useRetryRun()
  const startNewMut = useCreateAndStartRun()

  const { filters, setFilter } = useUrlFilters({ q: '', status: 'all' })

  const [newRunOpen, setNewRunOpen] = useState(false)
  const [workflowId, setWorkflowId] = useState('')
  const [workspaceId, setWorkspaceId] = useState('')
  const [newRunError, setNewRunError] = useState<string | null>(null)

  const workflowNameById = useMemo(() => {
    const map = new Map<string, string>()
    for (const w of workflowsQuery.data ?? []) {
      map.set(w.id, w.name)
    }
    return map
  }, [workflowsQuery.data])

  const activeRunIds = useMemo(
    () => (runsQuery.data ?? []).filter((r) => ACTIVE_STATUSES.has(r.status)).map((r) => r.id),
    [runsQuery.data],
  )

  useRunRealtime({
    runIds: activeRunIds,
    enabled: activeRunIds.length > 0,
    onEvent: () => {
      runsQuery.refetch()
    },
  })

  const filteredRuns = useMemo(() => {
    const list = runsQuery.data ?? []
    const q = filters.q.trim().toLowerCase()
    return list.filter((run) => {
      if (filters.status !== 'all' && run.status !== filters.status) return false
      if (!q) return true
      const wfName = workflowNameById.get(run.workflow_id) ?? ''
      return (
        run.id.toLowerCase().includes(q) ||
        run.workflow_id.toLowerCase().includes(q) ||
        wfName.toLowerCase().includes(q)
      )
    })
  }, [runsQuery.data, filters, workflowNameById])

  const handleOpenNewRun = () => {
    setWorkflowId(workflowsQuery.data?.[0]?.id ?? '')
    setWorkspaceId('')
    setNewRunError(null)
    setNewRunOpen(true)
  }

  const handleCreateRun = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!workflowId) {
      setNewRunError('Vui lòng chọn workflow.')
      return
    }
    setNewRunError(null)
    try {
      const run = await startNewMut.mutateAsync({
        workflow_id: workflowId,
        workspace_id: workspaceId || undefined,
      })
      showSuccess('Đã khởi chạy lượt chạy mới.')
      setNewRunOpen(false)
      navigate(`/admin/agentflow/runs/${run.id}`)
    } catch (err) {
      setNewRunError(extractApiErrorMessage(err, 'Không thể khởi chạy workflow.'))
    }
  }

  const handleCancel = async (run: AgentFlowRun) => {
    try {
      await cancelMut.mutateAsync(run.id)
      showSuccess('Đã hủy lượt chạy.')
    } catch (err) {
      showError(extractApiErrorMessage(err, 'Không thể hủy lượt chạy.'))
    }
  }

  const handleRetry = async (run: AgentFlowRun) => {
    try {
      await retryMut.mutateAsync(run.id)
      showSuccess('Đã thử lại lượt chạy.')
    } catch (err) {
      showError(extractApiErrorMessage(err, 'Không thể thử lại lượt chạy.'))
    }
  }

  const columns: DataTableColumn<AgentFlowRun>[] = [
    {
      key: 'workflow',
      label: 'Workflow',
      sortValue: (r) => workflowNameById.get(r.workflow_id) ?? r.workflow_id,
      render: (r) => (
        <Stack spacing={0.25}>
          <Typography variant="body2" fontWeight={600}>
            {workflowNameById.get(r.workflow_id) ?? r.workflow_id}
          </Typography>
          <Typography variant="caption" color="text.secondary" sx={{ fontFamily: 'monospace' }}>
            {r.id.slice(0, 8)}
          </Typography>
        </Stack>
      ),
    },
    {
      key: 'status',
      label: 'Trạng thái',
      sortValue: (r) => r.status,
      render: (r) => <StatusChip status={r.status} />,
    },
    {
      key: 'step',
      label: 'Bước hiện tại',
      hideOnMobile: true,
      render: (r) => r.current_step_id ?? '—',
    },
    {
      key: 'created_at',
      label: 'Thời gian',
      numeric: true,
      sortValue: (r) => new Date(r.created_at).getTime(),
      render: (r) => new Date(r.created_at).toLocaleString('vi-VN'),
    },
    {
      key: 'actions',
      label: 'Hành động',
      align: 'right',
      render: (r) => (
        <Stack direction="row" spacing={0.5} justifyContent="flex-end">
          {canRun && ACTIVE_STATUSES.has(r.status) && (
            <Button
              size="small"
              color="error"
              disabled={cancelMut.isPending}
              onClick={(e) => {
                e.stopPropagation()
                handleCancel(r)
              }}
            >
              Hủy
            </Button>
          )}
          {canRun && (r.status === 'failed' || r.status === 'cancelled') && (
            <Button
              size="small"
              disabled={retryMut.isPending}
              onClick={(e) => {
                e.stopPropagation()
                handleRetry(r)
              }}
            >
              Thử lại
            </Button>
          )}
          <Button
            size="small"
            onClick={(e) => {
              e.stopPropagation()
              navigate(`/admin/agentflow/runs/${r.id}`)
            }}
          >
            Xem
          </Button>
        </Stack>
      ),
    },
  ]

  return (
    <Stack spacing={2.5}>
      <PageHeader
        title="Lượt chạy"
        description="Theo dõi các lượt thực thi workflow theo thời gian thực."
        actions={
          <Button
            variant="contained"
            size="small"
            startIcon={<PlayArrowOutlined />}
            disabled={!canRun}
            onClick={handleOpenNewRun}
          >
            Chạy Workflow
          </Button>
        }
      />

      <DataTable
        ariaLabel="Bảng danh sách Lượt chạy"
        rows={filteredRuns}
        columns={columns}
        getRowId={(r) => r.id}
        loading={runsQuery.isLoading}
        error={runsQuery.isError}
        errorMessage="Không thể tải danh sách lượt chạy."
        onRetry={() => runsQuery.refetch()}
        emptyMessage="Chưa có lượt chạy nào."
        emptyActionLabel={canRun ? 'Chạy Workflow' : undefined}
        onEmptyAction={canRun ? handleOpenNewRun : undefined}
        onRowClick={(r) => navigate(`/admin/agentflow/runs/${r.id}`)}
        searchValue={filters.q}
        onSearchChange={(val) => setFilter('q', val)}
        searchPlaceholder="Tìm theo ID hoặc tên workflow…"
        defaultSortKey="created_at"
        defaultSortDir="desc"
        toolbarExtra={
          <TextField
            select
            size="small"
            label="Trạng thái"
            value={filters.status}
            onChange={(e) => setFilter('status', e.target.value)}
            sx={{ minWidth: 160 }}
          >
            <MenuItem value="all">Tất cả</MenuItem>
            <MenuItem value="pending">Chờ xử lý</MenuItem>
            <MenuItem value="queued">Đang xếp hàng</MenuItem>
            <MenuItem value="running">Đang chạy</MenuItem>
            <MenuItem value="waiting_approval">Chờ duyệt</MenuItem>
            <MenuItem value="waiting_retry">Chờ thử lại</MenuItem>
            <MenuItem value="completed">Hoàn thành</MenuItem>
            <MenuItem value="succeeded">Thành công</MenuItem>
            <MenuItem value="failed">Thất bại</MenuItem>
            <MenuItem value="cancelled">Đã hủy</MenuItem>
          </TextField>
        }
      />

      <EntityFormDialog
        open={newRunOpen}
        title="Khởi chạy Workflow"
        submitLabel="Chạy ngay"
        loading={startNewMut.isPending}
        errorMessage={newRunError}
        onSubmit={handleCreateRun}
        onClose={() => setNewRunOpen(false)}
      >
        <Stack spacing={2} sx={{ pt: 0.5 }}>
          <TextField
            select
            label="Workflow"
            required
            size="small"
            fullWidth
            value={workflowId}
            onChange={(e) => setWorkflowId(e.target.value)}
            disabled={startNewMut.isPending}
          >
            {(workflowsQuery.data ?? []).map((w) => (
              <MenuItem key={w.id} value={w.id}>
                {w.name}
              </MenuItem>
            ))}
          </TextField>

          <TextField
            select
            label="Workspace (tùy chọn)"
            size="small"
            fullWidth
            value={workspaceId}
            onChange={(e) => setWorkspaceId(e.target.value)}
            disabled={startNewMut.isPending}
          >
            <MenuItem value="">Mặc định</MenuItem>
            {(workspacesQuery.data ?? []).map((ws) => (
              <MenuItem key={ws.id} value={ws.id}>
                {ws.name} ({ws.path})
              </MenuItem>
            ))}
          </TextField>
        </Stack>
      </EntityFormDialog>
    </Stack>
  )
}
