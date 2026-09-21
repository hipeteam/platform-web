import { useState } from 'react'
import { Alert, Box, Button, Card, CardContent, Stack, TextField, Typography } from '@mui/material'
import { Navigate, useNavigate } from 'react-router-dom'
import { loginAiHubDevAdmin } from '../api'
import { useAiHubAuth } from '../auth-context'
import { useAiHubWorkspace } from '../workspace-context'
import { AiHubLoadingState } from '../components/AiHubState'

export function AiHubLoginPage() {
  const navigate = useNavigate()
  const { establishSession, isAdmin, status } = useAiHubAuth()
  const { setWorkspaceId } = useAiHubWorkspace()
  const [username, setUsername] = useState('admin')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setLoading(true)
    setError(null)
    try {
      const result = await loginAiHubDevAdmin(username, password)
      await establishSession(result.access_token)
      setWorkspaceId(result.workspace_id)
      navigate('/admin/ai-hub', { replace: true })
    } catch {
      setError('Đăng nhập thất bại. Kiểm tra tài khoản hoặc cấu hình admin dev.')
    } finally {
      setLoading(false)
    }
  }

  if (status === 'loading') return <AiHubLoadingState />
  if (isAdmin) return <Navigate to="/admin/ai-hub" replace />

  return (
    <Box sx={{ maxWidth: 440, mx: 'auto', mt: 8 }}>
      <Card>
        <CardContent>
          <Stack component="form" spacing={2} onSubmit={submit}>
            <Typography variant="h4">Admin login</Typography>
            <Typography color="text.secondary">Đăng nhập AI Hub admin trong môi trường development/test.</Typography>
            {error && <Alert severity="error">{error}</Alert>}
            <TextField label="Username" value={username} onChange={(event) => setUsername(event.target.value)} required autoComplete="username" />
            <TextField label="Password" type="password" value={password} onChange={(event) => setPassword(event.target.value)} required autoComplete="current-password" />
            <Button type="submit" variant="contained" disabled={loading}>{loading ? 'Đang đăng nhập…' : 'Đăng nhập'}</Button>
          </Stack>
        </CardContent>
      </Card>
    </Box>
  )
}
