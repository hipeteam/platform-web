import { Suspense } from 'react';
import { Navigate, Outlet, createBrowserRouter } from 'react-router-dom';
import { Box, CircularProgress } from '@mui/material';

import { Layout } from '@/components/Layout';
import type { RouteHandle } from '@/components/layout/navConfig';
import { RequireBonkimalsPlayer } from '@/features/bonkimals/guards/RequireBonkimalsPlayer';
import { ProtectedLoveLabRoute } from '@/features/love-lab/guards/ProtectedLoveLabRoute';
import { lazyWithRetry } from '@/lib/lazyWithRetry';
import { NotFoundPage, RouteErrorPage } from '@/pages/RouteErrorPage';

// Lazy-loaded routes with automatic retry + stale-chunk recovery
const DaylightPage = lazyWithRetry(() =>
  import('@/features/daylight').then((m) => ({ default: m.DaylightPage }))
);
const Backlog2RedminePage = lazyWithRetry(() =>
  import('@/pages/Backlog2RedminePage').then((m) => ({ default: m.Backlog2RedminePage }))
);
const ExtensionHubPage = lazyWithRetry(() =>
  import('@/pages/ExtensionHubPage').then((m) => ({ default: m.ExtensionHubPage }))
);
const GameHubPage = lazyWithRetry(() =>
  import('@/features/game-hub').then((m) => ({ default: m.GameHubPage }))
);
const BonkimalsLobbyPage = lazyWithRetry(() =>
  import('@/features/bonkimals').then((m) => ({ default: m.BonkimalsLobbyPage }))
);
const BonkimalsRoomPage = lazyWithRetry(() =>
  import('@/features/bonkimals').then((m) => ({ default: m.BonkimalsRoomPage }))
);
const TableSchemaPage = lazyWithRetry(() =>
  import('@/pages/TableSchemaPage').then((m) => ({ default: m.TableSchemaPage }))
);
const AnimaArenaPage = lazyWithRetry(() =>
  import('@/pages/AnimaArenaPage').then((m) => ({ default: m.AnimaArenaPage }))
);
const PublicExperienceView = lazyWithRetry(() =>
  import('@/features/love-lab/PublicExperienceView').then((m) => ({ default: m.PublicExperienceView }))
);

const AiHubLoginPage = lazyWithRetry(() =>
  import('@/features/ai-hub').then((m) => ({ default: m.AiHubLoginPage }))
);
const AiHubDashboardPage = lazyWithRetry(() =>
  import('@/features/ai-hub').then((m) => ({ default: m.AiHubDashboardPage }))
);
const AiHubProvidersPage = lazyWithRetry(() =>
  import('@/features/ai-hub').then((m) => ({ default: m.AiHubProvidersPage }))
);
const AiHubAccountsPage = lazyWithRetry(() =>
  import('@/features/ai-hub').then((m) => ({ default: m.AiHubAccountsPage }))
);
const AiHubUsagePage = lazyWithRetry(() =>
  import('@/features/ai-hub').then((m) => ({ default: m.AiHubUsagePage }))
);
const AiHubRoutingPage = lazyWithRetry(() =>
  import('@/features/ai-hub').then((m) => ({ default: m.AiHubRoutingPage }))
);
const AiHubActivityPage = lazyWithRetry(() =>
  import('@/features/ai-hub').then((m) => ({ default: m.AiHubActivityPage }))
);
const AiHubGatewayKeysPage = lazyWithRetry(() =>
  import('@/features/ai-hub').then((m) => ({ default: m.AiHubGatewayKeysPage }))
);
const PlatformQuotaResetsPage = lazyWithRetry(() =>
  import('@/features/ai-hub').then((m) => ({ default: m.PlatformQuotaResetsPage }))
);
const AiHubUsersPage = lazyWithRetry(() =>
  import('@/features/ai-hub').then((m) => ({ default: m.AiHubUsersPage }))
);
const AssetsAdminPage = lazyWithRetry(() =>
  import('@/features/admin/assets/AssetsAdminPage').then((m) => ({ default: m.AssetsAdminPage }))
);
const UserAccountPage = lazyWithRetry(() =>
  import('@/pages/UserAccountPage').then((m) => ({ default: m.UserAccountPage }))
);
const ProtectedAiHubRoute = lazyWithRetry(() =>
  import('@/features/ai-hub').then((m) => ({ default: m.ProtectedAiHubRoute }))
);

