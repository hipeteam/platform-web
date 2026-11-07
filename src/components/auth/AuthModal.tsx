import React, { useState } from 'react';
import {
  Dialog,
  DialogContent,
  Box,
  Typography,
  TextField,
  Button,
  Tabs,
  Tab,
  Alert,
  IconButton,
  InputAdornment,
  useTheme,
} from '@mui/material';
import {
  Close as CloseIcon,
  Visibility as VisibilityIcon,
  VisibilityOff as VisibilityOffIcon,
  LockOutlined as LockIcon,
  PersonOutline as PersonIcon,
  EmailOutlined as EmailIcon,
  BadgeOutlined as BadgeIcon,
} from '@mui/icons-material';
import { useAuth } from '@/lib/auth-context';
import { useLanguage } from '@/lib/language-context';
import { validateRegistration } from '@/lib/account-policy';

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
  defaultTab?: 'login' | 'register';
}

export const AuthModal: React.FC<AuthModalProps> = ({ open, onClose, defaultTab = 'login' }) => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const { lang } = useLanguage();
  const { login, register } = useAuth();

  const [tab, setTab] = useState<'login' | 'register'>(defaultTab);
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Login form state
  const [loginIdentifier, setLoginIdentifier] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // Register form state
  const [regUsername, setRegUsername] = useState('');
  const [regDisplayName, setRegDisplayName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');

  const handleTabChange = (_: React.SyntheticEvent, newValue: 'login' | 'register') => {
    setTab(newValue);
    setErrorMsg(null);
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!loginIdentifier || !loginPassword) {
      setErrorMsg(lang === 'vi' ? 'Vui lòng nhập tên đăng nhập/email và mật khẩu.' : 'Please enter your username/email and password.');
      return;
    }

    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await login(loginIdentifier, loginPassword);
      if (res.success) {
        onClose();
      } else {
        setErrorMsg(res.message);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);
    try {
      const checked = validateRegistration({
        username: regUsername,
        displayName: regDisplayName,
        email: regEmail,
        password: regPassword,
        confirmPassword: regConfirmPassword,
      });
      if (!checked.ok) {
        setErrorMsg(checked.message);
        return;
      }
      const res = await register(checked.value);
      if (res.success) {
        onClose();
      } else {
        setErrorMsg(res.message);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="xs"
      fullWidth
      PaperProps={{
        sx: {
          borderRadius: '24px',
          bgcolor: isDark ? 'rgba(15, 23, 42, 0.95)' : 'rgba(255, 255, 255, 0.98)',
          backdropFilter: 'blur(20px)',
          border: `1px solid ${isDark ? 'rgba(255, 255, 255, 0.12)' : 'rgba(226, 232, 240, 0.8)'}`,
          boxShadow: isDark
            ? '0 20px 50px rgba(0, 0, 0, 0.6)'
            : '0 20px 50px rgba(15, 23, 42, 0.15)',
          overflow: 'hidden',
          p: 0,
        },
      }}
    >
      <DialogContent sx={{ p: { xs: 2.5, sm: 3.5 } }}>
        {/* Header with Title and Close button */}
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Box
              sx={{
                width: 36,
                height: 36,
                borderRadius: '10px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                bgcolor: isDark ? 'rgba(56, 189, 248, 0.15)' : 'rgba(37, 99, 235, 0.1)',
                color: isDark ? '#38bdf8' : '#2563eb',
              }}
            >
              <LockIcon sx={{ fontSize: 20 }} />
            </Box>
            <Box>
              <Typography variant="h6" sx={{ fontWeight: 800, fontSize: '1.1rem', lineHeight: 1.2 }}>
                {tab === 'login'
                  ? (lang === 'vi' ? 'Đăng nhập' : 'Sign In')
                  : (lang === 'vi' ? 'Tạo tài khoản mới' : 'Create an Account')}
              </Typography>
              <Typography variant="caption" sx={{ color: isDark ? '#94a3b8' : '#64748b' }}>
                {lang === 'vi' ? 'Lưu trữ thông tin & đồng bộ cá nhân' : 'Save preferences & personalize your workspace'}
              </Typography>
            </Box>
          </Box>
          <IconButton size="small" onClick={onClose} sx={{ color: isDark ? '#94a3b8' : '#64748b' }}>
            <CloseIcon sx={{ fontSize: 20 }} />
          </IconButton>
        </Box>

        {/* Tabs: Login vs Register */}
        <Tabs
          value={tab}
          onChange={handleTabChange}
          variant="fullWidth"
          sx={{
            mb: 2.5,
            minHeight: 36,
            bgcolor: isDark ? 'rgba(30, 41, 59, 0.6)' : 'rgba(241, 245, 249, 0.8)',
            p: '3px',
            borderRadius: '12px',
            '& .MuiTabs-indicator': { display: 'none' },
          }}
        >
          <Tab
            value="login"
            label={lang === 'vi' ? 'Đăng nhập' : 'Sign In'}
            sx={{
              minHeight: 32,
              fontWeight: 800,
              fontSize: '0.8rem',
              borderRadius: '9px',
              textTransform: 'none',
              transition: 'all 0.2s ease',
              color: tab === 'login' ? (isDark ? '#fff' : '#1e293b') : (isDark ? '#94a3b8' : '#64748b'),
              bgcolor: tab === 'login' ? (isDark ? '#2563eb' : '#fff') : 'transparent',
              boxShadow: tab === 'login' ? '0 2px 8px rgba(0,0,0,0.1)' : 'none',
            }}
          />
          <Tab
            value="register"
            label={lang === 'vi' ? 'Đăng ký' : 'Sign Up'}
            sx={{
              minHeight: 32,
              fontWeight: 800,
              fontSize: '0.8rem',
              borderRadius: '9px',
              textTransform: 'none',
              transition: 'all 0.2s ease',
              color: tab === 'register' ? (isDark ? '#fff' : '#1e293b') : (isDark ? '#94a3b8' : '#64748b'),
              bgcolor: tab === 'register' ? (isDark ? '#2563eb' : '#fff') : 'transparent',
              boxShadow: tab === 'register' ? '0 2px 8px rgba(0,0,0,0.1)' : 'none',
            }}
          />
        </Tabs>

        {errorMsg && (
          <Alert severity="error" sx={{ mb: 2, borderRadius: '12px', fontSize: '0.82rem' }}>
            {errorMsg}
          </Alert>
        )}

        {/* Tab 1: Login Form */}
        {tab === 'login' ? (
          <Box component="form" onSubmit={handleLoginSubmit} sx={{ display: 'flex', flexDirection: 'column', gap: 1.8 }}>
            <TextField
              size="small"
              fullWidth
              label={lang === 'vi' ? 'Tên đăng nhập hoặc Email' : 'Username or Email'}
              placeholder="ten_dang_nhap"
              value={loginIdentifier}
              onChange={(e) => setLoginIdentifier(e.target.value)}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <PersonIcon sx={{ fontSize: 18, color: '#94a3b8' }} />
                  </InputAdornment>
                ),
              }}
            />

            <TextField
              size="small"
              fullWidth
              type={showPassword ? 'text' : 'password'}
              label={lang === 'vi' ? 'Mật khẩu' : 'Password'}
              placeholder="••••••"
              value={loginPassword}
              onChange={(e) => setLoginPassword(e.target.value)}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <LockIcon sx={{ fontSize: 18, color: '#94a3b8' }} />
                  </InputAdornment>
                ),
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton size="small" onClick={() => setShowPassword(!showPassword)} edge="end">
                      {showPassword ? <VisibilityOffIcon sx={{ fontSize: 18 }} /> : <VisibilityIcon sx={{ fontSize: 18 }} />}
                    </IconButton>
                  </InputAdornment>
                ),
              }}
            />

            <Button
              type="submit"
              variant="contained"
              disabled={loading}
              sx={{
                mt: 0.5,
                py: 1,
                borderRadius: '12px',
                fontWeight: 800,
                textTransform: 'none',
                background: 'linear-gradient(135deg, #2563eb, #3b82f6)',
                boxShadow: '0 4px 12px rgba(37, 99, 235, 0.3)',
              }}
            >
              {loading
                ? (lang === 'vi' ? 'Đang xử lý...' : 'Signing in...')
                : (lang === 'vi' ? 'Đăng nhập ngay' : 'Sign In')}
            </Button>
          </Box>
        ) : (
          /* Tab 2: Register Form */
          <Box component="form" onSubmit={handleRegisterSubmit} sx={{ display: 'flex', flexDirection: 'column', gap: 1.6 }}>
            <TextField
              size="small"
              fullWidth
              autoComplete="name"
              inputProps={{ maxLength: 48 }}
              label={lang === 'vi' ? 'Họ và tên hiển thị' : 'Full / Display Name'}
              placeholder="Nguyễn Văn A"
              value={regDisplayName}
              onChange={(e) => setRegDisplayName(e.target.value)}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <BadgeIcon sx={{ fontSize: 18, color: '#94a3b8' }} />
                  </InputAdornment>
                ),
              }}
            />

            <TextField
              size="small"
              fullWidth
              autoComplete="username"
              inputProps={{ maxLength: 32, autoCapitalize: 'none', spellCheck: false }}
              label={lang === 'vi' ? 'Tên đăng nhập' : 'Username'}
              placeholder="alex_dev"
              helperText={lang === 'vi' ? 'Chữ thường, số hoặc _. Không dùng tên demo.' : 'Lowercase, numbers, or _.'}
              value={regUsername}
              onChange={(e) => setRegUsername(e.target.value)}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <PersonIcon sx={{ fontSize: 18, color: '#94a3b8' }} />
                  </InputAdornment>
                ),
              }}
            />

            <TextField
              size="small"
              fullWidth
              type="email"
              autoComplete="email"
              inputProps={{ maxLength: 120, autoCapitalize: 'none', spellCheck: false }}
              label="Email"
              placeholder="alex@gmail.com"
              value={regEmail}
              onChange={(e) => setRegEmail(e.target.value)}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <EmailIcon sx={{ fontSize: 18, color: '#94a3b8' }} />
                  </InputAdornment>
                ),
              }}
            />

            <TextField
              size="small"
              fullWidth
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              inputProps={{ maxLength: 128 }}
              label={lang === 'vi' ? 'Mật khẩu' : 'Password'}
              placeholder="••••••••"
              helperText={lang === 'vi' ? 'Ít nhất 8 ký tự, có chữ và số.' : 'At least 8 characters, with a letter and a number.'}
              value={regPassword}
              onChange={(e) => setRegPassword(e.target.value)}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <LockIcon sx={{ fontSize: 18, color: '#94a3b8' }} />
                  </InputAdornment>
                ),
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton
                      size="small"
                      onClick={() => setShowPassword(!showPassword)}
                      edge="end"
                      aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                    >
                      {showPassword ? <VisibilityOffIcon sx={{ fontSize: 18 }} /> : <VisibilityIcon sx={{ fontSize: 18 }} />}
                    </IconButton>
                  </InputAdornment>
                ),
              }}
            />

            <TextField
              size="small"
              fullWidth
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              inputProps={{ maxLength: 128 }}
              label={lang === 'vi' ? 'Nhập lại mật khẩu' : 'Confirm password'}
              value={regConfirmPassword}
              onChange={(e) => setRegConfirmPassword(e.target.value)}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <LockIcon sx={{ fontSize: 18, color: '#94a3b8' }} />
                  </InputAdornment>
                ),
              }}
            />

            <Button
              type="submit"
              variant="contained"
              disabled={loading}
              sx={{
                mt: 0.5,
                py: 1,
                borderRadius: '12px',
                fontWeight: 800,
                textTransform: 'none',
                background: 'linear-gradient(135deg, #10b981, #059669)',
                boxShadow: '0 4px 12px rgba(16, 185, 129, 0.3)',
              }}
            >
              {loading
                ? (lang === 'vi' ? 'Đang tạo tài khoản...' : 'Creating...')
                : (lang === 'vi' ? 'Đăng ký tài khoản' : 'Create Account')}
            </Button>
          </Box>
        )}
      </DialogContent>
    </Dialog>
  );
};
