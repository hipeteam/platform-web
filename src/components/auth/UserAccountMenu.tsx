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
  AccessTimeOutlined as TimeIcon,
  StorageOutlined as StorageIcon,
} from '@mui/icons-material';
import { useAuth } from '@/lib/auth-context';
import { useLanguage } from '@/lib/language-context';
import { AuthModal } from './AuthModal';
import { ProfileEditDialog } from './ProfileEditDialog';

export const UserAccountMenu: React.FC = () => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const { lang } = useLanguage();
  const { user, isAuthenticated, logout } = useAuth();

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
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

  return (
    <>
      {isAuthenticated && user ? (
        /* Logged In User Pill */
        <>
          <Tooltip
            title={lang === 'vi' ? `Tài khoản: ${user.displayName || user.username} (Bấm để xem hồ sơ)` : `Account: ${user.displayName || user.username} (Click for profile)`}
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
                    background: 'linear-gradient(135deg, #38bdf8, #818cf8)',
                    color: '#ffffff',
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
                width: 270,
                p: 2,
                borderRadius: '18px',
                bgcolor: isDark ? 'rgba(15, 23, 42, 0.95)' : 'rgba(255, 255, 255, 0.98)',
                backdropFilter: 'blur(20px)',
                border: `1px solid ${isDark ? 'rgba(255, 255, 255, 0.12)' : 'rgba(226, 232, 240, 0.85)'}`,
                boxShadow: isDark
                  ? '0 12px 32px rgba(0, 0, 0, 0.5)'
                  : '0 12px 32px rgba(15, 23, 42, 0.12)',
              },
            }}
          >
            {/* Profile Header */}
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.2, mb: 1.5 }}>
              <Avatar
                sx={{
                  width: 42,
                  height: 42,
                  fontSize: '1rem',
                  fontWeight: 900,
                  background: 'linear-gradient(135deg, #38bdf8, #6366f1)',
                  color: '#ffffff',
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
                  icon={<VerifiedIcon sx={{ fontSize: '0.75rem !important' }} />}
                  label={user.role === 'developer' ? 'Developer Pro' : 'Thành viên'}
                  sx={{
                    height: 18,
                    fontSize: '0.65rem',
                    fontWeight: 800,
                    mt: 0.5,
                    bgcolor: isDark ? 'rgba(56, 189, 248, 0.15)' : 'rgba(37, 99, 235, 0.1)',
                    color: isDark ? '#38bdf8' : '#2563eb',
                  }}
                />
              </Box>
            </Box>

            <Divider sx={{ my: 1.2, borderColor: isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)' }} />

            {/* Quick Persistent Info */}
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.8, mb: 1.5 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.8, color: isDark ? '#94a3b8' : '#64748b' }}>
                <StorageIcon sx={{ fontSize: 16, color: '#10b981' }} />
                <Typography variant="caption" sx={{ fontSize: '0.74rem' }}>
                  {lang === 'vi' ? 'Dữ liệu cá nhân đã lưu trữ an toàn' : 'Preferences saved locally'}
                </Typography>
              </Box>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.8, color: isDark ? '#94a3b8' : '#64748b' }}>
                <TimeIcon sx={{ fontSize: 16, color: '#38bdf8' }} />
                <Typography variant="caption" sx={{ fontSize: '0.74rem' }}>
                  {lang === 'vi' ? 'Đăng nhập lúc: ' : 'Active since: '}
                  {new Date(user.lastLoginAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </Typography>
              </Box>
            </Box>

            <Divider sx={{ my: 1.2, borderColor: isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)' }} />

            <MenuItem
              onClick={() => {
                handleCloseMenu();
                setProfileOpen(true);
              }}
              sx={{
                borderRadius: '10px',
                py: 0.8,
                color: isDark ? '#e2e8f0' : '#0f172a',
              }}
            >
              <ListItemIcon sx={{ color: isDark ? '#38bdf8' : '#2563eb', minWidth: 32 }}>
                <PersonIcon sx={{ fontSize: 18 }} />
              </ListItemIcon>
              <ListItemText
                primary={lang === 'vi' ? 'Sửa thông tin' : 'Edit profile'}
                primaryTypographyProps={{ fontSize: '0.82rem', fontWeight: 700 }}
              />
            </MenuItem>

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
      {user && <ProfileEditDialog open={profileOpen} user={user} onClose={() => setProfileOpen(false)} />}
    </>
  );
};
