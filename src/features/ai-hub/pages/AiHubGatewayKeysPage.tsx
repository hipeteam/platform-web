import { useState } from 'react'
import {
  Alert,
  Button,
  Card,
  CardContent,
  Checkbox,
  FormControlLabel,
  FormGroup,
  Stack,
  TextField,
  Typography,
} from '@mui/material'
import { ContentCopyOutlined } from '@mui/icons-material'
import {
  PageHeader,
  QueryUnauthorizedState,
  extractApiErrorMessage,
  useAdminToast,
} from '@/features/admin'
import { createAiHubGatewayKey } from '../api'
import { useAiHubWorkspace } from '../workspace-context'

const AVAILABLE_SCOPES = [
  { id: 'gateway:invoke', label: 'gateway:invoke (Gọi model qua gateway)' },
  { id: 'gateway:read', label: 'gateway:read (Đọc thông tin quota & usage)' },
]

export function AiHubGatewayKeysPage() {
  const { workspaceId } = useAiHubWorkspace()
  const { showSuccess, showError } = useAdminToast()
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

  return (
    <Stack spacing={2.5} maxWidth={640}>
      <PageHeader
        title="Gateway Keys"
        description="Tạo API key để ứng dụng ngoài gọi qua AI Hub Gateway. Key chỉ hiển thị một lần."
      />

      {error && <Alert severity="error">{error}</Alert>}

      {createdKey && (
        <Alert
          severity="warning"
          action={
            <Button size="small" color="inherit" startIcon={<ContentCopyOutlined />} onClick={handleCopy}>
              Sao chép
            </Button>
          }
        >
          Sao chép key ngay — key sẽ không hiển thị lại: <code>{createdKey}</code>
        </Alert>
      )}

      <Card variant="outlined" sx={{ borderRadius: 1.5 }}>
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
              onClick={submit}
              disabled={saving || !name.trim() || scopes.length === 0}
              sx={{ alignSelf: 'flex-start' }}
            >
              {saving ? 'Đang tạo…' : 'Tạo key'}
            </Button>
          </Stack>
        </CardContent>
      </Card>
    </Stack>
  )
}
