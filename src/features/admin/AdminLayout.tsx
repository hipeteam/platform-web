import { useEffect, useState, type ReactElement } from 'react'
import {
  Badge,
  Box,
  Breadcrumbs,
  Button,
  Divider,
  Drawer,
  IconButton,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Stack,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material'
import {
  AccountTreeOutlined,
  ApprovalOutlined,
  ArrowBackOutlined,
  BuildOutlined,
  CloudOutlined,
  DarkModeOutlined,
  DashboardOutlined,
  DnsOutlined,
  FolderOutlined,
  HistoryOutlined,
  HubOutlined,
  KeyOutlined,
  LanguageOutlined,
  LightModeOutlined,
  ManageAccountsOutlined,
  MenuOutlined,
  PeopleOutlined,
  PlayArrowOutlined,
  RouteOutlined,
  SearchOutlined,
  SettingsOutlined,
  SmartToyOutlined,
  SpeedOutlined,
  TimelineOutlined,
} from '@mui/icons-material'
import { Tooltip } from '@mui/material'
import { Link, Outlet, useLocation } from 'react-router-dom'
import { useLanguage } from '@/lib/language-context'
import { useThemeMode } from '@/lib/theme-context'
import { useAiHubAuth } from '@/features/ai-hub/auth-context'
import { usePendingApprovals } from '@/features/agentflow/api'
import {
  ADMIN_NAV_GROUPS,
  ADMIN_NAV_ITEMS,
  findActiveNavItem,
  isNavItemActive,
  type AdminNavIconKey,
} from './admin-nav'
import { hasAdminPermission } from './permissions'
import { AdminToastProvider } from './components/AdminToastContext'
import { AdminCommandPalette } from './components/AdminCommandPalette'

const SIDEBAR_WIDTH = 240

const NAV_ICONS: Record<AdminNavIconKey, ReactElement> = {
  dashboard: <DashboardOutlined fontSize="small" />,
  agents: <SmartToyOutlined fontSize="small" />,
  providers: <DnsOutlined fontSize="small" />,
  workflows: <AccountTreeOutlined fontSize="small" />,
  runs: <PlayArrowOutlined fontSize="small" />,
  approvals: <ApprovalOutlined fontSize="small" />,
  workspaces: <FolderOutlined fontSize="small" />,
  runtimes: <DnsOutlined fontSize="small" />,
  worktrees: <FolderOutlined fontSize="small" />,
  mcp: <HubOutlined fontSize="small" />,
  skills: <BuildOutlined fontSize="small" />,
  settings: <SettingsOutlined fontSize="small" />,
  quota: <SpeedOutlined fontSize="small" />,
  users: <PeopleOutlined fontSize="small" />,
  accounts: <ManageAccountsOutlined fontSize="small" />,
  usage: <TimelineOutlined fontSize="small" />,
  routing: <RouteOutlined fontSize="small" />,
  activity: <HistoryOutlined fontSize="small" />,
  keys: <KeyOutlined fontSize="small" />,
  assets: <CloudOutlined fontSize="small" />,
}

export function AdminLayout() {
  const theme = useTheme()
  const isDesktop = useMediaQuery(theme.breakpoints.up('md'))
  const [mobileOpen, setMobileOpen] = useState(false)
  const [paletteOpen, setPaletteOpen] = useState(false)
  const location = useLocation()

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setPaletteOpen((prev) => !prev)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])
  const { lang, toggleLang } = useLanguage()
  const { mode, toggleTheme } = useThemeMode()
  const { identity } = useAiHubAuth()
  const pendingApprovalsQuery = usePendingApprovals()
  const pendingApprovalsCount = pendingApprovalsQuery.data?.length ?? 0

  const activeItem = findActiveNavItem(location.pathname)
  const activeGroup = ADMIN_NAV_GROUPS.find((g) => g.id === activeItem?.group)
  const visibleGroups = activeGroup ? [activeGroup] : ADMIN_NAV_GROUPS

  const sidebarContent = (
    <Box
      component="nav"
      aria-label="Điều hướng quản trị"
      sx={{
        width: SIDEBAR_WIDTH,
        py: 1.5,
        px: 1,
        display: 'flex',
        flexDirection: 'column',
        gap: 1.5,
      }}
    >
      <Button
        component={Link}
        to="/hub"
        size="small"
        variant="text"
        startIcon={<ArrowBackOutlined fontSize="small" />}
        sx={{
          justifyContent: 'flex-start',
          px: 1.25,
          py: 0.75,
          borderRadius: 1.25,
          fontWeight: 600,
          color: 'text.secondary',
          '&:hover': { color: 'text.primary', bgcolor: 'action.hover' },
        }}
      >
        {lang === 'vi' ? 'Quay lại Hub' : 'Back to Hub'}
      </Button>
      <Divider />

      {visibleGroups.map((group, idx) => {
        const items = ADMIN_NAV_ITEMS.filter(
          (item) => item.group === group.id && hasAdminPermission(identity, item.permission),
        )
        if (items.length === 0) return null

        return (
          <Box key={group.id}>
            {idx > 0 && <Divider sx={{ mb: 1.5 }} />}
            <Typography
              variant="caption"
              color="text.secondary"
              sx={{
                px: 1.5,
                mb: 0.5,
                display: 'block',
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: '0.06em',
              }}
            >
              {lang === 'vi' ? group.labelVi : group.labelEn}
            </Typography>
            <List dense disablePadding>
              {items.map((item) => {
                const active = isNavItemActive(item, location.pathname)
                const badgeCount = item.badgeKey === 'pendingApprovals' ? pendingApprovalsCount : 0

                return (
                  <ListItem key={item.id} disablePadding>
                    <ListItemButton
                      component={Link}
                      to={item.path}
                      selected={active}
                      onClick={() => {
                        if (!isDesktop) setMobileOpen(false)
                      }}
                      sx={{
                        borderRadius: 1.25,
                        mb: 0.25,
                        py: 0.75,
                        px: 1.25,
                        '&.Mui-selected': {
                          bgcolor: 'action.selected',
                          color: 'primary.main',
                          '& .MuiListItemIcon-root': {
                            color: 'primary.main',
                          },
                        },
                      }}
                    >
                      <ListItemIcon sx={{ minWidth: 32, color: 'text.secondary' }}>
                        {NAV_ICONS[item.icon]}
                      </ListItemIcon>
                      <ListItemText
                        primary={lang === 'vi' ? item.labelVi : item.labelEn}
                        primaryTypographyProps={{
                          variant: 'body2',
                          fontWeight: active ? 700 : 500,
                          noWrap: true,
                        }}
                      />
                      {badgeCount > 0 && (
                        <Badge
                          badgeContent={badgeCount}
                          color="warning"
                          max={99}
                          sx={{ mr: 1 }}
                        />
                      )}
                    </ListItemButton>
                  </ListItem>
                )
              })}
            </List>
          </Box>
        )
      })}
    </Box>
  )

  return (
    <AdminToastProvider>
      <Box
        sx={{
          display: 'flex',
          alignItems: 'flex-start',
          gap: { xs: 0, md: 2.5 },
          width: '100%',
          minWidth: 0,
        }}
      >
        {isDesktop ? (
          <Box
            component="aside"
            sx={{
              width: SIDEBAR_WIDTH,
              flexShrink: 0,
              borderRadius: 1.5,
              border: '1px solid',
              borderColor: 'divider',
              bgcolor: 'background.paper',
              position: 'sticky',
              top: 16,
              maxHeight: 'calc(100vh - 32px)',
              overflowY: 'auto',
            }}
          >
            {sidebarContent}
          </Box>
        ) : (
          <Drawer
            open={mobileOpen}
            onClose={() => setMobileOpen(false)}
            ModalProps={{ keepMounted: true }}
            PaperProps={{ sx: { width: SIDEBAR_WIDTH } }}
          >
            {sidebarContent}
          </Drawer>
        )}

        <Stack spacing={2} sx={{ flex: 1, minWidth: 0 }}>
          <Stack
            direction="row"
            alignItems="center"
            justifyContent="space-between"
            spacing={1}
            sx={{
              px: 1.5,
              py: 1,
              borderRadius: 1.5,
              border: '1px solid',
              borderColor: 'divider',
              bgcolor: 'background.paper',
            }}
          >
            <Stack direction="row" alignItems="center" spacing={1} sx={{ minWidth: 0 }}>
              {!isDesktop && (
                <>
                  <IconButton
                    size="small"
                    component={Link}
                    to="/hub"
                    aria-label={lang === 'vi' ? 'Quay lại Hub' : 'Back to Hub'}
                    edge="start"
                  >
                    <ArrowBackOutlined fontSize="small" />
                  </IconButton>
                  <IconButton
                    size="small"
                    onClick={() => setMobileOpen(true)}
                    aria-label={lang === 'vi' ? 'Mở menu quản trị' : 'Open workspace menu'}
                  >
                    <MenuOutlined fontSize="small" />
                  </IconButton>
                </>
              )}
              <Breadcrumbs
                aria-label="Breadcrumb quản trị"
                sx={{
                  fontSize: '0.8125rem',
                  '& .MuiBreadcrumbs-ol': { flexWrap: 'nowrap' },
                }}
              >
                <Typography variant="body2" color="text.secondary">
                  {lang === 'vi' ? 'Quản trị' : 'Admin'}
                </Typography>
                {activeGroup && (
                  <Typography variant="body2" color="text.secondary">
                    {lang === 'vi' ? activeGroup.labelVi : activeGroup.labelEn}
                  </Typography>
                )}
                {activeItem && (
                  <Typography variant="body2" color="text.primary" fontWeight={600}>
                    {lang === 'vi' ? activeItem.labelVi : activeItem.labelEn}
                  </Typography>
                )}
              </Breadcrumbs>
            </Stack>

            <Stack direction="row" alignItems="center" spacing={0.75} sx={{ flexShrink: 0 }}>
              <Tooltip title={lang === 'vi' ? 'Đổi giao diện Sáng/Tối' : 'Toggle theme'}>
                <IconButton size="small" onClick={toggleTheme} aria-label="Toggle theme">
                  {mode === 'dark' ? <LightModeOutlined fontSize="small" /> : <DarkModeOutlined fontSize="small" />}
                </IconButton>
              </Tooltip>
              <Tooltip title={lang === 'vi' ? 'Đổi ngôn ngữ' : 'Switch language'}>
                <IconButton size="small" onClick={toggleLang} aria-label="Switch language">
                  <LanguageOutlined fontSize="small" />
                </IconButton>
              </Tooltip>
              <Tooltip title={lang === 'vi' ? 'Tìm nhanh (Ctrl+K)' : 'Quick Search (Ctrl+K)'}>
                <IconButton
                  size="small"
                  onClick={() => setPaletteOpen(true)}
                  aria-label="Mở tìm nhanh quản trị"
                  sx={{ display: { xs: 'inline-flex', sm: 'none' } }}
                >
                  <SearchOutlined fontSize="small" />
                </IconButton>
              </Tooltip>
              <Button
                size="small"
                variant="outlined"
                startIcon={<SearchOutlined fontSize="small" />}
                onClick={() => setPaletteOpen(true)}
                aria-label="Mở tìm nhanh quản trị"
                sx={{ flexShrink: 0, display: { xs: 'none', sm: 'inline-flex' } }}
              >
                Tìm nhanh (Ctrl+K)
              </Button>
            </Stack>
          </Stack>

          <Box sx={{ minWidth: 0 }}>
            <Outlet />
          </Box>
        </Stack>
      </Box>
      <AdminCommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
    </AdminToastProvider>
  )
}
