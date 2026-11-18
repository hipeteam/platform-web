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
  useCreateSkill,
  useDeleteSkill,
  useSkills,
  useUpdateSkill,
  type SkillCreatePayload,
  type SkillUpdatePayload,
} from '../api'
import type { AgentFlowSkill } from '../types'
import { SkillFormDialog } from '../components/SkillFormDialog'

export function SkillsPage() {
  const { identity } = useAiHubAuth()
  const canWrite = hasAdminPermission(identity, 'agentflow.resources.write')
  const { showSuccess, showError } = useAdminToast()

  const query = useSkills()
  const createMut = useCreateSkill()
  const updateMut = useUpdateSkill()
  const deleteMut = useDeleteSkill()

  const { filters, setFilter } = useUrlFilters({ q: '', status: 'all' })

  const [formOpen, setFormOpen] = useState(false)
  const [editingSkill, setEditingSkill] = useState<AgentFlowSkill | null>(null)
  const [formError, setFormError] = useState<string | null>(null)
  const [deletingSkill, setDeletingSkill] = useState<AgentFlowSkill | null>(null)

  const filtered = useMemo(() => {
    const list = query.data ?? []
    const q = filters.q.trim().toLowerCase()
    return list.filter((s) => {
      if (filters.status === 'enabled' && !s.enabled) return false
      if (filters.status === 'disabled' && s.enabled) return false
      if (!q) return true
      return s.name.toLowerCase().includes(q) || (s.description ?? '').toLowerCase().includes(q)
    })
  }, [query.data, filters])

  const handleOpenCreate = () => {
    setEditingSkill(null)
    setFormError(null)
    setFormOpen(true)
  }

  const handleOpenEdit = (skill: AgentFlowSkill) => {
    setEditingSkill(skill)
    setFormError(null)
    setFormOpen(true)
  }

  const handleSubmitForm = async (payload: SkillCreatePayload | SkillUpdatePayload, isEdit: boolean) => {
    setFormError(null)
    try {
      if (isEdit && editingSkill) {
        await updateMut.mutateAsync({ id: editingSkill.id, payload: payload as SkillUpdatePayload })
        showSuccess(`Đã cập nhật kỹ năng "${payload.name}".`)
      } else {
        await createMut.mutateAsync(payload as SkillCreatePayload)
        showSuccess(`Đã tạo kỹ năng "${payload.name}".`)
      }
      setFormOpen(false)
    } catch (err) {
      setFormError(extractApiErrorMessage(err, 'Không thể lưu kỹ năng.'))
    }
  }

  const handleToggleEnabled = async (skill: AgentFlowSkill) => {
    try {
      await updateMut.mutateAsync({
        id: skill.id,
        payload: toUpdatePayload(skill, { enabled: !skill.enabled }),
      })
      showSuccess(skill.enabled ? `Đã tắt "${skill.name}".` : `Đã bật "${skill.name}".`)
    } catch (err) {
      showError(extractApiErrorMessage(err, 'Không thể đổi trạng thái kỹ năng.'))
    }
  }

  const handleConfirmDelete = async () => {
    if (!deletingSkill) return
    try {
      await deleteMut.mutateAsync(deletingSkill.id)
      showSuccess(`Đã xóa kỹ năng "${deletingSkill.name}".`)
      setDeletingSkill(null)
    } catch (err) {
      showError(extractApiErrorMessage(err, 'Không thể xóa kỹ năng.'))
    }
  }

  const columns: DataTableColumn<AgentFlowSkill>[] = [
    {
      key: 'name',
      label: 'Tên',
      sortValue: (s) => s.name.toLowerCase(),
      render: (s) => (
        <Stack spacing={0.25}>
          <Typography variant="body2" fontWeight={600}>
            {s.name}
          </Typography>
          {s.description && (
            <Typography variant="caption" color="text.secondary" noWrap sx={{ maxWidth: 300 }}>
              {s.description}
            </Typography>
          )}
        </Stack>
      ),
    },
    {
      key: 'version',
      label: 'Phiên bản',
      render: (s) => (
        <Typography variant="body2" sx={{ fontFamily: 'monospace', fontSize: '0.8rem' }}>
          {s.version ?? '—'}
        </Typography>
      ),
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
          <Tooltip title={canWrite ? 'Sửa kỹ năng' : 'Bạn không có quyền sửa'}>
            <span>
              <IconButton
                size="small"
                aria-label={`Sửa kỹ năng ${s.name}`}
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
          <Tooltip title={canWrite ? 'Xóa kỹ năng' : 'Bạn không có quyền xóa'}>
            <span>
              <IconButton
                size="small"
                color="error"
                aria-label={`Xóa kỹ năng ${s.name}`}
                disabled={!canWrite}
                onClick={(e) => {
                  e.stopPropagation()
                  setDeletingSkill(s)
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
        title="Skills"
        description="Danh sách kỹ năng có thể gắn vào các agent."
        actions={
          <Button
            variant="contained"
            size="small"
            startIcon={<Add />}
            disabled={!canWrite}
            onClick={handleOpenCreate}
          >
            Thêm Kỹ Năng
          </Button>
        }
      />
      <DataTable
        ariaLabel="Bảng danh sách Skills"
        rows={filtered}
        columns={columns}
        getRowId={(s) => s.id}
        loading={query.isLoading}
        error={query.isError}
        errorMessage="Không thể tải danh sách skills."
        onRetry={() => query.refetch()}
        emptyMessage="Chưa có skill nào."
        emptyActionLabel={canWrite ? 'Thêm Kỹ Năng' : undefined}
        onEmptyAction={canWrite ? handleOpenCreate : undefined}
        searchValue={filters.q}
        onSearchChange={(val) => setFilter('q', val)}
        searchPlaceholder="Tìm theo tên hoặc mô tả…"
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
      <SkillFormDialog
        open={formOpen}
        skill={editingSkill}
        loading={createMut.isPending || updateMut.isPending}
        errorMessage={formError}
        onSubmit={handleSubmitForm}
        onClose={() => setFormOpen(false)}
      />
      <ConfirmDialog
        open={Boolean(deletingSkill)}
        title="Xóa Kỹ Năng?"
        description={deletingSkill ? `Thao tác này sẽ xóa vĩnh viễn kỹ năng "${deletingSkill.name}".` : ''}
        confirmLabel="Xóa"
        destructive
        requireConfirmText={deletingSkill?.name}
        loading={deleteMut.isPending}
        onConfirm={handleConfirmDelete}
        onClose={() => setDeletingSkill(null)}
      />
    </Stack>
  )
}
