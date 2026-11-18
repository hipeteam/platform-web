import { useMemo, useState } from 'react'
import {
  Alert,
  Box,
  Card,
  CardContent,
  Grid,
  LinearProgress,
  MenuItem,
  Stack,
  Switch,
  TextField,
  Typography,
} from '@mui/material'
import {
  DataTable,
  PageHeader,
  QueryUnauthorizedState,
  StatusChip,
  extractApiErrorMessage,
  useAdminToast,
  useUrlFilters,
  type DataTableColumn,
} from '@/features/admin'
import {
  useAiHubAccounts,
  useAiHubActivity,
  useAiHubProviders,
  useAiHubQuota,
  useAiHubRouting,
  useAiHubUsage,
  useSetAiHubRouting,
} from '../api'
import type {
  AiHubAccount,
  AiHubActivityEvent,
  AiHubProvider,
  AiHubRoutingMode,
  AiHubUsageEvent,
} from '../types'
import { useAiHubWorkspace } from '../workspace-context'

function useWorkspacePage() {
  const { workspaceId } = useAiHubWorkspace()
  return { workspaceId }
}

export function AiHubProvidersPage() {
  const query = useAiHubProviders()
  const [search, setSearch] = useState('')

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return (query.data ?? []).filter(
      (p) => !q || p.display_name.toLowerCase().includes(q) || p.key.toLowerCase().includes(q),
    )
  }, [query.data, search])

  const columns: DataTableColumn<AiHubProvider>[] = [
    {
      key: 'name',
      label: 'Tên hiển thị',
      sortValue: (p) => p.display_name.toLowerCase(),
      render: (p) => (
        <Typography variant="body2" fontWeight={600}>
          {p.display_name}
        </Typography>
      ),
    },
    {
      key: 'key',
      label: 'Mã',
      sortValue: (p) => p.key,
      render: (p) => (
        <Typography variant="body2" sx={{ fontFamily: 'monospace', fontSize: '0.8rem' }}>
          {p.key}
        </Typography>
      ),
    },
    {
      key: 'status',
      label: 'Trạng thái',
      sortValue: (p) => (p.enabled ? 1 : 0),
      render: (p) => <StatusChip status={p.enabled ? 'ACTIVE' : 'DISABLED'} />,
    },
  ]

  return (
    <Stack spacing={2.5}>
      <PageHeader
        title="Nhà cung cấp AI Hub"
        description="Danh sách các provider được cấu hình trong hệ thống AI Hub."
      />
      <DataTable
        ariaLabel="Nhà cung cấp AI Hub"
        rows={filtered}
        columns={columns}
        getRowId={(p) => String(p.id)}
        loading={query.isLoading}
        error={query.isError}
        errorMessage="Không thể tải danh sách nhà cung cấp."
        onRetry={() => query.refetch()}
        emptyMessage="Chưa cấu hình nhà cung cấp."
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Tìm theo tên hoặc mã provider…"
        defaultSortKey="name"
      />
    </Stack>
  )
}

export function AiHubAccountsPage() {
  const { workspaceId } = useWorkspacePage()
  const query = useAiHubAccounts(workspaceId)
  const providersQuery = useAiHubProviders()
  const [search, setSearch] = useState('')

  const providerNameById = useMemo(() => {
    const map = new Map<number, string>()
    for (const p of providersQuery.data ?? []) {
      map.set(p.id, p.display_name)
    }
    return map
  }, [providersQuery.data])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return (query.data ?? []).filter((a) => {
      if (!q) return true
      const prov = providerNameById.get(a.provider_id) ?? ''
      return a.name.toLowerCase().includes(q) || prov.toLowerCase().includes(q)
    })
  }, [query.data, search, providerNameById])

  if (workspaceId === null) return <QueryUnauthorizedState message="Bạn cần đăng nhập để xem tài khoản AI Hub." />

  const columns: DataTableColumn<AiHubAccount>[] = [
    {
      key: 'name',
      label: 'Tên tài khoản',
      sortValue: (a) => a.name.toLowerCase(),
      render: (a) => (
        <Typography variant="body2" fontWeight={600}>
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
      label: 'Trạng thái',
      sortValue: (a) => a.state,
      render: (a) => <StatusChip status={a.state} />,
    },
    {
      key: 'credential',
      label: 'Thông tin xác thực',
      hideOnMobile: true,
      render: (a) => (
        <Typography variant="body2" sx={{ fontFamily: 'monospace', fontSize: '0.8rem' }}>
          {a.credential_status}
        </Typography>
      ),
    },
  ]

  return (
    <Stack spacing={2.5}>
      <PageHeader
        title="Tài khoản kết nối"
        description="Các tài khoản nhà cung cấp được liên kết trong workspace hiện tại."
      />
      <DataTable
        ariaLabel="Tài khoản AI Hub"
        rows={filtered}
        columns={columns}
        getRowId={(a) => String(a.id)}
        loading={query.isLoading}
        error={query.isError}
        errorMessage="Không thể tải danh sách tài khoản."
        onRetry={() => query.refetch()}
        emptyMessage="Chưa cấu hình tài khoản nhà cung cấp."
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Tìm theo tên tài khoản hoặc provider…"
        defaultSortKey="name"
      />
    </Stack>
  )
}

