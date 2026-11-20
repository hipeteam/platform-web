/** @format */

import { useMemo, useRef, useState } from 'react'
import {
  Box,
  Button,
  Chip,
  LinearProgress,
  Stack,
  TextField,
  Typography,
  useTheme,
} from '@mui/material'
import { CloudUploadOutlined, DeleteOutlined } from '@mui/icons-material'
import { useQuery, useQueryClient } from '@tanstack/react-query'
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
  deleteAssets,
  getAssetsList,
  getAssetsStats,
  presignAssetsUpload,
} from './api'
import type { AssetsListResponse, AssetKind, R2Object } from './types'
import { assetKindFromKey, formatFileSize } from './types'

const KIND_FILTERS: { value: AssetKind; label: string }[] = [
  { value: 'all', label: 'Tất cả' },
  { value: 'model', label: 'Mô hình 3D' },
  { value: 'image', label: 'Hình ảnh' },
  { value: 'video', label: 'Video' },
  { value: 'audio', label: 'Âm thanh' },
  { value: 'other', label: 'Khác' },
]

const KIND_COLOR: Record<AssetKind, 'default' | 'primary' | 'secondary' | 'success' | 'warning' | 'error' | 'info'> = {
  all: 'default',
  model: 'primary',
  image: 'success',
  video: 'warning',
  audio: 'info',
  other: 'default',
}

