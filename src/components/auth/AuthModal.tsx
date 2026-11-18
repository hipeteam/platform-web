import React, { useEffect, useRef, useState } from 'react';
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
  CircularProgress,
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
import { api, getApiErrorMessage } from '@/services/api';
import { markBackendWarm, useServerWakeupNotice } from '@/core/api/coldStart';
import { ArrowBack as ArrowBackIcon, MarkEmailReadOutlined as OtpIcon } from '@mui/icons-material';
import { AuthInteractiveMascot, computeSensitiveGazeRatio, MascotType } from './AuthInteractiveMascot';
import { useMediaQuery } from '@mui/material';

const MASCOT_TYPES: MascotType[] = ['cat', 'shiba', 'panda'];

const AUTH_LOGIN_ERROR_ID = 'auth-login-error';

function getRandomMascot(): MascotType {
  const index = Math.floor(Math.random() * MASCOT_TYPES.length);
  return MASCOT_TYPES[index];
}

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

  const prefersReducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)');
  const { showWakeupNotice } = useServerWakeupNotice(open);
  const abortControllerRef = useRef<AbortController | null>(null);

  const [tab, setTab] = useState<'login' | 'register'>(defaultTab);
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [showRegisterPassword, setShowRegisterPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [warningMsg, setWarningMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  // Các state điều khiển linh vật tương tác (Mèo Mướp Vàng / Cún Shiba / Gấu Trúc)
  const [mascotType, setMascotType] = useState<MascotType>(() => getRandomMascot());
  const [activeFieldType, setActiveFieldType] = useState<'text' | 'password' | null>(null);
  const [caretRatio, setCaretRatio] = useState<number>(0);
  const [pointerRatio, setPointerRatio] = useState<number | null>(null);
  const [activeTextValue, setActiveTextValue] = useState<string>('');
  const [typingPulseKey, setTypingPulseKey] = useState<number>(0);
  const [loginShake, setLoginShake] = useState(false);
  const loginFormRef = useRef<HTMLFormElement>(null);
  const blurTimeoutRef = useRef<number | null>(null);
  const syncCaretFrameRef = useRef<number | null>(null);

  const clearPendingBlur = () => {
    if (blurTimeoutRef.current !== null) {
      window.clearTimeout(blurTimeoutRef.current);
      blurTimeoutRef.current = null;
    }
  };

  const scheduleBlurReset = () => {
    clearPendingBlur();
    blurTimeoutRef.current = window.setTimeout(() => {
      setActiveFieldType(null);
      setPointerRatio(null);
    }, 90);
  };

  const syncCaret = (target: EventTarget | null, triggerPulse = false) => {
    if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement) {
      if (syncCaretFrameRef.current !== null) {
        window.cancelAnimationFrame(syncCaretFrameRef.current);
      }
      syncCaretFrameRef.current = window.requestAnimationFrame(() => {
        const pos = target.selectionStart ?? target.value.length;
        const sensitiveRatio = computeSensitiveGazeRatio(target, pos);
        setCaretRatio(sensitiveRatio);
        setActiveTextValue(target.value);
        setPointerRatio(null);
        if (triggerPulse) {
          setTypingPulseKey((k) => k + 1);
        }
        syncCaretFrameRef.current = null;
      });
    }
  };

  const handleTextFieldPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activeFieldType !== 'text') return;
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = Math.max(0, Math.min((e.clientX - rect.left) / Math.max(rect.width, 1), 1));
    setPointerRatio(ratio);
  };

  // Forgot password OTP state
  const [isForgotMode, setIsForgotMode] = useState(false);
  const [forgotStep, setForgotStep] = useState<'request' | 'verify'>('request');
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotOtp, setForgotOtp] = useState('');
  const [forgotNewPassword, setForgotNewPassword] = useState('');
  const [forgotConfirmPassword, setForgotConfirmPassword] = useState('');
  const [showForgotNewPassword, setShowForgotNewPassword] = useState(false);
  const [showForgotConfirmPassword, setShowForgotConfirmPassword] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [resendCooldown, setResendCooldown] = useState(0);

  useEffect(() => {
    if (resendCooldown > 0) {
      const timer = window.setTimeout(() => setResendCooldown((c) => c - 1), 1000);
      return () => window.clearTimeout(timer);
    }
  }, [resendCooldown]);

  // Login form state
  const [loginIdentifier, setLoginIdentifier] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // Register form state
  const [regUsername, setRegUsername] = useState('');
  const [regDisplayName, setRegDisplayName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');

  useEffect(() => {
    if (open) {
      clearPendingBlur();
      setMascotType(getRandomMascot());
      setErrorMsg(null);
      setWarningMsg(null);
      setActiveFieldType(null);
      setCaretRatio(0);
      setPointerRatio(null);
      setActiveTextValue('');
      setIsForgotMode(false);
      setForgotStep('request');
      setResendCooldown(0);
    }
    return () => {
      clearPendingBlur();
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
        abortControllerRef.current = null;
      }
    };
  }, [open]);

  useEffect(() => {
    return () => {
      if (syncCaretFrameRef.current !== null) {
        window.cancelAnimationFrame(syncCaretFrameRef.current);
        syncCaretFrameRef.current = null;
      }
    };
  }, []);

  const cycleMascot = () => {
    clearPendingBlur();
    setMascotType((curr) => {
      const idx = MASCOT_TYPES.indexOf(curr);
      return MASCOT_TYPES[(idx + 1) % MASCOT_TYPES.length];
    });
  };

  const handleTabChange = (_: React.SyntheticEvent, newValue: 'login' | 'register') => {
    clearPendingBlur();
    setTab(newValue);
    setErrorMsg(null);
    setWarningMsg(null);
    setActiveFieldType(null);
    setCaretRatio(0);
    setPointerRatio(null);
    setActiveTextValue('');
  };

  const handleRequestOtp = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!forgotEmail.trim()) {
      setErrorMsg(lang === 'vi' ? 'Vui lòng nhập địa chỉ email của bạn.' : 'Please enter your email.');
      return;
    }
    setLoading(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const res = await api.post('/auth/forgot-password', { email: forgotEmail.trim() });
      setSuccessMsg(res.data?.message || (lang === 'vi' ? 'Mã OTP 6 số đã được gửi qua email.' : 'OTP sent to your email.'));
      setForgotStep('verify');
      setResendCooldown(60);
    } catch (err) {
      setErrorMsg(getApiErrorMessage(err, lang === 'vi' ? 'Không thể gửi mã OTP. Vui lòng kiểm tra lại email.' : 'Failed to send OTP.'));
    } finally {
      setLoading(false);
    }
  };

  const handleResetPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!forgotOtp.trim() || forgotOtp.trim().length !== 6) {
      setErrorMsg(lang === 'vi' ? 'Mã OTP phải gồm 6 chữ số.' : 'OTP must be 6 digits.');
      return;
    }
    if (forgotNewPassword.length < 8) {
      setErrorMsg(lang === 'vi' ? 'Mật khẩu mới cần tối thiểu 8 ký tự.' : 'New password must be at least 8 characters.');
      return;
    }
    if (forgotNewPassword !== forgotConfirmPassword) {
      setErrorMsg(lang === 'vi' ? 'Mật khẩu xác nhận không trùng khớp.' : 'Passwords do not match.');
      return;
    }
    setLoading(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const res = await api.post('/auth/reset-password', {
        email: forgotEmail.trim(),
        otp: forgotOtp.trim(),
        new_password: forgotNewPassword,
      });
      setSuccessMsg(res.data?.message || (lang === 'vi' ? 'Đặt lại mật khẩu thành công! Đang chuyển về đăng nhập...' : 'Password reset successful!'));
      setLoginIdentifier(forgotEmail.trim());
      setLoginPassword('');
      window.setTimeout(() => {
        setIsForgotMode(false);
        setForgotStep('request');
        setTab('login');
        setSuccessMsg(null);
        setErrorMsg(null);
      }, 1600);
    } catch (err) {
      setErrorMsg(getApiErrorMessage(err, lang === 'vi' ? 'Không thể đặt lại mật khẩu.' : 'Failed to reset password.'));
    } finally {
      setLoading(false);
    }
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!loginIdentifier.trim() || !loginPassword) {
      setErrorMsg(lang === 'vi' ? 'Vui lòng nhập đầy đủ tên đăng nhập và mật khẩu.' : 'Please enter your username/email and password.');
      setLoginShake(true);
      window.setTimeout(() => setLoginShake(false), 650);
      return;
    }
    if (loginPassword.length < 6) {
      setErrorMsg(lang === 'vi' ? 'Mật khẩu cần tối thiểu 6 ký tự.' : 'Password must be at least 6 characters.');
      setLoginShake(true);
      window.setTimeout(() => setLoginShake(false), 650);
      return;
    }

    // Cancel any in-flight login request before starting a new one.
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    abortControllerRef.current = new AbortController();

    setLoading(true);
    setErrorMsg(null);
    setWarningMsg(null);
    try {
      const res = await login(loginIdentifier.trim(), loginPassword, abortControllerRef.current.signal);
      if (res.success) {
        markBackendWarm();
        if (res.warning) {
          setWarningMsg(res.warning);
          return;
        }
        onClose();
      } else {
        setLoginShake(true);
        window.setTimeout(() => setLoginShake(false), 650);
        setErrorMsg(res.message || (lang === 'vi' ? 'Đăng nhập không thành công.' : 'Login failed.'));
      }
    } catch {
      if (abortControllerRef.current?.signal.aborted) return;
      setLoginShake(true);
      window.setTimeout(() => setLoginShake(false), 650);
      setErrorMsg(lang === 'vi' ? 'Có lỗi xảy ra khi đăng nhập. Vui lòng thử lại.' : 'An error occurred during login. Please try again.');
    } finally {
      setLoading(false);
      abortControllerRef.current = null;
    }
  };

  // Tính toán trạng thái linh vật tương tác theo trường đang nhập (Mèo / Shiba / Gấu Trúc)
  const isPasswordCovering = activeFieldType === 'password';
  const isPeeking =
    isPasswordCovering &&
    (tab === 'login' ? showLoginPassword : showRegisterPassword || showConfirmPassword);
  const effectiveGazeRatio = pointerRatio !== null ? pointerRatio : caretRatio;
  const hasSpecialChar = activeTextValue.includes('@') || activeTextValue.includes('.');

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);
    setWarningMsg(null);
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
        markBackendWarm();
        if (res.warning) {
          setWarningMsg(res.warning);
          return;
        }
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
      aria-labelledby="auth-modal-title"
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
          maxHeight: 'calc(100vh - 32px)',
          width: { xs: 'calc(100% - 24px)', sm: '100%' },
          m: { xs: 1.5, sm: 2 },
          p: 0,
        },
      }}
    >
      <DialogContent
        sx={{
          p: { xs: 2.5, sm: 3.5 },
          maxHeight: 'calc(100vh - 48px)',
          overflowY: 'auto',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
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
              <Typography
                id="auth-modal-title"
                variant="h6"
                sx={{ fontWeight: 800, fontSize: '1.1rem', lineHeight: 1.2 }}
              >
                {lang === 'vi' ? 'Tài khoản' : 'Account'}
              </Typography>
            </Box>
          </Box>
          <IconButton
            size="small"
            onClick={onClose}
            aria-label={lang === 'vi' ? 'Đóng' : 'Close'}
            sx={{ color: isDark ? '#94a3b8' : '#64748b' }}
          >
            <CloseIcon sx={{ fontSize: 20 }} />
          </IconButton>
        </Box>

        {/* Tabs: Login vs Register */}
        {isForgotMode ? (
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 1, mb: 2 }}>
            <Button
              startIcon={<ArrowBackIcon />}
              size="small"
              onClick={() => {
                setIsForgotMode(false);
                setTab('login');
                setForgotStep('request');
                setErrorMsg(null);
                setSuccessMsg(null);
              }}
              sx={{ textTransform: 'none', fontWeight: 700, color: isDark ? '#94a3b8' : '#64748b' }}
            >
              {lang === 'vi' ? 'Quay lại đăng nhập' : 'Back to Sign In'}
            </Button>
            <Typography variant="subtitle2" sx={{ fontWeight: 800, color: isDark ? '#f8fafc' : '#0f172a' }}>
              {lang === 'vi' ? '🔐 Lấy lại mật khẩu' : '🔐 Reset Password'}
            </Typography>
          </Box>
        ) : (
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
        )}

        {/* Linh vật tương tác (Random mỗi lần mở: Mèo Mướp Vàng / Cún Shiba / Gấu Trúc) */}
        {!prefersReducedMotion && (
          <AuthInteractiveMascot
            mascotType={mascotType}
            onCycleMascot={cycleMascot}
            activeFieldType={activeFieldType}
            gazeRatio={effectiveGazeRatio}
            activeTextLength={activeTextValue.length}
            hasSpecialChar={hasSpecialChar}
            isPeeking={isPeeking}
            typingPulseKey={typingPulseKey}
            hasError={Boolean(errorMsg)}
          />
        )}

        {showWakeupNotice && (
          <Alert
            severity="info"
            role="status"
            aria-live="polite"
            icon={prefersReducedMotion ? undefined : <CircularProgress size={16} color="inherit" />}
            sx={{
              mb: 2,
              borderRadius: '12px',
              fontSize: '0.82rem',
              alignItems: 'center',
              bgcolor: isDark ? 'rgba(14, 116, 144, 0.22)' : 'rgba(224, 242, 254, 0.9)',
              border: isDark ? '1px solid rgba(56, 189, 248, 0.35)' : '1px solid rgba(2, 132, 199, 0.28)',
              color: isDark ? '#bae6fd' : '#0c4a6e',
              '& .MuiAlert-icon': {
                color: isDark ? '#38bdf8' : '#0284c7',
              },
              '& .MuiAlert-message': {
                minWidth: 0,
                wordBreak: 'break-word',
                overflowWrap: 'anywhere',
              },
            }}
          >
            {lang === 'vi'
              ? 'Máy chủ đang khởi động lại sau thời gian nghỉ, vui lòng đợi vài giây...'
              : 'The server is waking up after being idle, please wait a few seconds...'}
          </Alert>
        )}

        {successMsg && (
          <Alert
            severity="success"
            sx={{
              mb: 2,
              borderRadius: '12px',
              fontSize: '0.82rem',
              bgcolor: isDark ? 'rgba(6, 78, 59, 0.25)' : 'rgba(236, 253, 245, 0.95)',
              border: isDark ? '1px solid rgba(52, 211, 153, 0.3)' : '1px solid rgba(16, 185, 129, 0.3)',
              color: isDark ? '#d1fae5' : '#065f46',
              '& .MuiAlert-message': {
                minWidth: 0,
                wordBreak: 'break-word',
                overflowWrap: 'anywhere',
              },
            }}
          >
            {successMsg}
          </Alert>
        )}

        {errorMsg && (
          <Alert
            id={AUTH_LOGIN_ERROR_ID}
            severity="error"
            sx={{
              mb: 2,
              borderRadius: '12px',
              fontSize: '0.82rem',
              bgcolor: isDark ? 'rgba(127, 29, 29, 0.2)' : 'rgba(254, 242, 242, 0.95)',
              border: isDark ? '1px solid rgba(248, 113, 113, 0.3)' : '1px solid rgba(239, 68, 68, 0.3)',
              '& .MuiAlert-message': {
                color: isDark ? '#fecaca' : '#7f1d1d',
                fontWeight: 600,
                minWidth: 0,
                wordBreak: 'break-word',
                overflowWrap: 'anywhere',
              },
            }}
          >
            {errorMsg}
          </Alert>
        )}

        {warningMsg && (
          <Alert
            severity="warning"
            role="status"
            sx={{
              mb: 2,
              borderRadius: '12px',
              fontSize: '0.82rem',
              bgcolor: isDark ? 'rgba(120, 53, 15, 0.25)' : 'rgba(254, 243, 199, 0.9)',
              border: isDark ? '1px solid rgba(251, 191, 36, 0.35)' : '1px solid rgba(217, 119, 6, 0.3)',
              color: isDark ? '#fde68a' : '#78350f',
              '& .MuiAlert-message': {
                minWidth: 0,
                wordBreak: 'break-word',
                overflowWrap: 'anywhere',
              },
            }}
          >
            {warningMsg}
          </Alert>
        )}

        {isForgotMode ? (
          <Box
            component="form"
            onSubmit={forgotStep === 'request' ? handleRequestOtp : handleResetPasswordSubmit}
            sx={{ display: 'flex', flexDirection: 'column', gap: 1.8 }}
          >
            <TextField
              size="small"
              fullWidth
              required
              type="email"
              autoComplete="email"
              label="Email"
              value={forgotEmail}
              disabled={forgotStep === 'verify' || loading}
              onChange={(e) => setForgotEmail(e.target.value)}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <EmailIcon sx={{ fontSize: 18, color: '#94a3b8' }} />
                  </InputAdornment>
                ),
              }}
            />

            {forgotStep === 'verify' && (
              <>
                <TextField
                  size="small"
                  fullWidth
                  required
                  label={lang === 'vi' ? 'Mã OTP 6 chữ số' : '6-digit OTP'}
                  autoComplete="one-time-code"
                  autoFocus={forgotStep === 'verify'}
                  inputProps={{ inputMode: 'numeric', maxLength: 6, pattern: '[0-9]{6}' }}
                  value={forgotOtp}
                  onChange={(e) => setForgotOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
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
                  type={showForgotNewPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  inputProps={{ maxLength: 128 }}
                  label={lang === 'vi' ? 'Mật khẩu mới' : 'New password'}
                  helperText={lang === 'vi' ? 'Tối thiểu 8 ký tự.' : 'At least 8 characters.'}
                  value={forgotNewPassword}
                  onChange={(e) => setForgotNewPassword(e.target.value)}
                  InputProps={{
                    endAdornment: (
                      <InputAdornment position="end">
                        <IconButton
                          size="small"
                          aria-label={showForgotNewPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                          onClick={() => setShowForgotNewPassword((value) => !value)}
                        >
                          {showForgotNewPassword ? <VisibilityOffIcon /> : <VisibilityIcon />}
                        </IconButton>
                      </InputAdornment>
                    ),
                  }}
                />
                <TextField
                  size="small"
                  fullWidth
                  required
                  type={showForgotConfirmPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  inputProps={{ maxLength: 128 }}
                  label={lang === 'vi' ? 'Xác nhận mật khẩu mới' : 'Confirm new password'}
                  value={forgotConfirmPassword}
                  onChange={(e) => setForgotConfirmPassword(e.target.value)}
                  InputProps={{
                    endAdornment: (
                      <InputAdornment position="end">
                        <IconButton
                          size="small"
                          aria-label={showForgotConfirmPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                          onClick={() => setShowForgotConfirmPassword((value) => !value)}
                        >
                          {showForgotConfirmPassword ? <VisibilityOffIcon /> : <VisibilityIcon />}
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
                : forgotStep === 'request'
                  ? (lang === 'vi' ? 'Gửi mã OTP' : 'Send OTP')
                  : (lang === 'vi' ? 'Đặt lại mật khẩu' : 'Reset password')}
            </Button>
          </Box>
        ) : tab === 'login' ? (
          /* Tab 1: Login Form */
          <Box ref={loginFormRef} component="form" onSubmit={handleLoginSubmit} sx={{ display: 'flex', flexDirection: 'column', gap: 1.8, position: 'relative', ...(!prefersReducedMotion && loginShake ? { animation: 'authModalShake 0.55s ease-in-out' } : {}), ...(!prefersReducedMotion ? { '@keyframes authModalShake': { '0%, 100%': { transform: 'translateX(0)' }, '15%, 45%, 75%': { transform: 'translateX(-9px) rotate(-1deg)' }, '30%, 60%, 90%': { transform: 'translateX(9px) rotate(1deg)' } } } : {}) }}>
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
                clearPendingBlur();
                setActiveFieldType('text');
                syncCaret(e.target, true);
              }}
              onBlur={scheduleBlurReset}
              onKeyUp={(e) => syncCaret(e.target)}
              onClick={(e) => syncCaret(e.target)}
              onPointerMove={handleTextFieldPointerMove}
              onPointerLeave={() => setPointerRatio(null)}
              onChange={(e) => {
                setLoginIdentifier(e.target.value);
                syncCaret(e.target, true);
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
                clearPendingBlur();
                setActiveFieldType('password');
                syncCaret(e.target);
              }}
              onBlur={scheduleBlurReset}
              onKeyUp={(e) => syncCaret(e.target)}
              onClick={(e) => syncCaret(e.target)}
              onChange={(e) => {
                setLoginPassword(e.target.value);
                syncCaret(e.target, showLoginPassword);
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
                      onMouseDown={clearPendingBlur}
                      onClick={() => {
                        clearPendingBlur();
                        setActiveFieldType('password');
                        setShowLoginPassword((value) => !value);
                      }}
                      onFocus={() => {
                        clearPendingBlur();
                        setActiveFieldType('password');
                      }}
                      onBlur={scheduleBlurReset}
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
                onClick={() => {
                  setErrorMsg(null);
                  setSuccessMsg(null);
                  setForgotStep('request');
                  setTab('login');
                  setIsForgotMode(true);
                  setForgotEmail(loginIdentifier.includes('@') ? loginIdentifier.trim() : '');
                }}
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
        ) : (
          /* Tab 2: Register Form */
          <Box component="form" onSubmit={handleRegisterSubmit} sx={{ display: 'flex', flexDirection: 'column', gap: 1.6 }}>
            <TextField
              size="small"
              fullWidth
              autoComplete="name"
              inputProps={{ maxLength: 48 }}
              label={lang === 'vi' ? 'Họ và tên hiển thị' : 'Full / Display Name'}
              placeholder={lang === 'vi' ? 'Lý A Tủn' : 'e.g. Portgas D. Ace'}
              value={regDisplayName}
              onFocus={(e) => {
                clearPendingBlur();
                setActiveFieldType('text');
                syncCaret(e.target, true);
              }}
              onBlur={scheduleBlurReset}
              onKeyUp={(e) => syncCaret(e.target)}
              onClick={(e) => syncCaret(e.target)}
              onPointerMove={handleTextFieldPointerMove}
              onPointerLeave={() => setPointerRatio(null)}
              onChange={(e) => {
                setRegDisplayName(e.target.value);
                syncCaret(e.target, true);
              }}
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
              onFocus={(e) => {
                clearPendingBlur();
                setActiveFieldType('text');
                syncCaret(e.target, true);
              }}
              onBlur={scheduleBlurReset}
              onKeyUp={(e) => syncCaret(e.target)}
              onClick={(e) => syncCaret(e.target)}
              onPointerMove={handleTextFieldPointerMove}
              onPointerLeave={() => setPointerRatio(null)}
              onChange={(e) => {
                setRegUsername(e.target.value);
                syncCaret(e.target, true);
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
              type="email"
              autoComplete="email"
              inputProps={{ maxLength: 120, autoCapitalize: 'none', spellCheck: false }}
              label="Email"
              placeholder={lang === 'vi' ? 'tenban@example.com' : 'you@example.com'}
              value={regEmail}
              onFocus={(e) => {
                clearPendingBlur();
                setActiveFieldType('text');
                syncCaret(e.target, true);
              }}
              onBlur={scheduleBlurReset}
              onKeyUp={(e) => syncCaret(e.target)}
              onClick={(e) => syncCaret(e.target)}
              onPointerMove={handleTextFieldPointerMove}
              onPointerLeave={() => setPointerRatio(null)}
              onChange={(e) => {
                setRegEmail(e.target.value);
                syncCaret(e.target, true);
              }}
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
                clearPendingBlur();
                setActiveFieldType('password');
                syncCaret(e.target);
              }}
              onBlur={scheduleBlurReset}
              onKeyUp={(e) => syncCaret(e.target)}
              onClick={(e) => syncCaret(e.target)}
              onChange={(e) => {
                setRegPassword(e.target.value);
                syncCaret(e.target, showRegisterPassword);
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
                      onMouseDown={clearPendingBlur}
                      onClick={() => {
                        clearPendingBlur();
                        setActiveFieldType('password');
                        setShowRegisterPassword((value) => !value);
                      }}
                      onFocus={() => {
                        clearPendingBlur();
                        setActiveFieldType('password');
                      }}
                      onBlur={scheduleBlurReset}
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
                clearPendingBlur();
                setActiveFieldType('password');
                syncCaret(e.target);
              }}
              onBlur={scheduleBlurReset}
              onKeyUp={(e) => syncCaret(e.target)}
              onClick={(e) => syncCaret(e.target)}
              onChange={(e) => {
                setRegConfirmPassword(e.target.value);
                syncCaret(e.target, showConfirmPassword);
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
                      onMouseDown={clearPendingBlur}
                      onClick={() => {
                        clearPendingBlur();
                        setActiveFieldType('password');
                        setShowConfirmPassword((value) => !value);
                      }}
                      onFocus={() => {
                        clearPendingBlur();
                        setActiveFieldType('password');
                      }}
                      onBlur={scheduleBlurReset}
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
                onClick={() => {
                  setErrorMsg(null);
                  setSuccessMsg(null);
                  setForgotStep('request');
                  setTab('login');
                  setIsForgotMode(true);
                  setForgotEmail(loginIdentifier.includes('@') ? loginIdentifier.trim() : '');
                }}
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
        )}
      </DialogContent>
    </Dialog>
  );
};
