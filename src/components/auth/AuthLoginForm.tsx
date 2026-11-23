import React from 'react';
import { Box, Button, IconButton, InputAdornment, TextField } from '@mui/material';
import {
  LockOutlined as LockIcon,
  PersonOutline as PersonIcon,
  Visibility as VisibilityIcon,
  VisibilityOff as VisibilityOffIcon,
} from '@mui/icons-material';
import { AUTH_LOGIN_ERROR_ID, type MascotFieldTracking } from './authMascotUtils';

export interface AuthLoginFormProps {
  lang: 'vi' | 'en';
  isDark: boolean;
  loading: boolean;
  errorMsg: string | null;
  loginShake: boolean;
  prefersReducedMotion: boolean;
  loginIdentifier: string;
  loginPassword: string;
  showLoginPassword: boolean;
  onIdentifierChange: (value: string) => void;
  onPasswordChange: (value: string) => void;
  onTogglePasswordVisibility: () => void;
  onOpenForgot: () => void;
  onSubmit: (e: React.FormEvent) => void;
  mascot: MascotFieldTracking;
}

export const AuthLoginForm: React.FC<AuthLoginFormProps> = ({
  lang,
  isDark,
  loading,
  errorMsg,
  loginShake,
  prefersReducedMotion,
  loginIdentifier,
  loginPassword,
  showLoginPassword,
  onIdentifierChange,
  onPasswordChange,
  onTogglePasswordVisibility,
  onOpenForgot,
  onSubmit,
  mascot,
}) => {
  return (
    <Box
      component="form"
      onSubmit={onSubmit}
      sx={{
        display: 'flex',
        flexDirection: 'column',
        gap: 1.8,
        position: 'relative',
        ...(!prefersReducedMotion && loginShake ? { animation: 'authModalShake 0.55s ease-in-out' } : {}),
        ...(!prefersReducedMotion
          ? {
              '@keyframes authModalShake': {
                '0%, 100%': { transform: 'translateX(0)' },
                '15%, 45%, 75%': { transform: 'translateX(-9px) rotate(-1deg)' },
                '30%, 60%, 90%': { transform: 'translateX(9px) rotate(1deg)' },
              },
            }
          : {}),
      }}
    >
      <TextField
        size="small"
        fullWidth
        autoComplete="username"
        label={lang === 'vi' ? 'Tên đăng nhập hoặc Email' : 'Username or Email'}
        placeholder={lang === 'vi' ? 'dev_123 hoặc email@gmail.com' : 'e.g. dev_123 or email@example.com'}
        value={loginIdentifier}
        aria-invalid={Boolean(errorMsg)}
        aria-describedby={errorMsg ? AUTH_LOGIN_ERROR_ID : undefined}
        onFocus={(e) => {
          mascot.clearPendingBlur();
          mascot.setActiveFieldType('text');
          mascot.syncCaret(e.target, true);
        }}
        onBlur={mascot.scheduleBlurReset}
        onKeyUp={(e) => mascot.syncCaret(e.target)}
        onClick={(e) => mascot.syncCaret(e.target)}
        onPointerMove={mascot.handleTextFieldPointerMove}
        onPointerLeave={() => mascot.setPointerRatio(null)}
        onChange={(e) => {
          onIdentifierChange(e.target.value);
          mascot.syncCaret(e.target, true);
        }}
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
        autoComplete="current-password"
        type={showLoginPassword ? 'text' : 'password'}
        label={lang === 'vi' ? 'Mật khẩu' : 'Password'}
        placeholder="••••••••"
        value={loginPassword}
        aria-invalid={Boolean(errorMsg)}
        aria-describedby={errorMsg ? AUTH_LOGIN_ERROR_ID : undefined}
        onFocus={(e) => {
          mascot.clearPendingBlur();
          mascot.setActiveFieldType('password');
          mascot.syncCaret(e.target);
        }}
        onBlur={mascot.scheduleBlurReset}
        onKeyUp={(e) => mascot.syncCaret(e.target)}
        onClick={(e) => mascot.syncCaret(e.target)}
        onChange={(e) => {
          onPasswordChange(e.target.value);
          mascot.syncCaret(e.target, showLoginPassword);
        }}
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
                onMouseDown={mascot.clearPendingBlur}
                onClick={() => {
                  mascot.clearPendingBlur();
                  mascot.setActiveFieldType('password');
                  onTogglePasswordVisibility();
                }}
                onFocus={() => {
                  mascot.clearPendingBlur();
                  mascot.setActiveFieldType('password');
                }}
                onBlur={mascot.scheduleBlurReset}
                edge="end"
                aria-label={showLoginPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                aria-pressed={showLoginPassword}
              >
                {showLoginPassword ? <VisibilityOffIcon sx={{ fontSize: 18 }} /> : <VisibilityIcon sx={{ fontSize: 18 }} />}
              </IconButton>
            </InputAdornment>
          ),
        }}
      />

      <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: -0.5, mb: 0.5 }}>
        <Button
          size="small"
          variant="text"
          onClick={onOpenForgot}
          sx={{
            fontSize: '0.78rem',
            fontWeight: 700,
            textTransform: 'none',
            color: isDark ? '#93c5fd' : '#2563eb',
            p: 0,
            minWidth: 0,
            '&:hover': { background: 'transparent', textDecoration: 'underline' },
          }}
        >
          {lang === 'vi' ? 'Quên mật khẩu?' : 'Forgot password?'}
        </Button>
      </Box>

      <Button
        type="submit"
        variant="contained"
        fullWidth
        disabled={loading}
        sx={{
          mt: 1,
          py: 1.2,
          borderRadius: '12px',
          fontWeight: 800,
          fontSize: '0.95rem',
          textTransform: 'none',
          background: 'linear-gradient(135deg, #2563eb, #3b82f6)',
          boxShadow: '0 4px 14px rgba(37, 99, 235, 0.35)',
          '&:hover': {
            background: 'linear-gradient(135deg, #1d4ed8, #2563eb)',
            boxShadow: '0 6px 18px rgba(37, 99, 235, 0.45)',
          },
        }}
      >
        {loading
          ? (lang === 'vi' ? 'Đang xử lý...' : 'Signing in...')
          : (lang === 'vi' ? 'Đăng nhập' : 'Sign In')}
      </Button>
    </Box>
  );
};
