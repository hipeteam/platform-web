import { useState } from 'react';
import { Alert, Box, Button, Card, CardContent, Stack, TextField, Typography } from '@mui/material';
import { Navigate, useNavigate } from 'react-router-dom';
import { loginAiHubDevAdmin } from '../api';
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
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const result = await loginAiHubDevAdmin(username, password);
      await establishSession(result.access_token);
      setWorkspaceId(result.workspace_id);
      navigate('/admin/ai-hub', { replace: true });
    } catch {
      setError(t('Đăng nhập thất bại. Kiểm tra tài khoản hoặc cấu hình admin dev.', 'Login failed. Check your credentials or dev admin configuration.'));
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
            <Typography variant="h4">{t('Đăng nhập Quản trị', 'Admin Login')}</Typography>
            <Typography color="text.secondary">
              {t('Đăng nhập AI Hub admin trong môi trường development/test.', 'Sign in to AI Hub admin in development/test environment.')}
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
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
              autoComplete="current-password"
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
