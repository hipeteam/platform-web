import { Box, Button, Chip, Stack, useTheme } from '@mui/material'
import {
  DashboardOutlined as DashboardIcon,
  SmartToyOutlined as SmartToyIcon,
  ManageAccountsOutlined as ManageAccountsIcon,
  LogoutOutlined as LogoutIcon,
  AccountTreeOutlined as AccountTreeIcon,
} from '@mui/icons-material'
import { Link, Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useEffect } from 'react'
import { useAiHubAuth } from './auth-context'
import { useAiHubWorkspace } from './workspace-context'
import { AiHubLoadingState } from './components/AiHubState'
import { useLanguage } from '@/lib/language-context'
import { useAuth } from '@/lib/auth-context'

/** Chỉ cho phép redirect về các route nội bộ của admin, tránh open-redirect attack */
const ALLOWED_RETURN_PREFIXES = ['/admin/ai-hub', '/admin/agentflow']

function isSafeReturnPath(pathname: string): boolean {
  return ALLOWED_RETURN_PREFIXES.some((prefix) => pathname.startsWith(prefix))
}

interface NavLinkItem {
  path: string
  labelVi: string
  labelEn: string
  icon: React.ReactElement
}

const adminNavLinks: NavLinkItem[] = [
  {
    path: '/admin/ai-hub',
    labelVi: 'Tổng quan',
    labelEn: 'Overview',
    icon: <DashboardIcon sx={{ fontSize: 18 }} />,
  },
  {
    path: '/admin/ai-hub/quota-resets',
    labelVi: 'AI Agent & Quota',
    labelEn: 'AI Agents & Quota',
    icon: <SmartToyIcon sx={{ fontSize: 18 }} />,
  },
  {
    path: '/admin/ai-hub/users',
    labelVi: 'Người dùng',
    labelEn: 'Users & Roles',
    icon: <ManageAccountsIcon sx={{ fontSize: 18 }} />,
  },
  {
    path: '/admin/agentflow',
    labelVi: 'AgentFlow',
    labelEn: 'AgentFlow',
    icon: <AccountTreeIcon sx={{ fontSize: 18 }} />,
  },
]

export function ProtectedAiHubRoute() {
  const theme = useTheme()
  const isDark = theme.palette.mode === 'dark'
  const location = useLocation()
  const navigate = useNavigate()
  const { lang } = useLanguage()
  const { status, isAdmin: isAiHubAdmin, establishSessionFromGame, logout } = useAiHubAuth()
  const { user, isAuthenticated } = useAuth()
  const { setWorkspaceId } = useAiHubWorkspace()

  const gameAdminAvailable = isAuthenticated && user && (user.role === 'admin' || user.role === 'owner')
  const isAuthorized = isAiHubAdmin || gameAdminAvailable

  // Auto-establish AI Hub session from game session when available.
  // This avoids requiring the admin to re-enter credentials.
  useEffect(() => {
    if (gameAdminAvailable && !isAiHubAdmin) {
      establishSessionFromGame().catch(() => {
        // Fall through to login page if SSO fails
      })
    }
  }, [gameAdminAvailable, isAiHubAdmin, establishSessionFromGame])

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

  return (
    <Stack spacing={3}>
      <Box
        component="nav"
        aria-label="AI Hub admin navigation"
        sx={{
          display: 'flex',
          gap: 1,
          flexWrap: 'wrap',
          alignItems: 'center',
          p: 1.2,
          borderRadius: '16px',
          bgcolor: isDark ? 'rgba(15, 23, 42, 0.75)' : 'rgba(255, 255, 255, 0.85)',
          backdropFilter: 'blur(16px)',
          border: `1px solid ${isDark ? 'rgba(255, 255, 255, 0.1)' : 'rgba(226, 232, 240, 0.8)'}`,
          boxShadow: isDark ? '0 4px 20px rgba(0,0,0,0.3)' : '0 4px 20px rgba(0,0,0,0.04)',
        }}
      >
        <Chip
          label="ADMIN"
          size="small"
          sx={{
            fontWeight: 900,
            fontSize: '0.68rem',
            bgcolor: 'rgba(239, 68, 68, 0.18)',
            color: '#ef4444',
            border: '1px solid rgba(239, 68, 68, 0.4)',
            mr: 0.5,
          }}
        />

        {adminNavLinks.map((item) => {
          const isActive =
            item.path === '/admin/ai-hub'
              ? location.pathname === '/admin/ai-hub'
              : location.pathname === item.path || location.pathname.startsWith(`${item.path}/`)
          return (
            <Button
              key={item.path}
              component={Link}
              to={item.path}
              size="small"
              startIcon={item.icon}
              sx={{
                borderRadius: '10px',
                px: 1.5,
                py: 0.6,
                fontSize: '0.8rem',
                fontWeight: isActive ? 800 : 600,
                color: isActive
                  ? '#ffffff'
                  : isDark
                    ? '#cbd5e1'
                    : '#475569',
                background: isActive
                  ? 'linear-gradient(135deg, #38bdf8, #2563eb)'
                  : 'transparent',
                boxShadow: isActive ? '0 4px 14px rgba(37, 99, 235, 0.35)' : 'none',
                '&:hover': {
                  background: isActive
                    ? 'linear-gradient(135deg, #38bdf8, #2563eb)'
                    : isDark
                      ? 'rgba(255, 255, 255, 0.08)'
                      : 'rgba(0, 0, 0, 0.05)',
                  color: isActive ? '#ffffff' : isDark ? '#f8fafc' : '#0f172a',
                },
              }}
            >
              {lang === 'vi' ? item.labelVi : item.labelEn}
            </Button>
          )
        })}

        <Box sx={{ ml: 'auto' }}>
          <Button
            color="error"
            size="small"
            startIcon={<LogoutIcon sx={{ fontSize: 16 }} />}
            sx={{ borderRadius: '10px', fontSize: '0.78rem', fontWeight: 700 }}
            onClick={() => {
              setWorkspaceId(null)
              void logout().finally(() => navigate('/'))
            }}
          >
            {lang === 'vi' ? 'Thoát Admin' : 'Exit Admin'}
          </Button>
        </Box>
      </Box>
      <Outlet />
    </Stack>
  )
}