// AgentFlow pages
const AgentFlowDashboardPage = lazyWithRetry(() =>
  import('@/features/agentflow').then((m) => ({ default: m.AgentFlowDashboardPage }))
);
const AgentsPage = lazyWithRetry(() =>
  import('@/features/agentflow').then((m) => ({ default: m.AgentsPage }))
);
const ProvidersPage = lazyWithRetry(() =>
  import('@/features/agentflow').then((m) => ({ default: m.ProvidersPage }))
);
const WorkflowsPage = lazyWithRetry(() =>
  import('@/features/agentflow').then((m) => ({ default: m.WorkflowsPage }))
);
const RunsPage = lazyWithRetry(() =>
  import('@/features/agentflow').then((m) => ({ default: m.RunsPage }))
);
const RunDetailPage = lazyWithRetry(() =>
  import('@/features/agentflow').then((m) => ({ default: m.RunDetailPage }))
);
const ApprovalsPage = lazyWithRetry(() =>
  import('@/features/agentflow').then((m) => ({ default: m.ApprovalsPage }))
);
const WorkspacesPage = lazyWithRetry(() =>
  import('@/features/agentflow').then((m) => ({ default: m.WorkspacesPage }))
);
const MCPPage = lazyWithRetry(() =>
  import('@/features/agentflow').then((m) => ({ default: m.MCPPage }))
);
const SkillsPage = lazyWithRetry(() =>
  import('@/features/agentflow').then((m) => ({ default: m.SkillsPage }))
);
const SettingsPage = lazyWithRetry(() =>
  import('@/features/agentflow').then((m) => ({ default: m.SettingsPage }))
);

function RouteLoadingFallback() {
  return (
    <Box
      sx={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: '60vh',
        width: '100%',
      }}
    >
      <CircularProgress size={36} thickness={4} aria-label="Loading page" />
    </Box>
  );
}

const DAYLIGHT_HANDLE: RouteHandle = { navKey: 'daylight', chrome: 'default', isDaylight: true };
const HUB_HANDLE: RouteHandle = { navKey: 'hub', chrome: 'default' };
const GAMES_HANDLE: RouteHandle = { navKey: 'games', chrome: 'default' };
const IMMERSIVE_GAME_HANDLE: RouteHandle = { navKey: 'games', chrome: 'immersive' };
const ADMIN_DEFAULT_HANDLE: RouteHandle = { navKey: 'admin', chrome: 'default' };
const ADMIN_FOCUSED_HANDLE: RouteHandle = { navKey: 'admin', chrome: 'focused' };

