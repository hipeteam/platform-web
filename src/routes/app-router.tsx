import { Suspense, lazy, useState } from 'react';
import { Navigate, Outlet, createBrowserRouter, useLocation } from 'react-router-dom';
import { Box, Button, CircularProgress, Paper, Stack, Typography, useTheme } from '@mui/material';
import { useAuth } from '@/lib/auth-context';
import { useLanguage } from '@/lib/language-context';
import { AuthModal } from '@/components/auth/AuthModal';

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
const BonkimalsLobbyPage = lazy(() =>
  import('@/features/bonkimals').then((m) => ({ default: m.BonkimalsLobbyPage }))
);
const BonkimalsRoomPage = lazy(() =>
  import('@/features/bonkimals').then((m) => ({ default: m.BonkimalsRoomPage }))
);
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
const AssetsAdminPage = lazy(() =>
  import('@/features/admin/assets/AssetsAdminPage').then((m) => ({ default: m.AssetsAdminPage }))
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

const BONKIMALS_GUEST_ALLOWED_KEY = 'bonkimals_guest_allowed';

function readBonkimalsGuestAllowed(): boolean {
  try {
    return sessionStorage.getItem(BONKIMALS_GUEST_ALLOWED_KEY) === '1';
  } catch {
    return false;
  }
}

/**
 * Bonkimals is open to everyone. The lobby is public; direct room links offer
 * unauthenticated visitors a choice to sign in or continue as a guest.
 */
function RequireBonkimalsPlayer() {
  const { status } = useAuth();
  const { lang } = useLanguage();
  const vi = lang === 'vi';
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const location = useLocation();
  const [guestAllowed, setGuestAllowed] = useState<boolean>(readBonkimalsGuestAllowed);
  const [authModalOpen, setAuthModalOpen] = useState(false);

  const isLocalOrBotRoom = /^\/bonkimals\/rooms\/(BOT|LOCAL)[-_]/i.test(location.pathname);
  if (isLocalOrBotRoom) {
    return <Outlet />;
  }
  if (status === 'loading') {
    return <RouteLoadingFallback />;
  }
  if (status === 'authenticated' || guestAllowed) {
    return <Outlet />;
  }

  const handleJoinAsGuest = () => {
    try {
      sessionStorage.setItem(BONKIMALS_GUEST_ALLOWED_KEY, '1');
    } catch {
      // Allow rendering the room even if sessionStorage is restricted.
    }
    setGuestAllowed(true);
  };

  return (
    <Box
      sx={{
        minHeight: '100dvh',
        width: '100%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        px: { xs: 2, sm: 3 },
        pt: { xs: 8, sm: 4 },
        pb: 4,
        boxSizing: 'border-box',
      }}
    >
      <Paper
        elevation={0}
        sx={{
          width: '100%',
          maxWidth: 440,
          p: { xs: 2.5, sm: 3.5 },
          borderRadius: '20px',
          bgcolor: isDark ? 'rgba(15, 23, 42, 0.9)' : 'rgba(255, 255, 255, 0.96)',
          border: `1px solid ${isDark ? 'rgba(255, 255, 255, 0.12)' : 'rgba(203, 213, 225, 0.9)'}`,
          boxShadow: isDark
            ? '0 20px 48px rgba(0, 0, 0, 0.45)'
            : '0 16px 40px rgba(15, 23, 42, 0.1)',
          backdropFilter: 'blur(16px)',
        }}
      >
        <Stack spacing={2}>
          <Box>
            <Typography
              variant="h5"
              component="h1"
              sx={{ fontWeight: 800, mb: 0.75, fontSize: { xs: '1.25rem', sm: '1.45rem' } }}
            >
              {vi ? 'Tham gia phòng Bonkimals' : 'Join Bonkimals Room'}
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.6 }}>
              {vi
                ? 'Đăng nhập để dùng tài khoản của bạn, hoặc vào phòng ngay với tư cách Khách.'
                : 'Sign in to use your account, or enter the room right away as a Guest.'}
            </Typography>
          </Box>

          <Stack spacing={1.25}>
            <Button
              variant="contained"
              size="large"
              fullWidth
              onClick={() => setAuthModalOpen(true)}
              sx={{ minHeight: 46, borderRadius: '12px', fontWeight: 800, textTransform: 'none' }}
            >
              {vi ? 'Đăng nhập / Đăng ký' : 'Sign In / Sign Up'}
            </Button>
            <Button
              variant="outlined"
              size="large"
              fullWidth
              onClick={handleJoinAsGuest}
              sx={{ minHeight: 46, borderRadius: '12px', fontWeight: 700, textTransform: 'none' }}
            >
              {vi ? 'Vào phòng với tư cách Khách' : 'Join room as Guest'}
            </Button>
          </Stack>
        </Stack>
      </Paper>

      <AuthModal open={authModalOpen} onClose={() => setAuthModalOpen(false)} />
    </Box>
  );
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
      { path: 'bonkimals', element: <BonkimalsLobbyPage /> },
      {
        element: <RequireBonkimalsPlayer />,
        children: [{ path: 'bonkimals/rooms/:roomCode', element: <BonkimalsRoomPage /> }],
      },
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
          { path: 'admin/assets', element: <AssetsAdminPage /> },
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
