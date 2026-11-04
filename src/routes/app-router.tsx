import { Outlet, createBrowserRouter } from 'react-router-dom';

import { Layout } from '@/components/Layout';
import { Backlog2RedminePage } from '@/pages/Backlog2RedminePage';
import { LifeGuidePage } from '@/pages/LifeGuidePage';
import { NotFoundPage, RouteErrorPage } from '@/pages/RouteErrorPage';
import { ExtensionHubPage } from '@/pages/ExtensionHubPage';
import { TableSchemaPage } from '@/pages/TableSchemaPage';
import { AnimaArenaPage } from '@/pages/AnimaArenaPage';
import { DaylightPage } from '@/features/daylight';
import { AiHubAccountsPage, AiHubActivityPage, AiHubDashboardPage, AiHubGatewayKeysPage, AiHubLoginPage, AiHubProvidersPage, AiHubRoutingPage, AiHubUsagePage, ProtectedAiHubRoute } from '@/features/ai-hub';
import { LoveLabDashboard } from '@/features/love-lab/LoveLabDashboard';
import { PublicExperienceView } from '@/features/love-lab/PublicExperienceView';
import { VirtualPetDashboard } from '@/features/pet-world/VirtualPetDashboard';

export const appRouter = createBrowserRouter([
  {
    path: '/',
    element: <Layout><Outlet /></Layout>,
    errorElement: <RouteErrorPage />,
    children: [
      { index: true, element: <DaylightPage /> },
      { path: 'daylight', element: <DaylightPage /> },
      { path: 'hub', element: <ExtensionHubPage /> },
      { path: 'table-schema', element: <TableSchemaPage /> },
      { path: 'tablesnap', element: <TableSchemaPage /> },
      { path: 'backlog2redmine', element: <Backlog2RedminePage /> },
      { path: 'life-guide', element: <LifeGuidePage /> },
      { path: 'anima-arena', element: <AnimaArenaPage /> },
      { path: 'arena', element: <AnimaArenaPage /> },
      { path: 'love-lab', element: <LoveLabDashboard /> },
      { path: 'love-lab/view/:slug', element: <PublicExperienceView /> },
      { path: 'pet-world', element: <VirtualPetDashboard /> },
      { path: 'admin/login', element: <AiHubLoginPage /> },
      {
        element: <ProtectedAiHubRoute />,
        children: [
          { path: 'admin/ai-hub', element: <AiHubDashboardPage /> },
          { path: 'admin/ai-hub/providers', element: <AiHubProvidersPage /> },
          { path: 'admin/ai-hub/accounts', element: <AiHubAccountsPage /> },
          { path: 'admin/ai-hub/usage', element: <AiHubUsagePage /> },
          { path: 'admin/ai-hub/routing', element: <AiHubRoutingPage /> },
          { path: 'admin/ai-hub/activity', element: <AiHubActivityPage /> },
          { path: 'admin/ai-hub/gateway-keys', element: <AiHubGatewayKeysPage /> },
        ],
      },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]);
