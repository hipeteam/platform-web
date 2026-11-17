import { Suspense, lazy } from 'react';
import { Navigate, Outlet, createBrowserRouter } from 'react-router-dom';
import { Box, CircularProgress } from '@mui/material';
import { useAuth } from '@/lib/auth-context';

import { Layout } from '@/components/Layout';
import { NotFoundPage, RouteErrorPage } from '@/pages/RouteErrorPage';

// Lazy-loaded routes for optimal initial chunk size and code-splitting
const DaylightPage = lazy(() =>
  import('@/features/daylight').then((m) => ({ default: m.DaylightPage }))
);
const Backlog2RedminePage = lazy(() =>
  import('@/pages/Backlog2RedminePage').then((m) => ({ default: m.Backlog2RedminePage }))
);
const ExtensionHubPage = lazy(() =>
  import('@/pages/ExtensionHubPage').then((m) => ({ default: m.ExtensionHubPage }))
);
const GameHubPage = lazy(() =>
  import('@/features/game-hub').then((m) => ({ default: m.GameHubPage }))
);
const HappyClubLobbyPage = lazy(() =>
  import('@/features/happy-club').then((m) => ({ default: m.HappyClubLobbyPage }))
);
const HappyClubRoomPage = lazy(() =>
  import('@/features/happy-club').then((m) => ({ default: m.HappyClubRoomPage }))
);
const BonkimalsPage = lazy(() =>
  import('@/features/bonkimals').then((m) => ({ default: m.BonkimalsPage }))
);
const FactionSurvivalPage = lazy(() =>
  import('@/features/faction-survival/FactionSurvivalPage').then((m) => ({ default: m.FactionSurvivalPage }))
);
const FactionSurvivalArtPrototypePage = import.meta.env.DEV
  ? lazy(() =>
    import('@/features/faction-survival-art-prototype').then((m) => ({ default: m.ArtPrototypePage }))
  )
  : null;
const FactionSurvivalMapBlockoutPage = import.meta.env.DEV
  ? lazy(() =>
    import('@/features/faction-survival-map-blockout').then((m) => ({ default: m.MapBlockoutPage }))
  )
  : null;
const FactionSurvivalHudPrototypePage = import.meta.env.DEV
  ? lazy(() =>
    import('@/features/faction-survival-hud-prototype').then((m) => ({ default: m.HudPrototypePage }))
  )
  : null;
const TableSchemaPage = lazy(() =>
  import('@/pages/TableSchemaPage').then((m) => ({ default: m.TableSchemaPage }))
);
const AnimaArenaPage = lazy(() =>
  import('@/pages/AnimaArenaPage').then((m) => ({ default: m.AnimaArenaPage }))
);
const LoveLabDashboard = lazy(() =>
  import('@/features/love-lab/LoveLabDashboard').then((m) => ({ default: m.LoveLabDashboard }))
);
const PublicExperienceView = lazy(() =>
  import('@/features/love-lab/PublicExperienceView').then((m) => ({ default: m.PublicExperienceView }))
);

const AiHubLoginPage = lazy(() =>
  import('@/features/ai-hub').then((m) => ({ default: m.AiHubLoginPage }))
);
const AiHubDashboardPage = lazy(() =>
  import('@/features/ai-hub').then((m) => ({ default: m.AiHubDashboardPage }))
);
const AiHubProvidersPage = lazy(() =>
  import('@/features/ai-hub').then((m) => ({ default: m.AiHubProvidersPage }))
);
const AiHubAccountsPage = lazy(() =>
  import('@/features/ai-hub').then((m) => ({ default: m.AiHubAccountsPage }))
);
const AiHubUsagePage = lazy(() =>
  import('@/features/ai-hub').then((m) => ({ default: m.AiHubUsagePage }))
);
const AiHubRoutingPage = lazy(() =>
  import('@/features/ai-hub').then((m) => ({ default: m.AiHubRoutingPage }))
);
const AiHubActivityPage = lazy(() =>
  import('@/features/ai-hub').then((m) => ({ default: m.AiHubActivityPage }))
);
const AiHubGatewayKeysPage = lazy(() =>
  import('@/features/ai-hub').then((m) => ({ default: m.AiHubGatewayKeysPage }))
);
const PlatformQuotaResetsPage = lazy(() =>
  import('@/features/ai-hub').then((m) => ({ default: m.PlatformQuotaResetsPage }))
);
const AiHubUsersPage = lazy(() =>
  import('@/features/ai-hub').then((m) => ({ default: m.AiHubUsersPage }))
);
const UserAccountPage = lazy(() =>
  import('@/pages/UserAccountPage').then((m) => ({ default: m.UserAccountPage }))
);
const ProtectedAiHubRoute = lazy(() =>
  import('@/features/ai-hub').then((m) => ({ default: m.ProtectedAiHubRoute }))
);

