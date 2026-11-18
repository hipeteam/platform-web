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
  useCreateProvider,
  useDeleteProvider,
  useProviders,
  useUpdateProvider,
  type ProviderCreatePayload,
  type ProviderUpdatePayload,
} from '../api'
import type { AgentFlowProvider } from '../types'
import { ProviderFormDialog } from '../components/ProviderFormDialog'

export function ProvidersPage() {
  const { identity } = useAiHubAuth()
  const canWrite = hasAdminPermission(identity, 'agentflow.providers.write')
  const { showSuccess, showError } = useAdminToast()

  const query = useProviders()
  const createMut = useCreateProvider()
  const updateMut = useUpdateProvider()
  const deleteMut = useDeleteProvider()

  const { filters, setFilter } = useUrlFilters({ q: '', status: 'all' })

  const [formOpen, setFormOpen] = useState(false)
  const [editingProvider, setEditingProvider] = useState<AgentFlowProvider | null>(null)
  const [formError, setFormError] = useState<string | null>(null)
  const [deletingProvider, setDeletingProvider] = useState<AgentFlowProvider | null>(null)

  const filtered = useMemo(() => {
    const list = query.data ?? []
    const q = filters.q.trim().toLowerCase()
    return list.filter((p) => {
      if (filters.status === 'enabled' && !p.enabled) return false
      if (filters.status === 'disabled' && p.enabled) return false
      if (!q) return true
      return p.name.toLowerCase().includes(q) || p.type.toLowerCase().includes(q)
    })
  }, [query.data, filters])

  const handleOpenCreate = () => {
    setEditingProvider(null)
    setFormError(null)
    setFormOpen(true)
  }

  const handleOpenEdit = (provider: AgentFlowProvider) => {
    setEditingProvider(provider)
    setFormError(null)
    setFormOpen(true)
  }

  const handleSubmitForm = async (payload: ProviderCreatePayload | ProviderUpdatePayload, isEdit: boolean) => {
    setFormError(null)
    try {
      if (isEdit && editingProvider) {
        await updateMut.mutateAsync({ id: editingProvider.id, payload: payload as ProviderUpdatePayload })
        showSuccess(`Đã cập nhật nhà cung cấp "${payload.name}".`)
      } else {
        await createMut.mutateAsync(payload as ProviderCreatePayload)
        showSuccess(`Đã tạo nhà cung cấp "${payload.name}".`)
      }
      setFormOpen(false)
    } catch (err) {
      setFormError(extractApiErrorMessage(err, 'Không thể lưu nhà cung cấp.'))
    }
  }

  const handleToggleEnabled = async (provider: AgentFlowProvider) => {
    try {
      await updateMut.mutateAsync({
        id: provider.id,
        payload: toUpdatePayload(provider, { enabled: !provider.enabled }),
      })
      showSuccess(provider.enabled ? `Đã tắt "${provider.name}".` : `Đã bật "${provider.name}".`)
    } catch (err) {
      showError(extractApiErrorMessage(err, 'Không thể đổi trạng thái nhà cung cấp.'))
    }
  }

  const handleConfirmDelete = async () => {
    if (!deletingProvider) return
    try {
      await deleteMut.mutateAsync(deletingProvider.id)
      showSuccess(`Đã xóa nhà cung cấp "${deletingProvider.name}".`)
      setDeletingProvider(null)
    } catch (err) {
      showError(extractApiErrorMessage(err, 'Không thể xóa nhà cung cấp.'))
    }
  }

  const columns: DataTableColumn<AgentFlowProvider>[] = [
    {
      key: 'name',
      label: 'Tên',
      sortValue: (p) => p.name.toLowerCase(),
      render: (p) => (
        <Stack spacing={0.25}>
          <Typography variant="body2" fontWeight={600}>
            {p.name}
          </Typography>
          <Typography variant="caption" color="text.secondary" noWrap sx={{ maxWidth: 260 }}>
            {p.type}
          </Typography>
        </Stack>
      ),
    },
    {
      key: 'type',
      label: 'Loại',
      sortValue: (p) => p.type,
      render: (p) => p.type,
    },
    {
      key: 'enabled',
      label: 'Trạng thái',
      sortValue: (p) => (p.enabled ? 1 : 0),
      render: (p) => (
        <Stack direction="row" spacing={1} alignItems="center">
          <StatusChip status={p.enabled ? 'enabled' : 'disabled'} />
          {canWrite && (
            <Switch
              size="small"
              checked={p.enabled}
              onChange={() => handleToggleEnabled(p)}
              inputProps={{ 'aria-label': `Bật hoặc tắt ${p.name}` }}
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
      render: (p) => (
        <Stack direction="row" spacing={0.5} justifyContent="flex-end">
          <Tooltip title={canWrite ? 'Sửa nhà cung cấp' : 'Bạn không có quyền sửa'}>
            <span>
              <IconButton
                size="small"
                aria-label={`Sửa nhà cung cấp ${p.name}`}
                disabled={!canWrite}
                onClick={(e) => {
                  e.stopPropagation()
                  handleOpenEdit(p)
                }}
              >
                <EditOutlined fontSize="small" />
              </IconButton>
            </span>
          </Tooltip>
          <Tooltip title={canWrite ? 'Xóa nhà cung cấp' : 'Bạn không có quyền xóa'}>
            <span>
              <IconButton
                size="small"
                color="error"
                aria-label={`Xóa nhà cung cấp ${p.name}`}
                disabled={!canWrite}
                onClick={(e) => {
                  e.stopPropagation()
                  setDeletingProvider(p)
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
        title="Providers"
        description="Danh sách nhà cung cấp mô hình đang được cấu hình cho AgentFlow."
        actions={
          <Button
            variant="contained"
            size="small"
            startIcon={<Add />}
            disabled={!canWrite}
            onClick={handleOpenCreate}
          >
            Thêm Nhà Cung Cấp
          </Button>
        }
      />
      <DataTable
        ariaLabel="Bảng danh sách Providers"
        rows={filtered}
        columns={columns}
        getRowId={(p) => p.id}
        loading={query.isLoading}
        error={query.isError}
        errorMessage="Không thể tải danh sách providers."
        onRetry={() => query.refetch()}
        emptyMessage="Chưa có provider nào."
        emptyActionLabel={canWrite ? 'Thêm Nhà Cung Cấp' : undefined}
        onEmptyAction={canWrite ? handleOpenCreate : undefined}
        searchValue={filters.q}
        onSearchChange={(val) => setFilter('q', val)}
        searchPlaceholder="Tìm theo tên hoặc loại…"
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
      <ProviderFormDialog
        open={formOpen}
        provider={editingProvider}
        loading={createMut.isPending || updateMut.isPending}
        errorMessage={formError}
        onSubmit={handleSubmitForm}
        onClose={() => setFormOpen(false)}
      />
      <ConfirmDialog
        open={Boolean(deletingProvider)}
        title="Xóa Nhà Cung Cấp?"
        description={deletingProvider ? `Thao tác này sẽ xóa vĩnh viễn nhà cung cấp "${deletingProvider.name}".` : ''}
        confirmLabel="Xóa"
        destructive
        requireConfirmText={deletingProvider?.name}
        loading={deleteMut.isPending}
        onConfirm={handleConfirmDelete}
        onClose={() => setDeletingProvider(null)}
      />
    </Stack>
  )
}
