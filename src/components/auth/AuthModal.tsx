import React, { useRef, useState } from 'react';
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
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [showRegisterPassword, setShowRegisterPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  // Các state điều khiển linh vật và trò trốn tìm của nút đăng nhập.
  const [passwordFocused, setPasswordFocused] = useState(false);
  const [identifierFocused, setIdentifierFocused] = useState(false);
  const [pointerX, setPointerX] = useState(0);
  const [loginAttempts, setLoginAttempts] = useState(0);
  const [loginShake, setLoginShake] = useState(false);
  const [runawayOffset, setRunawayOffset] = useState({ x: 0, y: 0 });
  const [isRunaway, setIsRunaway] = useState(false);
  const loginFormRef = useRef<HTMLFormElement>(null);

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

  // Mắt liếc dần theo độ dài tên đăng nhập (giới hạn để vẫn nằm trong tròng mắt).
  const eyeLookX = Math.max(-2, Math.min(7, Math.min(loginIdentifier.length, 16) * 0.42 + pointerX));
  const trackPandaPointer = (event: React.PointerEvent<HTMLElement>) => {
    if (!identifierFocused || passwordFocused) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    const normalizedX = (event.clientX - bounds.left) / bounds.width - 0.5;
    setPointerX(Math.max(-2, Math.min(2, normalizedX * 4)));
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
            {/* Linh vật SVG inline: các bộ phận có ID riêng để điều khiển mắt/tay. */}
            <Box aria-hidden="true" onPointerMove={trackPandaPointer} onPointerLeave={() => setPointerX(0)} sx={{ display: 'flex', justifyContent: 'center', height: 92, mb: 0.2 }}>
              <svg viewBox="0 0 180 110" width="150" height="92" role="img" aria-label="Gấu trúc canh form đăng nhập">
                <ellipse cx="90" cy="102" rx="48" ry="6" fill="#0f172a" opacity=".12" />
                <ellipse id="panda-face" cx="90" cy="55" rx="43" ry="39" fill="#fff" stroke="#20242c" strokeWidth="3" />
                <circle cx="58" cy="27" r="14" fill="#20242c" /><circle cx="122" cy="27" r="14" fill="#20242c" />
                <ellipse cx="74" cy="54" rx="12" ry="16" fill="#20242c" transform="rotate(22 74 54)" /><ellipse cx="106" cy="54" rx="12" ry="16" fill="#20242c" transform="rotate(-22 106 54)" />
                <g id="panda-eyes" style={{ transform: passwordFocused ? 'translate(0px, 2px) scaleY(.02)' : `translateX(${eyeLookX}px) scaleY(1)`, transformOrigin: '90px 54px', transition: 'transform .28s cubic-bezier(.2,.8,.2,1)', transformBox: 'view-box' }}>
                  <ellipse cx="75" cy="53" rx="4.5" ry="6" fill="#fff" /><ellipse cx="105" cy="53" rx="4.5" ry="6" fill="#fff" />
                  <circle cx="76" cy="54" r="2.6" fill="#111827" /><circle cx="106" cy="54" r="2.6" fill="#111827" />
                </g>
                {passwordFocused && <g id="panda-closed-eyes" pointerEvents="none">
                  <path d="M66 55 Q74 61 82 55 M98 55 Q106 61 114 55" fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" />
                </g>}

                <ellipse cx="90" cy="67" rx="5" ry="3.5" fill="#20242c" /><path d="M90 70 Q87 77 81 74 M90 70 Q93 77 99 74" fill="none" stroke="#20242c" strokeWidth="2" strokeLinecap="round" />
                <circle cx="63" cy="68" r="5" fill="#fb7185" opacity=".55" /><circle cx="117" cy="68" r="5" fill="#fb7185" opacity=".55" />
              </svg>
            </Box>
            <TextField
              size="small"
              fullWidth
              label={lang === 'vi' ? 'Tên đăng nhập hoặc Email' : 'Username or Email'}
              placeholder={lang === 'vi' ? 'dev_123 hoặc email@gmail.com' : 'e.g. dev_123 or email@example.com'}
              value={loginIdentifier}
              onFocus={() => { setPasswordFocused(false); setIdentifierFocused(true); }}
              onBlur={() => { setIdentifierFocused(false); setPointerX(0); }}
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
              type={showLoginPassword ? 'text' : 'password'}
              label={lang === 'vi' ? 'Mật khẩu' : 'Password'}
              placeholder="••••••••"
              value={loginPassword}
              onFocus={() => setPasswordFocused(true)}
              onBlur={(event) => {
                const field = event.currentTarget.closest('.MuiFormControl-root');
                if (event.relatedTarget instanceof Node && field?.contains(event.relatedTarget)) return;
                setPasswordFocused(false);
              }}
              onChange={(e) => setLoginPassword(e.target.value)}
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
                      onClick={() => setShowLoginPassword((value) => !value)}
                      onFocus={() => setPasswordFocused(true)}
                      onBlur={(event) => {
                        const field = event.currentTarget.closest('.MuiFormControl-root');
                        if (!(event.relatedTarget instanceof Node) || !field?.contains(event.relatedTarget)) {
                          setPasswordFocused(false);
                        }
                      }}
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
              placeholder={lang === 'vi' ? 'tun_123' : 'e.g. alex_dev'}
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
              placeholder={lang === 'vi' ? 'tenban@example.com' : 'you@example.com'}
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
              type={showRegisterPassword ? 'text' : 'password'}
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
                      onClick={() => setShowRegisterPassword((value) => !value)}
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
              onChange={(e) => setRegConfirmPassword(e.target.value)}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <LockIcon sx={{ fontSize: 18, color: '#94a3b8' }} />
                  </InputAdornment>
                ),
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton size="small" edge="end" aria-label={showConfirmPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'} onClick={() => setShowConfirmPassword((value) => !value)}>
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
