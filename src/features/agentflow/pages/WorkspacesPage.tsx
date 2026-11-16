import { useMemo, useState } from 'react'
import { Stack, Typography } from '@mui/material'
import { DataTable, PageHeader, StatusChip, type DataTableColumn } from '@/features/admin'
import { useWorkspaces } from '../api'
import type { AgentFlowWorkspace } from '../types'

export function WorkspacesPage() {
  const query = useWorkspaces()
  const [search, setSearch] = useState('')

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return (query.data ?? []).filter(
      (ws) => !q || ws.name.toLowerCase().includes(q) || ws.path.toLowerCase().includes(q),
    )
  }, [query.data, search])

  const columns: DataTableColumn<AgentFlowWorkspace>[] = [
    {
      key: 'name',
      label: 'Tên',
      sortValue: (w) => w.name.toLowerCase(),
      render: (w) => (
        <Typography variant="body2" fontWeight={600}>
          {w.name}
        </Typography>
      ),
    },
    {
      key: 'path',
      label: 'Đường dẫn',
      render: (w) => (
        <Typography variant="body2" sx={{ fontFamily: 'monospace', fontSize: '0.8rem' }}>
          {w.path}
        </Typography>
      ),
    },
    {
      key: 'branch',
      label: 'Nhánh mặc định',
      hideOnMobile: true,
      render: (w) => w.default_branch ?? '—',
    },
    {
      key: 'active',
      label: 'Trạng thái',
      sortValue: (w) => (w.is_active ? 1 : 0),
      render: (w) => <StatusChip status={w.is_active ? 'active' : 'inactive'} />,
    },
  ]

  return (
    <Stack spacing={2.5}>
      <PageHeader
        title="Workspaces"
        description="Các thư mục làm việc được phép gán cho lượt chạy."
      />
      <DataTable
        ariaLabel="Bảng danh sách Workspaces"
        rows={filtered}
        columns={columns}
        getRowId={(w) => w.id}
        loading={query.isLoading}
        error={query.isError}
        errorMessage="Không thể tải danh sách workspaces."
        onRetry={() => query.refetch()}
        emptyMessage="Chưa có workspace nào."
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Tìm theo tên hoặc đường dẫn…"
        defaultSortKey="name"
      />
    </Stack>
  )
}
