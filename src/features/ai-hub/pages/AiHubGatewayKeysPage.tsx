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
      setError('Unable to create gateway key.')
    } finally {
      setSaving(false)
    }
  }
  return <Stack spacing={2} maxWidth={560}><Typography variant="h4">Gateway API keys</Typography><Typography color="text.secondary">Keys are shown only once. Store the value in your approved client secret store.</Typography>{error ? <AiHubErrorState message={error} /> : null}{createdKey ? <Alert severity="warning">Copy this key now; it will not be shown again: <code>{createdKey}</code></Alert> : null}<TextField label="Key name" value={name} onChange={(event) => setName(event.target.value)} inputProps={{ maxLength: 255 }} /><Button variant="contained" onClick={submit} disabled={saving || !name.trim()}>{saving ? 'Creating…' : 'Create key'}</Button></Stack>
}
