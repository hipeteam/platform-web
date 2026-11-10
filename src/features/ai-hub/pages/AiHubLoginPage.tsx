import { useState } from 'react';
import { Alert, Box, Button, Card, CardContent, IconButton, InputAdornment, Stack, TextField, Typography } from '@mui/material';
import { Visibility as VisibilityIcon, VisibilityOff as VisibilityOffIcon } from '@mui/icons-material';
import { Navigate, useNavigate } from 'react-router-dom';
import { loginAiHubAdmin } from '../api';
import { useAiHubAuth } from '../auth-context';
import { useAiHubWorkspace } from '../workspace-context';
import { AiHubLoadingState } from '../components/AiHubState';
import { useLanguage } from '@/lib/language-context';

export function AiHubLoginPage() {
  const navigate = useNavigate();
  const { establishSession, isAdmin, status } = useAiHubAuth();
  const { setWorkspaceId } = useAiHubWorkspace();
  const { t } = useLanguage();
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const result = await loginAiHubAdmin(username, password);
      await establishSession(result.access_token, result.expires_in);
      setWorkspaceId(result.workspace_id);
      navigate('/admin/ai-hub', { replace: true });
    } catch {
      setError(t('Đăng nhập thất bại. Vui lòng kiểm tra tài khoản và mật khẩu.', 'Login failed. Check your username and password.'));
    } finally {
      setLoading(false);
    }
  };

  if (status === 'loading') return <AiHubLoadingState />;
  if (isAdmin) return <Navigate to="/admin/ai-hub" replace />;

  return (
    <Box sx={{ maxWidth: 440, mx: 'auto', mt: 8 }}>
      <Card>
        <CardContent>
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
  );
}