export const appRouter = createBrowserRouter([
  {
    path: '/',
    element: (
      <Layout>
        <Suspense fallback={<RouteLoadingFallback />}>
          <Outlet />
        </Suspense>
      </Layout>
    ),
    errorElement: <RouteErrorPage />,
    children: [
      {
        errorElement: <RouteErrorPage />,
        children: [
          { index: true, element: <DaylightPage />, handle: DAYLIGHT_HANDLE },
      { path: 'daylight', element: <DaylightPage />, handle: DAYLIGHT_HANDLE },
      { path: 'hub', element: <ExtensionHubPage />, handle: HUB_HANDLE },
      { path: 'games', element: <GameHubPage />, handle: GAMES_HANDLE },
      { path: 'games/birdie-bash', element: <GameHubPage />, handle: GAMES_HANDLE },
      { path: 'bonkimals', element: <BonkimalsLobbyPage />, handle: IMMERSIVE_GAME_HANDLE },
      {
        element: <RequireBonkimalsPlayer />,
        handle: IMMERSIVE_GAME_HANDLE,
        children: [{ path: 'bonkimals/rooms/:roomCode', element: <BonkimalsRoomPage /> }],
      },
      { path: 'birdie-bash', element: <Navigate to="/games/birdie-bash" replace /> },
      { path: 'table-schema', element: <TableSchemaPage />, handle: HUB_HANDLE },
      { path: 'tablesnap', element: <TableSchemaPage />, handle: HUB_HANDLE },
      { path: 'backlog2redmine', element: <Backlog2RedminePage />, handle: HUB_HANDLE },
      {
        path: 'anima-arena',
        element: <AnimaArenaPage />,
        handle: IMMERSIVE_GAME_HANDLE,
        children: [
          { index: true, element: null },
          { path: 'combat', element: null },
          { path: 'sanctuary', element: null },
          { path: 'beasts', element: null },
          { path: 'pvp', element: null },
          { path: 'gacha', element: null },
          { path: 'slither', element: null },
        ],
      },
      { path: 'arena', element: <AnimaArenaPage />, handle: IMMERSIVE_GAME_HANDLE },
      { path: 'love-lab', element: <ProtectedLoveLabRoute /> },
      { path: 'love-lab/view/:slug', element: <PublicExperienceView /> },
      { path: 'account', element: <UserAccountPage /> },
      { path: 'admin/login', element: <AiHubLoginPage />, handle: ADMIN_DEFAULT_HANDLE },
      {
        // ProtectedAiHubRoute kiểm tra AiHubAuthContext và chuyển hướng về
        // /admin/login kèm state.returnTo nếu chưa xác thực, đồng thời render AdminLayout.
        element: <ProtectedAiHubRoute />,
        errorElement: <RouteErrorPage />,
        handle: ADMIN_FOCUSED_HANDLE,
        children: [
          { path: 'admin/ai-hub', element: <AiHubDashboardPage /> },
          { path: 'admin/ai-gateway', element: <Navigate to="/admin/ai-hub" replace /> },
          { path: 'admin/ai-gateway/*', element: <Navigate to="/admin/ai-hub" replace /> },
          { path: 'admin/ai-hub/users', element: <AiHubUsersPage /> },
          { path: 'admin/ai-hub/providers', element: <AiHubProvidersPage /> },
          { path: 'admin/ai-hub/accounts', element: <AiHubAccountsPage /> },
          { path: 'admin/ai-hub/usage', element: <AiHubUsagePage /> },
          { path: 'admin/ai-hub/routing', element: <AiHubRoutingPage /> },
          { path: 'admin/ai-hub/activity', element: <AiHubActivityPage /> },
          { path: 'admin/ai-hub/gateway-keys', element: <AiHubGatewayKeysPage /> },
          { path: 'admin/ai-hub/quota-resets', element: <PlatformQuotaResetsPage /> },
          { path: 'admin/assets', element: <AssetsAdminPage />, handle: ADMIN_DEFAULT_HANDLE },
          { path: 'admin/agentflow', element: <AgentFlowDashboardPage /> },
          { path: 'admin/agentflow/agents', element: <AgentsPage /> },
          { path: 'admin/agentflow/providers', element: <ProvidersPage /> },
          { path: 'admin/agentflow/workflows', element: <WorkflowsPage /> },
          { path: 'admin/agentflow/runs', element: <RunsPage /> },
          { path: 'admin/agentflow/runs/:runId', element: <RunDetailPage /> },
          { path: 'admin/agentflow/approvals', element: <ApprovalsPage /> },
          { path: 'admin/agentflow/workspaces', element: <WorkspacesPage /> },
          { path: 'admin/agentflow/mcp', element: <MCPPage /> },
          { path: 'admin/agentflow/skills', element: <SkillsPage /> },
          { path: 'admin/agentflow/settings', element: <SettingsPage /> },
        ],
      },
      { path: '*', element: <NotFoundPage /> },
        ],
      },
    ],
  },
]);
