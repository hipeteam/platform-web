import { createTheme } from '@mui/material/styles';
import type { PaletteMode } from '@mui/material';

// Design token references — keep in sync with src/lib/design-tokens.ts
const surfaceCard = {
  dark: 'rgba(15, 23, 42, 0.88)',
  light: 'rgba(255, 255, 255, 0.97)',
};
const borderDefault = {
  dark: 'rgba(255, 255, 255, 0.10)',
  light: 'rgba(203, 213, 225, 0.85)',
};

export const getTheme = (mode: PaletteMode = 'dark') => createTheme({
  palette: {
    mode,
    primary: {
      main: mode === 'dark' ? '#38bdf8' : '#0369a1', // Electric Sky Blue (Signature Platform Accent)
      light: '#7dd3fc',
      dark: '#0284c7',
      contrastText: mode === 'dark' ? '#070b14' : '#ffffff',
    },
    secondary: {
      main: mode === 'dark' ? '#2dd4bf' : '#0f766e', // Neon Teal
      light: '#5eead4',
      dark: '#0f766e',
      contrastText: mode === 'dark' ? '#070b14' : '#ffffff',
    },
    success: {
      main: '#10b981',
      light: mode === 'dark' ? 'rgba(74, 222, 128, 0.2)' : 'rgba(16, 185, 129, 0.12)',
      dark: '#059669',
      contrastText: '#ffffff',
    },
    warning: {
      main: '#f59e0b',
      light: mode === 'dark' ? 'rgba(251, 191, 36, 0.2)' : 'rgba(245, 158, 11, 0.12)',
      dark: '#d97706',
      contrastText: '#ffffff',
    },
    error: {
      main: '#ef4444',
      light: mode === 'dark' ? 'rgba(248, 113, 113, 0.2)' : 'rgba(239, 68, 68, 0.1)',
      dark: '#dc2626',
      contrastText: '#ffffff',
    },
    background: {
      default: mode === 'dark' ? '#070b14' : '#f1f5f9',
      paper: mode === 'dark' ? 'rgba(15, 23, 42, 0.96)' : 'rgba(255, 255, 255, 0.98)',
    },
    text: {
      // WCAG AA/AAA contrast — dark: white on deep navy; light: near-black on white
      primary: mode === 'dark' ? '#ffffff' : '#0f172a',
      secondary: mode === 'dark' ? '#cbd5e1' : '#475569',
    },
    divider: mode === 'dark' ? 'rgba(255, 255, 255, 0.12)' : 'rgba(15, 23, 42, 0.12)',
  },
  typography: {
    fontFamily: '"Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
    // Responsive scale: headings scale down gracefully on mobile via clamp()
    h1: { fontSize: 'clamp(1.6rem, 4vw, 2.25rem)', fontWeight: 800, letterSpacing: '-0.025em', lineHeight: 1.2 },
    h2: { fontSize: 'clamp(1.35rem, 3vw, 1.875rem)', fontWeight: 700, letterSpacing: '-0.02em', lineHeight: 1.25 },
    h3: { fontSize: 'clamp(1.15rem, 2.5vw, 1.5rem)', fontWeight: 700, letterSpacing: '-0.015em', lineHeight: 1.3 },
    h4: { fontSize: 'clamp(1.05rem, 2vw, 1.25rem)', fontWeight: 700, letterSpacing: '-0.01em' },
    h5: { fontSize: '1.125rem', fontWeight: 600, lineHeight: 1.4 },
    h6: { fontSize: '1rem', fontWeight: 600, lineHeight: 1.4 },
    body1: { fontSize: '0.9375rem', lineHeight: 1.6 },
    body2: { fontSize: '0.875rem', lineHeight: 1.55 },
    caption: { fontSize: '0.78rem', lineHeight: 1.45 },
    button: { textTransform: 'none', fontWeight: 600, letterSpacing: '0.01em' },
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
          // P02 fix: no global game glow — hover effect is subtle lift only
          '&:hover': {
            boxShadow: 'none',
            transform: 'translateY(-1px)',
          },
          '&:active': {
            transform: 'scale(0.98)',
            boxShadow: 'none',
          },
        },
        containedPrimary: {
          backgroundColor: mode === 'dark' ? '#0284c7' : '#0369a1',
          color: '#ffffff',
          '&:hover': {
            backgroundColor: mode === 'dark' ? '#0369a1' : '#075985',
            // Contextual glow — only on contained primary, not global
            boxShadow: mode === 'dark'
              ? '0 4px 16px rgba(2, 132, 199, 0.4)'
              : '0 4px 16px rgba(3, 105, 161, 0.3)',
          },
        },
        containedSecondary: {
          '&:hover': {
            boxShadow: mode === 'dark'
              ? '0 4px 14px rgba(45, 212, 191, 0.3)'
              : '0 4px 14px rgba(15, 118, 110, 0.25)',
          },
        },
        outlined: {
          borderColor: mode === 'dark' ? 'rgba(56, 189, 248, 0.35)' : 'rgba(3, 105, 161, 0.4)',
          color: mode === 'dark' ? '#38bdf8' : '#0369a1',
          '&:hover': {
            borderColor: mode === 'dark' ? '#38bdf8' : '#0369a1',
            backgroundColor: mode === 'dark' ? 'rgba(56, 189, 248, 0.08)' : 'rgba(3, 105, 161, 0.06)',
            boxShadow: 'none',
          },
        },
        text: {
          '&:hover': {
            boxShadow: 'none',
          },
        },
      },
    },
    MuiCard: {
      styleOverrides: {
        root: {
          // P01 fix: mode-aware card background — no longer hardcoded dark navy
          borderRadius: 16,
          border: `1px solid ${borderDefault[mode]}`,
          boxShadow: mode === 'dark'
            ? '0 8px 32px -4px rgba(0, 0, 0, 0.5)'
            : '0 4px 20px -2px rgba(15, 23, 42, 0.07)',
          backgroundImage: 'none',
          backgroundColor: surfaceCard[mode],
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
          backgroundColor: mode === 'dark' ? 'rgba(56, 189, 248, 0.14)' : 'rgba(3, 105, 161, 0.1)',
          color: mode === 'dark' ? '#38bdf8' : '#0369a1',
          border: `1px solid ${mode === 'dark' ? 'rgba(56, 189, 248, 0.3)' : 'rgba(3, 105, 161, 0.25)'}`,
        },
        colorSecondary: {
          backgroundColor: mode === 'dark' ? 'rgba(45, 212, 191, 0.14)' : 'rgba(15, 118, 110, 0.1)',
          color: mode === 'dark' ? '#2dd4bf' : '#0f766e',
          border: `1px solid ${mode === 'dark' ? 'rgba(45, 212, 191, 0.3)' : 'rgba(15, 118, 110, 0.25)'}`,
        },
        colorSuccess: {
          backgroundColor: mode === 'dark' ? 'rgba(16, 185, 129, 0.14)' : 'rgba(16, 185, 129, 0.1)',
          color: mode === 'dark' ? '#34d399' : '#059669',
          border: `1px solid ${mode === 'dark' ? 'rgba(52, 211, 153, 0.3)' : 'rgba(5, 150, 105, 0.25)'}`,
        },
      },
    },
    MuiTableCell: {
      styleOverrides: {
        head: {
          // Mode-aware table header
          backgroundColor: mode === 'dark' ? 'rgba(15, 23, 42, 0.95)' : 'rgba(248, 250, 252, 0.98)',
          backdropFilter: 'blur(8px)',
          WebkitBackdropFilter: 'blur(8px)',
          color: mode === 'dark' ? '#e2e8f0' : '#0f172a',
          fontWeight: 700,
          fontSize: '0.8125rem',
          letterSpacing: '0.02em',
          borderBottom: mode === 'dark'
            ? '1px solid rgba(255, 255, 255, 0.12)'
            : '1px solid rgba(15, 23, 42, 0.1)',
        },
        root: {
          borderBottom: mode === 'dark'
            ? '1px solid rgba(255, 255, 255, 0.07)'
            : '1px solid rgba(15, 23, 42, 0.07)',
          color: mode === 'dark' ? '#f1f5f9' : '#1e293b',
        },
      },
    },
    MuiTextField: {
      styleOverrides: {
        root: {
          '& .MuiOutlinedInput-root': {
            '& fieldset': {
              borderColor: mode === 'dark' ? 'rgba(148, 163, 184, 0.3)' : 'rgba(100, 116, 139, 0.3)',
            },
            '&:hover fieldset': {
              borderColor: mode === 'dark' ? 'rgba(56, 189, 248, 0.5)' : 'rgba(3, 105, 161, 0.5)',
            },
            '&.Mui-focused fieldset': {
              borderColor: mode === 'dark' ? '#38bdf8' : '#0369a1',
              borderWidth: '2px',
            },
          },
        },
      },
    },
    MuiDialog: {
      styleOverrides: {
        paper: {
          backgroundColor: mode === 'dark' ? 'rgba(10, 17, 32, 0.96)' : '#ffffff',
          border: `1px solid ${borderDefault[mode]}`,
          backgroundImage: 'none',
        },
      },
    },
    MuiTooltip: {
      styleOverrides: {
        tooltip: {
          backgroundColor: 'rgba(15, 23, 42, 0.95)',
          color: '#f1f5f9',
          fontSize: '0.78rem',
          fontWeight: 600,
          borderRadius: '8px',
          padding: '5px 10px',
          border: '1px solid rgba(255, 255, 255, 0.12)',
        },
        arrow: {
          color: 'rgba(15, 23, 42, 0.95)',
        },
      },
    },
    MuiAlert: {
      styleOverrides: {
        root: {
          borderRadius: 12,
        },
      },
    },
    MuiLinearProgress: {
      styleOverrides: {
        root: {
          borderRadius: 4,
          backgroundColor: mode === 'dark' ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.08)',
        },
      },
    },
  },
});

export default getTheme('dark');
