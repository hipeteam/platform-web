import React, { useState } from 'react';
import {
  Box,
  Typography,
  Button,
  Avatar,
  Popover,
  Divider,
  MenuItem,
  ListItemIcon,
  ListItemText,
  Chip,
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

export const UserAccountMenu: React.FC = () => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const { lang } = useLanguage();
  const { user, isAuthenticated, logout } = useAuth();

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

  return (
    <>
      {isAuthenticated && user ? (
        /* Logged In User Pill */
        <>
          <Box
            role="button"
            tabIndex={0}
            onClick={handleOpenMenu}
            onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && handleOpenMenu(e as unknown as React.MouseEvent<HTMLElement>)}
            sx={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 1,
              px: { xs: 1, sm: 1.4 },
              py: 0.5,
              borderRadius: '12px',
              cursor: 'pointer',
              userSelect: 'none',
              bgcolor: isDark ? 'rgba(30, 41, 59, 0.75)' : 'rgba(241, 245, 249, 0.9)',
              border: `1px solid ${isDark ? 'rgba(56, 189, 248, 0.35)' : 'rgba(37, 99, 235, 0.25)'}`,
              transition: 'all 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
              '&:hover': {
                transform: 'translateY(-1px)',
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
                  width: 26,
                  height: 26,
                  fontSize: '0.75rem',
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
                  width: 8,
                  height: 8,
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
                fontSize: '0.82rem',
                color: isDark ? '#f1f5f9' : '#0f172a',
                maxWidth: 120,
              }}
            >
              {user.displayName || user.username}
            </Typography>
          </Box>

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
        /* Not Logged In Button */
        <Button
          size="small"
          onClick={() => handleOpenAuth('login')}
          startIcon={<PersonIcon sx={{ fontSize: '1.1rem !important' }} />}
          sx={{
            borderRadius: '12px',
            textTransform: 'none',
            fontWeight: 800,
            fontSize: '0.8rem',
            px: { xs: 1.2, sm: 1.8 },
            py: 0.55,
            bgcolor: isDark ? 'rgba(56, 189, 248, 0.12)' : 'rgba(37, 99, 235, 0.08)',
            color: isDark ? '#38bdf8' : '#2563eb',
            border: `1px solid ${isDark ? 'rgba(56, 189, 248, 0.3)' : 'rgba(37, 99, 235, 0.25)'}`,
            boxShadow: 'none',
            whiteSpace: 'nowrap',
            transition: 'all 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
            '&:hover': {
              transform: 'translateY(-1px)',
              bgcolor: isDark ? 'rgba(56, 189, 248, 0.22)' : 'rgba(37, 99, 235, 0.15)',
              borderColor: isDark ? '#38bdf8' : '#2563eb',
              boxShadow: isDark
                ? '0 4px 14px rgba(56, 189, 248, 0.25)'
                : '0 4px 14px rgba(37, 99, 235, 0.15)',
            },
          }}
        >
          <Box component="span" sx={{ display: { xs: 'none', sm: 'inline' } }}>
            {lang === 'vi' ? 'Đăng nhập / Đăng ký' : 'Sign In / Register'}
          </Box>
          <Box component="span" sx={{ display: { xs: 'inline', sm: 'none' } }}>
            {lang === 'vi' ? 'Tài khoản' : 'Sign In'}
          </Box>
        </Button>
      )}

      {/* Auth Modal */}
      <AuthModal open={authModalOpen} onClose={() => setAuthModalOpen(false)} defaultTab={authModalTab} />
    </>
  );
};
