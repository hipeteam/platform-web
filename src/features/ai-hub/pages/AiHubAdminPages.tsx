import { useMemo, useState } from 'react'
import {
  Box,
  Card,
  CardContent,
  Grid,
  LinearProgress,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from '@mui/material'
import {
  DataTable,
  PageHeader,
  QueryUnauthorizedState,
  StatusChip,
  useUrlFilters,
  type DataTableColumn,
} from '@/features/admin'
import {
  useAiHubActivity,
  useAiHubQuota,
  useAiHubUsage,
} from '../api'
import type {
  AiHubActivityEvent,
  AiHubUsageEvent,
} from '../types'
import { useAiHubWorkspace } from '../workspace-context'

export { AiHubProvidersPage } from './AiHubProvidersPage'
export { AiHubAccountsPage } from './AiHubAccountsPage'
export { AiHubRoutingPage } from './AiHubRoutingPage'

export function AiHubUsagePage() {
  const { workspaceId } = useAiHubWorkspace()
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

  if (workspaceId === null) {
    return <QueryUnauthorizedState message="Bạn cần đăng nhập để xem lưu lượng AI Gateway." />
  }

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
        title="Lưu lượng & Token"
        description="Thống kê token tiêu thụ và trạng thái quota của workspace qua AI Gateway."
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
        ariaLabel="Lưu lượng AI Gateway"
        rows={filtered}
        columns={columns}
        getRowId={(e) => String(e.id)}
        loading={usage.isLoading || quota.isLoading}
        error={usage.isError || quota.isError}
        errorMessage="Không thể tải dữ liệu sử dụng."
        onRetry={() => {
          void usage.refetch()
          void quota.refetch()
        }}
        emptyMessage="Chưa có lượt sử dụng nào."
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Tìm theo model, nguồn hoặc trạng thái…"
      />
    </Stack>
  )
}

export function AiHubActivityPage() {
  const { workspaceId } = useAiHubWorkspace()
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

  if (workspaceId === null) {
    return <QueryUnauthorizedState message="Bạn cần đăng nhập để xem nhật ký hoạt động AI Gateway." />
  }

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
        description="Lịch sử các yêu cầu đi qua AI Gateway và thao tác quản trị trong workspace hiện tại."
      />
      <DataTable
        ariaLabel="Nhật ký hoạt động AI Gateway"
        rows={filtered}
        columns={columns}
        getRowId={(e) => String(e.id)}
        loading={usage.isLoading}
        error={usage.isError}
        errorMessage="Không thể tải nhật ký hoạt động."
        onRetry={() => void usage.refetch()}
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
            ariaLabel="Nhật ký kiểm toán AI Gateway"
            rows={auditActivity.data ?? []}
            columns={auditColumns}
            getRowId={(e) => String(e.id)}
            loading={auditActivity.isLoading}
            error={auditActivity.isError}
            errorMessage="Không thể tải nhật ký kiểm toán."
            onRetry={() => void auditActivity.refetch()}
            emptyMessage="Chưa có sự kiện kiểm toán."
          />
        </Stack>
      )}
    </Stack>
  )
}
