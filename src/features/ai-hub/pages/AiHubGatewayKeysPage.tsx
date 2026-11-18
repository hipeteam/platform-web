import { useState } from 'react'
import {
  Alert,
  Button,
  Card,
  CardContent,
  Checkbox,
  Chip,
  FormControlLabel,
  FormGroup,
  Stack,
  TextField,
  Typography,
} from '@mui/material'
import { ContentCopyOutlined, DeleteOutline } from '@mui/icons-material'
import {
  DataTable,
  PageHeader,
  QueryUnauthorizedState,
  StatusChip,
  extractApiErrorMessage,
  useAdminToast,
  type DataTableColumn,
} from '@/features/admin'
import {
  createAiHubGatewayKey,
  useAiHubGatewayKeys,
  useRevokeAiHubGatewayKey,
} from '../api'
import type { AiHubGatewayKeySummary } from '../types'
import { useAiHubWorkspace } from '../workspace-context'

const AVAILABLE_SCOPES = [
  { id: 'gateway:invoke', label: 'gateway:invoke (Gọi model qua gateway)' },
  { id: 'gateway:read', label: 'gateway:read (Đọc thông tin quota & usage)' },
]

export function AiHubGatewayKeysPage() {
  const { workspaceId } = useAiHubWorkspace()
  const { showSuccess, showError } = useAdminToast()
  const keysQuery = useAiHubGatewayKeys(workspaceId)
  const revokeMut = useRevokeAiHubGatewayKey(workspaceId)

  const [name, setName] = useState('')
  const [scopes, setScopes] = useState<string[]>(['gateway:invoke'])
  const [createdKey, setCreatedKey] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  if (workspaceId === null) {
    return <QueryUnauthorizedState message="Bạn cần đăng nhập để quản lý Gateway Keys." />
  }

  const toggleScope = (scopeId: string) => {
    setScopes((prev) =>
      prev.includes(scopeId) ? prev.filter((s) => s !== scopeId) : [...prev, scopeId],
    )
  }

  const submit = async () => {
    if (!name.trim() || scopes.length === 0) return
    setSaving(true)
    setError(null)
    try {
      const result = await createAiHubGatewayKey(workspaceId, name.trim(), scopes)
      setCreatedKey(result.key)
      setName('')
      await keysQuery.refetch()
      showSuccess('Đã tạo Gateway key mới.')
    } catch (err) {
      const msg = extractApiErrorMessage(err, 'Không thể tạo API key.')
      setError(msg)
      showError(msg)
    } finally {
      setSaving(false)
    }
  }

  const handleCopy = async () => {
    if (!createdKey) return
    try {
      await navigator.clipboard.writeText(createdKey)
      showSuccess('Đã sao chép API key vào clipboard.')
    } catch {
      showError('Không thể sao chép tự động; vui lòng chọn và sao chép thủ công.')
    }
  }

  const handleRevoke = async (item: AiHubGatewayKeySummary) => {
    try {
      await revokeMut.mutateAsync(item.id)
      showSuccess(`Đã thu hồi Gateway key "${item.name}".`)
    } catch (err) {
      showError(extractApiErrorMessage(err, 'Không thể thu hồi Gateway key.'))
    }
  }

  const columns: DataTableColumn<AiHubGatewayKeySummary>[] = [
    {
      key: 'name',
      label: 'Tên key',
      sortValue: (k) => k.name.toLowerCase(),
      render: (k) => (
        <Typography variant="body2" fontWeight={600}>
          {k.name}
        </Typography>
      ),
    },
    {
      key: 'scopes',
      label: 'Quyền hạn',
      render: (k) => (
        <Stack direction="row" spacing={0.5} flexWrap="wrap" useFlexGap>
          {(k.scopes ?? []).map((s) => (
            <Chip key={s} size="small" label={s} variant="outlined" />
          ))}
        </Stack>
      ),
    },
    {
      key: 'status',
      label: 'Trạng thái',
      render: (k) => <StatusChip status={k.is_active ? 'ACTIVE' : 'DISABLED'} />,
    },
    {
      key: 'actions',
      label: 'Thao tác',
      align: 'right',
      render: (k) =>
        k.is_active ? (
          <Button
            size="small"
            color="error"
            startIcon={<DeleteOutline fontSize="small" />}
            disabled={revokeMut.isPending}
            onClick={() => void handleRevoke(k)}
          >
            Thu hồi
          </Button>
        ) : (
          <Typography variant="caption" color="text.secondary">
            Đã thu hồi
          </Typography>
        ),
    },
  ]

  return (
    <Stack spacing={2.5} maxWidth={860}>
      <PageHeader
        title="Gateway Keys"
        description="Tạo và quản lý API key để ứng dụng ngoài gọi qua AI Hub Gateway. Key thô chỉ hiển thị một lần."
      />

      {error && <Alert severity="error">{error}</Alert>}

      {createdKey && (
        <Alert
          severity="warning"
          action={
            <Button size="small" color="inherit" startIcon={<ContentCopyOutlined />} onClick={() => void handleCopy()}>
              Sao chép
            </Button>
          }
        >
          Sao chép key ngay — key sẽ không hiển thị lại: <code>{createdKey}</code>
        </Alert>
      )}

      <Card variant="outlined" sx={{ borderRadius: 1.5, maxWidth: 640 }}>
        <CardContent>
          <Stack spacing={2}>
            <TextField
              label="Tên key"
              size="small"
              value={name}
              onChange={(event) => setName(event.target.value)}
              inputProps={{ maxLength: 255 }}
              placeholder="vd: ci-runner-key"
              disabled={saving}
              fullWidth
            />

            <Stack spacing={0.5}>
              <Typography variant="caption" color="text.secondary" fontWeight={700}>
                Phạm vi quyền (Scopes)
              </Typography>
              <FormGroup>
                {AVAILABLE_SCOPES.map((s) => (
                  <FormControlLabel
                    key={s.id}
                    control={
                      <Checkbox
                        size="small"
                        checked={scopes.includes(s.id)}
                        onChange={() => toggleScope(s.id)}
                        disabled={saving}
                      />
                    }
                    label={<Typography variant="body2">{s.label}</Typography>}
                  />
                ))}
              </FormGroup>
            </Stack>

            <Button
              variant="contained"
              onClick={() => void submit()}
              disabled={saving || !name.trim() || scopes.length === 0}
              sx={{ alignSelf: 'flex-start' }}
            >
              {saving ? 'Đang tạo…' : 'Tạo key'}
            </Button>
          </Stack>
        </CardContent>
      </Card>

      <DataTable
        ariaLabel="Danh sách Gateway Keys"
        rows={keysQuery.data ?? []}
        columns={columns}
        getRowId={(k) => String(k.id)}
        loading={keysQuery.isLoading}
        error={keysQuery.isError}
        errorMessage="Không thể tải danh sách Gateway keys."
        onRetry={() => void keysQuery.refetch()}
        emptyMessage="Chưa có Gateway key nào trong workspace."
      />
    </Stack>
  )
}
