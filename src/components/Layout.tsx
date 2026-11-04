import { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Box,
  ListItemIcon,
  Tooltip,
  useTheme,
  IconButton,
  Typography,
} from '@mui/material';
import {
  DarkModeOutlined as DarkModeIcon,
  LightModeOutlined as LightModeIcon,
  ExtensionOutlined as ExtensionIcon,
  TableChartOutlined as TableChartIcon,
  SyncAltOutlined as SyncAltIcon,
  MenuBookOutlined as MenuBookIcon,
  WbTwilightOutlined as DaylightIcon,
  FavoriteBorderOutlined as LoveLabIcon,
  PetsOutlined as PetWorldIcon,
  LocationOnOutlined as LocationIcon,
} from '@mui/icons-material';
import { useThemeMode } from '@/lib/theme-context';
import { useLanguage } from '@/lib/language-context';
import { AmbientAtmosphere } from '@/components/effects/AmbientAtmosphere';
import { getStoredLocation, UserLocation } from '@/features/daylight/services/locationService';

interface LayoutProps {
  children: React.ReactNode;
}

interface MenuItem {
  path: string;
  label: string;
  shortLabel: string;
  icon: React.ReactElement;
}

const menuItems: MenuItem[] = [
  { path: '/', label: 'Khoảnh khắc ngày • Daylight', shortLabel: 'Khoảnh khắc', icon: <DaylightIcon /> },
  { path: '/hub', label: 'Kho tiện ích • Extension Hub', shortLabel: 'Tiện ích', icon: <ExtensionIcon /> },
  { path: '/tablesnap', label: 'Trích xuất bảng • TableSnap', shortLabel: 'TableSnap', icon: <TableChartIcon /> },
  { path: '/backlog2redmine', label: 'Đồng bộ Backlog & Redmine', shortLabel: 'B2R Sync', icon: <SyncAltIcon /> },
  { path: '/life-guide', label: 'Cẩm nang sống', shortLabel: 'Cẩm nang', icon: <MenuBookIcon /> },
  { path: '/pet-world', label: 'Thế giới thú ảo • Pet World', shortLabel: 'Thú ảo', icon: <PetWorldIcon /> },
  { path: '/love-lab', label: 'Xưởng tình yêu • Love Lab', shortLabel: 'Love Lab', icon: <LoveLabIcon /> },
];

