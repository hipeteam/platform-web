import { useMemo, useState, type FormEvent } from 'react'
import {
  Button,
  Chip,
  IconButton,
  Link,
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
  OpenInNewOutlined,
} from '@mui/icons-material'
import { useQueryClient } from '@tanstack/react-query'
import {
  ConfirmDialog,
  DataTable,
  EntityFormDialog,
  PageHeader,
  extractApiErrorMessage,
  useAdminToast,
  type DataTableColumn,
} from '@/features/admin'
import {
  createAiHubProvider,
  deleteAiHubProvider,
  seedAiHubPresetProviders,
  updateAiHubProvider,
  useAiHubProviders,
} from '../api'
import type { AiHubProvider } from '../types'

interface ProviderFormState {
  id: number | null
  key: string
  displayName: string
  baseUrl: string
  modelsText: string
  tier: string
  rateLimitNote: string
  signupUrl: string
  enabled: boolean
}

const EMPTY_FORM: ProviderFormState = {
  id: null,
  key: '',
  displayName: '',
  baseUrl: 'https://api.openai.com/v1',
  modelsText: '',
  tier: 'free',
  rateLimitNote: '',
  signupUrl: '',
  enabled: true,
}

const TIER_FILTERS = [
  { value: 'all', label: 'Tất cả' },
  { value: 'free', label: 'Free Tier' },
  { value: 'freemium', label: 'Freemium' },
  { value: 'paid', label: 'Paid' },
  { value: 'local', label: 'Local' },
]

function tierChipColor(tier: string): 'success' | 'info' | 'warning' | 'default' {
  switch (tier) {
    case 'free':
      return 'success'
    case 'freemium':
      return 'info'
    case 'local':
      return 'warning'
    default:
      return 'default'
  }
}

