import { useMemo, useState } from 'react'
import { Button, IconButton, MenuItem, Stack, TextField, Tooltip, Typography } from '@mui/material'
import { Add, AutoFixHighOutlined, ContentCopyOutlined, DeleteOutline, EditOutlined, PlayArrowOutlined } from '@mui/icons-material'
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
import {
  useAgents,
  useCreateAgent,
  useCreateAndStartRun,
  useCreateWorkflow,
  useDeleteWorkflow,
  useUpdateWorkflow,
  useWorkflows,
  type WorkflowCreatePayload,
} from '../api'
import { MINI_DEV_DEPARTMENT_AGENTS, buildMiniDevDepartmentWorkflow } from '../templates'
import type { AgentFlowWorkflow } from '../types'
import { WorkflowFormDialog } from '../components/WorkflowFormDialog'

export function WorkflowsPage() {
  const navigate = useNavigate()
  const { identity } = useAiHubAuth()
  const canWrite = hasAdminPermission(identity, 'agentflow.workflows.write')
  const canRun = hasAdminPermission(identity, 'agentflow.runs.write')
  const { showSuccess, showError } = useAdminToast()

  const workflowsQuery = useWorkflows()
  const agentsQuery = useAgents()
  const createAgentMut = useCreateAgent()
  const createMut = useCreateWorkflow()
  const updateMut = useUpdateWorkflow()
  const deleteMut = useDeleteWorkflow()
  const runMut = useCreateAndStartRun()

  const { filters, setFilter } = useUrlFilters({ q: '', mode: 'all' })

  const [formOpen, setFormOpen] = useState(false)
  const [formMode, setFormMode] = useState<'create' | 'edit' | 'duplicate'>('create')
  const [selectedWorkflow, setSelectedWorkflow] = useState<AgentFlowWorkflow | null>(null)
  const [formError, setFormError] = useState<string | null>(null)
  const [deletingWorkflow, setDeletingWorkflow] = useState<AgentFlowWorkflow | null>(null)
  const [seedConfirmOpen, setSeedConfirmOpen] = useState(false)
  const [seeding, setSeeding] = useState(false)

  const filteredWorkflows = useMemo(() => {
    const list = workflowsQuery.data ?? []
    const q = filters.q.trim().toLowerCase()
    return list.filter((w) => {
      if (filters.mode !== 'all' && w.mode !== filters.mode) return false
      if (!q) return true
      return w.name.toLowerCase().includes(q)
    })
  }, [workflowsQuery.data, filters])

  const openDialog = (mode: 'create' | 'edit' | 'duplicate', workflow: AgentFlowWorkflow | null) => {
    setFormMode(mode)
    setSelectedWorkflow(workflow)
    setFormError(null)
    setFormOpen(true)
  }

  const handleSubmitForm = async (payload: WorkflowCreatePayload) => {
    setFormError(null)
    try {
      if (formMode === 'edit' && selectedWorkflow) {
        await updateMut.mutateAsync({ id: selectedWorkflow.id, payload })
        showSuccess(`Đã cập nhật workflow "${payload.name}".`)
      } else {
        await createMut.mutateAsync(payload)
        showSuccess(`Đã tạo workflow "${payload.name}".`)
      }
      setFormOpen(false)
    } catch (err) {
      setFormError(extractApiErrorMessage(err, 'Không thể lưu workflow.'))
    }
  }

  const handleRunWorkflow = async (workflow: AgentFlowWorkflow) => {
    try {
      const run = await runMut.mutateAsync({ workflow_id: workflow.id })
      showSuccess(`Đã khởi chạy workflow "${workflow.name}".`)
      navigate(`/admin/agentflow/runs/${run.id}`)
    } catch (err) {
      showError(extractApiErrorMessage(err, 'Không thể khởi chạy workflow.'))
    }
  }

  const handleConfirmDelete = async () => {
    if (!deletingWorkflow) return
    try {
      await deleteMut.mutateAsync(deletingWorkflow.id)
      showSuccess(`Đã xóa workflow "${deletingWorkflow.name}".`)
      setDeletingWorkflow(null)
    } catch (err) {
      showError(extractApiErrorMessage(err, 'Không thể xóa workflow.'))
    }
  }

  const handleSeedDepartment = async () => {
    setSeeding(true)
    try {
      const existing = agentsQuery.data ?? []
      const agentIdByKey: Record<string, string> = {}

      for (const tpl of MINI_DEV_DEPARTMENT_AGENTS) {
        const match = existing.find(
          (a) => a.role.toLowerCase() === tpl.key || a.name.toLowerCase() === tpl.payload.name.toLowerCase(),
        )
        if (match) {
          agentIdByKey[tpl.key] = match.id
        } else {
          const created = await createAgentMut.mutateAsync(tpl.payload)
          agentIdByKey[tpl.key] = created.id
        }
      }

      const wfPayload = buildMiniDevDepartmentWorkflow(agentIdByKey)
      await createMut.mutateAsync(wfPayload)
      showSuccess('Đã khởi tạo phòng ban mẫu (4 agents + workflow chuẩn).')
      setSeedConfirmOpen(false)
    } catch (err) {
      showError(extractApiErrorMessage(err, 'Không thể khởi tạo phòng ban mẫu.'))
    } finally {
      setSeeding(false)
    }
  }

  const columns: DataTableColumn<AgentFlowWorkflow>[] = [
    {
      key: 'name',
      label: 'Tên',
      sortValue: (w) => w.name.toLowerCase(),
      render: (w) => {
        const desc = typeof w.definition?.description === 'string' ? w.definition.description : null
        return (
          <Stack spacing={0.25}>
            <Typography variant="body2" fontWeight={600}>
              {w.name}
            </Typography>
            {desc && (
              <Typography variant="caption" color="text.secondary" noWrap sx={{ maxWidth: 280 }}>
                {desc}
              </Typography>
            )}
          </Stack>
        )
      },
    },
    {
      key: 'mode',
      label: 'Chế độ',
      sortValue: (w) => w.mode,
      render: (w) => (
        <StatusChip
          status={w.mode === 'automated' ? 'active' : 'pending'}
          label={w.mode === 'manual' ? 'Thủ công' : 'Tự động'}
        />
      ),
    },
    {
      key: 'steps',
      label: 'Số bước',
      numeric: true,
      sortValue: (w) => (Array.isArray(w.definition?.steps) ? w.definition.steps.length : 0),
      render: (w) => (Array.isArray(w.definition?.steps) ? w.definition.steps.length : 0),
    },
    {
      key: 'actions',
      label: 'Hành động',
      align: 'right',
      render: (w) => (
        <Stack direction="row" spacing={0.5} justifyContent="flex-end">
          <Tooltip title={canRun ? 'Chạy ngay' : 'Không có quyền chạy'}>
            <span>
              <IconButton
                size="small"
                color="primary"
                aria-label={`Chạy workflow ${w.name}`}
                disabled={!canRun || runMut.isPending}
                onClick={() => handleRunWorkflow(w)}
              >
                <PlayArrowOutlined fontSize="small" />
              </IconButton>
            </span>
          </Tooltip>
          <Tooltip title={canWrite ? 'Nhân bản' : 'Không có quyền'}>
            <span>
              <IconButton
                size="small"
                aria-label={`Nhân bản workflow ${w.name}`}
                disabled={!canWrite}
                onClick={() => openDialog('duplicate', w)}
              >
                <ContentCopyOutlined fontSize="small" />
              </IconButton>
            </span>
          </Tooltip>
          <Tooltip title={canWrite ? 'Sửa' : 'Không có quyền'}>
            <span>
              <IconButton
                size="small"
                aria-label={`Sửa workflow ${w.name}`}
                disabled={!canWrite}
                onClick={() => openDialog('edit', w)}
              >
                <EditOutlined fontSize="small" />
              </IconButton>
            </span>
          </Tooltip>
          <Tooltip title={canWrite ? 'Xóa' : 'Không có quyền'}>
            <span>
              <IconButton
                size="small"
                color="error"
                aria-label={`Xóa workflow ${w.name}`}
                disabled={!canWrite}
                onClick={() => setDeletingWorkflow(w)}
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
        title="Workflows"
        description="Thiết kế luồng nhiều bước và khởi chạy theo nhu cầu."
        actions={
          <Stack direction="row" spacing={1} flexWrap="wrap">
            <Button
              variant="outlined"
              size="small"
              startIcon={<AutoFixHighOutlined />}
              disabled={!canWrite}
              onClick={() => setSeedConfirmOpen(true)}
            >
              Khởi tạo phòng ban mẫu
            </Button>
            <Button
              variant="contained"
              size="small"
              startIcon={<Add />}
              disabled={!canWrite}
              onClick={() => openDialog('create', null)}
            >
              Tạo Workflow
            </Button>
          </Stack>
        }
      />

      <DataTable
        ariaLabel="Bảng danh sách Workflows"
        rows={filteredWorkflows}
        columns={columns}
        getRowId={(w) => w.id}
        loading={workflowsQuery.isLoading}
        error={workflowsQuery.isError}
        errorMessage="Không thể tải danh sách workflows."
        onRetry={() => workflowsQuery.refetch()}
        emptyMessage="Chưa có workflow nào."
        emptyActionLabel={canWrite ? 'Tạo Workflow' : undefined}
        onEmptyAction={canWrite ? () => openDialog('create', null) : undefined}
        searchValue={filters.q}
        onSearchChange={(val) => setFilter('q', val)}
        searchPlaceholder="Tìm theo tên workflow…"
        defaultSortKey="name"
        toolbarExtra={
          <TextField
            select
            size="small"
            label="Chế độ"
            value={filters.mode}
            onChange={(e) => setFilter('mode', e.target.value)}
            sx={{ minWidth: 140 }}
          >
            <MenuItem value="all">Tất cả</MenuItem>
            <MenuItem value="manual">Thủ công</MenuItem>
            <MenuItem value="automated">Tự động</MenuItem>
          </TextField>
        }
      />

      <WorkflowFormDialog
        open={formOpen}
        workflow={selectedWorkflow}
        initialMode={formMode}
        agents={agentsQuery.data ?? []}
        loading={createMut.isPending || updateMut.isPending}
        errorMessage={formError}
        onSubmit={handleSubmitForm}
        onClose={() => setFormOpen(false)}
      />

      <ConfirmDialog
        open={Boolean(deletingWorkflow)}
        title="Xóa Workflow?"
        description={
          deletingWorkflow
            ? `Thao tác này sẽ xóa vĩnh viễn workflow "${deletingWorkflow.name}".`
            : ''
        }
        confirmLabel="Xóa"
        destructive
        requireConfirmText={deletingWorkflow?.name}
        loading={deleteMut.isPending}
        onConfirm={handleConfirmDelete}
        onClose={() => setDeletingWorkflow(null)}
      />

      <ConfirmDialog
        open={seedConfirmOpen}
        title="Khởi tạo phòng ban Dev mẫu?"
        description="Hệ thống sẽ tạo 4 agent (Planner, Coder, Tester, Reviewer) nếu chưa có và 1 workflow chuẩn Plan → Code → Test (tự lặp về Code nếu lỗi) → Review & Nghiệm thu."
        confirmLabel="Khởi tạo"
        loading={seeding}
        onConfirm={handleSeedDepartment}
        onClose={() => setSeedConfirmOpen(false)}
      />
    </Stack>
  )
}