export function AiHubUsagePage() {
  const { workspaceId } = useWorkspacePage()
  const usage = useAiHubUsage(workspaceId)
  const quota = useAiHubQuota(workspaceId)
  const [search, setSearch] = useState('')

  const events = useMemo(() => usage.data ?? [], [usage.data])
  const maxTokens = useMemo(() => {
    let max = 1
    for (const ev of events) {
      const total = (ev.input_tokens ?? 0) + (ev.output_tokens ?? 0)
      if (total > max) max = total
    }
    return max
  }, [events])

  const totalTokensAll = useMemo(
    () => events.reduce((acc, ev) => acc + (ev.input_tokens ?? 0) + (ev.output_tokens ?? 0), 0),
    [events],
  )

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return events.filter(
      (ev) =>
        !q ||
        ev.model.toLowerCase().includes(q) ||
        ev.source.toLowerCase().includes(q) ||
        ev.status.toLowerCase().includes(q),
    )
  }, [events, search])

  if (workspaceId === null) return <QueryUnauthorizedState message="Bạn cần đăng nhập để xem lượt sử dụng." />

  const columns: DataTableColumn<AiHubUsageEvent>[] = [
    {
      key: 'model',
      label: 'Model',
      sortValue: (e) => e.model.toLowerCase(),
      render: (e) => (
        <Typography variant="body2" fontWeight={600} sx={{ fontFamily: 'monospace', fontSize: '0.8rem' }}>
          {e.model}
        </Typography>
      ),
    },
    {
      key: 'source',
      label: 'Nguồn',
      sortValue: (e) => e.source,
      render: (e) => e.source,
    },
    {
      key: 'status',
      label: 'Trạng thái',
      sortValue: (e) => e.status,
      render: (e) => <StatusChip status={e.status} />,
    },
    {
      key: 'tokens',
      label: 'Token',
      numeric: true,
      sortValue: (e) => (e.input_tokens ?? 0) + (e.output_tokens ?? 0),
      render: (e) => {
        const total = (e.input_tokens ?? 0) + (e.output_tokens ?? 0)
        const pct = Math.min(100, Math.round((total / maxTokens) * 100))
        return (
          <Stack spacing={0.5} alignItems="flex-end" sx={{ minWidth: 120 }}>
            <Typography variant="body2" sx={{ fontVariantNumeric: 'tabular-nums' }}>
              {total.toLocaleString('vi-VN')}
            </Typography>
            <LinearProgress
              variant="determinate"
              value={pct}
              sx={{ width: '100%', height: 4, borderRadius: 2 }}
            />
          </Stack>
        )
      },
    },
  ]

  return (
    <Stack spacing={2.5}>
      <PageHeader
        title="Lượt sử dụng"
        description="Thống kê token tiêu thụ và trạng thái quota của workspace."
      />

      <Grid container spacing={2}>
        <Grid item xs={12} sm={6} md={4}>
          <Card variant="outlined" sx={{ borderRadius: 1.5 }}>
            <CardContent>
              <Typography variant="caption" color="text.secondary" fontWeight={700}>
                Trạng thái Quota
              </Typography>
              <Box sx={{ mt: 0.75 }}>
                <StatusChip status={quota.data?.status ?? 'UNKNOWN'} />
              </Box>
              <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1 }}>
                Nguồn: {quota.data?.source ?? 'Chưa rõ'}
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={4}>
          <Card variant="outlined" sx={{ borderRadius: 1.5 }}>
            <CardContent>
              <Typography variant="caption" color="text.secondary" fontWeight={700}>
                Tổng Token ghi nhận
              </Typography>
              <Typography variant="h5" fontWeight={700} sx={{ mt: 0.5, fontVariantNumeric: 'tabular-nums' }}>
                {totalTokensAll.toLocaleString('vi-VN')}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                {events.length} lượt gọi
              </Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      <DataTable
        ariaLabel="Lượt sử dụng AI Hub"
        rows={filtered}
        columns={columns}
        getRowId={(e) => String(e.id)}
        loading={usage.isLoading || quota.isLoading}
        error={usage.isError || quota.isError}
        errorMessage="Không thể tải dữ liệu sử dụng."
        onRetry={() => {
          usage.refetch()
          quota.refetch()
        }}
        emptyMessage="Chưa có lượt sử dụng nào."
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Tìm theo model, nguồn hoặc trạng thái…"
      />
    </Stack>
  )
}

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