export function AiHubProvidersPage() {
  const queryClient = useQueryClient()
  const { showSuccess, showError } = useAdminToast()
  const query = useAiHubProviders()

  const [search, setSearch] = useState('')
  const [tierFilter, setTierFilter] = useState('all')
  const [formOpen, setFormOpen] = useState(false)
  const [form, setForm] = useState<ProviderFormState>(EMPTY_FORM)
  const [saving, setSaving] = useState(false)
  const [seeding, setSeeding] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<AiHubProvider | null>(null)
  const [deleting, setDeleting] = useState(false)

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return (query.data ?? []).filter((p) => {
      const tier = String(p.capabilities_json?.tier ?? 'paid').toLowerCase()
      if (tierFilter !== 'all' && tier !== tierFilter) return false
      if (!q) return true
      return (
        p.display_name.toLowerCase().includes(q) ||
        p.key.toLowerCase().includes(q) ||
        (p.capabilities_json?.models ?? []).some((m) => m.toLowerCase().includes(q))
      )
    })
  }, [query.data, search, tierFilter])

  const openCreate = () => {
    setForm(EMPTY_FORM)
    setFormError(null)
    setFormOpen(true)
  }

  const openEdit = (p: AiHubProvider) => {
    const caps = p.capabilities_json ?? {}
    setForm({
      id: p.id,
      key: p.key,
      displayName: p.display_name,
      baseUrl: String(caps.base_url ?? ''),
      modelsText: Array.isArray(caps.models) ? caps.models.join(', ') : '',
      tier: String(caps.tier ?? 'paid'),
      rateLimitNote: String(caps.rate_limit_note ?? ''),
      signupUrl: String(caps.signup_url ?? ''),
      enabled: p.enabled,
    })
    setFormError(null)
    setFormOpen(true)
  }

  const handleSeedPresets = async () => {
    setSeeding(true)
    try {
      const res = await seedAiHubPresetProviders()
      await queryClient.invalidateQueries({ queryKey: ['ai-hub', 'providers'] })
      showSuccess(
        res.seeded_count > 0
          ? `Đã thêm ${res.seeded_count} provider từ kho FreeLLMApis.`
          : 'Tất cả provider mẫu đã có sẵn trong hệ thống.',
      )
    } catch (err) {
      showError(extractApiErrorMessage(err, 'Không thể nạp kho provider mẫu.'))
    } finally {
      setSeeding(false)
    }
  }

  const handleToggleEnabled = async (provider: AiHubProvider, enabled: boolean) => {
    try {
      await updateAiHubProvider(provider.id, { enabled })
      await queryClient.invalidateQueries({ queryKey: ['ai-hub', 'providers'] })
      showSuccess(`${enabled ? 'Đã bật' : 'Đã tắt'} ${provider.display_name}.`)
    } catch (err) {
      showError(extractApiErrorMessage(err, 'Không thể cập nhật trạng thái provider.'))
    }
  }

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const key = form.key.trim().toLowerCase()
    const displayName = form.displayName.trim()
    const baseUrl = form.baseUrl.trim()
    const models = form.modelsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)

    if (!displayName || !baseUrl || (form.id === null && !key)) {
      setFormError('Vui lòng nhập đầy đủ mã provider, tên hiển thị và Base URL.')
      return
    }

    setSaving(true)
    setFormError(null)
    const capabilities_json = {
      base_url: baseUrl,
      models,
      tier: form.tier,
      rate_limit_note: form.rateLimitNote.trim() || undefined,
      signup_url: form.signupUrl.trim() || undefined,
    }
    try {
      if (form.id === null) {
        await createAiHubProvider({
          key,
          display_name: displayName,
          enabled: form.enabled,
          capabilities_json,
        })
        showSuccess(`Đã thêm provider "${displayName}".`)
      } else {
        await updateAiHubProvider(form.id, {
          display_name: displayName,
          enabled: form.enabled,
          capabilities_json,
        })
        showSuccess(`Đã cập nhật provider "${displayName}".`)
      }
      await queryClient.invalidateQueries({ queryKey: ['ai-hub', 'providers'] })
      setFormOpen(false)
    } catch (err) {
      setFormError(extractApiErrorMessage(err, 'Không thể lưu cấu hình provider.'))
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      await deleteAiHubProvider(deleteTarget.id)
      await queryClient.invalidateQueries({ queryKey: ['ai-hub', 'providers'] })
      showSuccess(`Đã xóa provider "${deleteTarget.display_name}".`)
      setDeleteTarget(null)
    } catch (err) {
      showError(extractApiErrorMessage(err, 'Không thể xóa provider đang có tài khoản hoặc lịch sử gọi.'))
    } finally {
      setDeleting(false)
    }
  }

  const columns: DataTableColumn<AiHubProvider>[] = [
    {
      key: 'name',
      label: 'Nhà cung cấp',
      sortValue: (p) => p.display_name.toLowerCase(),
      render: (p) => (
        <Stack spacing={0.25}>
          <Typography variant="body2" fontWeight={700}>
            {p.display_name}
          </Typography>
          <Typography variant="caption" color="text.secondary" sx={{ fontFamily: 'monospace' }}>
            {p.key} · {String(p.capabilities_json?.base_url ?? 'default')}
          </Typography>
        </Stack>
      ),
    },
    {
      key: 'tier',
      label: 'Gói',
      sortValue: (p) => String(p.capabilities_json?.tier ?? 'paid'),
      render: (p) => {
        const tier = String(p.capabilities_json?.tier ?? 'paid').toLowerCase()
        return <Chip size="small" color={tierChipColor(tier)} label={tier.toUpperCase()} sx={{ fontWeight: 700 }} />
      },
    },
    {
      key: 'models',
      label: 'Models & Hạn mức',
      hideOnMobile: true,
      render: (p) => {
        const models = Array.isArray(p.capabilities_json?.models) ? p.capabilities_json.models : []
        const note = p.capabilities_json?.rate_limit_note
        return (
          <Stack spacing={0.5}>
            <Stack direction="row" spacing={0.5} flexWrap="wrap" useFlexGap>
              {models.slice(0, 3).map((m) => (
                <Chip key={m} size="small" variant="outlined" label={m} sx={{ fontFamily: 'monospace', fontSize: '0.7rem' }} />
              ))}
              {models.length > 3 && <Chip size="small" label={`+${models.length - 3}`} sx={{ fontSize: '0.7rem' }} />}
            </Stack>
            {note && (
              <Typography variant="caption" color="text.secondary">
                {String(note)}
              </Typography>
            )}
          </Stack>
        )
      },
    },
    {
      key: 'enabled',
      label: 'Bật',
      sortValue: (p) => (p.enabled ? 1 : 0),
      render: (p) => (
        <Switch
          size="small"
          checked={p.enabled}
          inputProps={{ 'aria-label': `Bật tắt ${p.display_name}` }}
          onChange={(e) => void handleToggleEnabled(p, e.target.checked)}
        />
      ),
    },
    {
      key: 'actions',
      label: 'Thao tác',
      align: 'right',
      render: (p) => (
        <Stack direction="row" spacing={0.5} justifyContent="flex-end" alignItems="center">
          {p.capabilities_json?.signup_url && (
            <Tooltip title="Mở trang lấy API Key">
              <IconButton
                size="small"
                component={Link}
                href={String(p.capabilities_json.signup_url)}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Lấy key ${p.display_name}`}
              >
                <OpenInNewOutlined fontSize="small" />
              </IconButton>
            </Tooltip>
          )}
          <Tooltip title="Sửa provider">
            <IconButton size="small" onClick={() => openEdit(p)} aria-label={`Sửa ${p.display_name}`}>
              <EditOutlined fontSize="small" />
            </IconButton>
          </Tooltip>
          <Tooltip title="Xóa provider">
            <IconButton size="small" color="error" onClick={() => setDeleteTarget(p)} aria-label={`Xóa ${p.display_name}`}>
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
        title="Providers & Free LLM Catalog"
        description="Kho nhà cung cấp OpenAI-compatible theo danh mục FreeLLMApis và cấu hình endpoint riêng."
        actions={
          <>
            <Button
              variant="outlined"
              size="small"
              startIcon={<AutoAwesomeOutlined fontSize="small" />}
              disabled={seeding}
              onClick={() => void handleSeedPresets()}
            >
              {seeding ? 'Đang nạp…' : 'Khôi phục kho Free API'}
            </Button>
            <Button variant="contained" size="small" startIcon={<AddOutlined fontSize="small" />} onClick={openCreate}>
              Thêm Provider
            </Button>
          </>
        }
      />

      <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
        {TIER_FILTERS.map((opt) => (
          <Chip
            key={opt.value}
            label={opt.label}
            color={tierFilter === opt.value ? 'primary' : 'default'}
            variant={tierFilter === opt.value ? 'filled' : 'outlined'}
            onClick={() => setTierFilter(opt.value)}
            sx={{ fontWeight: 600 }}
          />
        ))}
      </Stack>

      <DataTable
        ariaLabel="Nhà cung cấp AI Gateway"
        rows={filtered}
        columns={columns}
        getRowId={(p) => String(p.id)}
        loading={query.isLoading}
        error={query.isError}
        errorMessage="Không thể tải danh sách nhà cung cấp."
        onRetry={() => void query.refetch()}
        emptyMessage="Chưa có nhà cung cấp nào. Bấm 'Khôi phục kho Free API' để nạp nhanh."
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Tìm theo tên, mã hoặc model…"
        defaultSortKey="name"
      />

      <EntityFormDialog
        open={formOpen}
        title={form.id === null ? 'Thêm Provider mới' : `Cập nhật ${form.displayName}`}
        loading={saving}
        errorMessage={formError}
        onSubmit={handleSubmit}
        onClose={() => setFormOpen(false)}
      >
        <Stack spacing={2}>
          <TextField
            label="Mã Provider (key)"
            size="small"
            value={form.key}
            disabled={form.id !== null}
            onChange={(e) => setForm((prev) => ({ ...prev, key: e.target.value }))}
            placeholder="vd: gemini, groq, my-vllm"
            required
          />
          <TextField
            label="Tên hiển thị"
            size="small"
            value={form.displayName}
            onChange={(e) => setForm((prev) => ({ ...prev, displayName: e.target.value }))}
            placeholder="vd: Google AI Studio (Gemini)"
            required
          />
          <TextField
            label="OpenAI-Compatible Base URL"
            size="small"
            value={form.baseUrl}
            onChange={(e) => setForm((prev) => ({ ...prev, baseUrl: e.target.value }))}
            placeholder="https://api.groq.com/openai/v1"
            required
          />
          <TextField
            label="Danh sách Models (phân cách bởi dấu phẩy)"
            size="small"
            value={form.modelsText}
            onChange={(e) => setForm((prev) => ({ ...prev, modelsText: e.target.value }))}
            placeholder="gemini-2.5-flash, gemini-2.5-pro"
          />
          <TextField
            select
            label="Phân loại gói (Tier)"
            size="small"
            value={form.tier}
            onChange={(e) => setForm((prev) => ({ ...prev, tier: e.target.value }))}
          >
            <MenuItem value="free">Free Tier</MenuItem>
            <MenuItem value="freemium">Freemium</MenuItem>
            <MenuItem value="paid">Paid</MenuItem>
            <MenuItem value="local">Local (Ollama / vLLM)</MenuItem>
          </TextField>
          <TextField
            label="Ghi chú hạn mức (RPM / RPD)"
            size="small"
            value={form.rateLimitNote}
            onChange={(e) => setForm((prev) => ({ ...prev, rateLimitNote: e.target.value }))}
            placeholder="vd: 15 RPM · 1,500 RPD"
          />
          <TextField
            label="Link lấy API Key (tùy chọn)"
            size="small"
            value={form.signupUrl}
            onChange={(e) => setForm((prev) => ({ ...prev, signupUrl: e.target.value }))}
            placeholder="https://aistudio.google.com/apikey"
          />
        </Stack>
      </EntityFormDialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Xóa Provider?"
        description={`Bạn chắc chắn muốn xóa provider "${deleteTarget?.display_name ?? ''}"?`}
        confirmLabel="Xóa"
        destructive
        loading={deleting}
        onConfirm={handleDelete}
        onClose={() => setDeleteTarget(null)}
      />
    </Stack>
  )
}
