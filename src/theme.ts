import { createTheme } from '@mui/material/styles';
import type { PaletteMode } from '@mui/material';

export const getTheme = (mode: PaletteMode) => createTheme({
  palette: {
    mode,
    primary: {
      main: '#4f46e5',
      light: '#6366f1',
      dark: '#4338ca',
      contrastText: '#ffffff',
    },
    secondary: {
      main: '#7c3aed',
      light: '#8b5cf6',
      dark: '#6d28d9',
      contrastText: '#ffffff',
    },
    success: {
      main: '#10b981',
      light: mode === 'light' ? '#d1fae5' : 'rgba(16, 185, 129, 0.2)',
      dark: '#059669',
      contrastText: '#ffffff',
    },
    warning: {
      main: '#f59e0b',
      light: mode === 'light' ? '#fef3c7' : 'rgba(245, 158, 11, 0.2)',
      dark: '#d97706',
      contrastText: '#ffffff',
    },
    error: {
      main: '#ef4444',
      light: mode === 'light' ? '#fee2e2' : 'rgba(239, 68, 68, 0.2)',
      dark: '#dc2626',
      contrastText: '#ffffff',
    },
    background: {
      default: mode === 'light' ? '#f8fafc' : '#020617',
      paper: mode === 'light' ? '#ffffff' : '#0f172a',
    },
    text: {
      primary: mode === 'light' ? '#111827' : '#f8fafc',
      secondary: mode === 'light' ? '#4b5563' : '#94a3b8',
    },
    divider: mode === 'light' ? '#f1f5f9' : '#1e293b',
  },
  typography: {
    fontFamily: '"Inter", "SF Pro Display", -apple-system, sans-serif',
    h1: { fontSize: '2.25rem', fontWeight: 800, letterSpacing: '-0.025em' },
    h2: { fontSize: '1.875rem', fontWeight: 700, letterSpacing: '-0.025em' },
    h3: { fontSize: '1.5rem', fontWeight: 700, letterSpacing: '-0.025em' },
    h4: { fontSize: '1.25rem', fontWeight: 700, letterSpacing: '-0.025em' },
    h5: { fontSize: '1.125rem', fontWeight: 600 },
    h6: { fontSize: '1rem', fontWeight: 600 },
    button: { textTransform: 'none', fontWeight: 600 },
  },
  shape: {
    borderRadius: 8,
  },
  components: {
    MuiButton: {
      styleOverrides: {
        root: {
          borderRadius: 8,
          padding: '8px 16px',
          boxShadow: 'none',
          transition: 'all 0.2s ease',
          '&:hover': {
            boxShadow: 'none',
            transform: 'translateY(-1px)',
          },
        },
      },
    },
    MuiCard: {
      styleOverrides: {
        root: {
          borderRadius: 12,
          border: mode === 'light' ? '1px solid #f1f5f9' : '1px solid #1e293b',
          boxShadow: mode === 'light' ? '0 1px 3px 0 rgba(0, 0, 0, 0.05)' : 'none',
          backgroundImage: 'none',
        },
      },
    },
    MuiChip: {
      styleOverrides: {
        root: {
          borderRadius: 6,
          fontWeight: 600,
          fontSize: '0.75rem',
        },
        colorPrimary: {
          backgroundColor: mode === 'light' ? '#eff6ff' : 'rgba(79, 70, 229, 0.2)',
          color: mode === 'light' ? '#2563eb' : '#818cf8',
        },
      },
    },
    MuiTableCell: {
      styleOverrides: {
        head: {
          backgroundColor: mode === 'light' ? '#f8fafc' : '#0f172a',
          color: mode === 'light' ? '#64748b' : '#94a3b8',
          fontWeight: 600,
          borderBottom: mode === 'light' ? '1px solid #f1f5f9' : '1px solid #1e293b',
        },
        root: {
          borderBottom: mode === 'light' ? '1px solid #f1f5f9' : '1px solid #1e293b',
        },
      },
    },
  },
});

export default getTheme('light'); // Legacy export for compatibility during migration
