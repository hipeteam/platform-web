import type { AdminPermission } from './permissions'

export type AdminNavGroupId = 'agentflow' | 'ai-hub' | 'platform'

export type AdminNavIconKey =
  | 'dashboard'
  | 'agents'
  | 'providers'
  | 'workflows'
  | 'runs'
  | 'approvals'
  | 'workspaces'
  | 'runtimes'
  | 'worktrees'
  | 'mcp'
  | 'skills'
  | 'settings'
  | 'quota'
  | 'users'
  | 'accounts'
  | 'usage'
  | 'routing'
  | 'activity'
  | 'keys'
  | 'assets'

export interface AdminNavItem {
  id: string
  group: AdminNavGroupId
  path: string
  labelVi: string
  labelEn: string
  icon: AdminNavIconKey
  permission?: AdminPermission
  exact?: boolean
  badgeKey?: 'pendingApprovals'
}

export interface AdminNavGroup {
  id: AdminNavGroupId
  labelVi: string
  labelEn: string
}

export const ADMIN_NAV_GROUPS: AdminNavGroup[] = [
  { id: 'agentflow', labelVi: 'AgentFlow', labelEn: 'AgentFlow' },
  { id: 'ai-hub', labelVi: 'AI Gateway', labelEn: 'AI Gateway' },
  { id: 'platform', labelVi: 'Nền tảng', labelEn: 'Platform' },
]

