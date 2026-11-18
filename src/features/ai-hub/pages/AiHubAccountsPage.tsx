import { useMemo, useState, type FormEvent } from 'react'
import {
  Button,
  FormControlLabel,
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
  DeleteOutline,
  EditOutlined,
  HealthAndSafetyOutlined,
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
  checkAiHubAccountHealth,
  createAiHubAccount,
  deleteAiHubAccount,
  updateAiHubAccount,
  useAiHubAccounts,
  useAiHubProviders,
} from '../api'
import type { AiHubAccount } from '../types'
import { useAiHubWorkspace } from '../workspace-context'

interface AccountFormState {
  id: number | null
  providerId: number | ''
  name: string
  authMode: 'api_key' | 'env'
  secretInput: string
  enabled: boolean
}

const EMPTY_FORM: AccountFormState = {
  id: null,
  providerId: '',
  name: '',
  authMode: 'api_key',
  secretInput: '',
  enabled: true,
}

export function AiHubAccountsPage() {
  const { workspaceId } = useAiHubWorkspace()
  const queryClient = useQueryClient()
  const { showSuccess, showError } = useAdminToast()
  const query = useAiHubAccounts(workspaceId)
  const providersQuery = useAiHubProviders()

  const [search, setSearch] = useState('')
  const [formOpen, setFormOpen] = useState(false)
  const [form, setForm] = useState<AccountFormState>(EMPTY_FORM)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [probingId, setProbingId] = useState<number | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<AiHubAccount | null>(null)
  const [deleting, setDeleting] = useState(false)

  const providers = useMemo(() => providersQuery.data ?? [], [providersQuery.data])
  const providerNameById = useMemo(() => {
    const map = new Map<number, string>()
    for (const p of providers) map.set(p.id, p.display_name)
    return map
  }, [providers])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return (query.data ?? []).filter((a) => {
      if (!q) return true
      const prov = providerNameById.get(a.provider_id) ?? ''
      return a.name.toLowerCase().includes(q) || prov.toLowerCase().includes(q)
    })
  }, [query.data, search, providerNameById])

  if (workspaceId === null) {
    return <QueryUnauthorizedState message="Bạn cần đăng nhập để xem tài khoản AI Gateway." />
  }

  const openCreate = () => {
    setForm({
      ...EMPTY_FORM,
      providerId: providers[0]?.id ?? '',
    })
    setFormError(null)
    setFormOpen(true)
  }

  const openEdit = (account: AiHubAccount) => {
    setForm({
      id: account.id,
      providerId: account.provider_id,
      name: account.name,
      authMode: 'api_key',
      secretInput: '',
      enabled: account.enabled,
    })
    setFormError(null)
    setFormOpen(true)
  }

  const handleHealthProbe = async (account: AiHubAccount) => {
    setProbingId(account.id)
    try {
      const res = await checkAiHubAccountHealth(account.id)
      await queryClient.invalidateQueries({ queryKey: ['ai-hub', 'accounts', workspaceId] })
      if (res.healthy) {
        showSuccess(`${account.name}: Sẵn sàng (${res.latency_ms} ms).`)
      } else {
        showError(`${account.name} (${res.state}): ${res.detail ?? 'Kiểm tra thất bại'}`)
      }
    } catch (err) {
      showError(extractApiErrorMessage(err, 'Không thể kiểm tra sức khỏe API key.'))
    } finally {
      setProbingId(null)
    }
  }

  const handleToggleEnabled = async (account: AiHubAccount, enabled: boolean) => {
    try {
      await updateAiHubAccount(account.id, { enabled })
      await queryClient.invalidateQueries({ queryKey: ['ai-hub', 'accounts', workspaceId] })
      showSuccess(`${enabled ? 'Đã bật' : 'Đã tắt'} tài khoản "${account.name}".`)
    } catch (err) {
      showError(extractApiErrorMessage(err, 'Không thể cập nhật trạng thái tài khoản.'))
    }
  }

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const name = form.name.trim()
    const secret = form.secretInput.trim()

    if (!name || (form.id === null && (form.providerId === '' || !secret))) {
      setFormError('Vui lòng chọn provider, nhập tên tài khoản và API Key / env://.')
      return
    }

    setSaving(true)
    setFormError(null)
    try {
      if (form.id === null) {
        await createAiHubAccount({
          workspace_id: workspaceId,
          provider_id: Number(form.providerId),
          name,
          enabled: form.enabled,
          ...(form.authMode === 'env'
            ? { secret_ref: secret.startsWith('env://') ? secret : `env://${secret}` }
            : { api_key: secret }),
        })
        showSuccess(`Đã kết nối tài khoản "${name}".`)
      } else {
        await updateAiHubAccount(form.id, {
          name,
          enabled: form.enabled,
          ...(secret
            ? form.authMode === 'env'
              ? { secret_ref: secret.startsWith('env://') ? secret : `env://${secret}` }
              : { api_key: secret }
            : {}),
        })
        showSuccess(`Đã cập nhật tài khoản "${name}".`)
      }
      await queryClient.invalidateQueries({ queryKey: ['ai-hub', 'accounts', workspaceId] })
      setFormOpen(false)
    } catch (err) {
      setFormError(extractApiErrorMessage(err, 'Không thể lưu tài khoản kết nối.'))
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      await deleteAiHubAccount(deleteTarget.id)
      await queryClient.invalidateQueries({ queryKey: ['ai-hub', 'accounts', workspaceId] })
      showSuccess(`Đã xóa tài khoản "${deleteTarget.name}".`)
      setDeleteTarget(null)
    } catch (err) {
      showError(extractApiErrorMessage(err, 'Không thể xóa tài khoản.'))
    } finally {
      setDeleting(false)
    }
  }

  const columns: DataTableColumn<AiHubAccount>[] = [
    {
      key: 'name',
      label: 'Tên tài khoản',
      sortValue: (a) => a.name.toLowerCase(),
      render: (a) => (
        <Typography variant="body2" fontWeight={700}>
          {a.name}
        </Typography>
      ),
    },
    {
      key: 'provider',
      label: 'Nhà cung cấp',
      sortValue: (a) => providerNameById.get(a.provider_id) ?? String(a.provider_id),
      render: (a) => providerNameById.get(a.provider_id) ?? `#${a.provider_id}`,
    },
    {
      key: 'state',
      label: 'Sức khỏe',
      sortValue: (a) => a.state,
      render: (a) => <StatusChip status={a.state} />,
    },
    {
      key: 'enabled',
      label: 'Bật',
      render: (a) => (
        <Switch
          size="small"
          checked={a.enabled}
          inputProps={{ 'aria-label': `Bật tắt ${a.name}` }}
          onChange={(e) => void handleToggleEnabled(a, e.target.checked)}
        />
      ),
    },
    {
      key: 'credential',
      label: 'Xác thực',
      hideOnMobile: true,
      render: (a) => (
        <Typography variant="body2" sx={{ fontFamily: 'monospace', fontSize: '0.8rem' }}>
          {a.credential_status}
        </Typography>
      ),
    },
    {
      key: 'actions',
      label: 'Thao tác',
      align: 'right',
      render: (a) => (
        <Stack direction="row" spacing={0.5} justifyContent="flex-end" alignItems="center">
          <Button
            size="small"
            variant="outlined"
            startIcon={<HealthAndSafetyOutlined fontSize="small" />}
            disabled={probingId === a.id}
            onClick={() => void handleHealthProbe(a)}
          >
            {probingId === a.id ? 'Đang thử…' : 'Test Health'}
          </Button>
          <Tooltip title="Đổi key / Sửa">
            <IconButton size="small" onClick={() => openEdit(a)} aria-label={`Sửa ${a.name}`}>
              <EditOutlined fontSize="small" />
            </IconButton>
          </Tooltip>
          <Tooltip title="Xóa tài khoản">
            <IconButton size="small" color="error" onClick={() => setDeleteTarget(a)} aria-label={`Xóa ${a.name}`}>
              <DeleteOutline fontSize="small" />
            </IconButton>
          </Tooltip>
        </Stack>
      ),
    },
  ]

  return (
    <Stack spacing={2.5}>
      <PageHeader
        title="Tài khoản & API Keys"
        description="Gắn nhiều API Key cho mỗi Provider để tự động xoay vòng và fallback khi hết hạn mức (429)."
        actions={
          <Button variant="contained" size="small" startIcon={<AddOutlined fontSize="small" />} onClick={openCreate}>
            Thêm API Key
          </Button>
        }
      />

      <DataTable
        ariaLabel="Tài khoản AI Gateway"
        rows={filtered}
        columns={columns}
        getRowId={(a) => String(a.id)}
        loading={query.isLoading}
        error={query.isError}
        errorMessage="Không thể tải danh sách tài khoản."
        onRetry={() => void query.refetch()}
        emptyMessage="Chưa có API Key nào được gắn vào workspace. Bấm 'Thêm API Key' để bắt đầu."
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Tìm theo tên tài khoản hoặc provider…"
        defaultSortKey="name"
      />

      <EntityFormDialog
        open={formOpen}
        title={form.id === null ? 'Thêm API Key Provider' : `Cập nhật ${form.name}`}
        loading={saving}
        errorMessage={formError}
        onSubmit={handleSubmit}
        onClose={() => setFormOpen(false)}
      >
        <Stack spacing={2}>
          <TextField
            select
            label="Nhà cung cấp (Provider)"
            size="small"
            value={form.providerId}
            disabled={form.id !== null}
            onChange={(e) => setForm((prev) => ({ ...prev, providerId: Number(e.target.value) }))}
            required
          >
            {providers.map((p) => (
              <MenuItem key={p.id} value={p.id}>
                {p.display_name} ({p.key})
              </MenuItem>
            ))}
          </TextField>
          <TextField
            label="Tên tài khoản"
            size="small"
            value={form.name}
            onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
            placeholder="vd: gemini-free-1"
            required
          />
          <TextField
            select
            label="Phương thức lưu trữ khóa"
            size="small"
            value={form.authMode}
            onChange={(e) => setForm((prev) => ({ ...prev, authMode: e.target.value as 'api_key' | 'env' }))}
          >
            <MenuItem value="api_key">Nhập API Key (mã hóa lưu DB)</MenuItem>
            <MenuItem value="env">Tham chiếu biến môi trường (env://VAR)</MenuItem>
          </TextField>
          <TextField
            label={
              form.authMode === 'env'
                ? 'Tên biến môi trường'
                : form.id === null
                  ? 'API Key'
                  : 'API Key mới (để trống nếu giữ nguyên)'
            }
            size="small"
            type={form.authMode === 'api_key' ? 'password' : 'text'}
            value={form.secretInput}
            onChange={(e) => setForm((prev) => ({ ...prev, secretInput: e.target.value }))}
            placeholder={form.authMode === 'env' ? 'env://GEMINI_API_KEY' : 'AIza... / gsk_... / sk-...'}
            required={form.id === null}
          />
          <FormControlLabel
            control={
              <Switch
                checked={form.enabled}
                onChange={(e) => setForm((prev) => ({ ...prev, enabled: e.target.checked }))}
              />
            }
            label="Kích hoạt tài khoản này cho định tuyến"
          />
        </Stack>
      </EntityFormDialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Xóa tài khoản kết nối?"
        description={`Xóa "${deleteTarget?.name ?? ''}" sẽ ngừng dùng API key này trong AI Gateway.`}
        confirmLabel="Xóa"
        destructive
        loading={deleting}
        onConfirm={handleDelete}
        onClose={() => setDeleteTarget(null)}
      />
    </Stack>
  )
}
