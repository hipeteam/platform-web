import { createContext, useContext, useMemo, useEffect, ReactNode } from 'react';

type ThemeMode = 'light' | 'dark';

interface ThemeContextType {
  mode: ThemeMode;
  toggleTheme: () => void;
  setMode: (mode: ThemeMode) => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export function useThemeMode() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useThemeMode must be used within ThemeProvider');
  }
  return context;
}

interface ThemeProviderWrapperProps {
  children: ReactNode;
}

export function ThemeProviderWrapper({ children }: ThemeProviderWrapperProps) {
  // Hard-locked to 'dark' mode as the single unified source of truth for the platform
  const mode: ThemeMode = 'dark';
  const toggleTheme = () => {};
  const setMode = () => {};

  useEffect(() => {
    try {
      localStorage.setItem('theme-mode', 'dark');
      localStorage.setItem('theme', 'dark');
    } catch {
      // ignore
    }
  }, []);

  const value = useMemo(() => ({ mode, toggleTheme, setMode }), []);

  return (
    <ThemeContext.Provider value={value}>
      {children}
    </ThemeContext.Provider>
  );
}