const ROUTING_MODES: { value: AiHubRoutingMode; label: string }[] = [
  { value: 'POLICY_AWARE', label: 'Policy Aware' },
  { value: 'HEALTH_AWARE', label: 'Health Aware' },
  { value: 'ROUND_ROBIN', label: 'Round Robin' },
  { value: 'LEAST_USED', label: 'Least Used' },
  { value: 'STICKY', label: 'Sticky' },
  { value: 'MANUAL', label: 'Manual' },
]

export function AiHubRoutingPage() {
  const { workspaceId } = useWorkspacePage()
  const { showSuccess, showError } = useAdminToast()
  const providersQuery = useAiHubProviders()
  const accountsQuery = useAiHubAccounts(workspaceId)
  const routingQuery = useAiHubRouting(workspaceId)
  const setRoutingMut = useSetAiHubRouting()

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
        mode: policy?.mode ?? 'POLICY_AWARE',
        allowFallback: policy?.allow_fallback ?? true,
        totalAccounts: owned.length,
        availableAccounts: available,
      }
    })
  }, [providersQuery.data, accountsQuery.data, routingQuery.data])

  if (workspaceId === null) {
    return <QueryUnauthorizedState message="Bạn cần đăng nhập để xem và cấu hình định tuyến AI Hub." />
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
      label: 'Chính sách',
      render: (r) => <StatusChip status={r.enabled ? 'ACTIVE' : 'DISABLED'} />,
    },
    {
      key: 'mode',
      label: 'Chế độ định tuyến',
      render: (r) => (
        <TextField
          select
          size="small"
          value={r.mode}
          disabled={setRoutingMut.isPending}
          onChange={(e) => void handlePolicyChange(r.providerId, e.target.value as AiHubRoutingMode, r.allowFallback)}
          sx={{ minWidth: 145 }}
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
        title="Định tuyến"
        description="Phân bổ lưu lượng theo chính sách nhà cung cấp và tình trạng tài khoản."
      />
      <Alert severity="info">
        Định tuyến tuân theo chính sách từng nhà cung cấp. Tự động chuyển tài khoản dự phòng chỉ kích hoạt khi provider đang bật và có tài khoản ở trạng thái sẵn sàng.
      </Alert>
      <DataTable
        ariaLabel="Bảng định tuyến nhà cung cấp"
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
    </Stack>
  )
}

