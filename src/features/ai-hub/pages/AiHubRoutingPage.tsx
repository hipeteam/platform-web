import { useMemo, useState, type FormEvent } from 'react'
import {
  Alert,
  Button,
  Card,
  CardContent,
  Chip,
  IconButton,
  MenuItem,
  Stack,
  Switch,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material'
import {
  AddOutlined,
  AutoAwesomeOutlined,
  DeleteOutline,
  EditOutlined,
} from '@mui/icons-material'
import { useQueryClient } from '@tanstack/react-query'
import {
  ConfirmDialog,
  DataTable,
  EntityFormDialog,
  PageHeader,
  QueryUnauthorizedState,
  StatusChip,
  extractApiErrorMessage,
  useAdminToast,
  type DataTableColumn,
} from '@/features/admin'
import {
  createAiHubCombo,
  deleteAiHubCombo,
  updateAiHubCombo,
  useAiHubAccounts,
  useAiHubCombos,
  useAiHubProviders,
  useAiHubRouting,
  useSetAiHubRouting,
} from '../api'
import type { AiHubCombo, AiHubRoutingMode } from '../types'
import { useAiHubWorkspace } from '../workspace-context'

interface RoutingRow {
  id: string
  providerId: number
  providerName: string
  providerKey: string
  enabled: boolean
  mode: AiHubRoutingMode
  allowFallback: boolean
  totalAccounts: number
  availableAccounts: number
}

interface ComboFormState {
  id: number | null
  name: string
  description: string
  targetsText: string
  enabled: boolean
}

const EMPTY_COMBO_FORM: ComboFormState = {
  id: null,
  name: '',
  description: '',
  targetsText: '',
  enabled: true,
}

const FREE_WATERFALL_TARGETS = [
  'gemini:gemini-2.5-flash',
  'groq:llama-3.3-70b-versatile',
  'cerebras:llama-3.3-70b',
  'openrouter:deepseek/deepseek-chat-v3-0324:free',
]

const ROUTING_MODES: { value: AiHubRoutingMode; label: string }[] = [
  { value: 'POLICY_AWARE', label: 'Policy Aware (Ít dùng nhất)' },
  { value: 'HEALTH_AWARE', label: 'Health Aware (Xoay vòng khỏe)' },
  { value: 'ROUND_ROBIN', label: 'Round Robin' },
  { value: 'LEAST_USED', label: 'Least Used' },
  { value: 'STICKY', label: 'Sticky' },
  { value: 'MANUAL', label: 'Manual' },
]

export function AiHubRoutingPage() {
  const { workspaceId } = useAiHubWorkspace()
  const queryClient = useQueryClient()
  const { showSuccess, showError } = useAdminToast()

  const providersQuery = useAiHubProviders()
  const accountsQuery = useAiHubAccounts(workspaceId)
  const routingQuery = useAiHubRouting(workspaceId)
  const combosQuery = useAiHubCombos(workspaceId)
  const setRoutingMut = useSetAiHubRouting()

  const [comboDialogOpen, setComboDialogOpen] = useState(false)
  const [comboForm, setComboForm] = useState<ComboFormState>(EMPTY_COMBO_FORM)
  const [savingCombo, setSavingCombo] = useState(false)
  const [comboError, setComboError] = useState<string | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<AiHubCombo | null>(null)
  const [deletingCombo, setDeletingCombo] = useState(false)

  const rows = useMemo<RoutingRow[]>(() => {
    const accounts = accountsQuery.data ?? []
    const policyMap = new Map((routingQuery.data ?? []).map((p) => [p.provider_id, p]))
    return (providersQuery.data ?? []).map((p) => {
      const owned = accounts.filter((a) => a.provider_id === p.id)
      const available = owned.filter((a) => a.enabled && a.state.toUpperCase() === 'AVAILABLE').length
      const policy = policyMap.get(p.id)
      return {
        id: String(p.id),
        providerId: p.id,
        providerName: p.display_name,
        providerKey: p.key,
        enabled: p.enabled,
        mode: policy?.mode ?? 'HEALTH_AWARE',
        allowFallback: policy?.allow_fallback ?? true,
        totalAccounts: owned.length,
        availableAccounts: available,
      }
    })
  }, [providersQuery.data, accountsQuery.data, routingQuery.data])

  if (workspaceId === null) {
    return <QueryUnauthorizedState message="Bạn cần đăng nhập để cấu hình định tuyến AI Gateway." />
  }

  const handlePolicyChange = async (providerId: number, mode: AiHubRoutingMode, allowFallback: boolean) => {
    try {
      await setRoutingMut.mutateAsync({
        workspace_id: workspaceId,
        provider_id: providerId,
        mode,
        allow_fallback: allowFallback,
      })
      showSuccess('Đã cập nhật chính sách định tuyến.')
    } catch (err) {
      showError(extractApiErrorMessage(err, 'Không thể cập nhật chính sách định tuyến.'))
    }
  }

  const handleCreateFreeWaterfall = async () => {
    setSavingCombo(true)
    try {
      await createAiHubCombo({
        workspace_id: workspaceId,
        name: 'auto-free',
        description: 'Tự động cascade qua chuỗi Free Tier (Gemini -> Groq -> Cerebras -> OpenRouter).',
        targets: FREE_WATERFALL_TARGETS,
        enabled: true,
      })
      await queryClient.invalidateQueries({ queryKey: ['ai-hub', 'combos', workspaceId] })
      showSuccess('Đã tạo Combo mẫu "auto-free".')
    } catch (err) {
      showError(extractApiErrorMessage(err, 'Không thể tạo Combo mẫu "auto-free" (có thể tên đã tồn tại).'))
    } finally {
      setSavingCombo(false)
    }
  }

  const openCreateCombo = () => {
    setComboForm(EMPTY_COMBO_FORM)
    setComboError(null)
    setComboDialogOpen(true)
  }

  const openEditCombo = (combo: AiHubCombo) => {
    setComboForm({
      id: combo.id,
      name: combo.name,
      description: combo.description,
      targetsText: combo.targets.join('\n'),
      enabled: combo.enabled,
    })
    setComboError(null)
    setComboDialogOpen(true)
  }

  const handleSaveCombo = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const name = comboForm.name.trim()
    const targets = comboForm.targetsText
      .split(/[\n,]+/)
      .map((s) => s.trim())
      .filter(Boolean)

    if (!name || targets.length === 0) {
      setComboError('Vui lòng nhập tên Combo và ít nhất một target dạng provider:model.')
      return
    }

    setSavingCombo(true)
    setComboError(null)
    try {
      if (comboForm.id === null) {
        await createAiHubCombo({
          workspace_id: workspaceId,
          name,
          description: comboForm.description.trim(),
          targets,
          enabled: comboForm.enabled,
        })
        showSuccess(`Đã tạo Combo "${name}".`)
      } else {
        await updateAiHubCombo(comboForm.id, {
          name,
          description: comboForm.description.trim(),
          targets,
          enabled: comboForm.enabled,
        })
        showSuccess(`Đã cập nhật Combo "${name}".`)
      }
      await queryClient.invalidateQueries({ queryKey: ['ai-hub', 'combos', workspaceId] })
      setComboDialogOpen(false)
    } catch (err) {
      setComboError(extractApiErrorMessage(err, 'Không thể lưu Combo định tuyến.'))
    } finally {
      setSavingCombo(false)
    }
  }

  const handleToggleCombo = async (combo: AiHubCombo, enabled: boolean) => {
    try {
      await updateAiHubCombo(combo.id, { enabled })
      await queryClient.invalidateQueries({ queryKey: ['ai-hub', 'combos', workspaceId] })
      showSuccess(`${enabled ? 'Đã bật' : 'Đã tắt'} Combo "${combo.name}".`)
    } catch (err) {
      showError(extractApiErrorMessage(err, 'Không thể cập nhật Combo.'))
    }
  }

  const handleDeleteCombo = async () => {
    if (!deleteTarget) return
    setDeletingCombo(true)
    try {
      await deleteAiHubCombo(deleteTarget.id)
      await queryClient.invalidateQueries({ queryKey: ['ai-hub', 'combos', workspaceId] })
      showSuccess(`Đã xóa Combo "${deleteTarget.name}".`)
      setDeleteTarget(null)
    } catch (err) {
      showError(extractApiErrorMessage(err, 'Không thể xóa Combo.'))
    } finally {
      setDeletingCombo(false)
    }
  }

  const comboColumns: DataTableColumn<AiHubCombo>[] = [
    {
      key: 'name',
      label: 'Tên Model ảo (Combo)',
      sortValue: (c) => c.name,
      render: (c) => (
        <Stack spacing={0.25}>
          <Typography variant="body2" fontWeight={700} sx={{ fontFamily: 'monospace' }}>
            {c.name}
          </Typography>
          {c.description && (
            <Typography variant="caption" color="text.secondary">
              {c.description}
            </Typography>
          )}
        </Stack>
      ),
    },
    {
      key: 'targets',
      label: 'Chuỗi Fallback 3 tầng',
      render: (c) => (
        <Stack direction="row" spacing={0.5} flexWrap="wrap" useFlexGap>
          {c.targets.map((target, idx) => (
            <Chip
              key={`${target}-${idx}`}
              size="small"
              variant="outlined"
              label={`${idx + 1}. ${target}`}
              sx={{ fontFamily: 'monospace', fontSize: '0.72rem' }}
            />
          ))}
        </Stack>
      ),
    },
    {
      key: 'enabled',
      label: 'Bật',
      render: (c) => (
        <Switch
          size="small"
          checked={c.enabled}
          inputProps={{ 'aria-label': `Bật tắt combo ${c.name}` }}
          onChange={(e) => void handleToggleCombo(c, e.target.checked)}
        />
      ),
    },
    {
      key: 'actions',
      label: 'Thao tác',
      align: 'right',
      render: (c) => (
        <Stack direction="row" spacing={0.5} justifyContent="flex-end">
          <Tooltip title="Sửa Combo">
            <IconButton size="small" onClick={() => openEditCombo(c)} aria-label={`Sửa ${c.name}`}>
              <EditOutlined fontSize="small" />
            </IconButton>
          </Tooltip>
          <Tooltip title="Xóa Combo">
            <IconButton size="small" color="error" onClick={() => setDeleteTarget(c)} aria-label={`Xóa ${c.name}`}>
              <DeleteOutline fontSize="small" />
            </IconButton>
          </Tooltip>
        </Stack>
      ),
    },
  ]

  const columns: DataTableColumn<RoutingRow>[] = [
    {
      key: 'provider',
      label: 'Nhà cung cấp',
      sortValue: (r) => r.providerName.toLowerCase(),
      render: (r) => (
        <Stack spacing={0.25}>
          <Typography variant="body2" fontWeight={600}>
            {r.providerName}
          </Typography>
          <Typography variant="caption" color="text.secondary" sx={{ fontFamily: 'monospace' }}>
            {r.providerKey}
          </Typography>
        </Stack>
      ),
    },
    {
      key: 'status',
      label: 'Trạng thái',
      render: (r) => <StatusChip status={r.enabled ? 'ACTIVE' : 'DISABLED'} />,
    },
    {
      key: 'mode',
      label: 'Chiến lược xoay vòng key',
      render: (r) => (
        <TextField
          select
          size="small"
          value={r.mode}
          disabled={setRoutingMut.isPending}
          onChange={(e) => void handlePolicyChange(r.providerId, e.target.value as AiHubRoutingMode, r.allowFallback)}
          sx={{ minWidth: 185 }}
        >
          {ROUTING_MODES.map((opt) => (
            <MenuItem key={opt.value} value={opt.value}>
              {opt.label}
            </MenuItem>
          ))}
        </TextField>
      ),
    },
    {
      key: 'fallback',
      label: 'Tự động Fallback',
      render: (r) => (
        <Switch
          size="small"
          checked={r.allowFallback}
          disabled={setRoutingMut.isPending}
          inputProps={{ 'aria-label': `Fallback cho ${r.providerName}` }}
          onChange={(e) => void handlePolicyChange(r.providerId, r.mode, e.target.checked)}
        />
      ),
    },
    {
      key: 'accounts',
      label: 'Tài khoản sẵn sàng',
      numeric: true,
      sortValue: (r) => r.availableAccounts,
      render: (r) => `${r.availableAccounts} / ${r.totalAccounts}`,
    },
  ]

  return (
    <Stack spacing={2.5}>
      <PageHeader
        title="Định tuyến & Smart Combos"
        description="Thiết lập Combo Fallback đa nhà cung cấp (9Router/OmniRoute) và xoay vòng đa tài khoản chống 429."
        actions={
          <>
            <Button
              variant="outlined"
              size="small"
              startIcon={<AutoAwesomeOutlined fontSize="small" />}
              disabled={savingCombo}
              onClick={() => void handleCreateFreeWaterfall()}
            >
              Tạo mẫu Free Waterfall
            </Button>
            <Button variant="contained" size="small" startIcon={<AddOutlined fontSize="small" />} onClick={openCreateCombo}>
              Tạo Combo
            </Button>
          </>
        }
      />

      <Card variant="outlined" sx={{ borderRadius: 2 }}>
        <CardContent sx={{ pb: '16px !important' }}>
          <Typography variant="subtitle1" fontWeight={700} sx={{ mb: 0.5 }}>
            Smart 3-Tier Fallback Combos
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Gửi tên Combo (vd: <code>auto-free</code>) vào trường <code>model</code> khi gọi Gateway để tự động chuyển tầng từ Primary → Cheaper → Free Tier khi gặp lỗi 429/5xx.
          </Typography>
          <DataTable
            ariaLabel="Danh sách Smart Combos"
            rows={combosQuery.data ?? []}
            columns={comboColumns}
            getRowId={(c) => String(c.id)}
            loading={combosQuery.isLoading}
            error={combosQuery.isError}
            errorMessage="Không thể tải danh sách Combo."
            onRetry={() => void combosQuery.refetch()}
            emptyMessage="Chưa có Combo nào. Bấm 'Tạo mẫu Free Waterfall' hoặc 'Tạo Combo' để tạo chuỗi fallback."
          />
        </CardContent>
      </Card>

      <Alert severity="info">
        Ngoài Combo, bạn có thể gọi trực tiếp model theo tiền tố <code>provider/model</code> (vd: <code>gemini/gemini-2.5-flash</code>). Khi một tài khoản bị lỗi 429, tài khoản đó tự động nghỉ 60s và nhường lượt cho key kế tiếp.
      </Alert>

      <DataTable
        ariaLabel="Bảng chính sách xoay vòng theo provider"
        rows={rows}
        columns={columns}
        getRowId={(r) => r.id}
        loading={providersQuery.isLoading || accountsQuery.isLoading || routingQuery.isLoading}
        error={providersQuery.isError || accountsQuery.isError}
        errorMessage="Không thể tải thông tin định tuyến."
        onRetry={() => {
          void providersQuery.refetch()
          void accountsQuery.refetch()
          void routingQuery.refetch()
        }}
        emptyMessage="Chưa có dữ liệu định tuyến."
      />

      <EntityFormDialog
        open={comboDialogOpen}
        title={comboForm.id === null ? 'Tạo Smart Fallback Combo' : `Sửa Combo "${comboForm.name}"`}
        loading={savingCombo}
        errorMessage={comboError}
        onSubmit={handleSaveCombo}
        onClose={() => setComboDialogOpen(false)}
      >
        <Stack spacing={2}>
          <TextField
            label="Tên Combo (dùng làm model ID)"
            size="small"
            value={comboForm.name}
            onChange={(e) => setComboForm((prev) => ({ ...prev, name: e.target.value }))}
            placeholder="vd: auto-free, coding-smart"
            required
          />
          <TextField
            label="Mô tả ngắn"
            size="small"
            value={comboForm.description}
            onChange={(e) => setComboForm((prev) => ({ ...prev, description: e.target.value }))}
            placeholder="Primary -> Backup -> Free Fallback"
          />
          <TextField
            label="Chuỗi Target theo thứ tự ưu tiên (mỗi dòng 1 provider:model)"
            size="small"
            multiline
            minRows={4}
            value={comboForm.targetsText}
            onChange={(e) => setComboForm((prev) => ({ ...prev, targetsText: e.target.value }))}
            placeholder={'gemini:gemini-2.5-flash\ngroq:llama-3.3-70b-versatile\ncerebras:llama-3.3-70b'}
            required
          />
        </Stack>
      </EntityFormDialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Xóa Combo?"
        description={`Bạn chắc chắn muốn xóa Combo "${deleteTarget?.name ?? ''}"?`}
        confirmLabel="Xóa"
        destructive
        loading={deletingCombo}
        onConfirm={handleDeleteCombo}
        onClose={() => setDeleteTarget(null)}
      />
    </Stack>
  )
}
