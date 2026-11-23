import React from 'react';
import { Box, Button, IconButton, InputAdornment, TextField } from '@mui/material';
import {
  BadgeOutlined as BadgeIcon,
  EmailOutlined as EmailIcon,
  LockOutlined as LockIcon,
  PersonOutline as PersonIcon,
  Visibility as VisibilityIcon,
  VisibilityOff as VisibilityOffIcon,
} from '@mui/icons-material';
import type { MascotFieldTracking } from './authMascotUtils';

export interface AuthRegisterFormProps {
  lang: 'vi' | 'en';
  isDark: boolean;
  loading: boolean;
  regDisplayName: string;
  regUsername: string;
  regEmail: string;
  regPassword: string;
  regConfirmPassword: string;
  showRegisterPassword: boolean;
  showConfirmPassword: boolean;
  onDisplayNameChange: (value: string) => void;
  onUsernameChange: (value: string) => void;
  onEmailChange: (value: string) => void;
  onPasswordChange: (value: string) => void;
  onConfirmPasswordChange: (value: string) => void;
  onToggleRegisterPassword: () => void;
  onToggleConfirmPassword: () => void;
  onOpenForgot: () => void;
  onSubmit: (e: React.FormEvent) => void;
  mascot: MascotFieldTracking;
}

export const AuthRegisterForm: React.FC<AuthRegisterFormProps> = ({
  lang,
  isDark,
  loading,
  regDisplayName,
  regUsername,
  regEmail,
  regPassword,
  regConfirmPassword,
  showRegisterPassword,
  showConfirmPassword,
  onDisplayNameChange,
  onUsernameChange,
  onEmailChange,
  onPasswordChange,
  onConfirmPasswordChange,
  onToggleRegisterPassword,
  onToggleConfirmPassword,
  onOpenForgot,
  onSubmit,
  mascot,
}) => {
  const bindTextTracking = (onChangeValue: (val: string) => void) => ({
    onFocus: (e: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      mascot.clearPendingBlur();
      mascot.setActiveFieldType('text');
      mascot.syncCaret(e.target, true);
    },
    onBlur: mascot.scheduleBlurReset,
    onKeyUp: (e: React.KeyboardEvent<HTMLDivElement>) => mascot.syncCaret(e.target),
    onClick: (e: React.MouseEvent<HTMLDivElement>) => mascot.syncCaret(e.target),
    onPointerMove: mascot.handleTextFieldPointerMove,
    onPointerLeave: () => mascot.setPointerRatio(null),
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      onChangeValue(e.target.value);
      mascot.syncCaret(e.target, true);
    },
  });

  return (
    <Box component="form" onSubmit={onSubmit} sx={{ display: 'flex', flexDirection: 'column', gap: 1.6 }}>
      <TextField
        size="small"
        fullWidth
        autoComplete="name"
        inputProps={{ maxLength: 48 }}
        label={lang === 'vi' ? 'Họ và tên hiển thị' : 'Full / Display Name'}
        placeholder={lang === 'vi' ? 'Lý A Tủn' : 'e.g. Portgas D. Ace'}
        value={regDisplayName}
        {...bindTextTracking(onDisplayNameChange)}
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
        placeholder={lang === 'vi' ? 'tun_123' : 'e.g. alex_dev'}
        value={regUsername}
        {...bindTextTracking(onUsernameChange)}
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
        placeholder={lang === 'vi' ? 'tenban@example.com' : 'you@example.com'}
        value={regEmail}
        {...bindTextTracking(onEmailChange)}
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
        type={showRegisterPassword ? 'text' : 'password'}
        autoComplete="new-password"
        inputProps={{ maxLength: 128 }}
        label={lang === 'vi' ? 'Mật khẩu' : 'Password'}
        placeholder="••••••••"
        helperText={lang === 'vi' ? 'Ít nhất 8 ký tự, có chữ và số.' : 'At least 8 characters, with a letter and a number.'}
        value={regPassword}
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
          mascot.syncCaret(e.target, showRegisterPassword);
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
                  onToggleRegisterPassword();
                }}
                onFocus={() => {
                  mascot.clearPendingBlur();
                  mascot.setActiveFieldType('password');
                }}
                onBlur={mascot.scheduleBlurReset}
                edge="end"
                aria-label={showRegisterPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
              >
                {showRegisterPassword ? <VisibilityOffIcon sx={{ fontSize: 18 }} /> : <VisibilityIcon sx={{ fontSize: 18 }} />}
              </IconButton>
            </InputAdornment>
          ),
        }}
      />

      <TextField
        size="small"
        fullWidth
        type={showConfirmPassword ? 'text' : 'password'}
        autoComplete="new-password"
        inputProps={{ maxLength: 128 }}
        label={lang === 'vi' ? 'Nhập lại mật khẩu' : 'Confirm password'}
        value={regConfirmPassword}
        onFocus={(e) => {
          mascot.clearPendingBlur();
          mascot.setActiveFieldType('password');
          mascot.syncCaret(e.target);
        }}
        onBlur={mascot.scheduleBlurReset}
        onKeyUp={(e) => mascot.syncCaret(e.target)}
        onClick={(e) => mascot.syncCaret(e.target)}
        onChange={(e) => {
          onConfirmPasswordChange(e.target.value);
          mascot.syncCaret(e.target, showConfirmPassword);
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
                edge="end"
                aria-label={showConfirmPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                onMouseDown={mascot.clearPendingBlur}
                onClick={() => {
                  mascot.clearPendingBlur();
                  mascot.setActiveFieldType('password');
                  onToggleConfirmPassword();
                }}
                onFocus={() => {
                  mascot.clearPendingBlur();
                  mascot.setActiveFieldType('password');
                }}
                onBlur={mascot.scheduleBlurReset}
              >
                {showConfirmPassword ? <VisibilityOffIcon sx={{ fontSize: 18 }} /> : <VisibilityIcon sx={{ fontSize: 18 }} />}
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
          background: 'linear-gradient(135deg, #10b981, #059669)',
          boxShadow: '0 4px 14px rgba(16, 185, 129, 0.35)',
          '&:hover': {
            background: 'linear-gradient(135deg, #059669, #047857)',
            boxShadow: '0 6px 18px rgba(16, 185, 129, 0.45)',
          },
        }}
      >
        {loading
          ? (lang === 'vi' ? 'Đang tạo tài khoản...' : 'Creating...')
          : (lang === 'vi' ? 'Đăng ký tài khoản' : 'Create Account')}
      </Button>
    </Box>
  );
};
