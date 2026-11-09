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
import { AuthInteractiveMascot, computeSensitiveGazeRatio, MascotType } from './AuthInteractiveMascot';

const MASCOT_TYPES: MascotType[] = ['cat', 'shiba', 'panda'];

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

  const [tab, setTab] = useState<'login' | 'register'>(defaultTab);
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [showRegisterPassword, setShowRegisterPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  // Các state điều khiển linh vật tương tác (Mèo Mướp Vàng / Cún Shiba / Gấu Trúc)
  const [mascotType, setMascotType] = useState<MascotType>(() => getRandomMascot());
  const [activeFieldType, setActiveFieldType] = useState<'text' | 'password' | null>(null);
  const [caretRatio, setCaretRatio] = useState<number>(0);
  const [pointerRatio, setPointerRatio] = useState<number | null>(null);
  const [activeTextValue, setActiveTextValue] = useState<string>('');
  const [typingPulseKey, setTypingPulseKey] = useState<number>(0);
  const [loginAttempts, setLoginAttempts] = useState(0);
  const [loginShake, setLoginShake] = useState(false);
  const [runawayOffset, setRunawayOffset] = useState({ x: 0, y: 0 });
  const [isRunaway, setIsRunaway] = useState(false);
  const loginFormRef = useRef<HTMLFormElement>(null);
  const blurTimeoutRef = useRef<number | null>(null);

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
      const pos = target.selectionStart ?? target.value.length;
      const sensitiveRatio = computeSensitiveGazeRatio(target, pos);
      setCaretRatio(sensitiveRatio);
      setActiveTextValue(target.value);
      setPointerRatio(null);
      if (triggerPulse) {
        setTypingPulseKey((k) => k + 1);
      }
    }
  };

  const handleTextFieldPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activeFieldType !== 'text') return;
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = Math.max(0, Math.min((e.clientX - rect.left) / Math.max(rect.width, 1), 1));
    setPointerRatio(ratio);
  };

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
      setIsRunaway(false);
      setRunawayOffset({ x: 0, y: 0 });
      setLoginAttempts(0);
      setActiveFieldType(null);
      setCaretRatio(0);
      setPointerRatio(null);
      setActiveTextValue('');
    }
    return () => clearPendingBlur();
  }, [open]);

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
    setIsRunaway(false);
    setRunawayOffset({ x: 0, y: 0 });
    setLoginAttempts(0);
    setActiveFieldType(null);
    setCaretRatio(0);
    setPointerRatio(null);
    setActiveTextValue('');
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!loginIdentifier || !loginPassword) {
      setErrorMsg(lang === 'vi' ? 'Chưa điền bài tập đầy đủ mà đòi nộp à? Nhập lại!' : 'The form is still empty. Fill it in first!');
      setLoginShake(true);
      window.setTimeout(() => setLoginShake(false), 650);
      return;
    }

    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await login(loginIdentifier, loginPassword);
      if (res.success) {
        onClose();
      } else {
        const nextAttempt = loginAttempts + 1;
        setLoginAttempts(nextAttempt);
        setLoginShake(true);
        window.setTimeout(() => setLoginShake(false), 650);
        if (nextAttempt >= 3) {
          setIsRunaway(true);
          setErrorMsg('Sai hoài mệt quá, tôi đi trốn đây! F5 để xin lỗi tôi thì tôi mới đứng yên!');
        } else {
          setErrorMsg(nextAttempt === 1
            ? 'Ủa, mật khẩu này mà cũng nghĩ ra được hả? Sai rồi bạn ơi!'
            : 'Vẫn sai nha. Trí nhớ của bạn bị rò rỉ bộ nhớ (memory leak) rồi à?');
        }
      }
    } finally {
      setLoading(false);
    }
  };

  // Tính vị trí mới của nút trong vùng form, tránh để nút chạy ra ngoài modal.
  const moveRunawayButton = () => {
    const form = loginFormRef.current;
    if (!form) return;
    const maxX = Math.max(0, form.clientWidth - 150);
    const maxY = Math.max(0, form.clientHeight - 52);
    setRunawayOffset({
      x: Math.round(Math.random() * maxX - maxX / 2),
      y: Math.round(Math.random() * Math.min(maxY, 120)),
    });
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
                {lang === 'vi' ? 'Tài khoản' : 'Account'}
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

        {/* Linh vật tương tác (Random mỗi lần mở: Mèo Mướp Vàng / Cún Shiba / Gấu Trúc) */}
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

        {errorMsg && (
          <Alert
            severity="error"
            sx={{
              mb: 2,
              borderRadius: '12px',
              fontSize: '0.82rem',
              bgcolor: isDark ? 'rgba(127, 29, 29, 0.2)' : undefined,
              border: isDark ? '1px solid rgba(248, 113, 113, 0.3)' : undefined,
              '& .MuiAlert-message': {
                color: isDark ? '#fecaca' : '#7f1d1d',
                fontWeight: 600,
              },
            }}
          >
            {errorMsg}
          </Alert>
        )}

        {/* Tab 1: Login Form */}
        {tab === 'login' ? (
          <Box ref={loginFormRef} component="form" onSubmit={handleLoginSubmit} sx={{ display: 'flex', flexDirection: 'column', gap: 1.8, position: 'relative', ...(loginShake ? { animation: 'authModalShake 0.55s ease-in-out' } : {}), '@keyframes authModalShake': { '0%, 100%': { transform: 'translateX(0)' }, '15%, 45%, 75%': { transform: 'translateX(-9px) rotate(-1deg)' }, '30%, 60%, 90%': { transform: 'translateX(9px) rotate(1deg)' } } }}>
            <TextField
              size="small"
              fullWidth
              label={lang === 'vi' ? 'Tên đăng nhập hoặc Email' : 'Username or Email'}
              placeholder={lang === 'vi' ? 'dev_123 hoặc email@gmail.com' : 'e.g. dev_123 or email@example.com'}
              value={loginIdentifier}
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
              type={showLoginPassword ? 'text' : 'password'}
              label={lang === 'vi' ? 'Mật khẩu' : 'Password'}
              placeholder="••••••••"
              value={loginPassword}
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
                    >
                      {showLoginPassword ? <VisibilityOffIcon sx={{ fontSize: 18 }} /> : <VisibilityIcon sx={{ fontSize: 18 }} />}
                    </IconButton>
                  </InputAdornment>
                ),
              }}
            />

            <Button
              type="submit"
              variant="contained"
              disabled={loading}
              onMouseEnter={isRunaway ? moveRunawayButton : undefined}
              onFocus={isRunaway ? moveRunawayButton : undefined}
              sx={{
                mt: 0.5,
                py: 1,
                borderRadius: '12px',
                fontWeight: 800,
                textTransform: 'none',
                background: 'linear-gradient(135deg, #2563eb, #3b82f6)',
                boxShadow: '0 4px 12px rgba(37, 99, 235, 0.3)',
                ...(isRunaway ? { transform: `translate(${runawayOffset.x}px, ${runawayOffset.y}px)`, transition: 'transform .12s ease-out', zIndex: 2 } : {}),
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
