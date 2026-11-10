import { Suspense, useMemo } from 'react';
import { CssBaseline, LinearProgress, ThemeProvider } from '@mui/material';
import { QueryClientProvider } from '@tanstack/react-query';
import { RouterProvider } from 'react-router-dom';

import { AppErrorBoundary } from '@/components/AppErrorBoundary';
import { queryClient } from '@/lib/query-client';
import { ThemeProviderWrapper, useThemeMode } from '@/lib/theme-context';
import { LanguageProviderWrapper } from '@/lib/language-context';
import { AuthProvider } from '@/lib/auth-context';
import { AccountSaveConflictDialog } from '@/components/auth/AccountSaveConflictDialog';
import { appRouter } from '@/routes/app-router';
import { getTheme } from '@/theme';
import { AiHubAuthProvider } from '@/features/ai-hub/auth-context';
import { AiHubWorkspaceProvider } from '@/features/ai-hub/workspace-context';

function AppContent() {
  const { mode } = useThemeMode();
  const theme = useMemo(() => getTheme(mode), [mode]);

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <AppErrorBoundary>
        <Suspense fallback={<LinearProgress />}>
          <RouterProvider router={appRouter} />
        </Suspense>
      </AppErrorBoundary>
    </ThemeProvider>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <AiHubAuthProvider>
          <AiHubWorkspaceProvider>
            <ThemeProviderWrapper>
              <LanguageProviderWrapper>
                <AccountSaveConflictDialog />
                <AppContent />
              </LanguageProviderWrapper>
            </ThemeProviderWrapper>
          </AiHubWorkspaceProvider>
        </AiHubAuthProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}
