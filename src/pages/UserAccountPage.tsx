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
  Container,
  IconButton,
  InputAdornment,
  Tooltip,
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
  Cake as CakeIcon,
  AutoAwesome as AutoAwesomeIcon,
} from '@mui/icons-material';
import { Link as RouterLink, useNavigate } from 'react-router-dom';
import { useAuth } from '@/lib/auth-context';
import { api, getApiErrorMessage } from '@/services/api';
import { validateProfile } from '@/lib/account-policy';
import { readBirthDate, saveBirthDate, birthProfile } from '@/features/daylight/services/dayFortune';

export const UserAccountPage: React.FC = () => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const navigate = useNavigate();
  const { user, isAuthenticated, logout, saveProfile } = useAuth();

  // Profile Edit state
  const [displayName, setDisplayName] = useState(user?.displayName || '');
  const [email, setEmail] = useState(user?.email || '');
  const [birthDay, setBirthDay] = useState('');
  const [birthMonth, setBirthMonth] = useState('');
  const [birthYear, setBirthYear] = useState('');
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
      const birth = readBirthDate(user.id);
      setBirthDay(birth.day != null ? String(birth.day) : '');
      setBirthMonth(birth.month != null ? String(birth.month) : '');
      setBirthYear(birth.year != null ? String(birth.year) : '');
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

    // Kiểm tra tính hợp lệ của ngày, tháng, năm sinh nếu có nhập (tùy chọn)
    const numDay = birthDay.trim() ? Number(birthDay.trim()) : null;
    const numMonth = birthMonth.trim() ? Number(birthMonth.trim()) : null;
    const numYear = birthYear.trim() ? Number(birthYear.trim()) : null;

    if (numDay !== null && (isNaN(numDay) || numDay < 1 || numDay > 31)) {
      setProfileMsg({ type: 'error', text: 'Ngày sinh không hợp lệ (nhập từ 1 đến 31 hoặc để trống).' });
      return;
    }
    if (numMonth !== null && (isNaN(numMonth) || numMonth < 1 || numMonth > 12)) {
      setProfileMsg({ type: 'error', text: 'Tháng sinh không hợp lệ (nhập từ 1 đến 12 hoặc để trống).' });
      return;
    }
    if (numYear !== null && (isNaN(numYear) || numYear < 1900 || numYear > 2026)) {
      setProfileMsg({ type: 'error', text: 'Năm sinh không hợp lệ (nhập từ 1900 đến 2026 hoặc để trống).' });
      return;
    }
    if (numDay !== null && numMonth !== null) {
      const checkYear = numYear ?? 2024;
      const maxDaysInMonth = new Date(checkYear, numMonth, 0).getDate();
      if (numDay > maxDaysInMonth) {
        setProfileMsg({ type: 'error', text: `Tháng ${numMonth}${numYear ? `/${numYear}` : ''} chỉ có tối đa ${maxDaysInMonth} ngày.` });
        return;
      }
    }

    try {
      setProfileSaving(true);
      const result = await saveProfile(checked.value);
      if (!result.success) {
        setProfileMsg({ type: 'error', text: result.message });
        return;
      }

      // Lưu ngày tháng năm sinh vào storage đồng bộ với hệ thống gieo quẻ
      if (user) {
        saveBirthDate(user.id, {
          day: numDay,
          month: numMonth,
          year: numYear,
        });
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
      const token = localStorage.getItem('anima_cloud_token');
      if (!token) {
        setPasswordMsg({ type: 'error', text: 'Bạn cần đăng nhập để đổi mật khẩu tài khoản.' });
        return;
      }

      await api.post(
        '/auth/profile/change-password',
        {
          current_password: currentPassword,
          new_password: newPassword,
        },
        {
          headers: { Authorization: `Bearer ${token}` },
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

  const roleColor = user?.role === 'admin' ? '#ef4444' : user?.role === 'developer' ? '#38bdf8' : '#10b981';
  const roleLabel =
    user?.role === 'admin'
      ? 'Quản Trị Viên (Admin)'
      : user?.role === 'developer'
        ? 'Nhà Phát Triển (Dev)'
        : 'Thành Viên (Member)';
  const RoleIcon = user?.role === 'admin' ? AdminIcon : user?.role === 'developer' ? CodeIcon : CheckCircleIcon;

  return (
    <Box
      sx={{
        minHeight: '100vh',
        bgcolor: isDark ? '#090d16' : '#f8fafc',
        color: isDark ? '#f8fafc' : '#0f172a',
        py: 4,
        px: { xs: 2, md: 4 },
      }}
    >
      <Container maxWidth="lg">
        {/* Header Navigation */}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 4 }}>
          <Tooltip title="Về trang chủ" arrow>
            <IconButton
              component={RouterLink}
              to="/"
              sx={{
                bgcolor: isDark ? 'rgba(30, 41, 59, 0.7)' : 'rgba(241, 245, 249, 0.9)',
                border: `1px solid ${isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)'}`,
                color: isDark ? '#cbd5e1' : '#475569',
                '&:hover': { bgcolor: isDark ? 'rgba(51, 65, 85, 0.9)' : '#e2e8f0' },
              }}
            >
              <ArrowBackIcon />
            </IconButton>
          </Tooltip>
          <Box>
            <Typography variant="h5" sx={{ fontWeight: 900, letterSpacing: '-0.02em' }}>
              Hồ sơ & bảo mật
            </Typography>
          </Box>
        </Box>

        <Grid container spacing={3}>
          {/* Left Column: Personal Profile & Edit Details */}
          <Grid item xs={12} md={6}>
            <Card
              sx={{
                bgcolor: isDark ? 'rgba(15, 23, 42, 0.85)' : '#ffffff',
                border: `1px solid ${isDark ? 'rgba(255, 255, 255, 0.1)' : 'rgba(226, 232, 240, 0.8)'}`,
                borderRadius: '20px',
                boxShadow: isDark ? '0 10px 30px rgba(0,0,0,0.5)' : '0 4px 20px rgba(0,0,0,0.05)',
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
                    {user?.displayName?.slice(0, 2).toUpperCase() || 'US'}
                  </Avatar>
                  <Box sx={{ minWidth: 0, flex: 1 }}>
                    <Typography variant="h6" sx={{ fontWeight: 800 }} noWrap>
                      {user?.displayName || 'Khách'}
                    </Typography>
                    <Typography variant="body2" sx={{ color: isDark ? '#94a3b8' : '#64748b' }} noWrap>
                      @{user?.username || 'guest'}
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
                  <Alert severity={profileMsg.type} sx={{ mb: 2.5, borderRadius: '12px' }}>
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

                  {/* Nhóm Ngày / Tháng / Năm sinh (Tùy chọn - Dùng cho Gieo quẻ & Tử vi) */}
                  <Box
                    sx={{
                      p: 2,
                      borderRadius: '14px',
                      bgcolor: isDark ? 'rgba(30, 41, 59, 0.45)' : 'rgba(241, 245, 249, 0.65)',
                      border: `1px dashed ${isDark ? 'rgba(148, 163, 184, 0.25)' : 'rgba(148, 163, 184, 0.4)'}`,
                    }}
                  >
                    <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1.5, flexWrap: 'wrap', gap: 1 }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <CakeIcon sx={{ color: '#f59e0b', fontSize: 20 }} />
                        <Typography variant="body2" sx={{ fontWeight: 700, color: isDark ? '#f8fafc' : '#0f172a' }}>
                          Ngày, tháng, năm sinh
                        </Typography>
                        <Chip
                          size="small"
                          label="Tùy chọn"
                          sx={{
                            height: 20,
                            fontSize: '0.68rem',
                            fontWeight: 700,
                            bgcolor: isDark ? 'rgba(148,163,184,0.15)' : 'rgba(100,116,139,0.12)',
                            color: isDark ? '#94a3b8' : '#64748b',
                          }}
                        />
                      </Box>
                      {birthYear.trim() && birthProfile(Number(birthYear)) && (() => {
                        const prof = birthProfile(Number(birthYear))!;
                        return (
                          <Chip
                            size="small"
                            icon={<AutoAwesomeIcon sx={{ fontSize: '13px !important', color: '#f59e0b !important' }} />}
                            label={`Tuổi ${prof.animal} ${prof.emoji} • Mệnh ${prof.element} (${prof.napAm})`}
                            sx={{
                              height: 22,
                              fontSize: '0.72rem',
                              fontWeight: 700,
                              bgcolor: isDark ? 'rgba(245, 158, 11, 0.15)' : 'rgba(245, 158, 11, 0.12)',
                              color: isDark ? '#fbbf24' : '#b45309',
                              border: `1px solid ${isDark ? 'rgba(245, 158, 11, 0.3)' : 'rgba(245, 158, 11, 0.25)'}`,
                            }}
                          />
                        );
                      })()}
                    </Box>

                    <Grid container spacing={1.5}>
                      <Grid item xs={4}>
                        <TextField
                          label="Ngày sinh"
                          placeholder="VD: 15"
                          size="small"
                          fullWidth
                          value={birthDay}
                          onChange={(e) => {
                            const val = e.target.value.replace(/\D/g, '').slice(0, 2);
                            setBirthDay(val);
                          }}
                          inputProps={{ inputMode: 'numeric', maxLength: 2 }}
                          sx={{
                            '& .MuiInputLabel-root': { fontSize: '0.82rem', fontWeight: 600 },
                            '& .MuiOutlinedInput-root': {
                              borderRadius: '10px',
                              bgcolor: isDark ? 'rgba(15, 23, 42, 0.5)' : '#ffffff',
                            },
                          }}
                        />
                      </Grid>
                      <Grid item xs={4}>
                        <TextField
                          label="Tháng sinh"
                          placeholder="VD: 8"
                          size="small"
                          fullWidth
                          value={birthMonth}
                          onChange={(e) => {
                            const val = e.target.value.replace(/\D/g, '').slice(0, 2);
                            setBirthMonth(val);
                          }}
                          inputProps={{ inputMode: 'numeric', maxLength: 2 }}
                          sx={{
                            '& .MuiInputLabel-root': { fontSize: '0.82rem', fontWeight: 600 },
                            '& .MuiOutlinedInput-root': {
                              borderRadius: '10px',
                              bgcolor: isDark ? 'rgba(15, 23, 42, 0.5)' : '#ffffff',
                            },
                          }}
                        />
                      </Grid>
                      <Grid item xs={4}>
                        <TextField
                          label="Năm sinh"
                          placeholder="VD: 1996"
                          size="small"
                          fullWidth
                          value={birthYear}
                          onChange={(e) => {
                            const val = e.target.value.replace(/\D/g, '').slice(0, 4);
                            setBirthYear(val);
                          }}
                          inputProps={{ inputMode: 'numeric', maxLength: 4 }}
                          sx={{
                            '& .MuiInputLabel-root': { fontSize: '0.82rem', fontWeight: 600 },
                            '& .MuiOutlinedInput-root': {
                              borderRadius: '10px',
                              bgcolor: isDark ? 'rgba(15, 23, 42, 0.5)' : '#ffffff',
                            },
                          }}
                        />
                      </Grid>
                    </Grid>

                    <Typography
                      variant="caption"
                      sx={{
                        display: 'block',
                        mt: 1.2,
                        fontSize: '0.74rem',
                        lineHeight: 1.45,
                        color: isDark ? '#94a3b8' : '#64748b',
                      }}
                    >
                      💡 Không bắt buộc nhập cả 3 trường. Bạn có thể chỉ nhập năm sinh để xem Can Chi & Ngũ hành, nhập ngày/tháng để gieo quẻ vận khí hàng ngày, hoặc để trống.
                    </Typography>
                  </Box>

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
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Typography variant="body2" sx={{ color: isDark ? '#94a3b8' : '#64748b' }}>
                      Tên đăng nhập
                    </Typography>
                    <Typography variant="body2" sx={{ fontWeight: 700, fontFamily: 'monospace' }}>
                      {user?.username || 'guest'}
                    </Typography>
                  </Box>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Typography variant="body2" sx={{ color: isDark ? '#94a3b8' : '#64748b' }}>
                      Trạng thái
                    </Typography>
                    <Chip
                      size="small"
                      label={isAuthenticated ? 'Đã kích hoạt' : 'Chưa đăng nhập'}
                      color={isAuthenticated ? 'success' : 'default'}
                      sx={{ height: 22, fontSize: '0.72rem', fontWeight: 800 }}
                    />
                  </Box>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Typography variant="body2" sx={{ color: isDark ? '#94a3b8' : '#64748b' }}>
                      Đăng nhập gần đây
                    </Typography>
                    <Typography variant="caption" sx={{ color: isDark ? '#cbd5e1' : '#334155', fontWeight: 600 }}>
                      {user?.lastLoginAt && !isNaN(new Date(user.lastLoginAt).getTime())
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
                bgcolor: isDark ? 'rgba(15, 23, 42, 0.85)' : '#ffffff',
                border: `1px solid ${isDark ? 'rgba(255, 255, 255, 0.1)' : 'rgba(226, 232, 240, 0.8)'}`,
                borderRadius: '20px',
                boxShadow: isDark ? '0 10px 30px rgba(0,0,0,0.5)' : '0 4px 20px rgba(0,0,0,0.05)',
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
                  <Alert severity={passwordMsg.type} sx={{ mb: 2.5, borderRadius: '12px' }}>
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
                bgcolor: isDark ? 'rgba(15, 23, 42, 0.85)' : '#ffffff',
                border: `1px solid ${isDark ? 'rgba(255, 255, 255, 0.1)' : 'rgba(226, 232, 240, 0.8)'}`,
                borderRadius: '20px',
                boxShadow: isDark ? '0 10px 30px rgba(0,0,0,0.5)' : '0 4px 20px rgba(0,0,0,0.05)',
              }}
            >
              <CardContent sx={{ p: { xs: 2.5, sm: 3.5 } }}>
                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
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
                  Đăng xuất để thu hồi phiên trên trình duyệt này.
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
                    <Typography variant="caption" sx={{ color: isDark ? '#94a3b8' : '#64748b', display: 'block' }}>
                      Thiết bị hiện tại
                    </Typography>
                    <Typography variant="body2" sx={{ fontWeight: 700 }} noWrap>
                      {navigator.userAgent.includes('Windows') ? 'Windows' : 'Thiết bị người dùng'} • {navigator.language || 'vi-VN'}
                    </Typography>
                  </Box>
                  <Chip label="Đang hoạt động" color="success" size="small" sx={{ fontWeight: 800, fontSize: '0.68rem', height: 20 }} />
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
                  Đăng xuất
                </Button>
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      </Container>
    </Box>
  );
};

export default UserAccountPage;
