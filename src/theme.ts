import { createTheme } from '@mui/material/styles';
import type { PaletteMode } from '@mui/material';

export const getTheme = (mode: PaletteMode = 'dark') => createTheme({
  palette: {
    mode,
    primary: {
      main: mode === 'dark' ? '#38bdf8' : '#0369a1', // Electric Sky Blue (Signature Platform Accent)
      light: '#7dd3fc',
      dark: '#0284c7',
      contrastText: '#070b14',
    },
    secondary: {
      main: mode === 'dark' ? '#2dd4bf' : '#0f766e', // Neon Teal
      light: '#5eead4',
      dark: '#0f766e',
      contrastText: '#070b14',
    },
    success: {
      main: '#10b981',
      light: 'rgba(74, 222, 128, 0.2)',
      dark: '#059669',
      contrastText: '#ffffff',
    },
    warning: {
      main: '#f59e0b',
      light: 'rgba(251, 191, 36, 0.2)',
      dark: '#d97706',
      contrastText: '#ffffff',
    },
    error: {
      main: '#ef4444',
      light: 'rgba(248, 113, 113, 0.2)',
      dark: '#dc2626',
      contrastText: '#ffffff',
    },
    background: {
      default: mode === 'dark' ? '#070b14' : '#f1f5f9',
      paper: mode === 'dark' ? 'rgba(15, 23, 42, 0.96)' : 'rgba(255, 255, 255, 0.96)',
    },
    text: {
      // WCAG AAA High Contrast standards for dark mode
      primary: mode === 'dark' ? '#ffffff' : '#0f172a',
      secondary: mode === 'dark' ? '#cbd5e1' : '#475569',
    },
    divider: mode === 'dark' ? 'rgba(255, 255, 255, 0.12)' : 'rgba(15, 23, 42, 0.16)',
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
            boxShadow: '0 4px 16px rgba(56, 189, 248, 0.25)',
            transform: 'translateY(-1px)',
          },
          '&:active': {
            transform: 'scale(0.98)',
          },
        },
        containedPrimary: {
          backgroundColor: '#0284c7',
          color: '#ffffff',
          '&:hover': {
            backgroundColor: '#0369a1',
          },
        },
        outlined: {
          borderColor: 'rgba(56, 189, 248, 0.35)',
          color: '#38bdf8',
          '&:hover': {
            borderColor: '#38bdf8',
            backgroundColor: 'rgba(56, 189, 248, 0.08)',
          },
        },
      },
    },
    MuiCard: {
      styleOverrides: {
        root: {
          borderRadius: 16,
          border: '1px solid rgba(255, 255, 255, 0.08)',
          boxShadow: '0 8px 32px -4px rgba(0, 0, 0, 0.5)',
          backgroundImage: 'none',
          backgroundColor: 'rgba(15, 23, 42, 0.88)',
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
          backgroundColor: 'rgba(56, 189, 248, 0.14)',
          color: '#38bdf8',
          border: '1px solid rgba(56, 189, 248, 0.3)',
        },
        colorSecondary: {
          backgroundColor: 'rgba(45, 212, 191, 0.14)',
          color: '#2dd4bf',
          border: '1px solid rgba(45, 212, 191, 0.3)',
        },
      },
    },
    MuiTableCell: {
      styleOverrides: {
        head: {
          backgroundColor: 'rgba(15, 23, 42, 0.95)',
          backdropFilter: 'blur(8px)',
          WebkitBackdropFilter: 'blur(8px)',
          color: '#e2e8f0',
          fontWeight: 700,
          borderBottom: '1px solid rgba(255, 255, 255, 0.12)',
        },
        root: {
          borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
          color: '#f1f5f9',
        },
      },
    },
  },
});

export default getTheme('dark');
