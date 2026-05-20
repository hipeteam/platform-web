import { CssBaseline, ThemeProvider } from '@mui/material';
import { QueryClientProvider } from '@tanstack/react-query';
import { RouterProvider, createBrowserRouter, Outlet } from 'react-router-dom';
import { Layout } from '@/components/Layout';
import { Backlog2RedminePage } from '@/pages/Backlog2RedminePage';
import { DemoEffectsPage } from '@/pages/DemoEffectsPage';
import { AdminPage } from '@/pages/AdminPage';
import { queryClient } from '@/lib/query-client';
import { getTheme } from '@/theme';
import { ThemeProviderWrapper, useThemeMode } from '@/lib/theme-context';
import { useMemo } from 'react';

function AppContent() {
  const { mode } = useThemeMode();
  const theme = useMemo(() => getTheme(mode), [mode]);

  const router = useMemo(() => createBrowserRouter([
    {
      path: '/',
      element: (
        <Layout>
          <Outlet />
        </Layout>
      ),
      children: [
        { index: true, element: <Backlog2RedminePage /> },
        { path: 'demo-effects', element: <DemoEffectsPage /> },
        { path: 'admin', element: <AdminPage /> },
      ],
    },
  ], {
    future: {
      v7_startTransition: true,
    },
  }), []);

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <RouterProvider router={router} />
    </ThemeProvider>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProviderWrapper>
        <AppContent />
      </ThemeProviderWrapper>
    </QueryClientProvider>
  );
}
