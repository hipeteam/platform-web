import { Box, Button, Stack } from '@mui/material'
import { Link, Navigate, Outlet } from 'react-router-dom'
import { useAiHubAuth } from './auth-context'
import { useAiHubWorkspace } from './workspace-context'
import { AiHubLoadingState } from './components/AiHubState'

const adminLinks = [
  ['/admin/ai-hub', 'Dashboard'],
  ['/admin/ai-hub/providers', 'Providers'],
  ['/admin/ai-hub/accounts', 'Accounts'],
  ['/admin/ai-hub/usage', 'Usage'],
  ['/admin/ai-hub/routing', 'Routing'],
  ['/admin/ai-hub/activity', 'Activity'],
  ['/admin/ai-hub/gateway-keys', 'Gateway keys'],
  ['/admin/ai-hub/quota-resets', 'Quota resets'],
] as const

export function ProtectedAiHubRoute() {
  const { status, isAdmin, clearToken } = useAiHubAuth()
  const { setWorkspaceId } = useAiHubWorkspace()
  if (status === 'loading') return <AiHubLoadingState />
  if (!isAdmin) return <Navigate to="/admin/login" replace state={{ reason: 'authentication_required' }} />
  return (
    <Stack spacing={3}>
      <Box component="nav" aria-label="AI Hub admin navigation" sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
        {adminLinks.map(([path, label]) => <Button key={path} component={Link} to={path} size="small">{label}</Button>)}
        <Button
          color="inherit"
          size="small"
          onClick={() => {
            setWorkspaceId(null)
            clearToken()
          }}
        >
          Logout
        </Button>
      </Box>
      <Outlet />
    </Stack>
  )
}
