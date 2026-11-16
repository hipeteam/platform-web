import { useMemo, useState } from 'react'
import { Stack, Typography } from '@mui/material'
import { DataTable, PageHeader, StatusChip, type DataTableColumn } from '@/features/admin'
import { useMCPServers } from '../api'
import type { AgentFlowMCPServer } from '../types'

export function MCPPage() {
  const query = useMCPServers()
  const [search, setSearch] = useState('')

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return (query.data ?? []).filter(
      (s) => !q || s.name.toLowerCase().includes(q) || s.transport.toLowerCase().includes(q),
    )
  }, [query.data, search])

  const columns: DataTableColumn<AgentFlowMCPServer>[] = [
    {
      key: 'name',
      label: 'Tên',
      sortValue: (s) => s.name.toLowerCase(),
      render: (s) => (
        <Typography variant="body2" fontWeight={600}>
          {s.name}
        </Typography>
      ),
    },
    {
      key: 'transport',
      label: 'Giao thức',
      sortValue: (s) => s.transport,
      render: (s) => s.transport.toUpperCase(),
    },
    {
      key: 'tools',
      label: 'Số công cụ',
      numeric: true,
      sortValue: (s) => s.allowed_tools.length,
      render: (s) => s.allowed_tools.length,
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
        title="MCP Servers"
        description="Các máy chủ Model Context Protocol và công cụ được cấp phép."
      />
      <DataTable
        ariaLabel="Bảng danh sách MCP Servers"
        rows={filtered}
        columns={columns}
        getRowId={(s) => s.id}
        loading={query.isLoading}
        error={query.isError}
        errorMessage="Không thể tải danh sách MCP servers."
        onRetry={() => query.refetch()}
        emptyMessage="Chưa có MCP server nào."
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Tìm theo tên hoặc giao thức…"
        defaultSortKey="name"
      />
    </Stack>
  )
}
