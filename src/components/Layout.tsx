import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Box,
  List,
  ListItemButton,
  ListItemIcon,
  TextField,
  InputAdornment,
  Typography,
  Tooltip,
  Avatar,
  IconButton,
  useTheme,
} from '@mui/material';
import {
  Home as HomeIcon,
  AutoAwesome as AutoAwesomeIcon,
  Settings as SettingsIcon,
  Search as SearchIcon,
  NotificationsNone as NotificationsIcon,
  Menu as MenuIcon,
} from '@mui/icons-material';

const SIDEBAR_WIDTH = 72;

interface LayoutProps {
  children: React.ReactNode;
}

const menuItems = [
  { path: '/', label: 'Backlog2Redmine', icon: <HomeIcon /> },
  { path: '/demo-effects', label: 'Demo Effects', icon: <AutoAwesomeIcon /> },
  { path: '/admin', label: 'Admin', icon: <SettingsIcon /> },
];

export function Layout({ children }: LayoutProps) {
  const [activeItem, setActiveItem] = useState('/');
  const location = useLocation();
  const theme = useTheme();

  const isActive = (path: string) => location.pathname === path;

  return (
    <Box
      sx={{
        display: 'flex',
        minHeight: '100vh',
        bgcolor: theme.palette.background.default,
      }}
    >
      <Box
        sx={{
          position: 'fixed',
          left: 16,
          top: 16,
          bottom: 16,
          width: SIDEBAR_WIDTH,
          bgcolor: 'white',
          borderRadius: '24px',
          boxShadow: '0 4px 24px rgba(0, 0, 0, 0.04), 0 1px 2px rgba(0, 0, 0, 0.02)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          py: 2.5,
          zIndex: 100,
          border: '1px solid rgba(0, 0, 0, 0.04)',
        }}
      >
        <Box
          sx={{
            width: 40,
            height: 40,
            borderRadius: '12px',
            background: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            mb: 3,
            fontSize: 18,
            boxShadow: '0 4px 12px rgba(99, 102, 241, 0.3)',
          }}
        >
          B2R
        </Box>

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
          {menuItems.map((item) => (
            <Tooltip key={item.path} title={item.label} placement="right" arrow>
              <Box
                component={Link}
                to={item.path}
                onClick={() => setActiveItem(item.path)}
                sx={{
                  position: 'relative',
                  width: '100%',
                  aspectRatio: '1',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderRadius: '16px',
                  textDecoration: 'none',
                    color: isActive(item.path) ? theme.palette.primary.main : theme.palette.grey[400],
                    transition: 'all 0.2s ease',
                    '&:hover': {
                      bgcolor: isActive(item.path) ? 'rgba(99, 102, 241, 0.08)' : 'rgba(0, 0, 0, 0.04)',
                      color: isActive(item.path) ? theme.palette.primary.main : theme.palette.grey[500],
                    },
                }}
              >
                {isActive(item.path) && (
                  <Box
                    sx={{
                      position: 'absolute',
                      inset: 0,
                      bgcolor: 'rgba(99, 102, 241, 0.1)',
                      borderRadius: '16px',
                    }}
                  />
                )}
                <Box
                  sx={{
                    position: 'relative',
                    zIndex: 1,
                    width: 40,
                    height: 40,
                    borderRadius: '50%',
                    bgcolor: isActive(item.path) ? 'white' : 'transparent',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    boxShadow: isActive(item.path) ? '0 2px 8px rgba(99, 102, 241, 0.2)' : 'none',
                    transition: 'all 0.2s ease',
                  }}
                >
                  <ListItemIcon
                    sx={{
                      color: 'inherit',
                      minWidth: 'auto',
                      '& .MuiSvgIcon-root': {
                        fontSize: 22,
                      },
                    }}
                  >
                    {item.icon}
                  </ListItemIcon>
                </Box>
              </Box>
            </Tooltip>
          ))}
        </Box>

        <Box
          sx={{
            width: 36,
            height: 36,
            borderRadius: '50%',
            bgcolor: '#f1f5f9',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            transition: 'all 0.2s ease',
            '&:hover': {
              bgcolor: '#e2e8f0',
            },
          }}
        >
          <SettingsIcon sx={{ fontSize: 18, color: '#94a3b8' }} />
        </Box>
      </Box>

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
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            py: 2.5,
            px: 1,
          }}
        >
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 2,
              flex: 1,
              maxWidth: 480,
            }}
          >
            <TextField
              placeholder="Search..."
              size="small"
              sx={{
                flex: 1,
                '& .MuiOutlinedInput-root': {
                  borderRadius: '12px',
                  bgcolor: 'white',
                  boxShadow: '0 2px 8px rgba(0, 0, 0, 0.04)',
                  border: '1px solid rgba(0, 0, 0, 0.04)',
                  '& fieldset': {
                    border: 'none',
                  },
                  '&:hover fieldset': {
                    border: 'none',
                  },
                  '&.Mui-focused fieldset': {
                    border: '1px solid rgba(99, 102, 241, 0.3)',
                  },
                },
              }}
              slotProps={{
                input: {
                  startAdornment: (
                    <InputAdornment position="start">
                      <SearchIcon sx={{ color: '#94a3b8', fontSize: 20 }} />
                    </InputAdornment>
                  ),
                },
              }}
            />
          </Box>

          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
            <IconButton
              sx={{
                width: 40,
                height: 40,
                borderRadius: '12px',
                bgcolor: 'white',
                boxShadow: '0 2px 8px rgba(0, 0, 0, 0.04)',
                border: '1px solid rgba(0, 0, 0, 0.04)',
                '&:hover': {
                  bgcolor: '#f8f9fb',
                },
              }}
            >
              <NotificationsIcon sx={{ color: '#64748b', fontSize: 20 }} />
            </IconButton>

            <Avatar
              sx={{
                width: 40,
                height: 40,
                borderRadius: '12px',
                bgcolor: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)',
                fontSize: 14,
                fontWeight: 600,
                boxShadow: '0 2px 8px rgba(99, 102, 241, 0.2)',
              }}
            >
              U
            </Avatar>
          </Box>
        </Box>

        <Box
          sx={{
            flex: 1,
            bgcolor: 'white',
            borderRadius: '24px',
            boxShadow: '0 4px 24px rgba(0, 0, 0, 0.04), 0 1px 2px rgba(0, 0, 0, 0.02)',
            border: '1px solid rgba(0, 0, 0, 0.04)',
            p: 4,
            my: 2,
          }}
        >
          {children}
        </Box>
      </Box>
    </Box>
  );
}