import { useMemo } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Box,
  ListItemIcon,
  Tooltip,
  useTheme,
  Typography,
  Chip,
} from '@mui/material';
import {
  DarkModeOutlined as DarkModeIcon,
  LightModeOutlined as LightModeIcon,
  LanguageOutlined as LanguageIcon,
  ExtensionOutlined as ExtensionIcon,
  TableChartOutlined as TableChartIcon,
  SyncAltOutlined as SyncAltIcon,
  MenuBookOutlined as MenuBookIcon,
  SportsEsportsOutlined as GameIcon,
  WbTwilightOutlined as DaylightIcon,
  FavoriteBorderOutlined as LoveLabIcon,
} from '@mui/icons-material';
import { useThemeMode } from '@/lib/theme-context';
import { useLanguage } from '@/lib/language-context';
import { AmbientAtmosphere } from '@/components/effects/AmbientAtmosphere';
import { DaylightQuoteCard } from '@/features/daylight/components/DaylightQuoteCard';
import { UserAccountMenu } from '@/components/auth/UserAccountMenu';

interface LayoutProps {
  children: React.ReactNode;
}

interface MenuItem {
  path: string;
  label: string;
  shortLabel: string;
  icon: React.ReactElement;
}

export function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const theme = useTheme();
  const { mode, toggleTheme } = useThemeMode();
  const { lang, toggleLang } = useLanguage();
  const isDark = mode === 'dark';

  // Synchronized menu items with current language
  const menuItems = useMemo<MenuItem[]>(() => [
    {
      path: '/',
      label: lang === 'vi' ? 'Nhịp sống ngày mới' : 'Daily Life & Rhythm',
      shortLabel: lang === 'vi' ? 'Nhịp sống' : 'Dayflow',
      icon: <DaylightIcon />,
    },
    {
      path: '/anima-arena',
      label: lang === 'vi' ? 'Đấu trường trực tuyến' : 'Online Arena',
      shortLabel: lang === 'vi' ? 'Đấu trường' : 'Arena',
      icon: <GameIcon />,
    },
    {
      path: '/hub',
      label: lang === 'vi' ? 'Kho tiện ích' : 'Extension Hub',
      shortLabel: lang === 'vi' ? 'Tiện ích' : 'Hub',
      icon: <ExtensionIcon />,
    },
    {
      path: '/tablesnap',
      label: lang === 'vi' ? 'Trích xuất bảng TableSnap' : 'TableSnap Studio',
      shortLabel: 'TableSnap',
      icon: <TableChartIcon />,
    },
    {
      path: '/backlog2redmine',
      label: lang === 'vi' ? 'Đồng bộ Backlog & Redmine' : 'Backlog & Redmine Sync',
      shortLabel: 'B2R Sync',
      icon: <SyncAltIcon />,
    },
    {
      path: '/life-guide',
      label: lang === 'vi' ? 'Cẩm nang sống' : 'Life Guide',
      shortLabel: lang === 'vi' ? 'Cẩm nang' : 'Guide',
      icon: <MenuBookIcon />,
    },
    {
      path: '/love-lab',
      label: lang === 'vi' ? 'Xưởng tình yêu' : 'Love Lab',
      shortLabel: 'Love Lab',
      icon: <LoveLabIcon />,
    },
  ], [lang]);

  const isActive = (path: string) => {
    if (path === '/') {
      return location.pathname === '/' || location.pathname === '/daylight';
    }
    if (path === '/hub') {
      return location.pathname === '/hub';
    }
    if (path === '/tablesnap') {
      return location.pathname.startsWith('/tablesnap') || location.pathname === '/table-schema';
    }
    return location.pathname.startsWith(path);
  };

  const activeItem = menuItems.find((item) => isActive(item.path)) || menuItems[0];
  const isDaylightPage = location.pathname === '/' || location.pathname.startsWith('/daylight');

  // Shared glass surface styling tokens
  const glassSurface = {
    backdropFilter: 'blur(20px)',
    WebkitBackdropFilter: 'blur(20px)',
    bgcolor: isDark ? 'rgba(19, 29, 46, 0.78)' : 'rgba(255, 255, 255, 0.80)',
    border: `1px solid ${isDark ? 'rgba(255, 255, 255, 0.12)' : 'rgba(226, 232, 240, 0.85)'}`,
    boxShadow: isDark
      ? '0 10px 30px -5px rgba(0, 0, 0, 0.5)'
      : '0 10px 30px -5px rgba(148, 163, 184, 0.22)',
    borderRadius: '16px',
  };

  const content = (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        minHeight: '100vh',
        bgcolor: 'transparent',
      }}
    >
      {/* 1. Global Floating Glass Topbar (Synchronized width with Main Content) */}
      <Box
        sx={{
          position: 'sticky',
          top: { xs: 8, md: 16 },
          zIndex: 90,
          ml: { xs: 0, md: '96px' },
          px: { xs: 1.5, sm: 2.5, md: 3 },
          mt: { xs: 1, md: 2 },
          mb: { xs: 1, md: 1.5 },
        }}
      >
        <Box
          component="header"
          sx={{
            ...glassSurface,
            width: '100%',
            maxWidth: 1536,
            mx: 'auto',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 1.5,
            px: { xs: 1.5, sm: 2 },
            py: 0.75,
            transition: 'all 0.25s cubic-bezier(0.16, 1, 0.3, 1)',
          }}
        >
          {/* Left Section: Mobile Brand + Active Module Pill */}
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexShrink: 0 }}>
            {/* Mobile Logo Link (Visible only when Sidebar is hidden on xs/sm) */}
            <Box
              component={Link}
              to="/"
              sx={{
                display: { xs: 'flex', md: 'none' },
                alignItems: 'center',
                justifyContent: 'center',
                width: 30,
                height: 30,
                borderRadius: '9px',
                overflow: 'hidden',
                boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
                flexShrink: 0,
              }}
            >
              <Box component="img" src="/favicon.svg" alt="DevNexus" sx={{ width: '100%', height: '100%' }} />
            </Box>

            <Typography
              variant="subtitle2"
              sx={{
                display: { xs: 'block', md: 'none' },
                fontWeight: 800,
                letterSpacing: '0.04em',
                background: isDark
                  ? 'linear-gradient(135deg, #38bdf8, #818cf8)'
                  : 'linear-gradient(135deg, #2563eb, #4f46e5)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                fontSize: '0.85rem',
                lineHeight: 1,
              }}
            >
              DEVNEXUS
            </Typography>

            {/* Active Module Indicator Chip */}
            <Tooltip title={activeItem.label} arrow>
              <Chip
                size="small"
                icon={
                  <Box sx={{ display: 'flex', alignItems: 'center', ml: 0.3, '& svg': { fontSize: '0.9rem' } }}>
                    {activeItem.icon}
                  </Box>
                }
                label={activeItem.shortLabel}
                sx={{
                  display: { xs: 'none', sm: 'inline-flex' },
                  height: 24,
                  fontWeight: 700,
                  fontSize: '0.74rem',
                  bgcolor: isDark ? 'rgba(56, 189, 248, 0.12)' : 'rgba(37, 99, 235, 0.08)',
                  color: isDark ? '#38bdf8' : '#2563eb',
                  border: `1px solid ${isDark ? 'rgba(56, 189, 248, 0.25)' : 'rgba(37, 99, 235, 0.2)'}`,
                  borderRadius: '8px',
                }}
              />
            </Tooltip>
          </Box>

          {/* Center Section: 1-Line Auto-Rotating Quote on Desktop (Spanning full available center space) */}
          <Box sx={{ display: { xs: 'none', lg: 'flex' }, flex: 1, minWidth: 0, mx: { lg: 1.5, xl: 2.2 } }}>
            <DaylightQuoteCard lang={lang} variant="inline" />
          </Box>

          {/* Right Section: Mobile Toggles + Global User Account Menu */}
          <Box sx={{ display: 'flex', alignItems: 'center', gap: { xs: 0.8, sm: 1.2 }, flexShrink: 0 }}>
            {/* Mobile-only Language Switcher + Theme Toggle (On Desktop moved to Sidebar bottom) */}
            <Box sx={{ display: { xs: 'flex', md: 'none' }, alignItems: 'center', gap: { xs: 0.8, sm: 1.2 }, flexShrink: 0 }}>
            {/* Unified Global Language Switcher Pill */}
            <Tooltip
              title={lang === 'vi' ? 'Chuyển sang Tiếng Anh (English)' : 'Chuyển sang Tiếng Việt (Vietnamese)'}
              arrow
            >
              <Box
                role="button"
                tabIndex={0}
                onClick={toggleLang}
                onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && toggleLang()}
                sx={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  position: 'relative',
                  width: { xs: 64, sm: 72 },
                  height: 26,
                  borderRadius: '9px',
                  p: '2px',
                  cursor: 'pointer',
                  userSelect: 'none',
                  bgcolor: isDark ? 'rgba(15, 23, 42, 0.85)' : 'rgba(226, 232, 240, 0.9)',
                  border: `1px solid ${isDark ? 'rgba(255, 255, 255, 0.16)' : 'rgba(203, 213, 225, 0.95)'}`,
                  boxShadow: isDark ? 'inset 0 2px 4px rgba(0,0,0,0.3)' : 'inset 0 1px 2px rgba(0,0,0,0.05)',
                  transition: 'all 0.2s ease',
                }}
              >
                {/* Sliding Indicator */}
                <Box
                  sx={{
                    position: 'absolute',
                    top: 2,
                    bottom: 2,
                    left: lang === 'vi' ? 2 : 'calc(50% + 1px)',
                    width: 'calc(50% - 3px)',
                    borderRadius: '7px',
                    bgcolor: isDark ? '#2563eb' : '#ffffff',
                    boxShadow: isDark
                      ? '0 2px 6px rgba(37, 99, 235, 0.45)'
                      : '0 2px 5px rgba(0,0,0,0.15)',
                    transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
                  }}
                />
                <Box
                  sx={{
                    flex: 1,
                    zIndex: 1,
                    textAlign: 'center',
                    fontWeight: 800,
                    fontSize: '0.7rem',
                    color: lang === 'vi' ? (isDark ? '#fff' : '#1e3a8a') : (isDark ? '#94a3b8' : '#64748b'),
                    transition: 'color 0.2s ease',
                  }}
                >
                  VI
                </Box>
                <Box
                  sx={{
                    flex: 1,
                    zIndex: 1,
                    textAlign: 'center',
                    fontWeight: 800,
                    fontSize: '0.7rem',
                    color: lang === 'en' ? (isDark ? '#fff' : '#1e3a8a') : (isDark ? '#94a3b8' : '#64748b'),
                    transition: 'color 0.2s ease',
                  }}
                >
                  EN
                </Box>
              </Box>
            </Tooltip>

            {/* Modern Sliding Capsule Theme Toggle */}
            <Tooltip
              title={
                isDark
                  ? (lang === 'vi' ? 'Đang ở chế độ Tối (Bấm để chuyển sang Sáng)' : 'Current: Dark Mode (Click for Light Mode)')
                  : (lang === 'vi' ? 'Đang ở chế độ Sáng (Bấm để chuyển sang Tối)' : 'Current: Light Mode (Click for Dark Mode)')
              }
              arrow
            >
              <Box
                role="button"
                tabIndex={0}
                onClick={toggleTheme}
                onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && toggleTheme()}
                aria-label={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
                sx={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  position: 'relative',
                  width: { xs: 64, sm: 68 },
                  height: 26,
                  borderRadius: '9px',
                  p: '2px',
                  cursor: 'pointer',
                  userSelect: 'none',
                  bgcolor: isDark ? 'rgba(15, 23, 42, 0.85)' : 'rgba(226, 232, 240, 0.9)',
                  border: `1px solid ${isDark ? 'rgba(255, 255, 255, 0.16)' : 'rgba(203, 213, 225, 0.95)'}`,
                  boxShadow: isDark ? 'inset 0 2px 4px rgba(0,0,0,0.3)' : 'inset 0 1px 2px rgba(0,0,0,0.05)',
                  transition: 'all 0.2s ease',
                }}
              >
                {/* Sliding Active Indicator */}
                <Box
                  sx={{
                    position: 'absolute',
                    top: 2,
                    bottom: 2,
                    left: isDark ? 'calc(50% + 1px)' : 2,
                    width: 'calc(50% - 3px)',
                    borderRadius: '7px',
                    bgcolor: isDark ? 'rgba(30, 41, 59, 0.95)' : '#ffffff',
                    boxShadow: isDark
                      ? '0 2px 6px rgba(56, 189, 248, 0.35)'
                      : '0 2px 5px rgba(0,0,0,0.15)',
                    transition: 'all 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                />
                {/* Sun Option */}
                <Box
                  sx={{
                    flex: 1,
                    zIndex: 1,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: !isDark ? '#d97706' : 'rgba(148, 163, 184, 0.65)',
                    transition: 'color 0.2s ease, transform 0.2s ease',
                    transform: !isDark ? 'scale(1.08)' : 'scale(0.9)',
                  }}
                >
                  <LightModeIcon sx={{ fontSize: 15 }} />
                </Box>
                {/* Moon Option */}
                <Box
                  sx={{
                    flex: 1,
                    zIndex: 1,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: isDark ? '#38bdf8' : 'rgba(100, 116, 139, 0.65)',
                    transition: 'color 0.2s ease, transform 0.2s ease',
                    transform: isDark ? 'scale(1.08)' : 'scale(0.9)',
                  }}
                >
                  <DarkModeIcon sx={{ fontSize: 15 }} />
                </Box>
              </Box>
            </Tooltip>
          </Box>

          {/* User Account Menu (Sign In / Register / Profile) */}
          <UserAccountMenu />
        </Box>
      </Box>
    </Box>

      {/* 2. Desktop Floating Sidebar (Visible on md and up) */}
      <Box
        data-testid="global-platform-sidebar"
        sx={{
          ...glassSurface,
          display: { xs: 'none', md: 'flex' },
          position: 'fixed',
          left: '16px',
          top: '16px',
          bottom: '16px',
          width: 80,
          flexDirection: 'column',
          alignItems: 'center',
          py: 3,
          zIndex: 100,
          overflow: 'hidden',
        }}
      >
        {/* Logo */}
        <Tooltip title={lang === 'vi' ? 'Trang chủ DevNexus' : 'DevNexus Hub Home'} placement="right" arrow>
          <Box
            component={Link}
            to="/"
            aria-label="Platform hub home"
            sx={{
              position: 'relative',
              width: 44,
              height: 44,
              borderRadius: '12px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              mb: 3,
              transition: 'all 0.25s cubic-bezier(0.16, 1, 0.3, 1)',
              overflow: 'hidden',
              boxShadow: isDark
                ? '0 4px 12px rgba(0, 0, 0, 0.4)'
                : '0 4px 12px rgba(62, 91, 163, 0.15)',
              '&:hover': {
                transform: 'scale(1.08)',
                boxShadow: isDark
                  ? '0 6px 20px rgba(56, 189, 248, 0.3)'
                  : '0 6px 20px rgba(62, 91, 163, 0.3)',
              },
            }}
          >
            <Box
              component="img"
              src="/favicon.svg"
              alt="DevNexus"
              sx={{ width: '100%', height: '100%', objectFit: 'contain', display: 'block' }}
            />
          </Box>
        </Tooltip>

        {/* Nav Items */}
        <Box
          sx={{
            display: 'flex',
            flexDirection: 'column',
            gap: 1.2,
            flex: 1,
            width: '100%',
            px: 1.5,
          }}
        >
          {menuItems.map((item) => {
            const active = isActive(item.path);
            return (
              <Tooltip key={item.path} title={item.label} placement="right" arrow>
                <Box
                  component={Link}
                  to={item.path}
                  aria-label={item.label}
                  sx={{
                    position: 'relative',
                    width: '100%',
                    aspectRatio: '1',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderRadius: '12px',
                    color: active
                      ? isDark
                        ? '#38bdf8'
                        : theme.palette.primary.main
                      : isDark
                      ? 'rgba(255, 255, 255, 0.5)'
                      : theme.palette.text.secondary,
                    bgcolor: active
                      ? isDark
                        ? 'rgba(56, 189, 248, 0.15)'
                        : 'rgba(62, 91, 163, 0.1)'
                      : 'transparent',
                    border: active
                      ? `1px solid ${isDark ? 'rgba(56, 189, 248, 0.3)' : 'rgba(62, 91, 163, 0.2)'}`
                      : '1px solid transparent',
                    transition: 'all 0.2s ease',
                    '&:hover': {
                      bgcolor: isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.04)',
                      color: isDark ? '#ffffff' : theme.palette.text.primary,
                      transform: 'scale(1.05)',
                    },
                  }}
                >
                  {active && (
                    <Box
                      sx={{
                        position: 'absolute',
                        left: -4,
                        top: '25%',
                        bottom: '25%',
                        width: 4,
                        borderRadius: '0 4px 4px 0',
                        bgcolor: isDark ? '#38bdf8' : theme.palette.primary.main,
                        boxShadow: isDark ? '0 0 10px #38bdf8' : '0 0 8px rgba(62, 91, 163, 0.4)',
                      }}
                    />
                  )}
                  <ListItemIcon
                    sx={{
                      minWidth: 'auto',
                      color: 'inherit',
                      justifyContent: 'center',
                      '& svg': { fontSize: 22 },
                    }}
                  >
                    {item.icon}
                  </ListItemIcon>
                </Box>
              </Tooltip>
            );
          })}
        </Box>

        {/* Bottom Sidebar Preferences (Language & Theme Mode - Linear / VS Code style) */}
        <Box
          data-testid="sidebar-preferences-footer"
          sx={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 1.2,
            width: '100%',
            px: 1.5,
            pt: 1.5,
            mt: 'auto',
            borderTop: `1px solid ${isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)'}`,
          }}
        >
          {/* Language Toggle Button with Globe Icon */}
          <Tooltip
            title={lang === 'vi' ? 'Đổi ngôn ngữ (Hiện tại: Tiếng Việt • Bấm để sang EN)' : 'Switch Language (Current: English • Click for VI)'}
            placement="right"
            arrow
          >
            <Box
              role="button"
              tabIndex={0}
              onClick={toggleLang}
              onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && toggleLang()}
              aria-label="Toggle language"
              sx={{
                width: 44,
                height: 44,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                borderRadius: '12px',
                cursor: 'pointer',
                userSelect: 'none',
                bgcolor: isDark ? 'rgba(15, 23, 42, 0.65)' : 'rgba(241, 245, 249, 0.85)',
                border: `1px solid ${isDark ? 'rgba(255, 255, 255, 0.12)' : 'rgba(203, 213, 225, 0.85)'}`,
                color: isDark ? '#e2e8f0' : '#1e293b',
                transition: 'all 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
                '&:hover': {
                  bgcolor: isDark ? 'rgba(56, 189, 248, 0.15)' : 'rgba(37, 99, 235, 0.1)',
                  borderColor: isDark ? 'rgba(56, 189, 248, 0.4)' : 'rgba(37, 99, 235, 0.3)',
                  color: isDark ? '#38bdf8' : '#2563eb',
                  transform: 'scale(1.06)',
                },
              }}
            >
              <Box sx={{ position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <LanguageIcon sx={{ fontSize: 22, color: 'inherit' }} />
                <Box
                  sx={{
                    position: 'absolute',
                    bottom: -5,
                    right: -7,
                    fontSize: '0.55rem',
                    fontWeight: 900,
                    lineHeight: 1,
                    px: '3px',
                    py: '1.5px',
                    borderRadius: '4px',
                    bgcolor: isDark ? '#1e293b' : '#ffffff',
                    color: isDark ? '#38bdf8' : '#2563eb',
                    border: `1px solid ${isDark ? 'rgba(56, 189, 248, 0.4)' : 'rgba(37, 99, 235, 0.35)'}`,
                    boxShadow: '0 1px 3px rgba(0,0,0,0.2)',
                  }}
                >
                  {lang.toUpperCase()}
                </Box>
              </Box>
            </Box>
          </Tooltip>

          {/* Theme Mode Toggle Button */}
          <Tooltip
            title={
              isDark
                ? (lang === 'vi' ? 'Chuyển sang Giao diện Sáng' : 'Switch to Light Mode')
                : (lang === 'vi' ? 'Chuyển sang Giao diện Tối' : 'Switch to Dark Mode')
            }
            placement="right"
            arrow
          >
            <Box
              role="button"
              tabIndex={0}
              onClick={toggleTheme}
              onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && toggleTheme()}
              aria-label={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              sx={{
                width: 44,
                height: 44,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                borderRadius: '12px',
                cursor: 'pointer',
                userSelect: 'none',
                bgcolor: isDark ? 'rgba(15, 23, 42, 0.65)' : 'rgba(241, 245, 249, 0.85)',
                border: `1px solid ${isDark ? 'rgba(255, 255, 255, 0.12)' : 'rgba(203, 213, 225, 0.85)'}`,
                color: isDark ? '#38bdf8' : '#d97706',
                transition: 'all 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
                '&:hover': {
                  bgcolor: isDark ? 'rgba(56, 189, 248, 0.15)' : 'rgba(245, 158, 11, 0.12)',
                  borderColor: isDark ? 'rgba(56, 189, 248, 0.4)' : 'rgba(245, 158, 11, 0.35)',
                  transform: 'scale(1.06)',
                },
              }}
            >
              {isDark ? (
                <DarkModeIcon sx={{ fontSize: 21, color: '#38bdf8' }} />
              ) : (
                <LightModeIcon sx={{ fontSize: 21, color: '#d97706' }} />
              )}
            </Box>
          </Tooltip>
        </Box>
      </Box>

      {/* 3. Mobile Bottom Navigation Bar (Visible on xs and sm only) */}
      <Box
        component="nav"
        sx={{
          display: { xs: 'flex', md: 'none' },
          position: 'fixed',
          bottom: 0,
          left: 0,
          right: 0,
          zIndex: 1100,
          height: 64,
          bgcolor: isDark ? 'rgba(15, 23, 42, 0.94)' : 'rgba(255, 255, 255, 0.94)',
          backdropFilter: 'blur(20px)',
          WebkitBackdropFilter: 'blur(20px)',
          borderTop: `1px solid ${isDark ? 'rgba(255, 255, 255, 0.12)' : 'rgba(226, 232, 240, 0.9)'}`,
          boxShadow: isDark
            ? '0 -4px 20px rgba(0, 0, 0, 0.5)'
            : '0 -4px 20px rgba(148, 163, 184, 0.2)',
          px: 0.5,
          alignItems: 'center',
          justifyContent: 'space-around',
          overflowX: 'auto',
          scrollbarWidth: 'none',
          '&::-webkit-scrollbar': { display: 'none' },
        }}
      >
        {menuItems.map((item) => {
          const active = isActive(item.path);
          return (
            <Box
              key={item.path}
              component={Link}
              to={item.path}
              sx={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                minWidth: 50,
                flexShrink: 0,
                px: 0.5,
                py: 0.5,
                borderRadius: '8px',
                textDecoration: 'none',
                color: active
                  ? isDark
                    ? '#38bdf8'
                    : theme.palette.primary.main
                  : isDark
                  ? 'rgba(255, 255, 255, 0.55)'
                  : theme.palette.text.secondary,
                transition: 'all 0.15s ease',
                '&:hover': {
                  color: isDark ? '#ffffff' : theme.palette.text.primary,
                },
              }}
            >
              <Box
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  '& svg': {
                    fontSize: 20,
                    filter: active && isDark ? 'drop-shadow(0 0 6px #38bdf8)' : 'none',
                  },
                }}
              >
                {item.icon}
              </Box>
              <Typography
                variant="caption"
                sx={{
                  fontSize: '0.62rem',
                  fontWeight: active ? 800 : 500,
                  whiteSpace: 'nowrap',
                  lineHeight: 1.2,
                  mt: 0.2,
                }}
              >
                {item.shortLabel}
              </Typography>
            </Box>
          );
        })}
      </Box>

      {/* 4. Main Content Area (Synchronized 1536px maxWidth & padding with Header) */}
      <Box
        component="main"
        sx={{
          flex: 1,
          ml: { xs: 0, md: '96px' },
          px: { xs: 1.5, sm: 2.5, md: 3 },
          pt: 0,
          pb: { xs: '84px', md: '36px' },
          minWidth: 0,
          position: 'relative',
        }}
      >
        <Box sx={{ width: '100%', maxWidth: 1536, mx: 'auto' }}>
          {children}
        </Box>
      </Box>
    </Box>
  );

  return isDaylightPage ? content : <AmbientAtmosphere>{content}</AmbientAtmosphere>;
}