export const ADMIN_NAV_ITEMS: AdminNavItem[] = [
  // AgentFlow
  {
    id: 'af-dashboard',
    group: 'agentflow',
    path: '/admin/agentflow',
    labelVi: 'Tổng quan',
    labelEn: 'Overview',
    icon: 'dashboard',
    permission: 'agentflow.view',
    exact: true,
  },
  {
    id: 'af-agents',
    group: 'agentflow',
    path: '/admin/agentflow/agents',
    labelVi: 'Agents',
    labelEn: 'Agents',
    icon: 'agents',
    permission: 'agentflow.view',
  },
  {
    id: 'af-workflows',
    group: 'agentflow',
    path: '/admin/agentflow/workflows',
    labelVi: 'Workflows',
    labelEn: 'Workflows',
    icon: 'workflows',
    permission: 'agentflow.view',
  },
  {
    id: 'af-runs',
    group: 'agentflow',
    path: '/admin/agentflow/runs',
    labelVi: 'Lượt chạy',
    labelEn: 'Runs',
    icon: 'runs',
    permission: 'agentflow.view',
  },
  {
    id: 'af-approvals',
    group: 'agentflow',
    path: '/admin/agentflow/approvals',
    labelVi: 'Phê duyệt',
    labelEn: 'Approvals',
    icon: 'approvals',
    permission: 'agentflow.view',
    badgeKey: 'pendingApprovals',
  },
  {
    id: 'af-providers',
    group: 'agentflow',
    path: '/admin/agentflow/providers',
    labelVi: 'Providers',
    labelEn: 'Providers',
    icon: 'providers',
    permission: 'agentflow.view',
  },
  {
    id: 'af-workspaces',
    group: 'agentflow',
    path: '/admin/agentflow/workspaces',
    labelVi: 'Workspaces',
    labelEn: 'Workspaces',
    icon: 'workspaces',
    permission: 'agentflow.view',
  },
  {
    id: 'af-runtimes',
    group: 'agentflow',
    path: '/admin/agentflow/runtimes',
    labelVi: 'Runtimes',
    labelEn: 'Runtimes',
    icon: 'runtimes',
    permission: 'agentflow.view',
  },
  {
    id: 'af-worktrees',
    group: 'agentflow',
    path: '/admin/agentflow/worktrees',
    labelVi: 'Worktrees',
    labelEn: 'Worktrees',
    icon: 'worktrees',
    permission: 'agentflow.view',
  },
  {
    id: 'af-mcp',
    group: 'agentflow',
    path: '/admin/agentflow/mcp',
    labelVi: 'MCP Servers',
    labelEn: 'MCP Servers',
    icon: 'mcp',
    permission: 'agentflow.view',
  },
  {
    id: 'af-skills',
    group: 'agentflow',
    path: '/admin/agentflow/skills',
    labelVi: 'Skills',
    labelEn: 'Skills',
    icon: 'skills',
    permission: 'agentflow.view',
  },
  {
    id: 'af-settings',
    group: 'agentflow',
    path: '/admin/agentflow/settings',
    labelVi: 'Cài đặt',
    labelEn: 'Settings',
    icon: 'settings',
    permission: 'agentflow.view',
  },
  // AI Gateway
  {
    id: 'hub-overview',
    group: 'ai-hub',
    path: '/admin/ai-hub',
    labelVi: 'Tổng quan',
    labelEn: 'Overview',
    icon: 'dashboard',
    permission: 'ai_hub.view',
    exact: true,
  },
  {
    id: 'hub-quota',
    group: 'ai-hub',
    path: '/admin/ai-hub/quota-resets',
    labelVi: 'AI Agent & Quota',
    labelEn: 'AI Agents & Quota',
    icon: 'quota',
    permission: 'ai_hub.view',
  },
  {
    id: 'hub-users',
    group: 'ai-hub',
    path: '/admin/ai-hub/users',
    labelVi: 'Người dùng & Vai trò',
    labelEn: 'Users & Roles',
    icon: 'users',
    permission: 'ai_hub.view',
  },
  {
    id: 'hub-providers',
    group: 'ai-hub',
    path: '/admin/ai-hub/providers',
    labelVi: 'Providers & Free APIs',
    labelEn: 'Providers & Free APIs',
    icon: 'providers',
    permission: 'ai_hub.view',
  },
  {
    id: 'hub-accounts',
    group: 'ai-hub',
    path: '/admin/ai-hub/accounts',
    labelVi: 'Tài khoản & API Keys',
    labelEn: 'Accounts & API Keys',
    icon: 'accounts',
    permission: 'ai_hub.view',
  },
  {
    id: 'hub-usage',
    group: 'ai-hub',
    path: '/admin/ai-hub/usage',
    labelVi: 'Lưu lượng & Token',
    labelEn: 'Usage & Tokens',
    icon: 'usage',
    permission: 'ai_hub.view',
  },
  {
    id: 'hub-routing',
    group: 'ai-hub',
    path: '/admin/ai-hub/routing',
    labelVi: 'Định tuyến & Combos',
    labelEn: 'Routing & Combos',
    icon: 'routing',
    permission: 'ai_hub.view',
  },
  {
    id: 'hub-activity',
    group: 'ai-hub',
    path: '/admin/ai-hub/activity',
    labelVi: 'Nhật ký hoạt động',
    labelEn: 'Activity Log',
    icon: 'activity',
    permission: 'ai_hub.view',
  },
  {
    id: 'hub-keys',
    group: 'ai-hub',
    path: '/admin/ai-hub/gateway-keys',
    labelVi: 'Gateway Keys',
    labelEn: 'Gateway Keys',
    icon: 'keys',
    permission: 'ai_hub.view',
  },
  // Platform
  {
    id: 'platform-assets',
    group: 'platform',
    path: '/admin/assets',
    labelVi: 'Quản lý Assets R2',
    labelEn: 'R2 Assets',
    icon: 'assets',
    permission: 'admin.view',
  },
]

export function isNavItemActive(item: AdminNavItem, pathname: string): boolean {
  if (item.exact) {
    return pathname === item.path
  }
  return pathname === item.path || pathname.startsWith(`${item.path}/`)
}

export function findActiveNavItem(pathname: string): AdminNavItem | undefined {
  return ADMIN_NAV_ITEMS.find((item) => isNavItemActive(item, pathname))
}
