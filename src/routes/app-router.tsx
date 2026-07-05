import { lazy } from 'react';
import { Navigate, Outlet, createBrowserRouter, useLocation } from 'react-router-dom';

import { Layout } from '@/components/Layout';
import { Backlog2RedminePage } from '@/pages/Backlog2RedminePage';
import { NotFoundPage, RouteErrorPage } from '@/pages/RouteErrorPage';

const DemoEffectsPage = lazy(() => import('@/pages/DemoEffectsPage').then(({ DemoEffectsPage }) => ({ default: DemoEffectsPage })));
const AdminPage = lazy(() => import('@/pages/AdminPage').then(({ AdminPage }) => ({ default: AdminPage })));
const AutomationApprovalsPage = lazy(() => import('@/pages/AutomationPlaygroundPage').then(({ AutomationApprovalsPage }) => ({ default: AutomationApprovalsPage })));
const AutomationApprovalDetailPage = lazy(() => import('@/pages/AutomationPlaygroundPage').then(({ AutomationApprovalDetailPage }) => ({ default: AutomationApprovalDetailPage })));
const AutomationAuditLogsPage = lazy(() => import('@/pages/AutomationPlaygroundPage').then(({ AutomationAuditLogsPage }) => ({ default: AutomationAuditLogsPage })));
const AutomationBusinessRoute = lazy(() => import('@/pages/AutomationPlaygroundPage').then(({ AutomationBusinessRoute }) => ({ default: AutomationBusinessRoute })));
const AutomationDashboardPage = lazy(() => import('@/pages/AutomationPlaygroundPage').then(({ AutomationDashboardPage }) => ({ default: AutomationDashboardPage })));
const AutomationFilesPage = lazy(() => import('@/pages/AutomationPlaygroundPage').then(({ AutomationFilesPage }) => ({ default: AutomationFilesPage })));
const AutomationFileUploadPage = lazy(() => import('@/pages/AutomationPlaygroundPage').then(({ AutomationFileUploadPage }) => ({ default: AutomationFileUploadPage })));
const AutomationFormsPage = lazy(() => import('@/pages/AutomationPlaygroundPage').then(({ AutomationFormsPage }) => ({ default: AutomationFormsPage })));
const AutomationHelpPage = lazy(() => import('@/pages/AutomationPlaygroundPage').then(({ AutomationHelpPage }) => ({ default: AutomationHelpPage })));
const AutomationIconButtonsPage = lazy(() => import('@/pages/AutomationPlaygroundPage').then(({ AutomationIconButtonsPage }) => ({ default: AutomationIconButtonsPage })));
const AutomationLoginPage = lazy(() => import('@/pages/AutomationPlaygroundPage').then(({ AutomationLoginPage }) => ({ default: AutomationLoginPage })));
const AutomationModalPage = lazy(() => import('@/pages/AutomationPlaygroundPage').then(({ AutomationModalPage }) => ({ default: AutomationModalPage })));
const AutomationOrganizationDetailPage = lazy(() => import('@/pages/AutomationPlaygroundPage').then(({ AutomationOrganizationDetailPage }) => ({ default: AutomationOrganizationDetailPage })));
const AutomationOrganizationsPage = lazy(() => import('@/pages/AutomationPlaygroundPage').then(({ AutomationOrganizationsPage }) => ({ default: AutomationOrganizationsPage })));
const AutomationPlaygroundLayout = lazy(() => import('@/pages/AutomationPlaygroundPage').then(({ AutomationPlaygroundLayout }) => ({ default: AutomationPlaygroundLayout })));
const AutomationProjectDetailPage = lazy(() => import('@/pages/AutomationPlaygroundPage').then(({ AutomationProjectDetailPage }) => ({ default: AutomationProjectDetailPage })));
const AutomationProjectMembersPage = lazy(() => import('@/pages/AutomationPlaygroundPage').then(({ AutomationProjectMembersPage }) => ({ default: AutomationProjectMembersPage })));
const AutomationProjectNewPage = lazy(() => import('@/pages/AutomationPlaygroundPage').then(({ AutomationProjectNewPage }) => ({ default: AutomationProjectNewPage })));
const AutomationProjectsPage = lazy(() => import('@/pages/AutomationPlaygroundPage').then(({ AutomationProjectsPage }) => ({ default: AutomationProjectsPage })));
const AutomationPublicFilesPage = lazy(() => import('@/pages/AutomationPlaygroundPage').then(({ AutomationPublicFilesPage }) => ({ default: AutomationPublicFilesPage })));
const AutomationReportsPage = lazy(() => import('@/pages/AutomationPlaygroundPage').then(({ AutomationReportsPage }) => ({ default: AutomationReportsPage })));
const AutomationSettingsPage = lazy(() => import('@/pages/AutomationPlaygroundPage').then(({ AutomationSettingsPage }) => ({ default: AutomationSettingsPage })));
const AutomationSystemPage = lazy(() => import('@/pages/AutomationPlaygroundPage').then(({ AutomationSystemPage }) => ({ default: AutomationSystemPage })));
const AutomationTestReportGuidePage = lazy(() => import('@/pages/AutomationPlaygroundPage').then(({ AutomationTestReportGuidePage }) => ({ default: AutomationTestReportGuidePage })));
const AutomationUsersPage = lazy(() => import('@/pages/AutomationPlaygroundPage').then(({ AutomationUsersPage }) => ({ default: AutomationUsersPage })));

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
  { path: '*', element: <NotFoundPage /> },
];

const publicChildren = [
  { index: true, element: <Backlog2RedminePage /> },
  { path: 'backlog2redmine', element: <Backlog2RedminePage /> },
  { path: 'demo-effects', element: <DemoEffectsPage /> },
  { path: 'admin', element: <AdminPage /> },
  { path: 'public-files', element: <AutomationPublicFilesPage /> },
  { path: 'help', element: <AutomationHelpPage /> },
  { path: 'test-report-guide', element: <AutomationTestReportGuidePage /> },
  { path: 'forms', element: <AutomationFormsPage /> },
  { path: 'modal', element: <AutomationModalPage /> },
  { path: 'icon-buttons', element: <AutomationIconButtonsPage /> },
  { path: '*', element: <NotFoundPage /> },
];

export const appRouter = createBrowserRouter([
  {
    element: <AutomationPlaygroundLayout />,
    errorElement: <RouteErrorPage />,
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
  {
    path: '/',
    errorElement: <RouteErrorPage />,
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
});