export function AssetsAdminPage() {
  const theme = useTheme()
  const queryClient = useQueryClient()
  const { showSuccess } = useAdminToast()
  const isDark = theme.palette.mode === 'dark'

  const [search, setSearch] = useState('')
  const [prefix, setPrefix] = useState('')
  const [kindFilter, setKindFilter] = useState<AssetKind>('all')
  const [uploadOpen, setUploadOpen] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [uploadError, setUploadError] = useState<string | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null)
  const [deleting, setDeleting] = useState(false)

  const fileInput = useRef<HTMLInputElement>(null)

  const statsQuery = useQuery({
    queryKey: ['admin', 'assets', 'stats'],
    queryFn: getAssetsStats,
    refetchInterval: 30_000,
  })

  const listQuery = useQuery<AssetsListResponse, Error>({
    queryKey: ['admin', 'assets', 'list', prefix, search, kindFilter],
    queryFn: async () =>
      getAssetsList({
        prefix: prefix || undefined,
        search: search || undefined,
      }),
  })

  const objects = useMemo(() => {
    let items = listQuery.data?.objects ?? []
    if (kindFilter !== 'all') {
      items = items.filter((o) => assetKindFromKey(o.key) === kindFilter)
    }
    return items
  }, [listQuery.data, kindFilter])

  const stats = statsQuery.data

  const handlePickFile = () => {
    fileInput.current?.click()
  }

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setUploadError(null)
    setUploading(true)
    try {
      const res = await presignAssetsUpload({
        key: `assets/${file.name}`,
        content_type: file.type || undefined,
      })
      await putFileToR2(res.upload_url, file)
      await queryClient.invalidateQueries({ queryKey: ['admin', 'assets', 'list'] })
      await queryClient.invalidateQueries({ queryKey: ['admin', 'assets', 'stats'] })
      showSuccess(`Đã tải lên "${file.name}".`)
    } catch (err) {
      setUploadError(extractApiErrorMessage(err, 'Không thể tải file lên R2.'))
    } finally {
      setUploading(false)
      e.target.value = ''
    }
  }

  const putFileToR2 = async (uploadUrl: string, file: File): Promise<void> => {
    const res = await fetch(uploadUrl, {
      method: 'PUT',
      body: file,
      headers: { 'content-type': file.type || 'application/octet-stream' },
    })
    if (!res.ok) {
      const text = await res.text().catch(() => '')
      throw new Error(`HTTP ${res.status} ${text}`)
    }
  }

  const handleDelete = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      await deleteAssets({ keys: [deleteTarget] })
    } catch {
      // mutation onError handles UI
    } finally {
      setDeleting(false)
    }
  }

  const columns: DataTableColumn<R2Object>[] = [
    {
      key: 'key',
      label: 'Key / Đường dẫn',
      sortValue: (o) => o.key,
      render: (o) => (
        <Stack spacing={0.25}>
          <Typography variant="body2" fontWeight={700} sx={{ fontFamily: 'monospace', fontSize: '0.85rem' }}>
            {o.key}
          </Typography>
          <Chip size="small" color={KIND_COLOR[assetKindFromKey(o.key)]} label={assetKindFromKey(o.key)} />
        </Stack>
      ),
    },
    {
      key: 'size',
      label: 'Dung lượng',
      align: 'right',
      numeric: true,
      sortValue: (o) => o.size,
      render: (o) => <Typography variant="body2">{formatFileSize(o.size)}</Typography>,
    },
    {
      key: 'lastModified',
      label: 'Cập nhật lần cuối',
      sortValue: (o) => o.last_modified,
      render: (o) => <Typography variant="caption" color="text.secondary">{o.last_modified.slice(0, 16)}</Typography>,
      hideOnMobile: true,
    },
    {
      key: 'actions',
      label: 'Thao tác',
      align: 'right',
      render: (o) => (
        <Stack direction="row" spacing={0.5} justifyContent="flex-end" alignItems="center">
          <Button
            size="small"
            color="error"
            startIcon={<DeleteOutlined fontSize="small" />}
            onClick={() => setDeleteTarget(o.key)}
          >
            Xóa
          </Button>
        </Stack>
      ),
    },
  ]

  const percentUsed = stats?.percent_used ?? 0
  const overWarn = stats?.over_warn ?? false
  const quotaColor = overWarn ? 'error' : percentUsed >= 70 ? 'warning' : 'success'
  const quotaLabel = overWarn
    ? 'VƯỢT NGƯỠNG 8.5 GB'
    : percentUsed >= 70
    ? 'CẦN CHÚ Ý'
    : 'BÌNH THƯỜNG'

  return (
    <Stack spacing={3}>
      <PageHeader
        title="Quản lý Assets R2"
        description="Lưu trữ và phân phối các file nặng (mô hình 3D, hình ảnh, video) qua Cloudflare R2."
        actions={
          <Button
            variant="contained"
            startIcon={<CloudUploadOutlined fontSize="small" />}
            disabled={uploading || uploadOpen}
            onClick={() => setUploadOpen(true)}
          >
            {uploading ? 'Đang tải…' : 'Tải lên file'}
          </Button>
        }
      />

      {/* Storage quota card */}
      <Box
        sx={{
          border: 1,
          borderColor: 'divider',
          borderRadius: 2,
          p: 2,
          bgcolor: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.03)',
        }}
      >
        <Stack spacing={2}>
          <Stack direction="row" justifyContent="space-between" alignItems="center">
            <Typography variant="body2" fontWeight={700}>Dung lượng R2 đã dùng</Typography>
            <Typography
              variant="caption"
              color={quotaColor}
              fontWeight={700}
              sx={{ textTransform: 'uppercase', fontSize: '0.75rem', letterSpacing: '0.3px' }}
            >
              {quotaLabel}
            </Typography>
          </Stack>
          <LinearProgress
            variant="determinate"
            value={Math.min(100, stats?.percent_used ?? 0)}
            sx={{ height: 8, borderRadius: 4, color: quotaColor }}
          />
          <Stack direction="row" justifyContent="space-between">
            <Typography variant="caption" color="text.secondary">
              {formatFileSize(stats?.total_size_bytes ?? 0)} /
              {stats?.quota_total_gb?.toFixed(1) ?? '10'} GB
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {stats?.object_count?.toLocaleString() ?? 0} file
            </Typography>
          </Stack>
          {stats?.over_warn && (
            <Typography variant="caption" color="error">
              Vượt ngưỡng cảnh báo 8.5 GB. Hạn chế upload file mới.
            </Typography>
          )}
        </Stack>
      </Box>

      {/* Filters */}
      <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
        <TextField
          size="small"
          label="Tìm kiếm (tên/prefix)"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="vd: assets/models/…"
          sx={{ minWidth: 260 }}
        />
        <TextField
          size="small"
          label="Lọc theo prefix (key)"
          value={prefix}
          onChange={(e) => setPrefix(e.target.value)}
          placeholder="vd: assets/textures"
          sx={{ minWidth: 240 }}
        />
        {KIND_FILTERS.map((opt) => (
          <Button
            key={opt.value}
            size="small"
            variant={kindFilter === opt.value ? 'contained' : 'outlined'}
            onClick={() => setKindFilter(opt.value)}
          >
            {opt.label}
          </Button>
        ))}
      </Stack>

      <DataTable<R2Object>
        ariaLabel="Danh sách file R2"
        rows={objects}
        columns={columns}
        getRowId={(o) => o.key}
        loading={listQuery.isLoading || statsQuery.isLoading}
        error={listQuery.isError || statsQuery.isError}
        errorMessage="Không thể tải danh sách hoặc dung lượng R2."
        onRetry={() => {
          void listQuery.refetch()
          void statsQuery.refetch()
        }}
        emptyMessage="Chưa có file nào trên R2."
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Tìm theo tên file…"
        defaultSortKey="key"
      />

      <EntityFormDialog
        open={uploadOpen}
        title="Tải lên file lên R2"
        loading={uploading}
        errorMessage={uploadError}
        onClose={() => setUploadOpen(false)}
        onSubmit={() => {}}
      >
        <Stack spacing={2}>
          <Typography variant="body2">
            Chọn một file để tải lên. File sẽ được gửi trực tiếp đến Cloudflare R2 qua presigned URL.
          </Typography>
          <Stack direction="row" spacing={1}>
            <Button
              size="small"
              variant="outlined"
              disabled={uploading}
              onClick={handlePickFile}
            >
              Chọn file
            </Button>
            {fileInput.current?.files?.length && (
              <Typography variant="caption" color="text.secondary">
                {fileInput.current.files[0].name}
              </Typography>
            )}
          </Stack>
          <input
            ref={fileInput}
            type="file"
            style={{ display: 'none' }}
            onChange={handleFileSelect}
            aria-hidden
          />
          {uploadError && <Typography variant="caption" color="error">{uploadError}</Typography>}
        </Stack>
      </EntityFormDialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Xóa file khỏi R2?"
        description={`Bạn chắc chắn muốn xóa "${deleteTarget ?? ''}"? Hành động này không thể hoàn tác.`}
        confirmLabel="Xóa"
        destructive
        loading={deleting}
        onConfirm={handleDelete}
        onClose={() => setDeleteTarget(null)}
        requireConfirmText={deleteTarget ?? undefined}
      />
    </Stack>
  )
}
