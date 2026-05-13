import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Box,
  ListItemIcon,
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
} from '@mui/icons-material';
import B2RIcon from '../assets/icon.png';

const SIDEBAR_WIDTH = 80;

interface LayoutProps {
  children: React.ReactNode;
}

const menuItems = [
  { path: '/', label: 'Backlog2Redmine', icon: <img src={B2RIcon} alt="B2R" width={21} /> },
  { path: '/demo-effects', label: 'Demo Effects', icon: <img src={B2RIcon} alt="B2R" width={21} /> },
];

export function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const theme = useTheme();

  const isActive = (path: string) => location.pathname === path;

  return (
    <Box
      sx={{
        display: 'flex',
        minHeight: '100vh',
        bgcolor: '#f5f7fb',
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
          bgcolor: 'rgba(255,255,255,0.82)',
          backdropFilter: 'blur(20px)',
          WebkitBackdropFilter: 'blur(20px)',
          borderRadius: '20px',
          boxShadow: '0 4px 24px rgba(99,102,241,0.06), 0 1px 3px rgba(0,0,0,0.04)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          py: 2.5,
          zIndex: 100,
          border: '1px solid rgba(255,255,255,0.7)',
          overflow: 'hidden',
          '&::before': {
            content: '""',
            position: 'absolute',
            inset: 0,
            borderRadius: '20px',
            background: 'linear-gradient(160deg, rgba(99,102,241,0.04) 0%, transparent 60%)',
            pointerEvents: 'none',
          },
        }}
      >
        {/* Logo */}
        <Box
          sx={{
            position: 'relative',
            width: 44,
            height: 44,
            borderRadius: '14px',
            background: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            mb: 3.5,
            boxShadow: '0 4px 14px rgba(99,102,241,0.35)',
            fontSize: 15,
            fontWeight: 800,
            color: 'white',
            letterSpacing: '-0.5px',
          }}
        >
          B2R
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
                    borderRadius: '14px',
                    textDecoration: 'none',
                    color: active ? theme.palette.primary.main : '#94a3b8',
                    transition: 'all 220ms cubic-bezier(0.22,1,0.36,1)',
                    '&:hover': {
                      bgcolor: active ? 'rgba(99,102,241,0.08)' : 'rgba(0,0,0,0.04)',
                      color: active ? theme.palette.primary.main : '#64748b',
                      transform: 'translateX(2px)',
                    },
                  }}
                >
                  {active && (
                    <Box
                      sx={{
                        position: 'absolute',
                        left: 0,
                        top: '50%',
                        transform: 'translateY(-50%)',
                        width: 3,
                        height: '60%',
                        bgcolor: theme.palette.primary.main,
                        borderRadius: '0 4px 4px 0',
                        boxShadow: '0 2px 8px rgba(99,102,241,0.4)',
                        animation: 'slideIn 220ms cubic-bezier(0.22,1,0.36,1)',
                        '@keyframes slideIn': {
                          from: { height: '30%', opacity: 0 },
                          to: { height: '60%', opacity: 1 },
                        },
                      }}
                    />
                  )}
                  {active && (
                    <Box
                      sx={{
                        position: 'absolute',
                        inset: 0,
                        bgcolor: 'rgba(99,102,241,0.07)',
                        borderRadius: '14px',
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
                      bgcolor: active ? 'white' : 'transparent',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      boxShadow: active ? '0 2px 8px rgba(99,102,241,0.18)' : 'none',
                      transition: 'all 220ms cubic-bezier(0.22,1,0.36,1)',
                    }}
                  >
                    <ListItemIcon
                      sx={{
                        color: 'inherit',
                        minWidth: 'auto',
                        '& .MuiSvgIcon-root': { fontSize: 21 },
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
        {/* ── Sticky Header ── */}
        <Box
          sx={{
            position: 'sticky',
            top: 12,
            zIndex: 50,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            py: 1.5,
            px: 2,
            bgcolor: 'rgba(245,247,251,0.8)',
            backdropFilter: 'blur(16px)',
            WebkitBackdropFilter: 'blur(16px)',
            borderRadius: '16px',
            border: '1px solid rgba(255,255,255,0.7)',
            boxShadow: '0 2px 12px rgba(0,0,0,0.04)',
            mt: 2,
            mx: 0.5,
            gap: 2,
          }}
        >
          {/* Search */}
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 1.5,
              flex: 1,
              maxWidth: 480,
              pl: 0.5,
            }}
          >
            <Box
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: 1.25,
                flex: 1,
                bgcolor: 'rgba(255,255,255,0.7)',
                borderRadius: '12px',
                border: '1px solid rgba(0,0,0,0.06)',
                px: 1.5,
                py: 0.75,
                transition: 'all 200ms ease',
                '&:focus-within': {
                  borderColor: 'rgba(99,102,241,0.4)',
                  bgcolor: 'rgba(255,255,255,0.9)',
                  boxShadow: '0 0 0 3px rgba(99,102,241,0.08)',
                },
              }}
            >
              <SearchIcon sx={{ color: '#94a3b8', fontSize: 20 }} />
              <Box
                component="input"
                placeholder="Search versions, releases..."
                sx={{
                  flex: 1,
                  border: 'none',
                  outline: 'none',
                  bgcolor: 'transparent',
                  fontSize: '0.875rem',
                  color: '#1e293b',
                  fontFamily: 'inherit',
                  '&::placeholder': { color: '#94a3b8' },
                }}
              />
              <Box
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 0.5,
                  px: 0.75,
                  py: 0.25,
                  bgcolor: '#f1f5f9',
                  borderRadius: '6px',
                  border: '1px solid rgba(0,0,0,0.06)',
                }}
              >
                <Typography sx={{ fontSize: '0.7rem', color: '#94a3b8', fontWeight: 600, lineHeight: 1 }}>
                  ⌘
                </Typography>
                <Typography sx={{ fontSize: '0.7rem', color: '#94a3b8', fontWeight: 600, lineHeight: 1 }}>
                  K
                </Typography>
              </Box>
            </Box>
          </Box>

          {/* Right cluster */}
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25 }}>
            <IconButton
              sx={{
                width: 38,
                height: 38,
                borderRadius: '12px',
                bgcolor: 'rgba(255,255,255,0.7)',
                border: '1px solid rgba(0,0,0,0.06)',
                transition: 'all 200ms ease',
                '&:hover': {
                  bgcolor: 'white',
                  transform: 'translateY(-1px)',
                },
              }}
            >
              <NotificationsIcon sx={{ color: '#64748b', fontSize: 20 }} />
            </IconButton>

            <Avatar
              sx={{
                width: 38,
                height: 38,
                borderRadius: '12px',
                background: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)',
                fontSize: 13,
                fontWeight: 700,
                color: 'white',
                boxShadow: '0 2px 8px rgba(99,102,241,0.25)',
                border: '2px solid rgba(255,255,255,0.9)',
              }}
            >
              U
            </Avatar>
          </Box>
        </Box>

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
