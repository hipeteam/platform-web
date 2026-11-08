import { useState } from 'react'
import { Alert, Button, Stack, TextField, Typography } from '@mui/material'
import { createAiHubGatewayKey } from '../api'
import { useAiHubWorkspace } from '../workspace-context'
import { AiHubErrorState, AiHubUnauthorizedState } from '../components/AiHubState'

export function AiHubGatewayKeysPage() {
  const { workspaceId } = useAiHubWorkspace()
  const [name, setName] = useState('')
  const [createdKey, setCreatedKey] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  if (workspaceId === null) return <AiHubUnauthorizedState />
  const submit = async () => {
    setSaving(true)
    setError(null)
    try {
      const result = await createAiHubGatewayKey(workspaceId, name, ['gateway:invoke'])
      setCreatedKey(result.key)
      setName('')
    } catch {
      setError('Không thể tạo API key.')
    } finally {
      setSaving(false)
    }
  }
  return <Stack spacing={2} maxWidth={560}><Typography variant="h4">API key Gateway</Typography><Typography color="text.secondary">Key chỉ hiển thị một lần. Hãy lưu ở nơi bảo mật.</Typography>{error ? <AiHubErrorState message={error} /> : null}{createdKey ? <Alert severity="warning">Sao chép key ngay; key sẽ không hiển thị lại: <code>{createdKey}</code></Alert> : null}<TextField label="Tên key" value={name} onChange={(event) => setName(event.target.value)} inputProps={{ maxLength: 255 }} /><Button variant="contained" onClick={submit} disabled={saving || !name.trim()}>{saving ? 'Đang tạo…' : 'Tạo key'}</Button></Stack>
}
