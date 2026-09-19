import { Outlet, createBrowserRouter } from 'react-router-dom';

import { Layout } from '@/components/Layout';
import { Backlog2RedminePage } from '@/pages/Backlog2RedminePage';
import { NotFoundPage, RouteErrorPage } from '@/pages/RouteErrorPage';
import { EvidencePage, FlowsPage, GraphPage, OverviewPage, ResearchPage, ThemePage, VietnamPage } from '@/features/capital-flow-radar/RadarPages';

export const appRouter = createBrowserRouter([
  {
    path: '/',
    element: <Layout><Outlet /></Layout>,
    errorElement: <RouteErrorPage />,
    children: [
      { index: true, element: <Backlog2RedminePage /> }, { path: 'overview', element: <OverviewPage /> }, { path: 'flows', element: <FlowsPage /> }, { path: 'themes/:slug', element: <ThemePage /> }, { path: 'countries/vietnam', element: <VietnamPage /> }, { path: 'graph', element: <GraphPage /> }, { path: 'evidence/:claimId', element: <EvidencePage /> }, { path: 'research', element: <ResearchPage /> }, { path: 'backlog2redmine', element: <Backlog2RedminePage /> }, { path: '*', element: <NotFoundPage /> },
    ],
  },
]);


