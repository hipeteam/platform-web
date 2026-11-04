import { createTheme } from '@mui/material/styles';
import type { PaletteMode } from '@mui/material';

export const getTheme = (mode: PaletteMode) => createTheme({
  palette: {
    mode,
    primary: {
      main: mode === 'light' ? '#3e5ba3' : '#60a5fa',
      light: mode === 'light' ? '#4a6bb8' : '#93c5fd',
      dark: mode === 'light' ? '#324b88' : '#2563eb',
      contrastText: '#ffffff',
    },
    secondary: {
      main: mode === 'light' ? '#0d9488' : '#2dd4bf',
      light: mode === 'light' ? '#14b8a6' : '#5eead4',
      dark: mode === 'light' ? '#0f766e' : '#0f766e',
      contrastText: '#ffffff',
    },
    success: {
      main: '#10b981',
      light: mode === 'light' ? '#dcfce7' : 'rgba(74, 222, 128, 0.2)',
      dark: '#059669',
      contrastText: '#ffffff',
    },
    warning: {
      main: '#f59e0b',
      light: mode === 'light' ? '#fef3c7' : 'rgba(251, 191, 36, 0.2)',
      dark: '#d97706',
      contrastText: '#ffffff',
    },
    error: {
      main: '#ef4444',
      light: mode === 'light' ? '#fee2e2' : 'rgba(248, 113, 113, 0.2)',
      dark: '#dc2626',
      contrastText: '#ffffff',
    },
    background: {
      default: mode === 'light' ? '#f8fafc' : '#080d1a',
      paper: mode === 'light' ? 'rgba(255, 255, 255, 0.88)' : 'rgba(17, 27, 46, 0.92)',
    },
    text: {
      // WCAG AAA high-contrast standards for dark mode
      primary: mode === 'light' ? '#0f172a' : '#ffffff',
      secondary: mode === 'light' ? '#475569' : '#cbd5e1',
    },
    divider: mode === 'light' ? 'rgba(226, 232, 240, 0.8)' : 'rgba(255, 255, 255, 0.12)',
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
    borderRadius: 12,
  },
  components: {
    MuiButton: {
      styleOverrides: {
        root: {
          borderRadius: 10,
          padding: '8px 18px',
          boxShadow: 'none',
          transition: 'all 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
          '&:hover': {
            boxShadow: mode === 'light' ? '0 4px 12px rgba(62, 91, 163, 0.15)' : '0 4px 14px rgba(0, 0, 0, 0.4)',
            transform: 'translateY(-1px)',
          },
          '&:active': {
            transform: 'scale(0.98)',
          },
        },
        containedPrimary: {
          backgroundColor: mode === 'light' ? '#3e5ba3' : '#3b82f6',
          '&:hover': {
            backgroundColor: mode === 'light' ? '#324b88' : '#2563eb',
          },
        },
        outlined: {
          borderColor: mode === 'light' ? 'rgba(203, 213, 225, 0.8)' : 'rgba(255, 255, 255, 0.2)',
          color: mode === 'light' ? '#0f172a' : '#ffffff',
          '&:hover': {
            borderColor: mode === 'light' ? '#3e5ba3' : '#60a5fa',
            backgroundColor: mode === 'light' ? 'rgba(62, 91, 163, 0.04)' : 'rgba(96, 165, 250, 0.08)',
          },
        },
      },
    },
    MuiCard: {
      styleOverrides: {
        root: {
          borderRadius: 16,
          border: mode === 'light' ? '1px solid rgba(226, 232, 240, 0.8)' : '1px solid rgba(255, 255, 255, 0.1)',
          boxShadow: mode === 'light'
            ? '0 4px 15px -2px rgba(148, 163, 184, 0.1)'
            : '0 8px 24px -4px rgba(0, 0, 0, 0.45)',
          backgroundImage: 'none',
          backgroundColor: mode === 'light' ? 'rgba(255, 255, 255, 0.85)' : 'rgba(17, 27, 46, 0.88)',
          backdropFilter: 'blur(16px)',
          WebkitBackdropFilter: 'blur(16px)',
          transition: 'transform 0.2s ease, box-shadow 0.2s ease, border-color 0.2s ease',
        },
      },
    },
    MuiPaper: {
      styleOverrides: {
        root: {
          backgroundImage: 'none',
        },
      },
    },
    MuiChip: {
      styleOverrides: {
        root: {
          borderRadius: 8,
          fontWeight: 600,
          fontSize: '0.75rem',
          transition: 'all 0.15s ease',
        },
        colorPrimary: {
          backgroundColor: mode === 'light' ? '#eef2f9' : 'rgba(96, 165, 250, 0.18)',
          color: mode === 'light' ? '#3e5ba3' : '#93c5fd',
          border: mode === 'light' ? '1px solid #cbd5e1' : '1px solid rgba(147, 197, 253, 0.3)',
        },
        colorSecondary: {
          backgroundColor: mode === 'light' ? '#f0fdfa' : 'rgba(45, 212, 191, 0.18)',
          color: mode === 'light' ? '#0d9488' : '#5eead4',
          border: mode === 'light' ? '1px solid #99f6e4' : '1px solid rgba(94, 234, 212, 0.3)',
        },
      },
    },
    MuiTableCell: {
      styleOverrides: {
        head: {
          backgroundColor: mode === 'light' ? 'rgba(248, 250, 252, 0.95)' : 'rgba(15, 23, 42, 0.95)',
          backdropFilter: 'blur(8px)',
          WebkitBackdropFilter: 'blur(8px)',
          color: mode === 'light' ? '#475569' : '#e2e8f0',
          fontWeight: 700,
          borderBottom: mode === 'light' ? '1px solid #e2e8f0' : '1px solid rgba(255, 255, 255, 0.12)',
        },
        root: {
          borderBottom: mode === 'light' ? '1px solid #e2e8f0' : '1px solid rgba(255, 255, 255, 0.08)',
          color: mode === 'light' ? '#1e293b' : '#f1f5f9',
        },
      },
    },
  },
});

export default getTheme('light');
