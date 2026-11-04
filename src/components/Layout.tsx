import { useState, useEffect, useMemo } from 'react';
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
  ExtensionOutlined as ExtensionIcon,
  TableChartOutlined as TableChartIcon,
  SyncAltOutlined as SyncAltIcon,
  MenuBookOutlined as MenuBookIcon,
  SportsEsportsOutlined as GameIcon,
  WbTwilightOutlined as DaylightIcon,
  FavoriteBorderOutlined as LoveLabIcon,
  PetsOutlined as PetWorldIcon,
  LocationOnOutlined as LocationIcon,
} from '@mui/icons-material';
import { useThemeMode } from '@/lib/theme-context';
import { useLanguage } from '@/lib/language-context';
import { AmbientAtmosphere } from '@/components/effects/AmbientAtmosphere';
import {
  getStoredLocation,
  saveStoredLocation,
  UserLocation,
} from '@/features/daylight/services/locationService';
import { LocationPickerModal } from '@/features/daylight/components/LocationPickerModal';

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

  const [currentLoc, setCurrentLoc] = useState<UserLocation>(() => getStoredLocation());
  const [isLocationModalOpen, setLocationModalOpen] = useState(false);

  // Synchronized menu items with current language
  const menuItems = useMemo<MenuItem[]>(() => [
    {
      path: '/',
      label: lang === 'vi' ? 'Nhịp sống ngày mới' : 'Daily Life & Rhythm',
      shortLabel: lang === 'vi' ? 'Nhịp sống' : 'Dayflow',
      icon: <DaylightIcon />,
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
      path: '/pet-world',
      label: lang === 'vi' ? 'Thế giới thú ảo' : 'Virtual Pet World',
      shortLabel: lang === 'vi' ? 'Thú ảo' : 'Pets',
      icon: <PetWorldIcon />,
    },
    {
      path: '/love-lab',
      label: lang === 'vi' ? 'Xưởng tình yêu' : 'Love Lab',
      shortLabel: 'Love Lab',
      icon: <LoveLabIcon />,
    },
    {
      path: '/anima-arena',
      label: lang === 'vi' ? 'Đấu trường Anima' : 'Anima Arena',
      shortLabel: 'Arena',
      icon: <GameIcon />,
    },
  ], [lang]);

  useEffect(() => {
    const updateLoc = () => {
      setCurrentLoc(getStoredLocation());
    };
    const handleOpenModal = () => {
      setLocationModalOpen(true);
    };

    window.addEventListener('storage', updateLoc);
    window.addEventListener('devnexus-location-changed', updateLoc);
    window.addEventListener('devnexus-open-location-modal', handleOpenModal);

    return () => {
      window.removeEventListener('storage', updateLoc);
      window.removeEventListener('devnexus-location-changed', updateLoc);
      window.removeEventListener('devnexus-open-location-modal', handleOpenModal);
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

  const activeItem = menuItems.find((item) => isActive(item.path)) || menuItems[0];

  const handleSelectLocation = (newLoc: UserLocation) => {
    setCurrentLoc(newLoc);
    saveStoredLocation(newLoc);
    window.dispatchEvent(new CustomEvent('devnexus-location-changed', { detail: newLoc }));
  };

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
      {/* 1. Global Floating Glass Topbar (Harmonized with Sidebar Floating Island Design) */}
      <Box
        component="header"
        sx={{
          ...glassSurface,
          position: 'sticky',
          top: { xs: 8, md: 16 },
          zIndex: 90,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          px: { xs: 1.5, sm: 2.5, md: 3 },
          py: 0.9,
          ml: { xs: 1, md: '112px' },
          mr: { xs: 1, md: '16px' },
          mt: { xs: 1, md: 2 },
          mb: { xs: 1, md: 1.5 },
          transition: 'all 0.25s cubic-bezier(0.16, 1, 0.3, 1)',
        }}
      >
        {/* Left Section: Mobile Brand / Desktop Module Breadcrumb */}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
          {/* Mobile Logo Link */}
          <Box
            component={Link}
            to="/"
            sx={{
              display: { xs: 'flex', md: 'none' },
              alignItems: 'center',
              justifyContent: 'center',
              width: 32,
              height: 32,
              borderRadius: '10px',
              overflow: 'hidden',
              boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
              flexShrink: 0,
            }}
          >
            <Box component="img" src="/favicon.svg" alt="DevNexus" sx={{ width: '100%', height: '100%' }} />
          </Box>

          {/* Desktop Platform Title + Section Pill */}
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.2 }}>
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
                fontSize: { xs: '0.85rem', sm: '0.92rem' },
                lineHeight: 1,
              }}
            >
              DEVNEXUS
            </Typography>

            <Box
              sx={{
                display: { xs: 'none', sm: 'block' },
                width: 4,
                height: 4,
                borderRadius: '50%',
                bgcolor: isDark ? 'rgba(255, 255, 255, 0.3)' : 'rgba(0, 0, 0, 0.22)',
              }}
            />

            {/* Active Module Indicator Chip */}
            <Chip
              size="small"
              icon={
                <Box sx={{ display: 'flex', alignItems: 'center', ml: 0.3, '& svg': { fontSize: '0.95rem' } }}>
                  {activeItem.icon}
                </Box>
              }
              label={activeItem.label}
              sx={{
                display: { xs: 'none', sm: 'inline-flex' },
                height: 24,
                fontWeight: 700,
                fontSize: '0.75rem',
                bgcolor: isDark ? 'rgba(56, 189, 248, 0.12)' : 'rgba(37, 99, 235, 0.08)',
                color: isDark ? '#38bdf8' : '#2563eb',
                border: `1px solid ${isDark ? 'rgba(56, 189, 248, 0.25)' : 'rgba(37, 99, 235, 0.2)'}`,
                borderRadius: '8px',
              }}
            />
          </Box>
        </Box>

        {/* Right Section: Global Location + Unified Language Switcher + Theme Toggle */}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: { xs: 0.8, sm: 1.5 } }}>
          {/* Location Badge (Click to open modal / GPS anywhere) */}
          <Tooltip
            title={lang === 'vi' ? 'Bấm để đổi vị trí hoặc lấy GPS' : 'Click to change location or use GPS'}
            arrow
          >
            <Box
              role="button"
              tabIndex={0}
              onClick={() => setLocationModalOpen(true)}
              onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && setLocationModalOpen(true)}
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: 0.5,
                px: { xs: 0.9, sm: 1.4 },
                py: 0.45,
                borderRadius: '10px',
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
                  display: { xs: 'none', sm: 'block' },
                  fontSize: { xs: '0.72rem', sm: '0.8rem' },
                  maxWidth: { xs: 80, sm: 140 },
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
              >
                {currentLoc.city}
              </Typography>
            </Box>
          </Tooltip>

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
                width: { xs: 66, sm: 76 },
                height: 28,
                borderRadius: '10px',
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
                  borderRadius: '8px',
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
                  fontSize: '0.72rem',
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
                  fontSize: '0.72rem',
                  color: lang === 'en' ? (isDark ? '#fff' : '#1e3a8a') : (isDark ? '#94a3b8' : '#64748b'),
                  transition: 'color 0.2s ease',
                }}
              >
                EN
              </Box>
            </Box>
          </Tooltip>

          {/* Modern Sliding Capsule Theme Toggle (Harmonized with Language Switcher) */}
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
                width: { xs: 66, sm: 72 },
                height: 28,
                borderRadius: '10px',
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
                  borderRadius: '8px',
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
                <LightModeIcon sx={{ fontSize: 16 }} />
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
                <DarkModeIcon sx={{ fontSize: 16 }} />
              </Box>
            </Box>
          </Tooltip>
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

      {/* 4. Main Content Area */}
      <Box
        component="main"
        sx={{
          flex: 1,
          ml: { xs: 0, md: '96px' },
          px: { xs: 1.5, sm: 2.5, md: '16px' },
          pt: 0,
          pb: { xs: '84px', md: '36px' },
          minWidth: 0,
          position: 'relative',
        }}
      >
        {children}
      </Box>

      {/* Global Location Picker Modal (Accessible everywhere across the platform) */}
      <LocationPickerModal
        open={isLocationModalOpen}
        onClose={() => setLocationModalOpen(false)}
        currentLocation={currentLoc}
        onSelectLocation={handleSelectLocation}
        lang={lang}
      />
    </Box>
  );

  return isDaylightPage ? content : <AmbientAtmosphere>{content}</AmbientAtmosphere>;
}
