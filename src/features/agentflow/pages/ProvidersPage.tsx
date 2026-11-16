import { useMemo, useState } from 'react'
import { Stack, Typography } from '@mui/material'
import { DataTable, PageHeader, StatusChip, type DataTableColumn } from '@/features/admin'
import { useProviders } from '../api'
import type { AgentFlowProvider } from '../types'

export function ProvidersPage() {
  const query = useProviders()
  const [search, setSearch] = useState('')

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return (query.data ?? []).filter(
      (p) => !q || p.name.toLowerCase().includes(q) || p.type.toLowerCase().includes(q),
    )
  }, [query.data, search])

  const columns: DataTableColumn<AgentFlowProvider>[] = [
    {
      key: 'name',
      label: 'Tên',
      sortValue: (p) => p.name.toLowerCase(),
      render: (p) => (
        <Typography variant="body2" fontWeight={600}>
          {p.name}
        </Typography>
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
      render: (p) => <StatusChip status={p.enabled ? 'enabled' : 'disabled'} />,
    },
  ]

  return (
    <Stack spacing={2.5}>
      <PageHeader
        title="Providers"
        description="Danh sách nhà cung cấp mô hình đang được cấu hình cho AgentFlow."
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
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Tìm theo tên hoặc loại…"
        defaultSortKey="name"
      />
    </Stack>
  )
}
