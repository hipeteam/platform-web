import { CssBaseline, ThemeProvider } from '@mui/material';
import { QueryClientProvider } from '@tanstack/react-query';
import { Navigate, RouterProvider, createBrowserRouter, Outlet, useLocation } from 'react-router-dom';
import { Layout } from '@/components/Layout';
import { Backlog2RedminePage } from '@/pages/Backlog2RedminePage';
import { DemoEffectsPage } from '@/pages/DemoEffectsPage';
import { AdminPage } from '@/pages/AdminPage';
import {
  AutomationAccessDeniedPage,
  AutomationApprovalsPage,
  AutomationApprovalDetailPage,
  AutomationAuditLogsPage,
  AutomationBusinessRoute,
  AutomationDashboardPage,
  AutomationFilesPage,
  AutomationFileUploadPage,
  AutomationFormsPage,
  AutomationHelpPage,
  AutomationIconButtonsPage,
  AutomationLoginPage,
  AutomationModalPage,
  AutomationOrganizationDetailPage,
  AutomationOrganizationsPage,
  AutomationPlaygroundIndex,
  AutomationPlaygroundLayout,
  AutomationProjectDetailPage,
  AutomationProjectMembersPage,
  AutomationProjectNewPage,
  AutomationProjectsPage,
  AutomationPublicFilesPage,
  AutomationReportsPage,
  AutomationSettingsPage,
  AutomationSystemPage,
  AutomationTestReportGuidePage,
  AutomationUsersPage,
} from '@/pages/AutomationPlaygroundPage';
import { queryClient } from '@/lib/query-client';
import { getTheme } from '@/theme';
import { ThemeProviderWrapper, useThemeMode } from '@/lib/theme-context';
import { useMemo } from 'react';

function LegacyDemoRouteRedirect() {
  const location = useLocation();
  const legacyPrefix = location.pathname.startsWith('/automation-playground') ? '/automation-playground' : '/qa-lab';
  const suffix = location.pathname.slice(legacyPrefix.length);
  let target = '/app';

  if (suffix === '/login') target = '/login';
  else if (suffix.startsWith('/app')) target = suffix;
  else if (suffix) target = suffix;

  return <Navigate to={`${target}${location.search}${location.hash}`} replace />;
}

function AppContent() {
  const { mode } = useThemeMode();
  const theme = useMemo(() => getTheme(mode), [mode]);

  const businessChildren = [
    { index: true, element: <AutomationDashboardPage /> },
    { path: 'dashboard', element: <AutomationDashboardPage /> },
    { path: 'system', element: <AutomationSystemPage /> },
    { path: 'system/users', element: <AutomationUsersPage /> },
    { path: 'system/settings', element: <AutomationSettingsPage /> },
    { path: 'organizations', element: <AutomationOrganizationsPage /> },
    { path: 'organizations/:orgId', element: <AutomationOrganizationDetailPage /> },
    { path: 'organizations/:orgId/users', element: <AutomationUsersPage /> },
    { path: 'organizations/:orgId/projects', element: <AutomationProjectsPage /> },
    { path: 'organizations/:orgId/files', element: <AutomationFilesPage /> },
    { path: 'projects', element: <AutomationProjectsPage /> },
    { path: 'projects/new', element: <AutomationProjectNewPage /> },
    { path: 'projects/:projectId', element: <AutomationProjectDetailPage /> },
    { path: 'projects/:projectId/members', element: <AutomationProjectMembersPage /> },
    { path: 'projects/:projectId/approvals', element: <AutomationApprovalsPage /> },
    { path: 'approvals', element: <AutomationApprovalsPage /> },
    { path: 'approvals/:approvalId', element: <AutomationApprovalDetailPage /> },
    { path: 'files', element: <AutomationFilesPage /> },
    { path: 'files/upload', element: <AutomationFileUploadPage /> },
    { path: 'files/:fileId', element: <AutomationFilesPage /> },
    { path: 'audit-logs', element: <AutomationAuditLogsPage /> },
    { path: 'reports', element: <AutomationReportsPage /> },
  ];

  const publicChildren = [
    { index: true, element: <Backlog2RedminePage /> },
    { path: 'backlog2redmine', element: <Backlog2RedminePage /> },
    { path: 'demo-effects', element: <DemoEffectsPage /> },
    { path: 'admin', element: <AdminPage /> },
    ...(import.meta.env.DEV
      ? [
          { path: 'public-files', element: <AutomationPublicFilesPage /> },
          { path: 'help', element: <AutomationHelpPage /> },
          { path: 'test-report-guide', element: <AutomationTestReportGuidePage /> },
          { path: 'forms', element: <AutomationFormsPage /> },
          { path: 'modal', element: <AutomationModalPage /> },
          { path: 'icon-buttons', element: <AutomationIconButtonsPage /> },
        ]
      : []),
  ];

  const router = useMemo(() => createBrowserRouter([
    ...(import.meta.env.DEV
      ? [
          {
            element: <AutomationPlaygroundLayout />,
            children: [
              { path: '/login', element: <AutomationLoginPage /> },
              {
                path: '/app',
                element: <AutomationBusinessRoute />,
                children: businessChildren,
              },
              { path: '/qa-lab/*', element: <LegacyDemoRouteRedirect /> },
              { path: '/automation-playground/*', element: <LegacyDemoRouteRedirect /> },
            ],
          },
        ]
      : []),
    {
      path: '/',
      element: (
        <Layout>
          <Outlet />
        </Layout>
      ),
      children: publicChildren,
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
