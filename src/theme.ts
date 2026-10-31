import { createTheme } from '@mui/material/styles';
import type { PaletteMode } from '@mui/material';

export const getTheme = (mode: PaletteMode) => createTheme({
  palette: {
    mode,
    primary: {
      main: '#3e5ba3',
      light: '#4a6bb8',
      dark: '#324b88',
      contrastText: '#ffffff',
    },
    secondary: {
      main: '#0d9488',
      light: '#14b8a6',
      dark: '#0f766e',
      contrastText: '#ffffff',
    },
    success: {
      main: '#10b981',
      light: mode === 'light' ? '#dcfce7' : 'rgba(74, 222, 128, 0.15)',
      dark: '#059669',
      contrastText: '#ffffff',
    },
    warning: {
      main: '#f59e0b',
      light: mode === 'light' ? '#fef3c7' : 'rgba(251, 191, 36, 0.15)',
      dark: '#d97706',
      contrastText: '#ffffff',
    },
    error: {
      main: '#ef4444',
      light: mode === 'light' ? '#fee2e2' : 'rgba(248, 113, 113, 0.15)',
      dark: '#dc2626',
      contrastText: '#ffffff',
    },
    background: {
      default: mode === 'light' ? '#f8fafc' : '#090e17',
      paper: mode === 'light' ? '#ffffff' : '#131d2e',
    },
    text: {
      primary: mode === 'light' ? '#0f172a' : '#f8fafc',
      secondary: mode === 'light' ? '#64748b' : '#94a3b8',
    },
    divider: mode === 'light' ? '#e2e8f0' : '#243247',
  },
  typography: {
    fontFamily: '"Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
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
          transition: 'all 0.15s ease',
          '&:hover': {
            boxShadow: 'none',
            transform: 'translateY(-1px)',
          },
          '&:active': {
            transform: 'scale(0.98)',
          },
        },
        containedPrimary: {
          backgroundColor: '#3e5ba3',
          '&:hover': {
            backgroundColor: '#324b88',
          },
        },
      },
    },
    MuiCard: {
      styleOverrides: {
        root: {
          borderRadius: 12,
          border: mode === 'light' ? '1px solid #e2e8f0' : '1px solid #243247',
          boxShadow: mode === 'light' ? '0 1px 3px 0 rgba(0, 0, 0, 0.04)' : 'none',
          backgroundImage: 'none',
          backgroundColor: mode === 'light' ? '#ffffff' : '#131d2e',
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
          backgroundColor: mode === 'light' ? '#eef2f9' : 'rgba(62, 91, 163, 0.2)',
          color: mode === 'light' ? '#3e5ba3' : '#9bb4f5',
          border: mode === 'light' ? '1px solid #cbd5e1' : '1px solid #334155',
        },
      },
    },
    MuiTableCell: {
      styleOverrides: {
        head: {
          backgroundColor: mode === 'light' ? '#f8fafc' : '#0b111e',
          color: mode === 'light' ? '#64748b' : '#94a3b8',
          fontWeight: 600,
          borderBottom: mode === 'light' ? '1px solid #e2e8f0' : '1px solid #243247',
        },
        root: {
          borderBottom: mode === 'light' ? '1px solid #e2e8f0' : '1px solid #243247',
        },
      },
    },
  },
});

export default getTheme('light');
