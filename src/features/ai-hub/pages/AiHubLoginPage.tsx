import { useState } from 'react'
import { Alert, Box, Button, Card, CardContent, Divider, IconButton, InputAdornment, Stack, TextField, Typography } from '@mui/material'
import { Visibility as VisibilityIcon, VisibilityOff as VisibilityOffIcon } from '@mui/icons-material'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { loginAiHubAdmin } from '../api'
import { useAiHubAuth } from '../auth-context'
import { useAiHubWorkspace } from '../workspace-context'
import { AiHubLoadingState } from '../components/AiHubState'
import { useLanguage } from '@/lib/language-context'
import { useAuth } from '@/lib/auth-context'
import { getAuthLoginErrorMessage } from '@/services/api'

/** Các prefix route hợp lệ để redirect sau khi đăng nhập, tránh open-redirect */
const SAFE_RETURN_PREFIXES = ['/admin/ai-hub', '/admin/agentflow']

function getSafeReturnPath(candidate: unknown): string {
  if (typeof candidate !== 'string') return '/admin/ai-hub/quota-resets'
  const trimmed = candidate.trim()
  if (SAFE_RETURN_PREFIXES.some((prefix) => trimmed.startsWith(prefix))) {
    return trimmed
  }
  return '/admin/ai-hub/quota-resets'
}

export function AiHubLoginPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const { establishSession, establishSessionFromGame, isAdmin, status } = useAiHubAuth()
  const { user, isAuthenticated } = useAuth()
  const { workspaceId, setWorkspaceId } = useAiHubWorkspace()
  const { t, lang } = useLanguage()
  const [username, setUsername] = useState('admin')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [usingGameSession, setUsingGameSession] = useState(false)

  const isAlreadyAdmin = isAdmin || (isAuthenticated && Boolean(user?.isAdmin))

  // Lấy returnTo từ state do ProtectedAiHubRoute truyền vào khi redirect
  const locationState = location.state as { returnTo?: unknown; reason?: string } | null
  const returnTo = getSafeReturnPath(locationState?.returnTo)

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setLoading(true)
    setError(null)
    try {
      const result = await loginAiHubAdmin(username, password)
      await establishSession(result.access_token, result.expires_in, result.player)
      setWorkspaceId(result.workspace_id ?? 1)
      navigate(returnTo, { replace: true })
    } catch (err) {
      setError(getAuthLoginErrorMessage(err, lang))
    } finally {
      setLoading(false)
    }
  }

  const handleGameSessionLogin = async () => {
    setUsingGameSession(true)
    setError(null)
    try {
      await establishSessionFromGame()
      if (workspaceId === null) {
        setWorkspaceId(1)
      }
      navigate(returnTo, { replace: true })
    } catch {
      setError(t('Tài khoản game không có quyền admin.', 'Game account does not have admin privileges.'))
    } finally {
      setUsingGameSession(false)
    }
  }

  if (status === 'loading' && !isAuthenticated) return <AiHubLoadingState />
  // Đã đăng nhập rồi → đi thẳng đến returnTo (hoặc dashboard mặc định)
  if (isAlreadyAdmin) return <Navigate to={returnTo} replace />

  // If user is authenticated in game but not yet in AI Hub, show SSO option
  const gameAdminAvailable = isAuthenticated && user && (user.role === 'admin' || user.role === 'owner')

  return (
    <Box sx={{ maxWidth: 440, mx: 'auto', mt: 8 }}>
      <Card>
        <CardContent>
          {gameAdminAvailable && (
            <>
              <Alert severity="info" sx={{ mb: 2 }}>
                {t('Đã đăng nhập bằng tài khoản game với quyền admin.', 'You are already signed in with an admin game account.')}
              </Alert>
              <Button
                variant="contained"
                color="primary"
                fullWidth
                disabled={usingGameSession}
                onClick={handleGameSessionLogin}
                sx={{ mb: 2 }}
              >
                {usingGameSession
                  ? t('Đang kết nối…', 'Connecting…')
                  : t('Dùng phiên đăng nhập game để vào AI Gateway', 'Use game session to access AI Gateway')}
              </Button>
              <Divider sx={{ my: 1 }} />
              <Typography color="text.secondary" variant="body2" align="center" sx={{ mb: 2 }}>
                {t('hoặc đăng nhập bằng mật khẩu admin', 'or sign in with admin password')}
              </Typography>
            </>
          )}
          <Stack component="form" spacing={2} onSubmit={submit}>
            <Typography variant="h4">{t('Đăng nhập quản trị', 'Admin login')}</Typography>
            <Typography color="text.secondary">
              {t('Đăng nhập bằng tài khoản quản trị.', 'Sign in with an administrator account.')}
            </Typography>
            {error && <Alert severity="error">{error}</Alert>}
            <TextField
              label={t('Tên đăng nhập', 'Username')}
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              required
              autoComplete="username"
            />
            <TextField
              label={t('Mật khẩu', 'Password')}
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
              autoComplete="current-password"
              InputProps={{ endAdornment: <InputAdornment position="end"><IconButton edge="end" aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'} onClick={() => setShowPassword((value) => !value)}>{showPassword ? <VisibilityOffIcon /> : <VisibilityIcon />}</IconButton></InputAdornment> }}
            />
            <Button type="submit" variant="contained" disabled={loading}>
              {loading ? t('Đang đăng nhập…', 'Signing in…') : t('Đăng nhập', 'Sign In')}
            </Button>
          </Stack>
        </CardContent>
      </Card>
    </Box>
  )
}
