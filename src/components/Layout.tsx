import { Link, useLocation } from 'react-router-dom';
import { Box, ListItemIcon, Tooltip, useTheme, Typography, IconButton } from '@mui/material';
import {
  RocketLaunch as RocketIcon,
  AutoAwesome as AutoAwesomeIcon,
  SettingsOutlined as SettingsIcon,
  DarkModeOutlined as DarkModeIcon,
  LightModeOutlined as LightModeIcon,
} from '@mui/icons-material';
import B2RIcon from '../assets/icon.png';
import { useThemeMode } from '@/lib/theme-context';

const SIDEBAR_WIDTH = 80;

interface LayoutProps {
  children: React.ReactNode;
}

const menuItems = [
  { path: '/', label: 'Backlog2Redmine', icon: <RocketIcon /> },
  { path: '/demo-effects', label: 'Demo Effects', icon: <AutoAwesomeIcon /> },
  { path: '/admin', label: 'Admin Panel', icon: <SettingsIcon /> },
];

export function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const theme = useTheme();
  const { mode, toggleTheme } = useThemeMode();

  const isActive = (path: string) => location.pathname === path;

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
        sx={{
          position: 'fixed',
          left: 16,
          top: 16,
          bottom: 16,
          width: SIDEBAR_WIDTH,
          bgcolor: theme.palette.background.paper,
          borderRadius: '12px',
          boxShadow: mode === 'light' ? '0 1px 3px 0 rgba(0, 0, 0, 0.05), 0 1px 2px 0 rgba(0, 0, 0, 0.03)' : 'none',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          py: 3,
          zIndex: 100,
          border: `1px solid ${theme.palette.divider}`,
          overflow: 'hidden',
        }}
      >
        {/* Logo */}
        <Box
          component={Link}
          to="/"
          sx={{
            position: 'relative',
            width: 44,
            height: 44,
            borderRadius: '8px',
            background: 'white',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            mb: 4,
            transition: 'all 0.2s ease',
            border: `1px solid ${theme.palette.divider}`,
            overflow: 'hidden',
            '&:hover': {
              transform: 'translateY(-1px)',
              boxShadow: mode === 'light' ? '0 4px 6px -1px rgba(0, 0, 0, 0.05)' : 'none',
            },
          }}
        >
          <img src={B2RIcon} alt="B2R" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
        </Box>

        {/* Nav Items */}
        <Box
          sx={{
            display: 'flex',
            flexDirection: 'column',
            gap: 1,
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
        <Box sx={{ px: 1.5, mt: 'auto' }}>
          <Tooltip title={mode === 'light' ? 'Dark Mode' : 'Light Mode'} placement="right" arrow>
            <IconButton
              onClick={toggleTheme}
              sx={{
                width: 44,
                height: 44,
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

        {/* Nav Items */}
        <Box
          sx={{
            display: 'flex',
            flexDirection: 'column',
            gap: 0.75,
            flex: 1,
            width: '100%',
            px: 1.25,
          }}
        >
          {menuItems.map((item) => {
            const active = isActive(item.path);
            return (
              <Tooltip key={item.path} title={item.label} placement="right" arrow>
                <Box
                  component={Link}
                  to={item.path}
                  sx={{
                    position: 'relative',
                    width: '100%',
                    aspectRatio: '1',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderRadius: '16px',
                    textDecoration: 'none',
                    color: active ? '#6366f1' : '#94a3b8',
                    transition: 'all 240ms cubic-bezier(0.4, 0, 0.2, 1)',
                    mb: 0.5,
                    '&:hover': {
                      bgcolor: active ? 'rgba(99,102,241,0.06)' : 'rgba(0,0,0,0.03)',
                      color: active ? '#4f46e5' : '#64748b',
                      '& .icon-container': {
                        transform: 'scale(1.1)',
                      },
                    },
                  }}
                >
                  {active && (
                    <Box
                      sx={{
                        position: 'absolute',
                        left: -8,
                        top: '50%',
                        transform: 'translateY(-50%)',
                        width: 4,
                        height: 24,
                        bgcolor: '#6366f1',
                        borderRadius: '0 4px 4px 0',
                        boxShadow: '0 0 10px rgba(99,102,241,0.5)',
                      }}
                    />
                  )}
                  <Box
                    className="icon-container"
                    sx={{
                      position: 'relative',
                      zIndex: 1,
                      width: 42,
                      height: 42,
                      borderRadius: '12px',
                      bgcolor: active ? 'white' : 'transparent',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      boxShadow: active ? '0 4px 12px rgba(99,102,241,0.14)' : 'none',
                      transition: 'all 240ms cubic-bezier(0.4, 0, 0.2, 1)',
                      border: active ? '1px solid rgba(99,102,241,0.08)' : '1px solid transparent',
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
                </Box>
              </Tooltip>
            );
          })}
        </Box>

        {/* Settings button removed – now only in navigation items */}
      </Box>

      {/* ── Main Content Area ── */}
      <Box
        sx={{
          flex: 1,
          ml: `${SIDEBAR_WIDTH + 32}px`,
          mr: 3,
          display: 'flex',
          flexDirection: 'column',
          minHeight: '100vh',
        }}
      >
        {/* ── Page Content ── */}
        <Box
          sx={{
            flex: 1,
            p: 3,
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
