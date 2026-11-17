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
  SportsEsportsOutlined as GameIcon,
  WbTwilightOutlined as DaylightIcon,
  AdminPanelSettingsOutlined as AdminConsoleIcon,
  HomeOutlined as HomeIcon,
} from '@mui/icons-material';
import { useThemeMode } from '@/lib/theme-context';
import { useLanguage } from '@/lib/language-context';
import { useAuth } from '@/lib/auth-context';
import { useAiHubAuth } from '@/features/ai-hub/auth-context';
import { AmbientAtmosphere } from '@/components/effects/AmbientAtmosphere';
import { DaylightQuoteCard } from '@/features/daylight/components/DaylightQuoteCard';
import { UserAccountMenu } from '@/components/auth/UserAccountMenu';
import { surfaceTokens, borderTokens, shadowTokens } from '@/lib/design-tokens';

interface LayoutProps {
  children: React.ReactNode;
}

interface MenuItem {
  path: string;
  label: string;
  shortLabel: string;
  icon: React.ReactElement;
  isExternal?: boolean;
}

export function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const theme = useTheme();
  const { mode, toggleTheme } = useThemeMode();
  const { lang, toggleLang } = useLanguage();
  const { user } = useAuth();
  const { isAdmin: isAiHubAdmin } = useAiHubAuth();
  const isDark = mode === 'dark';
  const isAdminUser = Boolean(isAiHubAdmin || (user && (user.role === 'admin' || user.role === 'owner')));

  // Synchronized menu items with current language
  const menuItems = useMemo<MenuItem[]>(() => {
    const items: MenuItem[] = [
      {
        path: '/',
        label: lang === 'vi' ? 'Nhịp sống ngày mới' : 'Daily Life & Rhythm',
        shortLabel: lang === 'vi' ? 'Nhịp sống' : 'Dayflow',
        icon: <DaylightIcon />,
      },
      {
        path: '/games',
        label: lang === 'vi' ? 'Trung tâm trò chơi' : 'Game Hub',
        shortLabel: lang === 'vi' ? 'Trò chơi' : 'Games',
        icon: <GameIcon />,
      },
      {
        path: '/hub',
        label: lang === 'vi' ? 'Kho tiện ích' : 'Extension Hub',
        shortLabel: lang === 'vi' ? 'Tiện ích' : 'Hub',
        icon: <ExtensionIcon />,
      },
    ];

    if (isAdminUser) {
      items.push({
        path: '/admin/ai-hub/quota-resets',
        label: lang === 'vi' ? 'Quản trị hệ thống' : 'Admin Console',
        shortLabel: lang === 'vi' ? 'Quản trị' : 'Admin',
        icon: <AdminConsoleIcon />,
      });
    }

    return items;
  }, [lang, isAdminUser]);

  const isActive = (path: string) => {
    if (path === '/') {
      return location.pathname === '/' || location.pathname === '/daylight';
    }
    if (path === '/hub') {
      return location.pathname === '/hub';
    }
    if (path === '/games') {
      return (
        location.pathname.startsWith('/games') ||
        location.pathname.startsWith('/anima-arena') ||
        location.pathname === '/arena' ||
        location.pathname.startsWith('/happy-club')
      );
    }
    if (path === '/admin/ai-hub/quota-resets') {
      return location.pathname.startsWith('/admin');
    }
    return location.pathname.startsWith(path);
  };

  const activeItem = menuItems.find((item) => isActive(item.path)) || menuItems[0];
  const isDaylightPage = location.pathname === '/' || location.pathname.startsWith('/daylight');
  const isArenaImmersive = location.pathname.startsWith('/anima-arena') || location.pathname === '/arena';
  const isFactionSurvivalGame = location.pathname === '/games/faction-survival';
  const isHappyClubGame = location.pathname.startsWith('/happy-club');
  const isImmersiveGame = isArenaImmersive || isFactionSurvivalGame || isHappyClubGame;
  const isFocusedWorkspace =
    location.pathname.startsWith('/admin/ai-hub') || location.pathname.startsWith('/admin/agentflow');
  const hideOuterNav = isImmersiveGame || isFocusedWorkspace;

  // Shared glass surface styling tokens
  const glassSurface = {
    backdropFilter: 'blur(20px)',
    WebkitBackdropFilter: 'blur(20px)',
    bgcolor: surfaceTokens.glass[isDark ? 'dark' : 'light'],
    border: `1px solid ${borderTokens.default[isDark ? 'dark' : 'light']}`,
    boxShadow: shadowTokens.panel[isDark ? 'dark' : 'light'],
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
          display: hideOuterNav ? 'none' : 'block',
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
              <Box component="img" src="/favicon.svg" alt="Logo" sx={{ width: '100%', height: '100%' }} />
            </Box>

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
            <Tooltip title={isDark ? (lang === 'vi' ? 'Chế độ sáng' : 'Light mode') : (lang === 'vi' ? 'Chế độ tối' : 'Dark mode')} arrow>
              <Box
                role="button"
                tabIndex={0}
                onClick={toggleTheme}
                onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && toggleTheme()}
                aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
                sx={{
                  width: 26,
                  height: 26,
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderRadius: '9px',
                  cursor: 'pointer',
                  color: isDark ? '#fbbf24' : '#b45309',
                  bgcolor: isDark ? 'rgba(15, 23, 42, 0.85)' : 'rgba(226, 232, 240, 0.9)',
                  border: `1px solid ${isDark ? 'rgba(255, 255, 255, 0.16)' : 'rgba(203, 213, 225, 0.95)'}`,
                }}
              >
                {isDark ? <LightModeIcon sx={{ fontSize: 16 }} /> : <DarkModeIcon sx={{ fontSize: 16 }} />}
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
          display: hideOuterNav ? 'none' : { xs: 'none', md: 'flex' },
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
        <Tooltip title={lang === 'vi' ? 'Trang chủ' : 'Home'} placement="right" arrow>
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
              alt="Logo"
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
            const isExt = Boolean(item.isExternal);
            return (
              <Tooltip key={item.path} title={item.label} placement="right" arrow>
                <Box
                  component={isExt ? 'a' : Link}
                  {...(isExt
                    ? { href: item.path, target: '_blank', rel: 'noopener noreferrer' }
                    : { to: item.path })}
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
          <Tooltip
            title={isDark ? (lang === 'vi' ? 'Chế độ sáng' : 'Light mode') : (lang === 'vi' ? 'Chế độ tối' : 'Dark mode')}
            placement="right"
            arrow
          >
            <Box
              role="button"
              tabIndex={0}
              onClick={toggleTheme}
              onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && toggleTheme()}
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              sx={{
                width: 44,
                height: 44,
                mt: 1,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                borderRadius: '12px',
                cursor: 'pointer',
                bgcolor: isDark ? 'rgba(15, 23, 42, 0.65)' : 'rgba(241, 245, 249, 0.85)',
                border: `1px solid ${isDark ? 'rgba(255, 255, 255, 0.12)' : 'rgba(203, 213, 225, 0.85)'}`,
                color: isDark ? '#fbbf24' : '#b45309',
                '&:hover': { transform: 'scale(1.06)' },
              }}
            >
              {isDark ? <LightModeIcon sx={{ fontSize: 22 }} /> : <DarkModeIcon sx={{ fontSize: 22 }} />}
            </Box>
          </Tooltip>
        </Box>
      </Box>

      {/* 3. Mobile Bottom Navigation Bar (Visible on xs and sm only) */}
      <Box
        component="nav"
        sx={{
          display: hideOuterNav ? 'none' : { xs: 'flex', md: 'none' },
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
          const isExt = Boolean(item.isExternal);
          return (
            <Box
              key={item.path}
              component={isExt ? 'a' : Link}
              {...(isExt
                ? { href: item.path, target: '_blank', rel: 'noopener noreferrer' }
                : { to: item.path })}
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
          ml: hideOuterNav ? 0 : { xs: 0, md: '96px' },
          px: isImmersiveGame ? 0 : { xs: 1.5, sm: 2.5, md: 3 },
          pt: isFocusedWorkspace ? { xs: 1.5, md: 2.5 } : 0,
          pb: isImmersiveGame ? 0 : isFocusedWorkspace ? 4 : { xs: '84px', md: '36px' },
          minWidth: 0,
          minHeight: isImmersiveGame ? '100dvh' : undefined,
          position: 'relative',
        }}
      >
        <Box sx={{ width: '100%', maxWidth: hideOuterNav ? 'none' : 1536, mx: 'auto', height: isImmersiveGame ? '100%' : undefined }}>
          {isHappyClubGame && (
            <Box
              component={Link}
              to="/"
              aria-label={lang === 'vi' ? 'Trang chủ' : 'Home'}
              sx={{
                position: 'fixed',
                top: 12,
                left: 12,
                zIndex: 1200,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 0.75,
                px: 1.5,
                py: 0.75,
                borderRadius: '12px',
                textDecoration: 'none',
                fontWeight: 800,
                fontSize: '0.82rem',
                color: isDark ? '#f8fafc' : '#0f172a',
                bgcolor: isDark ? 'rgba(15, 23, 42, 0.82)' : 'rgba(255, 255, 255, 0.88)',
                backdropFilter: 'blur(12px)',
                border: `1px solid ${isDark ? 'rgba(255,255,255,0.14)' : 'rgba(15,23,42,0.12)'}`,
                boxShadow: '0 4px 16px rgba(0,0,0,0.2)',
                transition: 'transform 150ms ease, background-color 150ms ease',
                '&:hover': {
                  transform: 'translateY(-1px)',
                  bgcolor: isDark ? 'rgba(30, 41, 59, 0.95)' : 'rgba(255, 255, 255, 0.98)',
                },
              }}
            >
              <HomeIcon sx={{ fontSize: 18 }} />
              <span>{lang === 'vi' ? 'Trang chủ' : 'Home'}</span>
            </Box>
          )}
          {children}
        </Box>
      </Box>
    </Box>
  );

  return isDaylightPage || isFactionSurvivalGame ? content : <AmbientAtmosphere>{content}</AmbientAtmosphere>;
}
