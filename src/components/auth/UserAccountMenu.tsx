import React, { useState } from 'react';
import {
  Box,
  Typography,
  Avatar,
  Popover,
  Divider,
  MenuItem,
  ListItemIcon,
  ListItemText,
  Chip,
  Tooltip,
  useTheme,
} from '@mui/material';
import {
  PersonOutline as PersonIcon,
  LogoutOutlined as LogoutIcon,
  VerifiedUserOutlined as VerifiedIcon,
  AdminPanelSettings as AdminIcon,
  AccessTimeOutlined as TimeIcon,
  FavoriteBorder as HeartIcon,
  SmartToyOutlined as SmartToyIcon,
  ManageAccountsOutlined as ManageAccountsIcon,
  DashboardOutlined as DashboardIcon,
  AccountTreeOutlined as AccountTreeIcon,
} from '@mui/icons-material';
import { useAuth } from '@/lib/auth-context';
import { useAiHubAuth } from '@/features/ai-hub/auth-context';
import { useLanguage } from '@/lib/language-context';
import { useNavigate } from 'react-router-dom';
import { AuthModal } from './AuthModal';

export const UserAccountMenu: React.FC = () => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const { lang } = useLanguage();
  const navigate = useNavigate();
  const { user, isAuthenticated, logout } = useAuth();
  const { isAdmin: isAiHubAdmin } = useAiHubAuth();

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalTab, setAuthModalTab] = useState<'login' | 'register'>('login');
  const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null);

  const handleOpenMenu = (event: React.MouseEvent<HTMLElement>) => {
    setAnchorEl(event.currentTarget);
  };

  const handleCloseMenu = () => {
    setAnchorEl(null);
  };

  const handleOpenAuth = (tab: 'login' | 'register') => {
    setAuthModalTab(tab);
    setAuthModalOpen(true);
  };

  const handleLogout = () => {
    handleCloseMenu();
    logout();
  };

  // Generate a distinct gradient color based on user displayName/username
  const avatarInitials = user ? (user.displayName || user.username).slice(0, 2).toUpperCase() : '';
  const isUserAdmin = Boolean(user && (user.isAdmin || user.role === 'admin' || user.role === 'owner'));

  return (
    <>
      {isAuthenticated && user ? (
        /* Logged In User Pill */
        <>
          <Tooltip
            title={lang === 'vi' ? `Hồ sơ: ${user.displayName || user.username}` : `Profile: ${user.displayName || user.username}`}
            arrow
          >
            <Box
              role="button"
              tabIndex={0}
              onClick={handleOpenMenu}
              onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && handleOpenMenu(e as unknown as React.MouseEvent<HTMLElement>)}
              aria-label="User profile menu"
              sx={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 0.8,
                p: '3px',
                pr: { xs: '3px', sm: 1.2 },
                borderRadius: '10px',
                cursor: 'pointer',
                userSelect: 'none',
                bgcolor: isDark ? 'rgba(30, 41, 59, 0.75)' : 'rgba(241, 245, 249, 0.9)',
                border: `1px solid ${isDark ? 'rgba(56, 189, 248, 0.35)' : 'rgba(37, 99, 235, 0.25)'}`,
                transition: 'all 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
                '&:hover': {
                  transform: 'scale(1.04)',
                  bgcolor: isDark ? 'rgba(30, 41, 59, 0.95)' : 'rgba(255, 255, 255, 1)',
                  borderColor: isDark ? '#38bdf8' : '#2563eb',
                  boxShadow: isDark
                    ? '0 4px 14px rgba(56, 189, 248, 0.25)'
                    : '0 4px 14px rgba(37, 99, 235, 0.15)',
                },
              }}
            >
              {/* Avatar with Online Pulse Indicator */}
              <Box sx={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                <Avatar
                  sx={{
                    width: 24,
                    height: 24,
                    fontSize: '0.7rem',
                    fontWeight: 900,
                    background:
                      isUserAdmin
                        ? 'linear-gradient(135deg, #ef4444, #f59e0b)'
                        : 'linear-gradient(135deg, #38bdf8, #818cf8)',
                    color: '#ffffff',
                    boxShadow: isUserAdmin ? '0 0 10px rgba(239, 68, 68, 0.4)' : 'none',
                  }}
                >
                  {avatarInitials}
                </Avatar>
                <Box
                  sx={{
                    position: 'absolute',
                    bottom: -1,
                    right: -1,
                    width: 7,
                    height: 7,
                    borderRadius: '50%',
                    bgcolor: '#10b981',
                    border: `1.5px solid ${isDark ? '#0f172a' : '#ffffff'}`,
                  }}
                />
              </Box>

              <Typography
                variant="body2"
                noWrap
                sx={{
                  display: { xs: 'none', sm: 'block' },
                  fontWeight: 700,
                  fontSize: '0.78rem',
                  color: isDark ? '#f1f5f9' : '#0f172a',
                  maxWidth: 90,
                }}
              >
                {user.displayName || user.username}
              </Typography>
            </Box>
          </Tooltip>

          {/* User Popover Profile Details */}
          <Popover
            open={Boolean(anchorEl)}
            anchorEl={anchorEl}
            onClose={handleCloseMenu}
            anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
            transformOrigin={{ vertical: 'top', horizontal: 'right' }}
            PaperProps={{
              sx: {
                width: 300,
                p: 2,
                borderRadius: '20px',
                bgcolor: isDark ? 'rgba(15, 23, 42, 0.96)' : 'rgba(255, 255, 255, 0.98)',
                backdropFilter: 'blur(20px)',
                border: `1px solid ${isDark ? 'rgba(255, 255, 255, 0.12)' : 'rgba(226, 232, 240, 0.85)'}`,
                boxShadow: isDark
                  ? '0 16px 40px rgba(0, 0, 0, 0.55)'
                  : '0 16px 40px rgba(15, 23, 42, 0.14)',
              },
            }}
          >
            {/* Profile Header */}
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.2, mb: 1.5 }}>
              <Avatar
                sx={{
                  width: 44,
                  height: 44,
                  fontSize: '1.05rem',
                  fontWeight: 900,
                  background:
                    isUserAdmin
                      ? 'linear-gradient(135deg, #ef4444, #f59e0b)'
                      : 'linear-gradient(135deg, #38bdf8, #6366f1)',
                  color: '#ffffff',
                  boxShadow: isUserAdmin ? '0 0 16px rgba(239, 68, 68, 0.45)' : 'none',
                  border: isUserAdmin ? '2px solid rgba(248, 113, 113, 0.6)' : 'none',
                }}
              >
                {avatarInitials}
              </Avatar>
              <Box sx={{ minWidth: 0, flex: 1 }}>
                <Typography variant="subtitle2" noWrap sx={{ fontWeight: 800, fontSize: '0.92rem' }}>
                  {user.displayName}
                </Typography>
                <Typography variant="caption" noWrap sx={{ color: isDark ? '#94a3b8' : '#64748b', display: 'block' }}>
                  {user.email}
                </Typography>
                <Chip
                  size="small"
                  icon={
                    isUserAdmin ? (
                      <AdminIcon sx={{ fontSize: '0.82rem !important', color: '#ef4444 !important' }} />
                    ) : (
                      <VerifiedIcon sx={{ fontSize: '0.75rem !important' }} />
                    )
                  }
                  label={
                    isUserAdmin
                      ? (lang === 'vi' ? 'Quản Trị Viên (Admin)' : 'Administrator')
                      : user.role === 'developer'
                        ? 'Developer Pro'
                        : (lang === 'vi' ? 'Thành viên' : 'Member')
                  }
                  sx={{
                    height: 20,
                    fontSize: '0.66rem',
                    fontWeight: 900,
                    mt: 0.5,
                    bgcolor:
                      isUserAdmin
                        ? 'rgba(239, 68, 68, 0.18)'
                        : user.role === 'developer'
                          ? 'rgba(56, 189, 248, 0.15)'
                          : isDark
                            ? 'rgba(56, 189, 248, 0.15)'
                            : 'rgba(37, 99, 235, 0.1)',
                    color:
                      isUserAdmin
                        ? '#f87171'
                        : user.role === 'developer'
                          ? '#38bdf8'
                          : isDark
                            ? '#38bdf8'
                            : '#2563eb',
                    border: isUserAdmin ? '1px solid rgba(239, 68, 68, 0.45)' : 'none',
                  }}
                />
              </Box>
            </Box>

            {/* Active Time */}
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.8, color: isDark ? '#94a3b8' : '#64748b', px: 0.5, mb: 1 }}>
              <TimeIcon sx={{ fontSize: 15, color: '#38bdf8' }} />
              <Typography variant="caption" sx={{ fontSize: '0.74rem' }}>
                {lang === 'vi' ? 'Đăng nhập: ' : 'Active: '}
                {user.lastLoginAt && !isNaN(new Date(user.lastLoginAt).getTime())
                  ? new Date(user.lastLoginAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                  : new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </Typography>
            </Box>

            <Divider sx={{ my: 1, borderColor: isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)' }} />

            {/* Cá Nhân */}
            <Typography
              variant="caption"
              sx={{
                px: 1,
                pt: 0.5,
                pb: 0.4,
                display: 'block',
                fontWeight: 800,
                fontSize: '0.68rem',
                textTransform: 'uppercase',
                letterSpacing: '0.06em',
                color: isDark ? '#64748b' : '#94a3b8',
              }}
            >
              {lang === 'vi' ? 'Tài khoản' : 'Account'}
            </Typography>

            <MenuItem
              onClick={() => {
                handleCloseMenu();
                navigate('/account');
              }}
              sx={{
                borderRadius: '10px',
                py: 0.8,
                color: isDark ? '#e2e8f0' : '#0f172a',
                '&:hover': { bgcolor: isDark ? 'rgba(56, 189, 248, 0.12)' : 'rgba(37, 99, 235, 0.08)' },
              }}
            >
              <ListItemIcon sx={{ color: isDark ? '#38bdf8' : '#2563eb', minWidth: 32 }}>
                <PersonIcon sx={{ fontSize: 18 }} />
              </ListItemIcon>
              <ListItemText
                primary={lang === 'vi' ? 'Hồ sơ & bảo mật' : 'Profile & Security'}
                primaryTypographyProps={{ fontSize: '0.82rem', fontWeight: 700 }}
              />
            </MenuItem>

            {isUserAdmin && (
              <>
                <Divider sx={{ my: 1, borderColor: isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)' }} />
                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', px: 1, pt: 0.5, pb: 0.4 }}>
                  <Typography
                    variant="caption"
                    sx={{
                      display: 'block',
                      fontWeight: 800,
                      fontSize: '0.68rem',
                      textTransform: 'uppercase',
                      letterSpacing: '0.06em',
                      color: '#f87171',
                    }}
                  >
                    {lang === 'vi' ? 'Quản trị' : 'Administration'}
                  </Typography>
                  {!isAiHubAdmin && (
                    <Chip
                      size="small"
                      label={lang === 'vi' ? 'Cần xác thực' : 'Auth required'}
                      sx={{
                        height: 18,
                        fontSize: '0.62rem',
                        fontWeight: 800,
                        bgcolor: 'rgba(239, 68, 68, 0.14)',
                        color: '#ef4444',
                        border: '1px solid rgba(239, 68, 68, 0.3)',
                      }}
                    />
                  )}
                </Box>

                {/* Quản lý AI Agent & Quota */}
                <MenuItem
                  onClick={() => {
                    handleCloseMenu();
                    navigate('/admin/ai-hub/quota-resets');
                  }}
                  sx={{
                    borderRadius: '10px',
                    py: 0.8,
                    color: isDark ? '#f1f5f9' : '#0f172a',
                    '&:hover': { bgcolor: isDark ? 'rgba(56, 189, 248, 0.12)' : 'rgba(37, 99, 235, 0.08)' },
                  }}
                >
                  <ListItemIcon sx={{ color: '#38bdf8', minWidth: 32 }}>
                    <SmartToyIcon sx={{ fontSize: 19 }} />
                  </ListItemIcon>
                  <ListItemText
                    primary={lang === 'vi' ? 'AI Agent & Quota' : 'AI Agents & Quota'}
                    secondary={
                      isAiHubAdmin
                        ? (lang === 'vi' ? 'Codex · Antigravity · Cursor' : 'Schedules & telemetry')
                        : (lang === 'vi' ? 'Yêu cầu mật khẩu Quản trị' : 'Admin password required')
                    }
                    primaryTypographyProps={{ fontSize: '0.82rem', fontWeight: 700 }}
                    secondaryTypographyProps={{
                      fontSize: '0.7rem',
                      color: isAiHubAdmin ? (isDark ? '#94a3b8' : '#64748b') : '#ef4444',
                      fontWeight: isAiHubAdmin ? 400 : 600,
                    }}
                  />
                </MenuItem>

                {/* Quản lý Users & Phân quyền */}
                <MenuItem
                  onClick={() => {
                    handleCloseMenu();
                    navigate('/admin/ai-hub/users');
                  }}
                  sx={{
                    borderRadius: '10px',
                    py: 0.8,
                    color: isDark ? '#f1f5f9' : '#0f172a',
                    '&:hover': { bgcolor: isDark ? 'rgba(239, 68, 68, 0.12)' : 'rgba(239, 68, 68, 0.08)' },
                  }}
                >
                  <ListItemIcon sx={{ color: '#ef4444', minWidth: 32 }}>
                    <ManageAccountsIcon sx={{ fontSize: 19 }} />
                  </ListItemIcon>
                  <ListItemText
                    primary={lang === 'vi' ? 'Người dùng & vai trò' : 'Users & Access Control'}
                    secondary={
                      isAiHubAdmin
                        ? (lang === 'vi' ? 'Phân quyền, khóa/mở khóa' : 'Roles & player state')
                        : (lang === 'vi' ? 'Yêu cầu mật khẩu Quản trị' : 'Admin password required')
                    }
                    primaryTypographyProps={{ fontSize: '0.82rem', fontWeight: 700 }}
                    secondaryTypographyProps={{
                      fontSize: '0.7rem',
                      color: isAiHubAdmin ? (isDark ? '#94a3b8' : '#64748b') : '#ef4444',
                      fontWeight: isAiHubAdmin ? 400 : 600,
                    }}
                  />
                </MenuItem>

                {/* Bảng Điều Khiển AI Gateway */}
                <MenuItem
                  onClick={() => {
                    handleCloseMenu();
                    navigate('/admin/ai-hub');
                  }}
                  sx={{
                    borderRadius: '10px',
                    py: 0.8,
                    color: isDark ? '#f1f5f9' : '#0f172a',
                    '&:hover': { bgcolor: isDark ? 'rgba(168, 85, 247, 0.12)' : 'rgba(168, 85, 247, 0.08)' },
                  }}
                >
                  <ListItemIcon sx={{ color: '#a855f7', minWidth: 32 }}>
                    <DashboardIcon sx={{ fontSize: 19 }} />
                  </ListItemIcon>
                  <ListItemText
                    primary={lang === 'vi' ? 'Tổng quan AI Gateway' : 'AI Gateway Console'}
                    secondary={
                      isAiHubAdmin
                        ? (lang === 'vi' ? 'Providers · Combos · Gateway Keys' : 'Providers · Combos · Gateway Keys')
                        : (lang === 'vi' ? 'Yêu cầu mật khẩu Quản trị' : 'Admin password required')
                    }
                    primaryTypographyProps={{ fontSize: '0.82rem', fontWeight: 700 }}
                    secondaryTypographyProps={{
                      fontSize: '0.7rem',
                      color: isAiHubAdmin ? (isDark ? '#94a3b8' : '#64748b') : '#ef4444',
                      fontWeight: isAiHubAdmin ? 400 : 600,
                    }}
                  />
                </MenuItem>

                {/* AgentFlow Orchestrator */}
                <MenuItem
                  onClick={() => {
                    handleCloseMenu();
                    navigate('/admin/agentflow');
                  }}
                  sx={{
                    borderRadius: '10px',
                    py: 0.8,
                    color: isDark ? '#f1f5f9' : '#0f172a',
                    '&:hover': { bgcolor: isDark ? 'rgba(56, 189, 248, 0.12)' : 'rgba(37, 99, 235, 0.08)' },
                  }}
                >
                  <ListItemIcon sx={{ color: '#0ea5e9', minWidth: 32 }}>
                    <AccountTreeIcon sx={{ fontSize: 19 }} />
                  </ListItemIcon>
                  <ListItemText
                    primary="AgentFlow Orchestrator"
                    secondary={
                      isAiHubAdmin
                        ? (lang === 'vi' ? 'Điều phối Agent & Workflow' : 'Agents · Workflows · Runs')
                        : (lang === 'vi' ? 'Yêu cầu mật khẩu Quản trị' : 'Admin password required')
                    }
                    primaryTypographyProps={{ fontSize: '0.82rem', fontWeight: 700 }}
                    secondaryTypographyProps={{
                      fontSize: '0.7rem',
                      color: isAiHubAdmin ? (isDark ? '#94a3b8' : '#64748b') : '#ef4444',
                      fontWeight: isAiHubAdmin ? 400 : 600,
                    }}
                  />
                </MenuItem>

                {/* Xưởng Tình Yêu */}
                <MenuItem
                  onClick={() => {
                    handleCloseMenu();
                    navigate('/love-lab');
                  }}
                  sx={{
                    borderRadius: '10px',
                    py: 0.8,
                    color: isDark ? '#f1f5f9' : '#0f172a',
                    '&:hover': { bgcolor: isDark ? 'rgba(244, 63, 94, 0.12)' : 'rgba(244, 63, 94, 0.08)' },
                  }}
                >
                  <ListItemIcon sx={{ color: '#f43f5e', minWidth: 32 }}>
                    <HeartIcon sx={{ fontSize: 19 }} />
                  </ListItemIcon>
                  <ListItemText
                    primary={lang === 'vi' ? 'Xưởng Tình Yêu (Love Lab)' : 'Love Lab Studio'}
                    secondary={lang === 'vi' ? 'Thiết kế kịch bản & trải nghiệm' : 'Interactive stories'}
                    primaryTypographyProps={{ fontSize: '0.82rem', fontWeight: 700 }}
                    secondaryTypographyProps={{ fontSize: '0.7rem', color: isDark ? '#94a3b8' : '#64748b' }}
                  />
                </MenuItem>
              </>
            )}

            {/* Logout Action */}
            <MenuItem
              onClick={handleLogout}
              sx={{
                borderRadius: '10px',
                py: 0.8,
                color: '#ef4444',
                '&:hover': { bgcolor: isDark ? 'rgba(239, 68, 68, 0.12)' : 'rgba(239, 68, 68, 0.08)' },
              }}
            >
              <ListItemIcon sx={{ color: '#ef4444', minWidth: 32 }}>
                <LogoutIcon sx={{ fontSize: 18 }} />
              </ListItemIcon>
              <ListItemText
                primary={lang === 'vi' ? 'Đăng xuất tài khoản' : 'Sign Out'}
                primaryTypographyProps={{ fontSize: '0.82rem', fontWeight: 700 }}
              />
            </MenuItem>
          </Popover>
        </>
      ) : (
        /* Not Logged In Icon Button */
        <Tooltip
          title={lang === 'vi' ? 'Tài khoản (Đăng nhập / Đăng ký)' : 'Account (Sign In / Register)'}
          arrow
        >
          <Box
            role="button"
            tabIndex={0}
            onClick={() => handleOpenAuth('login')}
            onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && handleOpenAuth('login')}
            aria-label="Account sign in or register"
            sx={{
              width: 30,
              height: 30,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              borderRadius: '9px',
              cursor: 'pointer',
              userSelect: 'none',
              bgcolor: isDark ? 'rgba(56, 189, 248, 0.12)' : 'rgba(37, 99, 235, 0.08)',
              color: isDark ? '#38bdf8' : '#2563eb',
              border: `1px solid ${isDark ? 'rgba(56, 189, 248, 0.3)' : 'rgba(37, 99, 235, 0.25)'}`,
              transition: 'all 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
              '&:hover': {
                transform: 'scale(1.08)',
                bgcolor: isDark ? 'rgba(56, 189, 248, 0.22)' : 'rgba(37, 99, 235, 0.15)',
                borderColor: isDark ? '#38bdf8' : '#2563eb',
                boxShadow: isDark
                  ? '0 3px 10px rgba(56, 189, 248, 0.25)'
                  : '0 3px 10px rgba(37, 99, 235, 0.15)',
              },
            }}
          >
            <PersonIcon sx={{ fontSize: 18 }} />
          </Box>
        </Tooltip>
      )}

      {/* Auth Modal */}
      <AuthModal open={authModalOpen} onClose={() => setAuthModalOpen(false)} defaultTab={authModalTab} />
    </>
  );
};
