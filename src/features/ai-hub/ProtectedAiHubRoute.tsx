import { useEffect } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useAiHubAuth } from './auth-context'
import { useAiHubWorkspace } from './workspace-context'
import { AiHubLoadingState } from './components/AiHubState'
import { useAuth } from '@/lib/auth-context'
import { AdminLayout } from '@/features/admin'

/** Chỉ cho phép redirect về các route nội bộ của admin, tránh open-redirect attack */
const ALLOWED_RETURN_PREFIXES = ['/admin/ai-hub', '/admin/agentflow', '/admin/assets']

function isSafeReturnPath(pathname: string): boolean {
  return ALLOWED_RETURN_PREFIXES.some((prefix) => pathname.startsWith(prefix))
}

export function ProtectedAiHubRoute() {
  const location = useLocation()
  const { status, isAdmin: isAiHubAdmin, establishSessionFromGame } = useAiHubAuth()
  const { user, isAuthenticated } = useAuth()
  const { workspaceId, setWorkspaceId } = useAiHubWorkspace()

  const gameAdminAvailable = isAuthenticated && user && (user.role === 'admin' || user.role === 'owner')
  const isAuthorized = isAiHubAdmin || gameAdminAvailable

  // Auto-establish AI Hub session from game session when available.
  // This avoids requiring the admin to re-enter credentials.
  useEffect(() => {
    if (isAuthorized && workspaceId === null) {
      setWorkspaceId(1)
    }
    if (gameAdminAvailable && !isAiHubAdmin) {
      establishSessionFromGame().catch(() => {
        // Fall through to login page if SSO fails
      })
    }
  }, [isAuthorized, workspaceId, setWorkspaceId, gameAdminAvailable, isAiHubAdmin, establishSessionFromGame])

  if (status === 'loading' && !isAuthorized) return <AiHubLoadingState />
  if (!isAuthorized) {
    // Lưu lại URL hiện tại để sau khi login xong redirect về đúng trang.
    // Chỉ lưu khi đây là route an toàn (nội bộ admin), tránh open-redirect.
    const returnTo = isSafeReturnPath(location.pathname)
      ? location.pathname + location.search
      : '/admin/ai-hub'
    return (
      <Navigate
        to="/admin/login"
        replace
        state={{ reason: 'authentication_required', returnTo }}
      />
    )
  }

  return <AdminLayout />
}