export function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const theme = useTheme();
  const { mode, toggleTheme } = useThemeMode();
  const { lang, toggleLang } = useLanguage();
  const isDark = mode === 'dark';

  const [currentLoc, setCurrentLoc] = useState<UserLocation>(() => getStoredLocation());

  useEffect(() => {
    const updateLoc = () => {
      setCurrentLoc(getStoredLocation());
    };
    window.addEventListener('storage', updateLoc);
    window.addEventListener('devnexus-location-changed', updateLoc);
    return () => {
      window.removeEventListener('storage', updateLoc);
      window.removeEventListener('devnexus-location-changed', updateLoc);
    };
  }, []);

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

  const handleOpenLocationModal = () => {
    window.dispatchEvent(new CustomEvent('devnexus-open-location-modal'));
  };

  const isDaylightPage = location.pathname === '/' || location.pathname.startsWith('/daylight');

  const content = (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        minHeight: '100vh',
        bgcolor: 'transparent',
      }}
    >
      {/* 1. Global Floating Topbar */}
      <Box
        component="header"
        sx={{
          position: 'sticky',
          top: 0,
          zIndex: 90,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          px: { xs: 2, sm: 3, md: 4 },
          py: 1.2,
          ml: { xs: 0, md: '104px' },
          backdropFilter: 'blur(16px)',
          WebkitBackdropFilter: 'blur(16px)',
          bgcolor: isDark ? 'rgba(15, 23, 42, 0.65)' : 'rgba(255, 255, 255, 0.65)',
          borderBottom: `1px solid ${isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)'}`,
        }}
      >
        {/* Brand Label on Mobile, Breadcrumb on Desktop */}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.2 }}>
          <Box
            component={Link}
            to="/"
            sx={{
              display: { xs: 'flex', md: 'none' },
              alignItems: 'center',
              justifyContent: 'center',
              width: 34,
              height: 34,
              borderRadius: '10px',
              overflow: 'hidden',
              boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
            }}
          >
            <Box component="img" src="/favicon.svg" alt="DevNexus" sx={{ width: '100%', height: '100%' }} />
          </Box>
          <Typography
            variant="subtitle2"
            sx={{
              fontWeight: 800,
              letterSpacing: '0.04em',
              background: isDark
                ? 'linear-gradient(135deg, #38bdf8, #818cf8)'
                : 'linear-gradient(135deg, #2563eb, #4f46e5)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              fontSize: { xs: '0.85rem', sm: '0.95rem' },
            }}
          >
            DEVNEXUS PLATFORM
          </Typography>
        </Box>

        {/* Global Action Tools: Location + Language Switcher + Theme Toggle */}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: { xs: 1, sm: 1.5 } }}>
          {/* Location Badge (Click to open modal / GPS) */}
          <Tooltip
            title={lang === 'vi' ? 'Bấm để đổi vị trí hoặc lấy GPS' : 'Click to change location or use GPS'}
            arrow
          >
            <Box
              role="button"
              tabIndex={0}
              onClick={handleOpenLocationModal}
              onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && handleOpenLocationModal()}
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: 0.6,
                px: { xs: 1, sm: 1.5 },
                py: 0.5,
                borderRadius: '12px',
                cursor: 'pointer',
                bgcolor: isDark ? 'rgba(56, 189, 248, 0.12)' : 'rgba(37, 99, 235, 0.08)',
                border: `1px solid ${isDark ? 'rgba(56, 189, 248, 0.25)' : 'rgba(37, 99, 235, 0.2)'}`,
                color: isDark ? '#38bdf8' : '#2563eb',
                transition: 'all 0.2s ease',
                '&:hover': {
                  transform: 'scale(1.02)',
                  bgcolor: isDark ? 'rgba(56, 189, 248, 0.2)' : 'rgba(37, 99, 235, 0.14)',
                },
              }}
            >
              <LocationIcon sx={{ fontSize: 16 }} />
              <Typography
                variant="caption"
                sx={{
                  fontWeight: 700,
                  fontSize: { xs: '0.72rem', sm: '0.8rem' },
                  maxWidth: { xs: 90, sm: 140 },
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
              >
                {currentLoc.city}
              </Typography>
            </Box>
          </Tooltip>

          {/* Language Switcher Pill */}
          <Tooltip title={lang === 'vi' ? 'Đổi sang Tiếng Anh' : 'Switch to Vietnamese'} arrow>
            <Box
              role="button"
              tabIndex={0}
              onClick={toggleLang}
              onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && toggleLang()}
              sx={{
                display: 'inline-flex',
                alignItems: 'center',
                position: 'relative',
                width: { xs: 68, sm: 78 },
                height: 28,
                borderRadius: '14px',
                p: '2px',
                cursor: 'pointer',
                userSelect: 'none',
                bgcolor: isDark ? 'rgba(15, 23, 42, 0.8)' : 'rgba(226, 232, 240, 0.9)',
                border: `1px solid ${isDark ? 'rgba(255, 255, 255, 0.14)' : 'rgba(203, 213, 225, 0.9)'}`,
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
                  borderRadius: '11px',
                  bgcolor: isDark ? '#2563eb' : '#ffffff',
                  boxShadow: '0 2px 5px rgba(0,0,0,0.15)',
                  transition: 'all 0.2s ease',
                }}
              />
              <Box
                sx={{
                  flex: 1,
                  zIndex: 1,
                  textAlign: 'center',
                  fontWeight: 800,
                  fontSize: '0.7rem',
                  color: lang === 'vi' ? (isDark ? '#fff' : '#1e3a8a') : theme.palette.text.secondary,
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
                  color: lang === 'en' ? (isDark ? '#fff' : '#1e3a8a') : theme.palette.text.secondary,
                }}
              >
                EN
              </Box>
            </Box>
          </Tooltip>

          {/* Theme Toggle Button */}
          <Tooltip title={isDark ? 'Chuyển sang chế độ Sáng' : 'Chuyển sang chế độ Tối'} arrow>
            <IconButton
              size="small"
              onClick={toggleTheme}
              aria-label="Toggle theme mode"
              sx={{
                width: 32,
                height: 32,
                borderRadius: '10px',
                color: isDark ? '#fbbf24' : '#475569',
                bgcolor: isDark ? 'rgba(251, 191, 36, 0.1)' : 'rgba(0, 0, 0, 0.04)',
                border: `1px solid ${isDark ? 'rgba(251, 191, 36, 0.25)' : 'rgba(0, 0, 0, 0.08)'}`,
                transition: 'all 0.2s ease',
                '&:hover': {
                  bgcolor: isDark ? 'rgba(251, 191, 36, 0.2)' : 'rgba(0, 0, 0, 0.08)',
                  transform: 'rotate(15deg)',
                },
              }}
            >
              {isDark ? <LightModeIcon sx={{ fontSize: 18 }} /> : <DarkModeIcon sx={{ fontSize: 18 }} />}
            </IconButton>
          </Tooltip>
        </Box>
      </Box>

      {/* 2. Desktop Floating Sidebar (Visible on md and up) */}
      <Box
        data-testid="global-platform-sidebar"
        sx={{
          display: { xs: 'none', md: 'flex' },
          position: 'fixed',
          left: 16,
          top: 16,
          bottom: 16,
          width: 80,
          bgcolor: isDark ? 'rgba(19, 29, 46, 0.75)' : 'rgba(255, 255, 255, 0.75)',
          backdropFilter: 'blur(20px)',
          WebkitBackdropFilter: 'blur(20px)',
          borderRadius: '16px',
          boxShadow: isDark
            ? '0 10px 30px -5px rgba(0, 0, 0, 0.5)'
            : '0 10px 30px -5px rgba(148, 163, 184, 0.25)',
          flexDirection: 'column',
          alignItems: 'center',
          py: 3,
          zIndex: 100,
          border: `1px solid ${isDark ? 'rgba(255, 255, 255, 0.1)' : 'rgba(255, 255, 255, 0.8)'}`,
          overflow: 'hidden',
        }}
      >
        {/* Logo */}
        <Tooltip title="DevNexus Hub" placement="right" arrow>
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
          px: 1,
          alignItems: 'center',
          justifyContent: 'space-around',
          overflowX: 'auto',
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
                minWidth: 46,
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

      {/* 4. Main Content Area */}
      <Box
        component="main"
        sx={{
          flex: 1,
          ml: { xs: 0, md: '104px' },
          p: { xs: 2, sm: 3, md: 4 },
          pb: { xs: '84px', md: '36px' },
          minWidth: 0,
          position: 'relative',
        }}
      >
        {children}
      </Box>
    </Box>
  );

  return isDaylightPage ? content : <AmbientAtmosphere>{content}</AmbientAtmosphere>;
}