export function AiHubActivityPage() {
  const { workspaceId } = useWorkspacePage()
  const usage = useAiHubUsage(workspaceId)
  const auditActivity = useAiHubActivity(workspaceId)
  const { filters, setFilter } = useUrlFilters({ q: '', status: 'all' })

  const filtered = useMemo(() => {
    const q = filters.q.trim().toLowerCase()
    return (usage.data ?? []).filter((ev) => {
      if (filters.status !== 'all' && ev.status.toLowerCase() !== filters.status.toLowerCase()) {
        return false
      }
      if (!q) return true
      return (
        ev.model.toLowerCase().includes(q) ||
        ev.source.toLowerCase().includes(q) ||
        (ev.request_id ?? '').toLowerCase().includes(q)
      )
    })
  }, [usage.data, filters])

  if (workspaceId === null) return <QueryUnauthorizedState message="Bạn cần đăng nhập để xem nhật ký hoạt động." />

  const columns: DataTableColumn<AiHubUsageEvent>[] = [
    {
      key: 'request_id',
      label: 'Request ID',
      render: (e) => (
        <Typography variant="body2" sx={{ fontFamily: 'monospace', fontSize: '0.8rem' }}>
          {e.request_id ? e.request_id.slice(0, 12) : `#${e.id}`}
        </Typography>
      ),
    },
    {
      key: 'model',
      label: 'Model',
      sortValue: (e) => e.model.toLowerCase(),
      render: (e) => e.model,
    },
    {
      key: 'source',
      label: 'Nguồn',
      hideOnMobile: true,
      render: (e) => e.source,
    },
    {
      key: 'status',
      label: 'Trạng thái',
      sortValue: (e) => e.status,
      render: (e) => <StatusChip status={e.status} />,
    },
    {
      key: 'tokens',
      label: 'Token',
      numeric: true,
      sortValue: (e) => (e.input_tokens ?? 0) + (e.output_tokens ?? 0),
      render: (e) => ((e.input_tokens ?? 0) + (e.output_tokens ?? 0)).toLocaleString('vi-VN'),
    },
  ]

  const auditColumns: DataTableColumn<AiHubActivityEvent>[] = [
    {
      key: 'action',
      label: 'Hành động',
      sortValue: (e) => e.action,
      render: (e) => (
        <Typography variant="body2" fontWeight={600} sx={{ fontFamily: 'monospace', fontSize: '0.8rem' }}>
          {e.action}
        </Typography>
      ),
    },
    {
      key: 'resource',
      label: 'Tài nguyên',
      render: (e) => `${e.resource_type}${e.resource_id ? ` #${e.resource_id}` : ''}`,
    },
    {
      key: 'created_at',
      label: 'Thời gian',
      numeric: true,
      sortValue: (e) => new Date(e.created_at).getTime(),
      render: (e) => new Date(e.created_at).toLocaleString('vi-VN'),
    },
  ]

  return (
    <Stack spacing={2.5}>
      <PageHeader
        title="Nhật ký hoạt động"
        description="Lịch sử các yêu cầu đi qua AI Hub và thao tác quản trị trong workspace hiện tại."
      />
      <DataTable
        ariaLabel="Nhật ký hoạt động AI Hub"
        rows={filtered}
        columns={columns}
        getRowId={(e) => String(e.id)}
        loading={usage.isLoading}
        error={usage.isError}
        errorMessage="Không thể tải nhật ký hoạt động."
        onRetry={() => usage.refetch()}
        emptyMessage="Chưa có hoạt động nào được ghi nhận."
        searchValue={filters.q}
        onSearchChange={(val) => setFilter('q', val)}
        searchPlaceholder="Tìm theo Request ID, model hoặc nguồn…"
        toolbarExtra={
          <TextField
            select
            size="small"
            label="Trạng thái"
            value={filters.status}
            onChange={(e) => setFilter('status', e.target.value)}
            sx={{ minWidth: { xs: '100%', sm: 140 } }}
          >
            <MenuItem value="all">Tất cả</MenuItem>
            <MenuItem value="success">Thành công</MenuItem>
            <MenuItem value="error">Lỗi</MenuItem>
          </TextField>
        }
      />
      {(auditActivity.data?.length ?? 0) > 0 && (
        <Stack spacing={1.5}>
          <Typography variant="subtitle1" fontWeight={700}>
            Nhật ký kiểm toán quản trị
          </Typography>
          <DataTable
            ariaLabel="Nhật ký kiểm toán AI Hub"
            rows={auditActivity.data ?? []}
            columns={auditColumns}
            getRowId={(e) => String(e.id)}
            loading={auditActivity.isLoading}
            error={auditActivity.isError}
            errorMessage="Không thể tải nhật ký kiểm toán."
            onRetry={() => auditActivity.refetch()}
            emptyMessage="Chưa có sự kiện kiểm toán."
          />
        </Stack>
      )}
    </Stack>
  )
}
