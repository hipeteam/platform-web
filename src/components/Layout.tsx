import { Link, useLocation } from 'react-router-dom';
import { Box, ListItemIcon, Tooltip, useTheme, IconButton, Typography } from '@mui/material';
import {
  RocketLaunch as RocketIcon,
  DarkModeOutlined as DarkModeIcon,
  LightModeOutlined as LightModeIcon,
  DashboardOutlined as DashboardIcon,
  AccountTreeOutlined as FlowIcon,
  PublicOutlined as VietnamIcon,
  SearchOutlined as ResearchIcon,
} from '@mui/icons-material';
import { useThemeMode } from '@/lib/theme-context';

interface LayoutProps {
  children: React.ReactNode;
}

const menuItems = [
  { path: '/backlog2redmine', label: 'Backlog2Redmine', icon: <RocketIcon /> },
  { path: '/overview', label: 'Overview', icon: <DashboardIcon /> },
  { path: '/flows', label: 'Capital Flow', icon: <FlowIcon /> },
  { path: '/countries/vietnam', label: 'Vietnam', icon: <VietnamIcon /> },
  { path: '/research', label: 'AI Research', icon: <ResearchIcon /> },
];

export function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const theme = useTheme();
  const { mode, toggleTheme } = useThemeMode();

  const isActive = (path: string) => (path === '/' ? location.pathname === path : location.pathname.startsWith(path));

  return (
    <Box
      sx={{
        display: 'flex',
        minHeight: '100vh',
        bgcolor: theme.palette.background.default,
      }}
    >
      {/* ── Floating Sidebar ── */}
      <Box
        data-testid="global-platform-sidebar"
        sx={{
          position: 'fixed',
          left: { xs: 8, sm: 16 },
          top: { xs: 8, sm: 16 },
          bottom: { xs: 8, sm: 16 },
          width: { xs: 64, sm: 80 },
          bgcolor: theme.palette.background.paper,
          borderRadius: '12px',
          boxShadow: mode === 'light' ? '0 1px 3px 0 rgba(0, 0, 0, 0.05), 0 1px 2px 0 rgba(0, 0, 0, 0.03)' : 'none',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          py: { xs: 2, sm: 3 },
          zIndex: 100,
          border: `1px solid ${theme.palette.divider}`,
          overflow: 'hidden',
        }}
      >
        {/* Logo */}
          <Box
          component={Link}
          to="/"
          aria-label="Backlog2Redmine home"
          sx={{
            position: 'relative',
            width: { xs: 38, sm: 44 },
            height: { xs: 38, sm: 44 },
            borderRadius: '8px',
            background: 'white',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            mb: { xs: 3, sm: 4 },
            transition: 'all 0.2s ease',
            border: `1px solid ${theme.palette.divider}`,
            overflow: 'hidden',
            '&:hover': {
              transform: 'translateY(-1px)',
              boxShadow: mode === 'light' ? '0 4px 6px -1px rgba(0, 0, 0, 0.05)' : 'none',
            },
          }}
        >
          <Typography color="primary" fontWeight={800}>CFR</Typography>
        </Box>

        {/* Nav Items */}
        <Box
          sx={{
            display: 'flex',
            flexDirection: 'column',
            gap: 1,
            flex: 1,
            width: '100%',
            px: { xs: 1, sm: 1.5 },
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
                    borderRadius: '8px',
                    textDecoration: 'none',
                    color: active ? theme.palette.primary.main : theme.palette.text.secondary,
                    transition: 'all 0.2s ease',
                    bgcolor: active ? (mode === 'light' ? '#eff6ff' : 'rgba(79, 70, 229, 0.15)') : 'transparent',
                    '&:hover': {
                      bgcolor: active ? (mode === 'light' ? '#eff6ff' : 'rgba(79, 70, 229, 0.15)') : (mode === 'light' ? '#f8fafc' : 'rgba(255,255,255,0.05)'),
                      color: active ? theme.palette.primary.main : theme.palette.text.primary,
                    },
                  }}
                >
                  <ListItemIcon
                    sx={{
                      color: 'inherit',
                      minWidth: 'auto',
                      '& .MuiSvgIcon-root': { fontSize: 22 },
                    }}
                  >
                    {item.icon}
                  </ListItemIcon>
                </Box>
              </Tooltip>
            );
          })}
        </Box>

        {/* Theme Toggle */}
        <Box sx={{ px: { xs: 1, sm: 1.5 }, mt: 'auto' }}>
          <Tooltip title={mode === 'light' ? 'Dark Mode' : 'Light Mode'} placement="right" arrow>
            <IconButton
              onClick={toggleTheme}
              aria-label={mode === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
              sx={{
                width: { xs: 38, sm: 44 },
                height: { xs: 38, sm: 44 },
                borderRadius: '8px',
                color: theme.palette.text.secondary,
                '&:hover': {
                  bgcolor: mode === 'light' ? '#f8fafc' : 'rgba(255,255,255,0.05)',
                  color: theme.palette.primary.main,
                },
              }}
            >
              {mode === 'light' ? <DarkModeIcon fontSize="small" /> : <LightModeIcon fontSize="small" />}
            </IconButton>
          </Tooltip>
        </Box>
        </Box>

      {/* ── Main Content Area ── */}
      <Box
        sx={{
          flex: 1,
          ml: { xs: '80px', sm: '112px' },
          mr: { xs: 0, sm: 3 },
          display: 'flex',
          flexDirection: 'column',
          minWidth: 0,
          minHeight: '100vh',
        }}
      >
        {/* ── Page Content ── */}
        <Box
          sx={{
            flex: 1,
            p: { xs: 2, sm: 3 },
            minWidth: 0,
            display: 'flex',
            flexDirection: 'column',
            gap: 3,
            pb: 5,
          }}
        >
          {children}
        </Box>
      </Box>
    </Box>
  );
}


