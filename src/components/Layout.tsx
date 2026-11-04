import { Link, useLocation } from 'react-router-dom';
import { Box, ListItemIcon, Tooltip, useTheme, IconButton } from '@mui/material';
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
} from '@mui/icons-material';
import { useThemeMode } from '@/lib/theme-context';
import { AmbientAtmosphere } from '@/components/effects/AmbientAtmosphere';

interface LayoutProps {
  children: React.ReactNode;
}

const menuItems = [
  { path: '/', label: 'Daylight • Daily Moment', icon: <DaylightIcon /> },
  { path: '/hub', label: 'Extension Hub', icon: <ExtensionIcon /> },
  { path: '/tablesnap', label: 'TableSnap', icon: <TableChartIcon /> },
  { path: '/backlog2redmine', label: 'Backlog2Redmine', icon: <SyncAltIcon /> },
  { path: '/life-guide', label: 'Cẩm nang sống', icon: <MenuBookIcon /> },
  { path: '/pet-world', label: 'Virtual Pet World', icon: <PetWorldIcon /> },
  { path: '/love-lab', label: 'Love Lab', icon: <LoveLabIcon /> },
];

export function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const theme = useTheme();
  const { mode, toggleTheme } = useThemeMode();
  const isDark = mode === 'dark';
  const visibleMenuItems = menuItems;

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

  // Disable outer general atmosphere on Daylight page because it has its own weather-driven dynamic atmosphere
  const isDaylightPage = location.pathname === '/' || location.pathname.startsWith('/daylight');

  const content = (
    <Box
      sx={{
        display: 'flex',
        minHeight: '100vh',
        bgcolor: 'transparent',
      }}
    >
      {/* Floating Sidebar */}
      <Box
        data-testid="global-platform-sidebar"
        sx={{
          position: 'fixed',
          left: { xs: 8, sm: 16 },
          top: { xs: 8, sm: 16 },
          bottom: { xs: 8, sm: 16 },
          width: { xs: 64, sm: 80 },
          bgcolor: isDark ? 'rgba(19, 29, 46, 0.75)' : 'rgba(255, 255, 255, 0.75)',
          backdropFilter: 'blur(20px)',
          WebkitBackdropFilter: 'blur(20px)',
          borderRadius: '16px',
          boxShadow: isDark
            ? '0 10px 30px -5px rgba(0, 0, 0, 0.5)'
            : '0 10px 30px -5px rgba(148, 163, 184, 0.25)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          py: { xs: 2, sm: 3 },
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
              width: { xs: 38, sm: 44 },
              height: { xs: 38, sm: 44 },
              borderRadius: '12px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              mb: { xs: 3, sm: 4 },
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
              '&:focus-visible': {
                outline: `2px solid ${theme.palette.primary.main}`,
                outlineOffset: 2,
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
            px: { xs: 1, sm: 1.5 },
          }}
        >
          {visibleMenuItems.map((item) => {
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
                    transition: 'all 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
                    '&:hover': {
                      bgcolor: isDark
                        ? 'rgba(255, 255, 255, 0.08)'
                        : 'rgba(0, 0, 0, 0.04)',
                      color: isDark ? '#ffffff' : theme.palette.text.primary,
                      transform: 'scale(1.05)',
                    },
                    '&:focus-visible': {
                      outline: `2px solid ${theme.palette.primary.main}`,
                      outlineOffset: 2,
                    },
                  }}
                >
                  {/* Active Indicator Bar */}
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
                        boxShadow: isDark
                          ? '0 0 10px #38bdf8'
                          : '0 0 8px rgba(62, 91, 163, 0.4)',
                      }}
                    />
                  )}
                  <ListItemIcon
                    sx={{
                      minWidth: 'auto',
                      color: 'inherit',
                      justifyContent: 'center',
                      '& svg': {
                        fontSize: { xs: 20, sm: 22 },
                        filter: active
                          ? isDark
                            ? 'drop-shadow(0 0 6px rgba(56, 189, 248, 0.5))'
                            : 'none'
                          : 'none',
                      },
                    }}
                  >
                    {item.icon}
                  </ListItemIcon>
                </Box>
              </Tooltip>
            );
          })}
        </Box>

        {/* Theme Toggle Button */}
        <Tooltip
          title={isDark ? 'Chuyển sang chế độ Sáng' : 'Chuyển sang chế độ Tối'}
          placement="right"
          arrow
        >
          <IconButton
            onClick={toggleTheme}
            aria-label="Toggle theme mode"
            sx={{
              width: { xs: 38, sm: 44 },
              height: { xs: 38, sm: 44 },
              borderRadius: '12px',
              color: isDark ? '#fbbf24' : '#475569',
              bgcolor: isDark ? 'rgba(251, 191, 36, 0.1)' : 'rgba(0, 0, 0, 0.04)',
              border: `1px solid ${isDark ? 'rgba(251, 191, 36, 0.25)' : 'rgba(0, 0, 0, 0.08)'}`,
              transition: 'all 0.2s ease',
              '&:hover': {
                bgcolor: isDark ? 'rgba(251, 191, 36, 0.2)' : 'rgba(0, 0, 0, 0.08)',
                transform: 'rotate(15deg) scale(1.05)',
              },
            }}
          >
            {isDark ? <LightModeIcon sx={{ fontSize: 20 }} /> : <DarkModeIcon sx={{ fontSize: 20 }} />}
          </IconButton>
        </Tooltip>
      </Box>

      {/* Main Content Area */}
      <Box
        component="main"
        sx={{
          flex: 1,
          ml: { xs: '76px', sm: '104px' },
          p: { xs: 2, sm: 3, md: 4 },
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
