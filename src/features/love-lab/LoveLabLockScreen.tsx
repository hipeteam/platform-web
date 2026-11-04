import React, { useState } from 'react';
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
} from '@mui/material';
import {
  LockOutlined as LockIcon,
  Favorite as HeartIcon,
  KeyOutlined as KeyIcon,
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

  const envPassword = (import.meta.env.VITE_LOVE_LAB_PASSWORD as string | undefined) || '';
  const [password, setPassword] = useState(envPassword);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!password.trim()) return;

    setLoading(true);
    setError(null);

    const res = await unlockLoveLab(password.trim());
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
        {/* Floating Heart Accent */}
        <Box
          sx={{
            display: 'inline-flex',
            p: 2,
            borderRadius: '50%',
            background: 'linear-gradient(135deg, rgba(244, 63, 94, 0.2), rgba(236, 72, 153, 0.3))',
            color: '#f43f5e',
            animation: `${floatHeart} 3.5s ease-in-out infinite`,
            mb: 2.5,
          }}
        >
          <HeartIcon sx={{ fontSize: 36 }} />
        </Box>

        <Typography
          variant="h5"
          sx={{
            fontWeight: 700,
            fontFamily: 'serif',
            background: 'linear-gradient(135deg, #f43f5e, #fb7185, #f472b6)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            letterSpacing: '0.02em',
            mb: 1,
          }}
        >
          {t('Góc Nhỏ Bí Mật', 'A Little Secret Place')}
        </Typography>

        <Typography variant="body2" sx={{ color: 'text.secondary', mb: 3.5, lineHeight: 1.6 }}>
          {t(
            'Không gian riêng tư dành cho những khoảnh khắc dịu dàng và kỷ niệm ngọt ngào. Hãy nhập mật mã bí mật để tiếp tục.',
            'This space is dedicated to tender moments and private memories. Enter the secret key to continue.'
          )}
        </Typography>

        {error && (
          <Alert severity="error" sx={{ mb: 3, borderRadius: 2, textAlign: 'left', fontSize: '0.85rem' }}>
            {error === 'Incorrect password. Access denied.'
              ? t(
                  'Mật khẩu không đúng. Vui lòng kiểm tra lại (mặc định: 1997 hoặc biến môi trường LOVE_LAB_ACCESS_PASSWORD / VITE_LOVE_LAB_PASSWORD).',
                  'Incorrect password. Access denied (default: 1997 or LOVE_LAB_ACCESS_PASSWORD / VITE_LOVE_LAB_PASSWORD).'
                )
              : error}
          </Alert>
        )}

        <Box component="form" onSubmit={handleSubmit}>
          <TextField
            fullWidth
            type="password"
            autoFocus
            placeholder={t('Mật mã bí mật...', 'Secret Key...')}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            disabled={loading}
            helperText={
              envPassword
                ? t(
                    'Mật mã được nạp sẵn từ biến môi trường VITE_LOVE_LAB_PASSWORD',
                    'Password prefilled from VITE_LOVE_LAB_PASSWORD'
                  )
                : undefined
            }
            InputProps={{
              startAdornment: <KeyIcon sx={{ color: '#f472b6', mr: 1, fontSize: 20 }} />,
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
              fontWeight: 600,
              textTransform: 'none',
              background: 'linear-gradient(135deg, #e11d48, #ec4899)',
              boxShadow: '0 8px 20px -6px rgba(225, 29, 72, 0.5)',
              '&:hover': {
                background: 'linear-gradient(135deg, #be123c, #db2777)',
              },
            }}
          >
            {loading ? t('Đang mở khóa...', 'Unlocking...') : t('Mở khóa Love Lab', 'Unlock Love Lab')}
          </Button>
        </Box>
      </Paper>
    </Box>
  );
}
