import { useMemo, useState } from 'react'
import { Stack, Typography } from '@mui/material'
import { DataTable, PageHeader, StatusChip, type DataTableColumn } from '@/features/admin'
import { useSkills } from '../api'
import type { AgentFlowSkill } from '../types'

export function SkillsPage() {
  const query = useSkills()
  const [search, setSearch] = useState('')

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return (query.data ?? []).filter(
      (s) =>
        !q ||
        s.name.toLowerCase().includes(q) ||
        (s.description ?? '').toLowerCase().includes(q),
    )
  }, [query.data, search])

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
      render: (s) => <StatusChip status={s.enabled ? 'enabled' : 'disabled'} />,
    },
  ]

  return (
    <Stack spacing={2.5}>
      <PageHeader
        title="Skills"
        description="Danh sách kỹ năng có thể gắn vào các agent."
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
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Tìm theo tên hoặc mô tả…"
        defaultSortKey="name"
      />
    </Stack>
  )
}
