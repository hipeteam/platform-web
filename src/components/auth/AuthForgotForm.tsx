import React, { useEffect, useState } from 'react';
import { Box, Button, IconButton, InputAdornment, TextField } from '@mui/material';
import {
  EmailOutlined as EmailIcon,
  MarkEmailReadOutlined as OtpIcon,
  Visibility as VisibilityIcon,
  VisibilityOff as VisibilityOffIcon,
} from '@mui/icons-material';
import { api, getApiErrorMessage } from '@/services/api';

export interface AuthForgotFormProps {
  lang: 'vi' | 'en';
  initialEmail: string;
  loading: boolean;
  onLoadingChange: (loading: boolean) => void;
  onError: (msg: string | null) => void;
  onSuccess: (msg: string | null) => void;
  onResetComplete: (email: string) => void;
}

export const AuthForgotForm: React.FC<AuthForgotFormProps> = ({
  lang,
  initialEmail,
  loading,
  onLoadingChange,
  onError,
  onSuccess,
  onResetComplete,
}) => {
  const [step, setStep] = useState<'request' | 'verify'>('request');
  const [email, setEmail] = useState(initialEmail);
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);

  useEffect(() => {
    if (resendCooldown > 0) {
      const timer = window.setTimeout(() => setResendCooldown((c) => c - 1), 1000);
      return () => window.clearTimeout(timer);
    }
  }, [resendCooldown]);

  const handleRequestOtp = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!email.trim()) {
      onError(lang === 'vi' ? 'Vui lòng nhập địa chỉ email của bạn.' : 'Please enter your email.');
      return;
    }
    onLoadingChange(true);
    onError(null);
    onSuccess(null);
    try {
      const res = await api.post('/auth/forgot-password', { email: email.trim() });
      onSuccess(res.data?.message || (lang === 'vi' ? 'Mã OTP 6 số đã được gửi qua email.' : 'OTP sent to your email.'));
      setStep('verify');
      setResendCooldown(60);
    } catch (err) {
      onError(getApiErrorMessage(err, lang === 'vi' ? 'Không thể gửi mã OTP. Vui lòng kiểm tra lại email.' : 'Failed to send OTP.'));
    } finally {
      onLoadingChange(false);
    }
  };

  const handleResetSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!otp.trim() || otp.trim().length !== 6) {
      onError(lang === 'vi' ? 'Mã OTP phải gồm 6 chữ số.' : 'OTP must be 6 digits.');
      return;
    }
    if (newPassword.length < 8) {
      onError(lang === 'vi' ? 'Mật khẩu mới cần tối thiểu 8 ký tự.' : 'New password must be at least 8 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      onError(lang === 'vi' ? 'Mật khẩu xác nhận không trùng khớp.' : 'Passwords do not match.');
      return;
    }
    onLoadingChange(true);
    onError(null);
    onSuccess(null);
    try {
      const res = await api.post('/auth/reset-password', {
        email: email.trim(),
        otp: otp.trim(),
        new_password: newPassword,
      });
      onSuccess(res.data?.message || (lang === 'vi' ? 'Đặt lại mật khẩu thành công! Đang chuyển về đăng nhập...' : 'Password reset successful!'));
      onResetComplete(email.trim());
    } catch (err) {
      onError(getApiErrorMessage(err, lang === 'vi' ? 'Không thể đặt lại mật khẩu.' : 'Failed to reset password.'));
    } finally {
      onLoadingChange(false);
    }
  };

  return (
    <Box
      component="form"
      onSubmit={step === 'request' ? (e) => void handleRequestOtp(e) : (e) => void handleResetSubmit(e)}
      sx={{ display: 'flex', flexDirection: 'column', gap: 1.8 }}
    >
      <TextField
        size="small"
        fullWidth
        required
        type="email"
        autoComplete="email"
        label="Email"
        value={email}
        disabled={step === 'verify' || loading}
        onChange={(e) => setEmail(e.target.value)}
        InputProps={{
          startAdornment: (
            <InputAdornment position="start">
              <EmailIcon sx={{ fontSize: 18, color: '#94a3b8' }} />
            </InputAdornment>
          ),
        }}
      />

      {step === 'verify' && (
        <>
          <TextField
            size="small"
            fullWidth
            required
            label={lang === 'vi' ? 'Mã OTP 6 chữ số' : '6-digit OTP'}
            autoComplete="one-time-code"
            autoFocus
            inputProps={{ inputMode: 'numeric', maxLength: 6, pattern: '[0-9]{6}' }}
            value={otp}
            onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <OtpIcon sx={{ fontSize: 18, color: '#94a3b8' }} />
                </InputAdornment>
              ),
            }}
          />
          <TextField
            size="small"
            fullWidth
            required
            type={showNewPassword ? 'text' : 'password'}
            autoComplete="new-password"
            inputProps={{ maxLength: 128 }}
            label={lang === 'vi' ? 'Mật khẩu mới' : 'New password'}
            helperText={lang === 'vi' ? 'Tối thiểu 8 ký tự.' : 'At least 8 characters.'}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            InputProps={{
              endAdornment: (
                <InputAdornment position="end">
                  <IconButton
                    size="small"
                    aria-label={showNewPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                    onClick={() => setShowNewPassword((value) => !value)}
                  >
                    {showNewPassword ? <VisibilityOffIcon /> : <VisibilityIcon />}
                  </IconButton>
                </InputAdornment>
              ),
            }}
          />
          <TextField
            size="small"
            fullWidth
            required
            type={showConfirmPassword ? 'text' : 'password'}
            autoComplete="new-password"
            inputProps={{ maxLength: 128 }}
            label={lang === 'vi' ? 'Xác nhận mật khẩu mới' : 'Confirm new password'}
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            InputProps={{
              endAdornment: (
                <InputAdornment position="end">
                  <IconButton
                    size="small"
                    aria-label={showConfirmPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                    onClick={() => setShowConfirmPassword((value) => !value)}
                  >
                    {showConfirmPassword ? <VisibilityOffIcon /> : <VisibilityIcon />}
                  </IconButton>
                </InputAdornment>
              ),
            }}
          />
          <Button
            type="button"
            size="small"
            variant="text"
            disabled={loading || resendCooldown > 0}
            onClick={() => void handleRequestOtp()}
            sx={{ alignSelf: 'flex-end', textTransform: 'none' }}
          >
            {resendCooldown > 0
              ? (lang === 'vi' ? `Gửi lại mã sau ${resendCooldown}s` : `Resend code in ${resendCooldown}s`)
              : (lang === 'vi' ? 'Gửi lại mã OTP' : 'Resend OTP')}
          </Button>
        </>
      )}

      <Button type="submit" variant="contained" fullWidth disabled={loading}>
        {loading
          ? (lang === 'vi' ? 'Đang xử lý...' : 'Processing...')
          : step === 'request'
            ? (lang === 'vi' ? 'Gửi mã OTP' : 'Send OTP')
            : (lang === 'vi' ? 'Đặt lại mật khẩu' : 'Reset password')}
      </Button>
    </Box>
  );
};
