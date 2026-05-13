import { CssBaseline, ThemeProvider } from '@mui/material';
import { QueryClientProvider } from '@tanstack/react-query';
import { RouterProvider, createBrowserRouter, Outlet } from 'react-router-dom';
import { Layout } from '@/components/Layout';
import { Backlog2RedminePage } from '@/pages/Backlog2RedminePage';
import { DemoEffectsPage } from '@/pages/DemoEffectsPage';
import { AdminPage } from '@/pages/AdminPage';
import { queryClient } from '@/lib/query-client';
import theme from '@/theme';

const router = createBrowserRouter([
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
});

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider theme={theme}>
        <CssBaseline />
        <RouterProvider router={router} />
      </ThemeProvider>
    </QueryClientProvider>
  );
}
