import React, { Suspense, lazy, useEffect, useRef, useState } from 'react';
import {
  Box,
  Button,
  Dialog,
  DialogContent,
  IconButton,
  Tab,
  Tabs,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import {
  ArrowBack as ArrowBackIcon,
  Close as CloseIcon,
  LockOutlined as LockIcon,
} from '@mui/icons-material';
import { useAuth } from '@/lib/auth-context';
import { useLanguage } from '@/lib/language-context';
import { validateRegistration } from '@/lib/account-policy';
import { markBackendWarm, useServerWakeupNotice } from '@/core/api/coldStart';
import { useAuthMascotTracking } from './useAuthMascotTracking';
import { AuthStatusAlerts } from './AuthStatusAlerts';
import { AuthLoginForm } from './AuthLoginForm';
import { AuthRegisterForm } from './AuthRegisterForm';
import { AuthForgotForm } from './AuthForgotForm';

const LazyAuthInteractiveMascot = lazy(() =>
  import('./AuthInteractiveMascot').then((m) => ({ default: m.AuthInteractiveMascot })),
);

export interface AuthModalProps {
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
  const mascot = useAuthMascotTracking(open);

  const [tab, setTab] = useState<'login' | 'register'>(defaultTab);
  const [isForgotMode, setIsForgotMode] = useState(false);
  const [forgotInitialEmail, setForgotInitialEmail] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [showRegisterPassword, setShowRegisterPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [warningMsg, setWarningMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [loginShake, setLoginShake] = useState(false);

  // Login & Register form state
  const [loginIdentifier, setLoginIdentifier] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [regUsername, setRegUsername] = useState('');
  const [regDisplayName, setRegDisplayName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');

  useEffect(() => {
    if (open) {
      setErrorMsg(null);
      setWarningMsg(null);
      setSuccessMsg(null);
      setIsForgotMode(false);
    }
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
        abortControllerRef.current = null;
      }
    };
  }, [open]);

  const triggerLoginShake = () => {
    setLoginShake(true);
    window.setTimeout(() => setLoginShake(false), 650);
  };

  const handleTabChange = (_: React.SyntheticEvent, newValue: 'login' | 'register') => {
    mascot.resetTracking(false);
    setTab(newValue);
    setErrorMsg(null);
    setWarningMsg(null);
  };

  const openForgotMode = () => {
    setErrorMsg(null);
    setSuccessMsg(null);
    setTab('login');
    setForgotInitialEmail(loginIdentifier.includes('@') ? loginIdentifier.trim() : '');
    setIsForgotMode(true);
  };

  const handleResetComplete = (email: string) => {
    setLoginIdentifier(email);
    setLoginPassword('');
    window.setTimeout(() => {
      setIsForgotMode(false);
      setTab('login');
      setSuccessMsg(null);
      setErrorMsg(null);
    }, 1600);
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!loginIdentifier.trim() || !loginPassword) {
      setErrorMsg(lang === 'vi' ? 'Vui lòng nhập đầy đủ tên đăng nhập và mật khẩu.' : 'Please enter your username/email and password.');
      triggerLoginShake();
      return;
    }
    if (loginPassword.length < 6) {
      setErrorMsg(lang === 'vi' ? 'Mật khẩu cần tối thiểu 6 ký tự.' : 'Password must be at least 6 characters.');
      triggerLoginShake();
      return;
    }
    if (abortControllerRef.current) abortControllerRef.current.abort();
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
        triggerLoginShake();
        setErrorMsg(res.message || (lang === 'vi' ? 'Đăng nhập không thành công.' : 'Login failed.'));
      }
    } catch {
      if (abortControllerRef.current?.signal.aborted) return;
      triggerLoginShake();
      setErrorMsg(lang === 'vi' ? 'Có lỗi xảy ra khi đăng nhập. Vui lòng thử lại.' : 'An error occurred during login. Please try again.');
    } finally {
      setLoading(false);
      abortControllerRef.current = null;
    }
  };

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

  const isPeeking =
    mascot.activeFieldType === 'password' &&
    (tab === 'login' ? showLoginPassword : showRegisterPassword || showConfirmPassword);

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
          boxShadow: isDark ? '0 20px 50px rgba(0, 0, 0, 0.6)' : '0 20px 50px rgba(15, 23, 42, 0.15)',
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
        {/* Header */}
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
            <Typography id="auth-modal-title" variant="h6" sx={{ fontWeight: 800, fontSize: '1.1rem', lineHeight: 1.2 }}>
              {lang === 'vi' ? 'Tài khoản' : 'Account'}
            </Typography>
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

        {/* Mode bar: Forgot header vs Login/Register Tabs */}
        {isForgotMode ? (
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 1, mb: 2 }}>
            <Button
              startIcon={<ArrowBackIcon />}
              size="small"
              onClick={() => {
                setIsForgotMode(false);
                setTab('login');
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
            {(['login', 'register'] as const).map((value) => (
              <Tab
                key={value}
                value={value}
                label={value === 'login' ? (lang === 'vi' ? 'Đăng nhập' : 'Sign In') : (lang === 'vi' ? 'Đăng ký' : 'Sign Up')}
                sx={{
                  minHeight: 32,
                  fontWeight: 800,
                  fontSize: '0.8rem',
                  borderRadius: '9px',
                  textTransform: 'none',
                  transition: prefersReducedMotion ? 'none' : 'all 0.2s ease',
                  color: tab === value ? (isDark ? '#fff' : '#1e293b') : (isDark ? '#94a3b8' : '#64748b'),
                  bgcolor: tab === value ? (isDark ? '#2563eb' : '#fff') : 'transparent',
                  boxShadow: tab === value ? '0 2px 8px rgba(0,0,0,0.1)' : 'none',
                }}
              />
            ))}
          </Tabs>
        )}

        {/* Lazy-loaded interactive mascot (disabled when prefers-reduced-motion is active) */}
        {!prefersReducedMotion && (
          <Suspense fallback={<Box sx={{ height: 140, mb: 2 }} aria-hidden="true" />}>
            <LazyAuthInteractiveMascot
              mascotType={mascot.mascotType}
              onCycleMascot={mascot.cycleMascot}
              activeFieldType={mascot.activeFieldType}
              gazeRatio={mascot.effectiveGazeRatio}
              activeTextLength={mascot.activeTextLength}
              hasSpecialChar={mascot.hasSpecialChar}
              isPeeking={isPeeking}
              typingPulseKey={mascot.typingPulseKey}
              hasError={Boolean(errorMsg)}
            />
          </Suspense>
        )}

        <AuthStatusAlerts
          lang={lang}
          isDark={isDark}
          prefersReducedMotion={prefersReducedMotion}
          showWakeupNotice={showWakeupNotice}
          successMsg={successMsg}
          errorMsg={errorMsg}
          warningMsg={warningMsg}
        />

        {isForgotMode ? (
          <AuthForgotForm
            lang={lang}
            initialEmail={forgotInitialEmail}
            loading={loading}
            onLoadingChange={setLoading}
            onError={setErrorMsg}
            onSuccess={setSuccessMsg}
            onResetComplete={handleResetComplete}
          />
        ) : tab === 'login' ? (
          <AuthLoginForm
            lang={lang}
            isDark={isDark}
            loading={loading}
            errorMsg={errorMsg}
            loginShake={loginShake}
            prefersReducedMotion={prefersReducedMotion}
            loginIdentifier={loginIdentifier}
            loginPassword={loginPassword}
            showLoginPassword={showLoginPassword}
            onIdentifierChange={setLoginIdentifier}
            onPasswordChange={setLoginPassword}
            onTogglePasswordVisibility={() => setShowLoginPassword((v) => !v)}
            onOpenForgot={openForgotMode}
            onSubmit={(e) => void handleLoginSubmit(e)}
            mascot={mascot.tracking}
          />
        ) : (
          <AuthRegisterForm
            lang={lang}
            isDark={isDark}
            loading={loading}
            regDisplayName={regDisplayName}
            regUsername={regUsername}
            regEmail={regEmail}
            regPassword={regPassword}
            regConfirmPassword={regConfirmPassword}
            showRegisterPassword={showRegisterPassword}
            showConfirmPassword={showConfirmPassword}
            onDisplayNameChange={setRegDisplayName}
            onUsernameChange={setRegUsername}
            onEmailChange={setRegEmail}
            onPasswordChange={setRegPassword}
            onConfirmPasswordChange={setRegConfirmPassword}
            onToggleRegisterPassword={() => setShowRegisterPassword((v) => !v)}
            onToggleConfirmPassword={() => setShowConfirmPassword((v) => !v)}
            onOpenForgot={openForgotMode}
            onSubmit={(e) => void handleRegisterSubmit(e)}
            mascot={mascot.tracking}
          />
        )}
      </DialogContent>
    </Dialog>
  );
};
