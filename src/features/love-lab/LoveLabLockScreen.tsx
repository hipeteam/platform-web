import { useState } from 'react';
import {
  Box,
  Typography,
  TextField,
  Button,
  CircularProgress,
  Alert,
  Paper,
  keyframes,
  useTheme,
  Chip,
  Stack,
  IconButton,
  InputAdornment,
} from '@mui/material';
import {
  LockOutlined as LockIcon,
  Favorite as HeartIcon,
  KeyOutlined as KeyIcon,
  AdminPanelSettingsOutlined as AdminIcon,
  PersonOutline as PersonIcon,
  Visibility as VisibilityIcon,
  VisibilityOff as VisibilityOffIcon,
} from '@mui/icons-material';
import { unlockLoveLab } from '@/services/loveLabApi';
import { useLanguage } from '@/lib/language-context';

const floatHeart = keyframes`
  0% { transform: translateY(0px) scale(0.9); opacity: 0.6; }
  50% { transform: translateY(-12px) scale(1.05); opacity: 0.95; }
  100% { transform: translateY(0px) scale(0.9); opacity: 0.6; }
`;

interface LoveLabLockScreenProps {
  onUnlocked: () => void;
}

export function LoveLabLockScreen({ onUnlocked }: LoveLabLockScreenProps) {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const { t } = useLanguage();

  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!password.trim()) return;

    setLoading(true);
    setError(null);

    const res = await unlockLoveLab(password.trim(), username.trim());
    setLoading(false);

    if (res.success) {
      onUnlocked();
    } else {
      setError(res.message);
    }
  };

  return (
    <Box
      sx={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: '75vh',
        px: 2,
      }}
    >
      <Paper
        elevation={0}
        sx={{
          maxWidth: 440,
          width: '100%',
          p: { xs: 3.5, sm: 5 },
          borderRadius: 4,
          background: isDark ? 'rgba(17, 27, 46, 0.85)' : 'rgba(255, 255, 255, 0.92)',
          backdropFilter: 'blur(20px)',
          border: `1px solid ${isDark ? 'rgba(244, 114, 182, 0.25)' : 'rgba(244, 114, 182, 0.4)'}`,
          boxShadow: isDark
            ? '0 20px 40px -15px rgba(236, 72, 153, 0.25)'
            : '0 16px 36px -10px rgba(244, 63, 94, 0.15)',
          textAlign: 'center',
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        {/* Floating Heart & Admin Accent */}
        <Box
          sx={{
            display: 'inline-flex',
            p: 2,
            borderRadius: '50%',
            background: 'linear-gradient(135deg, rgba(244, 63, 94, 0.2), rgba(236, 72, 153, 0.3))',
            color: '#f43f5e',
            animation: `${floatHeart} 3.5s ease-in-out infinite`,
            mb: 2,
          }}
        >
          <HeartIcon sx={{ fontSize: 36 }} />
        </Box>

        <Stack direction="row" justifyContent="center" sx={{ mb: 1.5 }}>
          <Chip
            icon={<AdminIcon sx={{ fontSize: '15px !important' }} />}
            label={t('Yêu Cầu Quyền Quản Trị Viên (Admin)', 'Admin Privileges Required')}
            size="small"
            color="error"
            variant="outlined"
            sx={{ fontWeight: 700, fontSize: 11 }}
          />
        </Stack>

        <Typography
          variant="h5"
          sx={{
            fontWeight: 800,
            fontFamily: 'serif',
            background: 'linear-gradient(135deg, #f43f5e, #fb7185, #f472b6)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            letterSpacing: '0.02em',
            mb: 1,
          }}
        >
          {t('Xưởng Tình Yêu (Love Lab)', 'Love Lab Studio')}
        </Typography>

        <Typography variant="body2" sx={{ color: 'text.secondary', mb: 3, lineHeight: 1.6 }}>
          {t(
            'Khu vực sáng tạo trải nghiệm kỷ niệm ngọt ngào dành riêng cho Quản trị viên hệ thống. Vui lòng xác thực tài khoản Admin để tiếp tục.',
            'Dedicated romantic experience studio restricted to system Administrators. Please authenticate with Admin credentials to continue.'
          )}
        </Typography>

        {error && (
          <Alert severity="error" sx={{ mb: 3, borderRadius: 2, textAlign: 'left', fontSize: '0.85rem' }}>
            {error}
          </Alert>
        )}

        <Box component="form" onSubmit={handleSubmit}>
          <TextField
            fullWidth
            placeholder={t('Tên đăng nhập Admin...', 'Admin username...')}
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            disabled={loading}
            InputProps={{
              startAdornment: <PersonIcon sx={{ color: '#f472b6', mr: 1, fontSize: 20 }} />,
            }}
            sx={{
              mb: 2,
              '& .MuiOutlinedInput-root': {
                borderRadius: 3,
                bgcolor: isDark ? 'rgba(0, 0, 0, 0.25)' : 'rgba(244, 114, 182, 0.06)',
                '& fieldset': {
                  borderColor: isDark ? 'rgba(244, 114, 182, 0.3)' : 'rgba(244, 114, 182, 0.45)',
                },
                '&:hover fieldset': {
                  borderColor: '#f472b6',
                },
                '&.Mui-focused fieldset': {
                  borderColor: '#f43f5e',
                },
              },
            }}
          />

          <TextField
            fullWidth
            type={showPassword ? 'text' : 'password'}
            autoFocus
            placeholder={t('Mật khẩu Admin...', 'Admin Password...')}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            disabled={loading}
            InputProps={{
              startAdornment: <KeyIcon sx={{ color: '#f472b6', mr: 1, fontSize: 20 }} />,
              endAdornment: <InputAdornment position="end"><IconButton edge="end" aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'} onClick={() => setShowPassword((value) => !value)}>{showPassword ? <VisibilityOffIcon /> : <VisibilityIcon />}</IconButton></InputAdornment>,
            }}
            sx={{
              mb: 3,
              '& .MuiOutlinedInput-root': {
                borderRadius: 3,
                bgcolor: isDark ? 'rgba(0, 0, 0, 0.25)' : 'rgba(244, 114, 182, 0.06)',
                '& fieldset': {
                  borderColor: isDark ? 'rgba(244, 114, 182, 0.3)' : 'rgba(244, 114, 182, 0.45)',
                },
                '&:hover fieldset': {
                  borderColor: '#f472b6',
                },
                '&.Mui-focused fieldset': {
                  borderColor: '#f43f5e',
                },
              },
            }}
          />

          <Button
            type="submit"
            fullWidth
            variant="contained"
            disabled={loading || !password.trim()}
            startIcon={loading ? <CircularProgress size={18} color="inherit" /> : <LockIcon />}
            sx={{
              py: 1.4,
              borderRadius: 3,
              fontWeight: 700,
              textTransform: 'none',
              background: 'linear-gradient(135deg, #e11d48, #ec4899)',
              boxShadow: '0 8px 20px -6px rgba(225, 29, 72, 0.5)',
              '&:hover': {
                background: 'linear-gradient(135deg, #be123c, #db2777)',
              },
            }}
          >
            {loading ? t('Đang xác thực...', 'Authenticating...') : t('Xác Thực Quyền Admin', 'Authenticate as Admin')}
          </Button>
        </Box>
      </Paper>
    </Box>
  );
}