// AgentFlow pages
const AgentFlowDashboardPage = lazy(() =>
  import('@/features/agentflow').then((m) => ({ default: m.AgentFlowDashboardPage }))
);
const AgentsPage = lazy(() =>
  import('@/features/agentflow').then((m) => ({ default: m.AgentsPage }))
);
const ProvidersPage = lazy(() =>
  import('@/features/agentflow').then((m) => ({ default: m.ProvidersPage }))
);
const WorkflowsPage = lazy(() =>
  import('@/features/agentflow').then((m) => ({ default: m.WorkflowsPage }))
);
const RunsPage = lazy(() =>
  import('@/features/agentflow').then((m) => ({ default: m.RunsPage }))
);
const RunDetailPage = lazy(() =>
  import('@/features/agentflow').then((m) => ({ default: m.RunDetailPage }))
);
const ApprovalsPage = lazy(() =>
  import('@/features/agentflow').then((m) => ({ default: m.ApprovalsPage }))
);
const WorkspacesPage = lazy(() =>
  import('@/features/agentflow').then((m) => ({ default: m.WorkspacesPage }))
);
const MCPPage = lazy(() =>
  import('@/features/agentflow').then((m) => ({ default: m.MCPPage }))
);
const SkillsPage = lazy(() =>
  import('@/features/agentflow').then((m) => ({ default: m.SkillsPage }))
);
const SettingsPage = lazy(() =>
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
      <CircularProgress size={36} thickness={4} />
    </Box>
  );
}

/**
 * Guard cho Love Lab: chặn role 'member' (không có quyền), các role khác
 * (kể cả chưa đăng nhập) thấy lock screen password của Love Lab.
 * Logic member-block đã có song song trong LoveLabDashboard; giữ ở đây để
 * tránh render component trước khi redirect.
 */
function ProtectedLoveLabRoute() {
  const { user, status } = useAuth();
  if (status !== 'loading' && user && !user.isAdmin) {
    return <Navigate to="/" replace />;
  }
  return <LoveLabDashboard />;
}

/**
 * Happy Club is open to everyone. The lobby is public (anonymous visitors see a
 * sign-in prompt); the room itself requires an authenticated player.
 */
function RequireHappyClubPlayer() {
  const { status } = useAuth();
  const location = typeof window !== 'undefined' ? window.location.pathname : '';
  const isLocalOrBotRoom = /^\/happy-club\/rooms\/(BOT-|LOCAL-)/i.test(location);
  if (isLocalOrBotRoom) {
    return <Outlet />;
  }
  if (status === 'loading') {
    return <RouteLoadingFallback />;
  }
  if (status !== 'authenticated') {
    return <Navigate to="/happy-club" replace />;
  }
  return <Outlet />;
}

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
      { index: true, element: <DaylightPage /> },
      { path: 'daylight', element: <DaylightPage /> },
      { path: 'hub', element: <ExtensionHubPage /> },
      { path: 'games', element: <GameHubPage /> },
      { path: 'games/birdie-bash', element: <GameHubPage /> },
      { path: 'games/faction-survival', element: <FactionSurvivalPage /> },
      { path: 'happy-club', element: <HappyClubLobbyPage /> },
      {
        element: <RequireHappyClubPlayer />,
        children: [{ path: 'happy-club/rooms/:roomCode', element: <HappyClubRoomPage /> }],
      },
      { path: 'bonkimals', element: <BonkimalsPage /> },
      ...(FactionSurvivalArtPrototypePage
        ? [{ path: '__prototypes/faction-survival-art', element: <FactionSurvivalArtPrototypePage /> }]
        : []),
      ...(FactionSurvivalMapBlockoutPage
        ? [{ path: '__prototypes/faction-survival-map', element: <FactionSurvivalMapBlockoutPage /> }]
        : []),
      ...(FactionSurvivalHudPrototypePage
        ? [{ path: '__prototypes/faction-survival-hud', element: <FactionSurvivalHudPrototypePage /> }]
        : []),
      { path: 'birdie-bash', element: <Navigate to="/games/birdie-bash" replace /> },
      { path: 'table-schema', element: <TableSchemaPage /> },
      { path: 'tablesnap', element: <TableSchemaPage /> },
      { path: 'backlog2redmine', element: <Backlog2RedminePage /> },
      { path: 'anima-arena', element: <AnimaArenaPage /> },
      { path: 'anima-arena/combat', element: <AnimaArenaPage /> },
      { path: 'anima-arena/sanctuary', element: <AnimaArenaPage /> },
      { path: 'anima-arena/beasts', element: <AnimaArenaPage /> },
      { path: 'anima-arena/pvp', element: <AnimaArenaPage /> },
      { path: 'anima-arena/gacha', element: <AnimaArenaPage /> },
      { path: 'anima-arena/slither', element: <AnimaArenaPage /> },
      { path: 'arena', element: <AnimaArenaPage /> },
      { path: 'love-lab', element: <ProtectedLoveLabRoute /> },
      { path: 'love-lab/view/:slug', element: <PublicExperienceView /> },
      { path: 'account', element: <UserAccountPage /> },
      { path: 'admin/login', element: <AiHubLoginPage /> },
      {
        // ProtectedAiHubRoute kiểm tra AiHubAuthContext và chuyển hướng về
        // /admin/login kèm state.returnTo nếu chưa xác thực, đồng thời render AdminLayout.
        element: <ProtectedAiHubRoute />,
        errorElement: <RouteErrorPage />,
        children: [
          { path: 'admin/ai-hub', element: <AiHubDashboardPage /> },
          { path: 'admin/ai-hub/users', element: <AiHubUsersPage /> },
          { path: 'admin/ai-hub/providers', element: <AiHubProvidersPage /> },
          { path: 'admin/ai-hub/accounts', element: <AiHubAccountsPage /> },
          { path: 'admin/ai-hub/usage', element: <AiHubUsagePage /> },
          { path: 'admin/ai-hub/routing', element: <AiHubRoutingPage /> },
          { path: 'admin/ai-hub/activity', element: <AiHubActivityPage /> },
          { path: 'admin/ai-hub/gateway-keys', element: <AiHubGatewayKeysPage /> },
          { path: 'admin/ai-hub/quota-resets', element: <PlatformQuotaResetsPage /> },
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
]);
