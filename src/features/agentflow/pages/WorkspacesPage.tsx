import { useMemo, useState } from 'react'
import { Add, DeleteOutline, EditOutlined } from '@mui/icons-material'
import { Button, IconButton, MenuItem, Stack, Switch, TextField, Tooltip, Typography } from '@mui/material'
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
import {
  toUpdatePayload,
  useCreateWorkspace,
  useDeleteWorkspace,
  useRuntimeStatus,
  useWorkspaces,
  useUpdateWorkspace,
  type WorkspaceCreatePayload,
  type WorkspaceUpdatePayload,
} from '../api'
import type { AgentFlowWorkspace } from '../types'
import { WorkspaceFormDialog } from '../components/WorkspaceFormDialog'

export function WorkspacesPage() {
  const { identity } = useAiHubAuth()
  const canWrite = hasAdminPermission(identity, 'agentflow.resources.write')
  const { showSuccess, showError } = useAdminToast()

  const query = useWorkspaces()
  const runtimeQuery = useRuntimeStatus()
  const createMut = useCreateWorkspace()
  const updateMut = useUpdateWorkspace()
  const deleteMut = useDeleteWorkspace()

  const { filters, setFilter } = useUrlFilters({ q: '', status: 'all' })

  const [formOpen, setFormOpen] = useState(false)
  const [editingWorkspace, setEditingWorkspace] = useState<AgentFlowWorkspace | null>(null)
  const [formError, setFormError] = useState<string | null>(null)
  const [deletingWorkspace, setDeletingWorkspace] = useState<AgentFlowWorkspace | null>(null)

  const filtered = useMemo(() => {
    const list = query.data ?? []
    const q = filters.q.trim().toLowerCase()
    return list.filter((w) => {
      if (filters.status === 'active' && !w.is_active) return false
      if (filters.status === 'inactive' && w.is_active) return false
      if (!q) return true
      return w.name.toLowerCase().includes(q) || w.path.toLowerCase().includes(q)
    })
  }, [query.data, filters])

  const handleOpenCreate = () => {
    setEditingWorkspace(null)
    setFormError(null)
    setFormOpen(true)
  }

  const handleOpenEdit = (workspace: AgentFlowWorkspace) => {
    setEditingWorkspace(workspace)
    setFormError(null)
    setFormOpen(true)
  }

  const handleSubmitForm = async (payload: WorkspaceCreatePayload | WorkspaceUpdatePayload, isEdit: boolean) => {
    setFormError(null)
    try {
      if (isEdit && editingWorkspace) {
        await updateMut.mutateAsync({ id: editingWorkspace.id, payload: payload as WorkspaceUpdatePayload })
        showSuccess(`Đã cập nhật workspace "${payload.name}".`)
      } else {
        await createMut.mutateAsync(payload as WorkspaceCreatePayload)
        showSuccess(`Đã tạo workspace "${payload.name}".`)
      }
      setFormOpen(false)
    } catch (err) {
      setFormError(extractApiErrorMessage(err, 'Không thể lưu workspace.'))
    }
  }

  const handleToggleActive = async (workspace: AgentFlowWorkspace) => {
    try {
      await updateMut.mutateAsync({
        id: workspace.id,
        payload: toUpdatePayload(workspace, { is_active: !workspace.is_active }),
      })
      showSuccess(workspace.is_active ? `Đã tắt "${workspace.name}".` : `Đã bật "${workspace.name}".`)
    } catch (err) {
      showError(extractApiErrorMessage(err, 'Không thể đổi trạng thái workspace.'))
    }
  }

  const handleConfirmDelete = async () => {
    if (!deletingWorkspace) return
    try {
      await deleteMut.mutateAsync(deletingWorkspace.id)
      showSuccess(`Đã xóa workspace "${deletingWorkspace.name}".`)
      setDeletingWorkspace(null)
    } catch (err) {
      showError(extractApiErrorMessage(err, 'Không thể xóa workspace.'))
    }
  }

  const columns: DataTableColumn<AgentFlowWorkspace>[] = [
    {
      key: 'name',
      label: 'Tên',
      sortValue: (w) => w.name.toLowerCase(),
      render: (w) => (
        <Stack spacing={0.25}>
          <Typography variant="body2" fontWeight={600}>
            {w.name}
          </Typography>
          <Typography variant="caption" color="text.secondary" noWrap sx={{ maxWidth: 260 }}>
            {w.path}
          </Typography>
        </Stack>
      ),
    },
    {
      key: 'path',
      label: 'Đường dẫn',
      sortValue: (w) => w.path,
      render: (w) => (
        <Typography variant="body2" sx={{ fontFamily: 'monospace', fontSize: '0.8rem' }}>
          {w.path}
        </Typography>
      ),
    },
    {
      key: 'branch',
      label: 'Nhánh mặc định',
      hideOnMobile: true,
      render: (w) => w.default_branch ?? '—',
    },
    {
      key: 'active',
      label: 'Trạng thái',
      sortValue: (w) => (w.is_active ? 1 : 0),
      render: (w) => (
        <Stack direction="row" spacing={1} alignItems="center">
          <StatusChip status={w.is_active ? 'active' : 'inactive'} />
          {canWrite && (
            <Switch
              size="small"
              checked={w.is_active}
              onChange={() => handleToggleActive(w)}
              inputProps={{ 'aria-label': `Bật hoặc tắt ${w.name}` }}
              disabled={updateMut.isPending || deleteMut.isPending}
            />
          )}
        </Stack>
      ),
    },
    {
      key: 'actions',
      label: 'Hành động',
      align: 'right',
      render: (w) => (
        <Stack direction="row" spacing={0.5} justifyContent="flex-end">
          <Tooltip title={canWrite ? 'Sửa workspace' : 'Bạn không có quyền sửa'}>
            <span>
              <IconButton
                size="small"
                aria-label={`Sửa workspace ${w.name}`}
                disabled={!canWrite}
                onClick={(e) => {
                  e.stopPropagation()
                  handleOpenEdit(w)
                }}
              >
                <EditOutlined fontSize="small" />
              </IconButton>
            </span>
          </Tooltip>
          <Tooltip title={canWrite ? 'Xóa workspace' : 'Bạn không có quyền xóa'}>
            <span>
              <IconButton
                size="small"
                color="error"
                aria-label={`Xóa workspace ${w.name}`}
                disabled={!canWrite}
                onClick={(e) => {
                  e.stopPropagation()
                  setDeletingWorkspace(w)
                }}
              >
                <DeleteOutline fontSize="small" />
              </IconButton>
            </span>
          </Tooltip>
        </Stack>
      ),
    },
  ]

  return (
    <Stack spacing={2.5}>
      <PageHeader
        title="Workspaces"
        description="Các thư mục làm việc được phép gán cho lượt chạy."
        actions={
          <Button
            variant="contained"
            size="small"
            startIcon={<Add />}
            disabled={!canWrite}
            onClick={handleOpenCreate}
          >
            Thêm Workspace
          </Button>
        }
      />
      <DataTable
        ariaLabel="Bảng danh sách Workspaces"
        rows={filtered}
        columns={columns}
        getRowId={(w) => w.id}
        loading={query.isLoading}
        error={query.isError}
        errorMessage="Không thể tải danh sách workspaces."
        onRetry={() => query.refetch()}
        emptyMessage="Chưa có workspace nào."
        emptyActionLabel={canWrite ? 'Thêm Workspace' : undefined}
        onEmptyAction={canWrite ? handleOpenCreate : undefined}
        searchValue={filters.q}
        onSearchChange={(val) => setFilter('q', val)}
        searchPlaceholder="Tìm theo tên hoặc đường dẫn…"
        defaultSortKey="name"
        toolbarExtra={
          <TextField
            select
            size="small"
            label="Trạng thái"
            value={filters.status}
            onChange={(e) => setFilter('status', e.target.value)}
            sx={{ minWidth: 140 }}
          >
            <MenuItem value="all">Tất cả</MenuItem>
            <MenuItem value="active">Đang hoạt động</MenuItem>
            <MenuItem value="inactive">Ngừng hoạt động</MenuItem>
          </TextField>
        }
      />
      <WorkspaceFormDialog
        open={formOpen}
        workspace={editingWorkspace}
        defaultRuntimeId={runtimeQuery.data?.id}
        loading={createMut.isPending || updateMut.isPending}
        errorMessage={formError}
        onSubmit={handleSubmitForm}
        onClose={() => setFormOpen(false)}
      />
      <ConfirmDialog
        open={Boolean(deletingWorkspace)}
        title="Xóa Workspace?"
        description={deletingWorkspace ? `Thao tác này sẽ xóa vĩnh viễn workspace "${deletingWorkspace.name}".` : ''}
        confirmLabel="Xóa"
        destructive
        requireConfirmText={deletingWorkspace?.name}
        loading={deleteMut.isPending}
        onConfirm={handleConfirmDelete}
        onClose={() => setDeletingWorkspace(null)}
      />
    </Stack>
  )
}
