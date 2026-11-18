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
  useCreateMCPServer,
  useDeleteMCPServer,
  useMCPServers,
  useUpdateMCPServer,
  type MCPServerCreatePayload,
  type MCPServerUpdatePayload,
} from '../api'
import type { AgentFlowMCPServer } from '../types'
import { MCPServerFormDialog } from '../components/MCPServerFormDialog'

export function MCPPage() {
  const { identity } = useAiHubAuth()
  const canWrite = hasAdminPermission(identity, 'agentflow.resources.write')
  const { showSuccess, showError } = useAdminToast()

  const query = useMCPServers()
  const createMut = useCreateMCPServer()
  const updateMut = useUpdateMCPServer()
  const deleteMut = useDeleteMCPServer()

  const { filters, setFilter } = useUrlFilters({ q: '', status: 'all' })

  const [formOpen, setFormOpen] = useState(false)
  const [editingServer, setEditingServer] = useState<AgentFlowMCPServer | null>(null)
  const [formError, setFormError] = useState<string | null>(null)
  const [deletingServer, setDeletingServer] = useState<AgentFlowMCPServer | null>(null)

  const filtered = useMemo(() => {
    const list = query.data ?? []
    const q = filters.q.trim().toLowerCase()
    return list.filter((s) => {
      if (filters.status === 'enabled' && !s.enabled) return false
      if (filters.status === 'disabled' && s.enabled) return false
      if (!q) return true
      return s.name.toLowerCase().includes(q) || s.transport.toLowerCase().includes(q)
    })
  }, [query.data, filters])

  const handleOpenCreate = () => {
    setEditingServer(null)
    setFormError(null)
    setFormOpen(true)
  }

  const handleOpenEdit = (server: AgentFlowMCPServer) => {
    setEditingServer(server)
    setFormError(null)
    setFormOpen(true)
  }

  const handleSubmitForm = async (payload: MCPServerCreatePayload | MCPServerUpdatePayload, isEdit: boolean) => {
    setFormError(null)
    try {
      if (isEdit && editingServer) {
        await updateMut.mutateAsync({ id: editingServer.id, payload: payload as MCPServerUpdatePayload })
        showSuccess(`Đã cập nhật MCP server "${payload.name}".`)
      } else {
        await createMut.mutateAsync(payload as MCPServerCreatePayload)
        showSuccess(`Đã tạo MCP server "${payload.name}".`)
      }
      setFormOpen(false)
    } catch (err) {
      setFormError(extractApiErrorMessage(err, 'Không thể lưu MCP server.'))
    }
  }

  const handleToggleEnabled = async (server: AgentFlowMCPServer) => {
    try {
      await updateMut.mutateAsync({
        id: server.id,
        payload: toUpdatePayload(server, { enabled: !server.enabled }),
      })
      showSuccess(server.enabled ? `Đã tắt "${server.name}".` : `Đã bật "${server.name}".`)
    } catch (err) {
      showError(extractApiErrorMessage(err, 'Không thể đổi trạng thái MCP server.'))
    }
  }

  const handleConfirmDelete = async () => {
    if (!deletingServer) return
    try {
      await deleteMut.mutateAsync(deletingServer.id)
      showSuccess(`Đã xóa MCP server "${deletingServer.name}".`)
      setDeletingServer(null)
    } catch (err) {
      showError(extractApiErrorMessage(err, 'Không thể xóa MCP server.'))
    }
  }

  const columns: DataTableColumn<AgentFlowMCPServer>[] = [
    {
      key: 'name',
      label: 'Tên',
      sortValue: (s) => s.name.toLowerCase(),
      render: (s) => (
        <Stack spacing={0.25}>
          <Typography variant="body2" fontWeight={600}>
            {s.name}
          </Typography>
          <Typography variant="caption" color="text.secondary" noWrap sx={{ maxWidth: 260 }}>
            {s.transport}
          </Typography>
        </Stack>
      ),
    },
    {
      key: 'transport',
      label: 'Giao thức',
      sortValue: (s) => s.transport,
      render: (s) => s.transport.toUpperCase(),
    },
    {
      key: 'tools',
      label: 'Số công cụ',
      numeric: true,
      sortValue: (s) => s.allowed_tools.length,
      render: (s) => s.allowed_tools.length,
    },
    {
      key: 'enabled',
      label: 'Trạng thái',
      sortValue: (s) => (s.enabled ? 1 : 0),
      render: (s) => (
        <Stack direction="row" spacing={1} alignItems="center">
          <StatusChip status={s.enabled ? 'enabled' : 'disabled'} />
          {canWrite && (
            <Switch
              size="small"
              checked={s.enabled}
              onChange={() => handleToggleEnabled(s)}
              inputProps={{ 'aria-label': `Bật hoặc tắt ${s.name}` }}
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
      render: (s) => (
        <Stack direction="row" spacing={0.5} justifyContent="flex-end">
          <Tooltip title={canWrite ? 'Sửa MCP server' : 'Bạn không có quyền sửa'}>
            <span>
              <IconButton
                size="small"
                aria-label={`Sửa MCP server ${s.name}`}
                disabled={!canWrite}
                onClick={(e) => {
                  e.stopPropagation()
                  handleOpenEdit(s)
                }}
              >
                <EditOutlined fontSize="small" />
              </IconButton>
            </span>
          </Tooltip>
          <Tooltip title={canWrite ? 'Xóa MCP server' : 'Bạn không có quyền xóa'}>
            <span>
              <IconButton
                size="small"
                color="error"
                aria-label={`Xóa MCP server ${s.name}`}
                disabled={!canWrite}
                onClick={(e) => {
                  e.stopPropagation()
                  setDeletingServer(s)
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
        title="MCP Servers"
        description="Các máy chủ Model Context Protocol và công cụ được cấp phép."
        actions={
          <Button
            variant="contained"
            size="small"
            startIcon={<Add />}
            disabled={!canWrite}
            onClick={handleOpenCreate}
          >
            Thêm MCP Server
          </Button>
        }
      />
      <DataTable
        ariaLabel="Bảng danh sách MCP Servers"
        rows={filtered}
        columns={columns}
        getRowId={(s) => s.id}
        loading={query.isLoading}
        error={query.isError}
        errorMessage="Không thể tải danh sách MCP servers."
        onRetry={() => query.refetch()}
        emptyMessage="Chưa có MCP server nào."
        emptyActionLabel={canWrite ? 'Thêm MCP Server' : undefined}
        onEmptyAction={canWrite ? handleOpenCreate : undefined}
        searchValue={filters.q}
        onSearchChange={(val) => setFilter('q', val)}
        searchPlaceholder="Tìm theo tên hoặc giao thức…"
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
            <MenuItem value="enabled">Đang bật</MenuItem>
            <MenuItem value="disabled">Đã tắt</MenuItem>
          </TextField>
        }
      />
      <MCPServerFormDialog
        open={formOpen}
        server={editingServer}
        loading={createMut.isPending || updateMut.isPending}
        errorMessage={formError}
        onSubmit={handleSubmitForm}
        onClose={() => setFormOpen(false)}
      />
      <ConfirmDialog
        open={Boolean(deletingServer)}
        title="Xóa MCP Server?"
        description={deletingServer ? `Thao tác này sẽ xóa vĩnh viễn MCP server "${deletingServer.name}".` : ''}
        confirmLabel="Xóa"
        destructive
        requireConfirmText={deletingServer?.name}
        loading={deleteMut.isPending}
        onConfirm={handleConfirmDelete}
        onClose={() => setDeletingServer(null)}
      />
    </Stack>
  )
}
