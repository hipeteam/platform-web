import { useMemo, useState } from 'react'
import { Button, IconButton, MenuItem, Stack, Switch, TextField, Tooltip, Typography } from '@mui/material'
import { Add, DeleteOutline, EditOutlined } from '@mui/icons-material'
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
  useAgents,
  useCreateAgent,
  useDeleteAgent,
  useProviders,
  useUpdateAgent,
  type AgentCreatePayload,
} from '../api'
import type { AgentFlowAgent } from '../types'
import { AgentFormDialog } from '../components/AgentFormDialog'

export function AgentsPage() {
  const { identity } = useAiHubAuth()
  const canWrite = hasAdminPermission(identity, 'agentflow.agents.write')
  const { showSuccess, showError } = useAdminToast()

  const agentsQuery = useAgents()
  const providersQuery = useProviders()
  const createMut = useCreateAgent()
  const updateMut = useUpdateAgent()
  const deleteMut = useDeleteAgent()

  const { filters, setFilter } = useUrlFilters({ q: '', status: 'all' })

  const [formOpen, setFormOpen] = useState(false)
  const [editingAgent, setEditingAgent] = useState<AgentFlowAgent | null>(null)
  const [formError, setFormError] = useState<string | null>(null)
  const [deletingAgent, setDeletingAgent] = useState<AgentFlowAgent | null>(null)

  const filteredAgents = useMemo(() => {
    const list = agentsQuery.data ?? []
    const q = filters.q.trim().toLowerCase()
    return list.filter((agent) => {
      if (filters.status === 'enabled' && !agent.enabled) return false
      if (filters.status === 'disabled' && agent.enabled) return false
      if (!q) return true
      return (
        agent.name.toLowerCase().includes(q) ||
        agent.role.toLowerCase().includes(q) ||
        (agent.model ?? '').toLowerCase().includes(q) ||
        agent.engine.toLowerCase().includes(q)
      )
    })
  }, [agentsQuery.data, filters])

  const handleOpenCreate = () => {
    setEditingAgent(null)
    setFormError(null)
    setFormOpen(true)
  }

  const handleOpenEdit = (agent: AgentFlowAgent) => {
    setEditingAgent(agent)
    setFormError(null)
    setFormOpen(true)
  }

  const handleSubmitForm = async (payload: AgentCreatePayload) => {
    setFormError(null)
    try {
      if (editingAgent) {
        await updateMut.mutateAsync({ id: editingAgent.id, payload })
        showSuccess(`Đã cập nhật agent "${payload.name}".`)
      } else {
        await createMut.mutateAsync(payload)
        showSuccess(`Đã tạo agent "${payload.name}".`)
      }
      setFormOpen(false)
    } catch (err) {
      setFormError(extractApiErrorMessage(err, 'Không thể lưu agent.'))
    }
  }

  const handleToggleEnabled = async (agent: AgentFlowAgent) => {
    try {
      await updateMut.mutateAsync({
        id: agent.id,
        payload: toUpdatePayload(agent, { enabled: !agent.enabled }),
      })
      showSuccess(agent.enabled ? `Đã tắt "${agent.name}".` : `Đã bật "${agent.name}".`)
    } catch (err) {
      showError(extractApiErrorMessage(err, 'Không thể đổi trạng thái agent.'))
    }
  }

  const handleConfirmDelete = async () => {
    if (!deletingAgent) return
    try {
      await deleteMut.mutateAsync(deletingAgent.id)
      showSuccess(`Đã xóa agent "${deletingAgent.name}".`)
      setDeletingAgent(null)
    } catch (err) {
      showError(extractApiErrorMessage(err, 'Không thể xóa agent.'))
    }
  }

  const columns: DataTableColumn<AgentFlowAgent>[] = [
    {
      key: 'name',
      label: 'Tên',
      sortValue: (a) => a.name.toLowerCase(),
      render: (a) => (
        <Stack spacing={0.25}>
          <Typography variant="body2" fontWeight={600}>
            {a.name}
          </Typography>
          {a.description && (
            <Typography variant="caption" color="text.secondary" noWrap sx={{ maxWidth: 260 }}>
              {a.description}
            </Typography>
          )}
        </Stack>
      ),
    },
    {
      key: 'role',
      label: 'Vai trò',
      sortValue: (a) => a.role,
      render: (a) => a.role,
    },
    {
      key: 'engine',
      label: 'Engine',
      sortValue: (a) => a.engine,
      render: (a) => a.engine,
    },
    {
      key: 'model',
      label: 'Model',
      hideOnMobile: true,
      render: (a) => (
        <Typography variant="body2" sx={{ fontFamily: 'monospace', fontSize: '0.8rem' }}>
          {a.model ?? '—'}
        </Typography>
      ),
    },
    {
      key: 'enabled',
      label: 'Trạng thái',
      sortValue: (a) => (a.enabled ? 1 : 0),
      render: (a) => (
        <Stack direction="row" spacing={1} alignItems="center">
          <StatusChip status={a.enabled ? 'enabled' : 'disabled'} />
          {canWrite && (
            <Switch
              size="small"
              checked={a.enabled}
              onChange={() => handleToggleEnabled(a)}
              inputProps={{ 'aria-label': `Bật hoặc tắt ${a.name}` }}
              disabled={updateMut.isPending}
            />
          )}
        </Stack>
      ),
    },
    {
      key: 'actions',
      label: 'Hành động',
      align: 'right',
      render: (a) => (
        <Stack direction="row" spacing={0.5} justifyContent="flex-end">
          <Tooltip title={canWrite ? 'Sửa agent' : 'Bạn không có quyền sửa'}>
            <span>
              <IconButton
                size="small"
                aria-label={`Sửa agent ${a.name}`}
                disabled={!canWrite}
                onClick={(e) => {
                  e.stopPropagation()
                  handleOpenEdit(a)
                }}
              >
                <EditOutlined fontSize="small" />
              </IconButton>
            </span>
          </Tooltip>
          <Tooltip title={canWrite ? 'Xóa agent' : 'Bạn không có quyền xóa'}>
            <span>
              <IconButton
                size="small"
                color="error"
                aria-label={`Xóa agent ${a.name}`}
                disabled={!canWrite}
                onClick={(e) => {
                  e.stopPropagation()
                  setDeletingAgent(a)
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
        title="Agents"
        description="Quản lý cấu hình agent, model và giới hạn thực thi."
        actions={
          <Button
            variant="contained"
            size="small"
            startIcon={<Add />}
            disabled={!canWrite}
            onClick={handleOpenCreate}
          >
            Thêm Agent
          </Button>
        }
      />

      <DataTable
        ariaLabel="Bảng danh sách Agents"
        rows={filteredAgents}
        columns={columns}
        getRowId={(a) => a.id}
        loading={agentsQuery.isLoading}
        error={agentsQuery.isError}
        errorMessage="Không thể tải danh sách agents."
        onRetry={() => agentsQuery.refetch()}
        emptyMessage="Chưa có agent nào phù hợp."
        emptyActionLabel={canWrite ? 'Thêm Agent' : undefined}
        onEmptyAction={canWrite ? handleOpenCreate : undefined}
        searchValue={filters.q}
        onSearchChange={(val) => setFilter('q', val)}
        searchPlaceholder="Tìm theo tên, vai trò, model…"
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

      <AgentFormDialog
        open={formOpen}
        agent={editingAgent}
        providers={providersQuery.data ?? []}
        loading={createMut.isPending || updateMut.isPending}
        errorMessage={formError}
        onSubmit={handleSubmitForm}
        onClose={() => setFormOpen(false)}
      />

      <ConfirmDialog
        open={Boolean(deletingAgent)}
        title="Xóa Agent?"
        description={
          deletingAgent
            ? `Thao tác này sẽ xóa vĩnh viễn agent "${deletingAgent.name}".`
            : ''
        }
        confirmLabel="Xóa"
        destructive
        requireConfirmText={deletingAgent?.name}
        loading={deleteMut.isPending}
        onConfirm={handleConfirmDelete}
        onClose={() => setDeletingAgent(null)}
      />
    </Stack>
  )
}
