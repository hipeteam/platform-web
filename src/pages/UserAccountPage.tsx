import React, { useState } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  TextField,
  Button,
  Alert,
  Chip,
  Divider,
  Avatar,
  Grid,
  IconButton,
  InputAdornment,
  useTheme,
  Stack,
  CircularProgress,
} from '@mui/material';
import {
  Lock as LockIcon,
  ArrowBack as ArrowBackIcon,
  CheckCircle as CheckCircleIcon,
  AdminPanelSettings as AdminIcon,
  Code as CodeIcon,
  Person as PersonIcon,
  Security as SecurityIcon,
  Logout as LogoutIcon,
  ShieldOutlined as ShieldIcon,
  Fingerprint as FingerprintIcon,
  Visibility as VisibilityIcon,
  VisibilityOff as VisibilityOffIcon,
  SmartToyOutlined as SmartToyIcon,
  LockPersonOutlined as LockPersonIcon,
} from '@mui/icons-material';
import { Link as RouterLink, useNavigate } from 'react-router-dom';
import { useAuth } from '@/lib/auth-context';
import { api, getApiErrorMessage } from '@/services/api';
import { validateProfile } from '@/lib/account-policy';
import { AuthModal } from '@/components/auth/AuthModal';

function getStatusAlertSx(isDark: boolean, type: 'success' | 'error') {
  return {
    mb: 2.5,
    borderRadius: '12px',
    bgcolor:
      type === 'success'
        ? (isDark ? 'rgba(6, 78, 59, 0.28)' : 'rgba(236, 253, 245, 0.96)')
        : (isDark ? 'rgba(127, 29, 29, 0.25)' : 'rgba(254, 242, 242, 0.96)'),
    border:
      type === 'success'
        ? (isDark ? '1px solid rgba(52, 211, 153, 0.35)' : '1px solid rgba(16, 185, 129, 0.35)')
        : (isDark ? '1px solid rgba(248, 113, 113, 0.35)' : '1px solid rgba(239, 68, 68, 0.35)'),
    color:
      type === 'success'
        ? (isDark ? '#d1fae5' : '#065f46')
        : (isDark ? '#fecaca' : '#991b1b'),
    '& .MuiAlert-icon': {
      color:
        type === 'success'
          ? (isDark ? '#34d399' : '#059669')
          : (isDark ? '#f87171' : '#dc2626'),
    },
    '& .MuiAlert-message': {
      minWidth: 0,
      wordBreak: 'break-word',
      overflowWrap: 'anywhere',
      fontWeight: 600,
    },
  } as const;
}

