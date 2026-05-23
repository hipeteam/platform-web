import { CssBaseline, ThemeProvider } from '@mui/material';
import { QueryClientProvider } from '@tanstack/react-query';
import { RouterProvider, createBrowserRouter, Outlet } from 'react-router-dom';
import { Layout } from '@/components/Layout';
import { Backlog2RedminePage } from '@/pages/Backlog2RedminePage';
import { DemoEffectsPage } from '@/pages/DemoEffectsPage';
import { AdminPage } from '@/pages/AdminPage';
import {
  AutomationDashboardPage,
  AutomationApprovalsPage,
  AutomationApprovalDetailPage,
  AutomationAuditLogsPage,
  AutomationFilesPage,
  AutomationFileUploadPage,
  AutomationFormsPage,
  AutomationIconButtonsPage,
  AutomationPlaygroundIndex,
  AutomationLoginPage,
  AutomationModalPage,
  AutomationNotificationsPage,
  AutomationOrganizationsPage,
  AutomationOrganizationDetailPage,
  AutomationOrganizationNewPage,
  AutomationPlaygroundLayout,
  AutomationProjectsPage,
  AutomationProjectDetailPage,
  AutomationProjectMembersPage,
  AutomationProjectNewPage,
  AutomationSettingsPage,
  AutomationTestReportGuidePage,
  AutomationUserDetailPage,
  AutomationUserNewPage,
  AutomationUsersPage,
} from '@/pages/AutomationPlaygroundPage';
import { queryClient } from '@/lib/query-client';
import { getTheme } from '@/theme';
import { ThemeProviderWrapper, useThemeMode } from '@/lib/theme-context';
import { useMemo } from 'react';

function AppContent() {
  const { mode } = useThemeMode();
  const theme = useMemo(() => getTheme(mode), [mode]);

  const children = [
    { index: true, element: <Backlog2RedminePage /> },
    { path: 'demo-effects', element: <DemoEffectsPage /> },
    { path: 'admin', element: <AdminPage /> },
    ...(import.meta.env.DEV
      ? [
          {
            path: 'automation-playground',
            element: <AutomationPlaygroundLayout />,
            children: [
              { index: true, element: <AutomationPlaygroundIndex /> },
              { path: 'login', element: <AutomationLoginPage /> },
              { path: 'dashboard', element: <AutomationDashboardPage /> },
              { path: 'users', element: <AutomationUsersPage /> },
              { path: 'users/new', element: <AutomationUserNewPage /> },
              { path: 'users/:id', element: <AutomationUserDetailPage /> },
              { path: 'organizations', element: <AutomationOrganizationsPage /> },
              { path: 'organizations/new', element: <AutomationOrganizationNewPage /> },
              { path: 'organizations/:id', element: <AutomationOrganizationDetailPage /> },
              { path: 'projects', element: <AutomationProjectsPage /> },
              { path: 'projects/new', element: <AutomationProjectNewPage /> },
              { path: 'projects/:id', element: <AutomationProjectDetailPage /> },
              { path: 'projects/:id/members', element: <AutomationProjectMembersPage /> },
              { path: 'approvals', element: <AutomationApprovalsPage /> },
              { path: 'approvals/:id', element: <AutomationApprovalDetailPage /> },
              { path: 'files', element: <AutomationFilesPage /> },
              { path: 'files/upload', element: <AutomationFileUploadPage /> },
              { path: 'notifications', element: <AutomationNotificationsPage /> },
              { path: 'audit-logs', element: <AutomationAuditLogsPage /> },
              { path: 'forms', element: <AutomationFormsPage /> },
              { path: 'modal', element: <AutomationModalPage /> },
              { path: 'icon-buttons', element: <AutomationIconButtonsPage /> },
              { path: 'settings', element: <AutomationSettingsPage /> },
              { path: 'test-report-guide', element: <AutomationTestReportGuidePage /> },
            ],
          },
        ]
      : []),
  ];

  const router = useMemo(() => createBrowserRouter([
    {
      path: '/',
      element: (
        <Layout>
          <Outlet />
        </Layout>
      ),
      children,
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