export const UserAccountPage: React.FC = () => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const navigate = useNavigate();
  const { user, isAuthenticated, logout, saveProfile } = useAuth();

  const [authModalOpen, setAuthModalOpen] = useState(false);

  // Profile Edit state
  const [displayName, setDisplayName] = useState(user?.displayName || '');
  const [email, setEmail] = useState(user?.email || '');
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileMsg, setProfileMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Password change state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [submittingPassword, setSubmittingPassword] = useState(false);
  const [passwordMsg, setPasswordMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Sync state if user changes
  React.useEffect(() => {
    if (user) {
      setDisplayName(user.displayName || '');
      setEmail(user.email || '');
    }
  }, [user]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileMsg(null);

    const checked = validateProfile({ displayName, email });
    if (!checked.ok) {
      setProfileMsg({ type: 'error', text: checked.message });
      return;
    }

    try {
      setProfileSaving(true);
      const result = await saveProfile(checked.value);
      if (!result.success) {
        setProfileMsg({ type: 'error', text: result.message });
        return;
      }

      setProfileMsg({ type: 'success', text: 'Cập nhật thông tin hồ sơ cá nhân thành công!' });
    } catch (err) {
      setProfileMsg({ type: 'error', text: getApiErrorMessage(err, 'Không thể lưu hồ sơ.') });
    } finally {
      setProfileSaving(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordMsg(null);

    if (!currentPassword) {
      setPasswordMsg({ type: 'error', text: 'Vui lòng nhập mật khẩu hiện tại.' });
      return;
    }
    if (newPassword.length < 8) {
      setPasswordMsg({ type: 'error', text: 'Mật khẩu mới phải từ 8 ký tự trở lên.' });
      return;
    }
    if (!/[A-Za-z]/.test(newPassword) || !/\d/.test(newPassword)) {
      setPasswordMsg({ type: 'error', text: 'Mật khẩu mới phải chứa cả chữ cái và chữ số.' });
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordMsg({ type: 'error', text: 'Xác nhận mật khẩu mới không khớp.' });
      return;
    }

    try {
      setSubmittingPassword(true);
      if (!isAuthenticated) {
        setPasswordMsg({ type: 'error', text: 'Bạn cần đăng nhập để đổi mật khẩu tài khoản.' });
        return;
      }

      await api.post(
        '/auth/profile/change-password',
        {
          current_password: currentPassword,
          new_password: newPassword,
        }
      );

      setPasswordMsg({ type: 'success', text: 'Đổi mật khẩu thành công! Hãy ghi nhớ mật khẩu mới của bạn.' });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      setPasswordMsg({ type: 'error', text: getApiErrorMessage(err, 'Không thể đổi mật khẩu. Vui lòng thử lại.') });
    } finally {
      setSubmittingPassword(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const isUserAdmin = Boolean(user && (user.isAdmin || user.role === 'admin' || user.role === 'owner'));
  const roleColor = isUserAdmin ? '#ef4444' : user?.role === 'developer' ? '#38bdf8' : '#10b981';
  const roleLabel =
    isUserAdmin
      ? 'Quản Trị Viên (Admin)'
      : user?.role === 'developer'
        ? 'Nhà Phát Triển (Dev)'
        : 'Thành Viên (Member)';
  const RoleIcon = isUserAdmin ? AdminIcon : user?.role === 'developer' ? CodeIcon : CheckCircleIcon;

  return (
    <>
      {!isAuthenticated || !user ? (
        <Box
          sx={{
            minHeight: '80vh',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            px: 2,
            py: 6,
          }}
        >
          <Card
            sx={{
              maxWidth: 480,
              width: '100%',
              p: { xs: 3, sm: 4 },
              textAlign: 'center',
              borderRadius: '24px',
              bgcolor: isDark ? 'rgba(15, 23, 42, 0.88)' : '#ffffff',
              border: `1px solid ${isDark ? 'rgba(255, 255, 255, 0.12)' : 'rgba(226, 232, 240, 0.9)'}`,
              boxShadow: isDark ? '0 16px 40px rgba(0,0,0,0.6)' : '0 12px 30px rgba(0,0,0,0.06)',
            }}
          >
            <Box
              sx={{
                width: 64,
                height: 64,
                borderRadius: '20px',
                bgcolor: 'rgba(56, 189, 248, 0.12)',
                color: '#38bdf8',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                mx: 'auto',
                mb: 2.5,
              }}
            >
              <LockPersonIcon sx={{ fontSize: 36 }} />
            </Box>
            <Typography variant="h5" sx={{ fontWeight: 800, mb: 1.2 }}>
              Yêu cầu đăng nhập
            </Typography>
            <Typography variant="body2" sx={{ color: isDark ? '#94a3b8' : '#64748b', mb: 3.5, lineHeight: 1.6 }}>
              Bạn đang truy cập màn hình Hồ sơ & bảo mật cá nhân. Vui lòng đăng nhập tài khoản để quản lý hồ sơ và mật khẩu.
            </Typography>
            <Stack spacing={1.5}>
              <Button
                variant="contained"
                fullWidth
                size="large"
                onClick={() => setAuthModalOpen(true)}
                sx={{
                  fontWeight: 800,
                  borderRadius: '12px',
                  py: 1.2,
                  background: 'linear-gradient(90deg, #38bdf8 0%, #2563eb 100%)',
                  boxShadow: '0 4px 14px rgba(37, 99, 235, 0.3)',
                }}
              >
                Đăng nhập
              </Button>
              <Button
                component={RouterLink}
                to="/"
                variant="outlined"
                fullWidth
                size="large"
                sx={{
                  fontWeight: 700,
                  borderRadius: '12px',
                  py: 1.2,
                  color: isDark ? '#cbd5e1' : '#475569',
                  borderColor: isDark ? 'rgba(255,255,255,0.15)' : 'rgba(0,0,0,0.15)',
                }}
              >
                Quay về trang chủ
              </Button>
            </Stack>
          </Card>
        </Box>
      ) : (
        <Box sx={{ width: '100%', pt: { xs: 0.5, md: 1 }, pb: { xs: 3, md: 4 } }}>
          <Box sx={{ maxWidth: 1200, mx: 'auto' }}>
        {/* Header Navigation */}
        <Box sx={{ mb: 3 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
            <Button
              component={RouterLink}
              to="/"
              size="small"
              startIcon={<ArrowBackIcon sx={{ fontSize: '1rem !important' }} />}
              sx={{
                color: 'text.secondary',
                fontWeight: 700,
                fontSize: '0.8rem',
                p: '2px 8px',
                borderRadius: '8px',
                '&:hover': { color: 'primary.main', bgcolor: 'transparent' },
              }}
            >
              Trang chủ
            </Button>
            <Typography variant="caption" sx={{ color: 'text.secondary' }}>/</Typography>
            <Typography variant="caption" sx={{ color: 'primary.main', fontWeight: 800 }}>
              Hồ sơ & bảo mật
            </Typography>
          </Box>
          <Typography
            variant="h1"
            component="h1"
            sx={{
              fontWeight: 800,
              fontSize: { xs: '1.5rem', sm: '1.8rem', md: '2rem' },
              letterSpacing: '-0.02em',
            }}
          >
            Hồ sơ & bảo mật tài khoản
          </Typography>
          <Typography variant="body2" sx={{ color: 'text.secondary', mt: 0.5 }}>
            Quản lý định danh người chơi, thông tin liên lạc và bảo mật phiên đăng nhập.
          </Typography>
        </Box>

        {/* Quick Admin Navigation Alert if role is admin or owner */}
        {isUserAdmin && (
          <Alert
            severity="info"
            icon={<AdminIcon sx={{ color: '#ef4444' }} />}
            action={
              <Button
                component={RouterLink}
                to="/admin/ai-hub/quota-resets"
                color="inherit"
                size="small"
                startIcon={<SmartToyIcon sx={{ fontSize: 18 }} />}
                sx={{ fontWeight: 800, textTransform: 'none' }}
              >
                Mở AI Agent & Quota
              </Button>
            }
            sx={{
              mb: 3,
              borderRadius: '16px',
              flexWrap: { xs: 'wrap', sm: 'nowrap' },
              bgcolor: isDark ? 'rgba(239, 68, 68, 0.1)' : 'rgba(239, 68, 68, 0.06)',
              border: '1px solid rgba(239, 68, 68, 0.25)',
              color: isDark ? '#fca5a5' : '#b91c1c',
              '& .MuiAlert-icon': { color: '#ef4444' },
              '& .MuiAlert-message': { minWidth: 0, flex: '1 1 200px', wordBreak: 'break-word' },
              '& .MuiAlert-action': {
                pl: { xs: 0, sm: 2 },
                pt: { xs: 1, sm: 0 },
                ml: 'auto',
                alignItems: 'center',
              },
            }}
          >
            Tài khoản này có quyền <strong>Quản Trị Viên</strong>. Bạn có thể quản lý hạn ngạch AI Agent và phiên phân quyền người dùng.
          </Alert>
        )}

        <Grid container spacing={3}>
          {/* Left Column: Personal Profile & Edit Details */}
          <Grid item xs={12} md={6}>
            <Card
              sx={{
                borderRadius: '20px',
                mb: 3,
              }}
            >
              <CardContent sx={{ p: { xs: 2.5, sm: 3.5 } }}>
                {/* User Avatar & Headline */}
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 2.5, mb: 3 }}>
                  <Avatar
                    sx={{
                      width: 68,
                      height: 68,
                      fontSize: '1.6rem',
                      fontWeight: 900,
                      background: `linear-gradient(135deg, ${roleColor}, #6366f1)`,
                      color: '#ffffff',
                      boxShadow: `0 0 24px ${roleColor}40`,
                      border: `2px solid ${roleColor}50`,
                    }}
                  >
                    {user.displayName?.slice(0, 2).toUpperCase() || 'US'}
                  </Avatar>
                  <Box sx={{ minWidth: 0, flex: 1 }}>
                    <Typography variant="h6" sx={{ fontWeight: 800 }} noWrap>
                      {user.displayName || user.username}
                    </Typography>
                    <Typography variant="body2" sx={{ color: isDark ? '#94a3b8' : '#64748b' }} noWrap>
                      @{user.username}
                    </Typography>
                    <Chip
                      icon={<RoleIcon sx={{ fontSize: '1rem !important', color: `${roleColor} !important` }} />}
                      label={roleLabel}
                      size="small"
                      sx={{
                        mt: 0.8,
                        fontWeight: 800,
                        fontSize: '0.75rem',
                        bgcolor: `${roleColor}15`,
                        color: roleColor,
                        border: `1px solid ${roleColor}40`,
                      }}
                    />
                  </Box>
                </Box>

                <Divider sx={{ my: 2.5, borderColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)' }} />

                {/* Edit Profile Form */}
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.2, mb: 2 }}>
                  <PersonIcon sx={{ color: '#38bdf8', fontSize: 22 }} />
                  <Typography variant="subtitle1" sx={{ fontWeight: 800 }}>
                    Hồ sơ
                  </Typography>
                </Box>

                {profileMsg && (
                  <Alert severity={profileMsg.type} sx={getStatusAlertSx(isDark, profileMsg.type)}>
                    {profileMsg.text}
                  </Alert>
                )}

                <Box component="form" onSubmit={handleSaveProfile} sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
                  <TextField
                    label="Tên hiển thị"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    required
                    fullWidth
                    size="small"
                    sx={{
                      '& .MuiInputLabel-root': { fontWeight: 600 },
                      '& .MuiOutlinedInput-root': {
                        borderRadius: '12px',
                        '& fieldset': { borderColor: isDark ? 'rgba(148,163,184,0.34)' : 'rgba(100,116,139,0.35)' },
                        '&:hover fieldset': { borderColor: isDark ? '#7dd3fc' : '#2563eb' },
                        '&.Mui-focused fieldset': { borderWidth: 2 },
                      },
                      '& .MuiFormHelperText-root': {
                        mt: 0.8,
                        mx: 0.5,
                        fontSize: '0.78rem',
                        lineHeight: 1.45,
                        color: isDark ? '#cbd5e1' : '#475569',
                      },
                    }}
                    helperText="Hiển thị trên hệ thống và đấu trường"
                  />
                  <TextField
                    label="Email liên kết"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    fullWidth
                    size="small"
                    sx={{
                      '& .MuiInputLabel-root': { fontWeight: 600 },
                      '& .MuiOutlinedInput-root': {
                        borderRadius: '12px',
                        '& fieldset': { borderColor: isDark ? 'rgba(148,163,184,0.34)' : 'rgba(100,116,139,0.35)' },
                        '&:hover fieldset': { borderColor: isDark ? '#7dd3fc' : '#2563eb' },
                        '&.Mui-focused fieldset': { borderWidth: 2 },
                      },
                      '& .MuiFormHelperText-root': {
                        mt: 0.8,
                        mx: 0.5,
                        fontSize: '0.78rem',
                        lineHeight: 1.45,
                        color: isDark ? '#cbd5e1' : '#475569',
                      },
                    }}
                    helperText="Dùng cho thông báo và khôi phục tài khoản"
                  />

                  <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 1 }}>
                    <Button
                      type="submit"
                      variant="contained"
                      disabled={profileSaving}
                      startIcon={profileSaving ? <CircularProgress size={16} color="inherit" /> : null}
                      sx={{
                        fontWeight: 800,
                        textTransform: 'none',
                        px: 3,
                        py: 0.9,
                        borderRadius: '10px',
                        background: 'linear-gradient(90deg, #38bdf8 0%, #2563eb 100%)',
                      }}
                    >
                      {profileSaving ? 'Đang lưu…' : 'Lưu hồ sơ'}
                    </Button>
                  </Box>
                </Box>

                <Divider sx={{ my: 3, borderColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)' }} />

                {/* Account Metadata / Details */}
                <Typography
                  variant="caption"
                  sx={{
                    fontWeight: 900,
                    textTransform: 'uppercase',
                    letterSpacing: '0.08em',
                    color: isDark ? '#94a3b8' : '#64748b',
                    display: 'block',
                    mb: 1.5,
                  }}
                >
                  Tài khoản
                </Typography>

                <Stack spacing={1.5}>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 1 }}>
                    <Typography variant="body2" sx={{ color: isDark ? '#94a3b8' : '#64748b' }}>
                      Tên đăng nhập
                    </Typography>
                    <Typography variant="body2" sx={{ fontWeight: 700, fontFamily: 'monospace', wordBreak: 'break-all' }}>
                      {user.username}
                    </Typography>
                  </Box>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 1 }}>
                    <Typography variant="body2" sx={{ color: isDark ? '#94a3b8' : '#64748b' }}>
                      Trạng thái
                    </Typography>
                    <Chip
                      size="small"
                      label="Đã kích hoạt"
                      color="success"
                      sx={{ height: 22, fontSize: '0.72rem', fontWeight: 800 }}
                    />
                  </Box>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 1 }}>
                    <Typography variant="body2" sx={{ color: isDark ? '#94a3b8' : '#64748b' }}>
                      Đăng nhập gần đây
                    </Typography>
                    <Typography variant="caption" sx={{ color: isDark ? '#cbd5e1' : '#334155', fontWeight: 600 }}>
                      {user.lastLoginAt && !isNaN(new Date(user.lastLoginAt).getTime())
                        ? new Date(user.lastLoginAt).toLocaleString('vi-VN')
                        : 'Mới đăng ký'}
                    </Typography>
                  </Box>
                </Stack>
              </CardContent>
            </Card>
          </Grid>

          {/* Right Column: Security, Change Password & Session */}
          <Grid item xs={12} md={6}>
            {/* Card: Change Password */}
            <Card
              sx={{
                borderRadius: '20px',
                mb: 3,
              }}
            >
              <CardContent sx={{ p: { xs: 2.5, sm: 3.5 } }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.2, mb: 1 }}>
                  <LockIcon sx={{ color: '#38bdf8', fontSize: 22 }} />
                  <Typography variant="subtitle1" sx={{ fontWeight: 800 }}>
                    Đổi mật khẩu
                  </Typography>
                </Box>
                <Typography variant="body2" sx={{ color: isDark ? '#94a3b8' : '#64748b', mb: 2.5 }}>
                  Tối thiểu 8 ký tự, gồm chữ và số.
                </Typography>

                {passwordMsg && (
                  <Alert severity={passwordMsg.type} sx={getStatusAlertSx(isDark, passwordMsg.type)}>
                    {passwordMsg.text}
                  </Alert>
                )}

                <Box component="form" onSubmit={handleChangePassword} sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                  <TextField
                    label="Mật khẩu hiện tại"
                    type={showCurrentPassword ? 'text' : 'password'}
                    fullWidth
                    required
                    size="small"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    variant="outlined"
                    InputProps={{ endAdornment: <InputAdornment position="end"><IconButton edge="end" aria-label={showCurrentPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'} onClick={() => setShowCurrentPassword((value) => !value)}>{showCurrentPassword ? <VisibilityOffIcon /> : <VisibilityIcon />}</IconButton></InputAdornment> }}
                  />
                  <TextField
                    label="Mật khẩu mới"
                    type={showNewPassword ? 'text' : 'password'}
                    fullWidth
                    required
                    size="small"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    variant="outlined"
                    InputProps={{ endAdornment: <InputAdornment position="end"><IconButton edge="end" aria-label={showNewPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'} onClick={() => setShowNewPassword((value) => !value)}>{showNewPassword ? <VisibilityOffIcon /> : <VisibilityIcon />}</IconButton></InputAdornment> }}
                  />
                  <TextField
                    label="Xác nhận mật khẩu mới"
                    type={showConfirmPassword ? 'text' : 'password'}
                    fullWidth
                    required
                    size="small"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    variant="outlined"
                    InputProps={{ endAdornment: <InputAdornment position="end"><IconButton edge="end" aria-label={showConfirmPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'} onClick={() => setShowConfirmPassword((value) => !value)}>{showConfirmPassword ? <VisibilityOffIcon /> : <VisibilityIcon />}</IconButton></InputAdornment> }}
                  />
                  <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 1 }}>
                    <Button
                      type="submit"
                      variant="contained"
                      disabled={submittingPassword}
                      startIcon={submittingPassword ? <CircularProgress size={16} color="inherit" /> : null}
                      sx={{
                        fontWeight: 800,
                        textTransform: 'none',
                        px: 3,
                        py: 0.9,
                        borderRadius: '10px',
                        background: 'linear-gradient(90deg, #0284c7 0%, #2563eb 100%)',
                        boxShadow: '0 4px 14px rgba(37, 99, 235, 0.25)',
                      }}
                    >
                      {submittingPassword ? 'Đang cập nhật…' : 'Cập nhật mật khẩu'}
                    </Button>
                  </Box>
                </Box>
              </CardContent>
            </Card>

            {/* Card: Session Security & Logout */}
            <Card
              sx={{
                borderRadius: '20px',
              }}
            >
              <CardContent sx={{ p: { xs: 2.5, sm: 3.5 } }}>
                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 1, mb: 2 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.2 }}>
                    <SecurityIcon sx={{ color: '#10b981', fontSize: 22 }} />
                    <Typography variant="subtitle1" sx={{ fontWeight: 800 }}>
                      Phiên & thiết bị
                    </Typography>
                  </Box>
                  <Chip
                    icon={<ShieldIcon sx={{ fontSize: '0.85rem !important' }} />}
                    size="small"
                    label="Phiên được bảo vệ"
                    color="success"
                    variant="outlined"
                    sx={{ fontWeight: 800, fontSize: '0.7rem' }}
                  />
                </Box>

                <Typography variant="body2" sx={{ color: isDark ? '#94a3b8' : '#64748b', mb: 2.5 }}>
                  Đăng xuất để thu hồi tất cả các phiên làm việc trên trình duyệt này.
                </Typography>

                <Box
                  sx={{
                    p: 2,
                    mb: 2.5,
                    borderRadius: '12px',
                    bgcolor: isDark ? 'rgba(255,255,255,0.03)' : '#f1f5f9',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 1.5,
                  }}
                >
                  <FingerprintIcon sx={{ color: '#38bdf8' }} />
                  <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Typography variant="caption" sx={{ color: isDark ? '#94a3b8' : '#475569', display: 'block' }}>
                      Thiết bị hiện tại
                    </Typography>
                    <Typography variant="body2" sx={{ fontWeight: 700 }} noWrap>
                      {navigator.userAgent.includes('Windows') ? 'Windows' : 'Thiết bị người dùng'} • {navigator.language || 'vi-VN'}
                    </Typography>
                  </Box>
                  <Chip
                    label="Đang hoạt động"
                    size="small"
                    sx={{
                      fontWeight: 800,
                      fontSize: '0.68rem',
                      height: 20,
                      bgcolor: isDark ? 'rgba(16, 185, 129, 0.2)' : 'rgba(6, 95, 70, 0.12)',
                      color: isDark ? '#6ee7b7' : '#065f46',
                    }}
                  />
                </Box>

                <Button
                  variant="outlined"
                  color="error"
                  startIcon={<LogoutIcon />}
                  onClick={handleLogout}
                  sx={{
                    fontWeight: 800,
                    textTransform: 'none',
                    borderRadius: '10px',
                    px: 2.5,
                    borderColor: 'rgba(239, 68, 68, 0.4)',
                    '&:hover': {
                      borderColor: '#ef4444',
                      bgcolor: 'rgba(239, 68, 68, 0.08)',
                    },
                  }}
                >
                  Đăng xuất toàn bộ phiên
                </Button>
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      </Box>
    </Box>
      )}
      <AuthModal open={authModalOpen} onClose={() => setAuthModalOpen(false)} defaultTab="login" />
    </>
  );
};

export default UserAccountPage;
