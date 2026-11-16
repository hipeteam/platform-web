import type { AiHubIdentity } from '@/features/ai-hub/types'

export type AdminPermission =
  | 'admin.view'
  | 'agentflow.view'
  | 'agentflow.agents.write'
  | 'agentflow.providers.write'
  | 'agentflow.workflows.write'
  | 'agentflow.runs.write'
  | 'agentflow.approvals.resolve'
  | 'agentflow.resources.write'
  | 'agentflow.settings.write'
  | 'ai_hub.view'
  | 'ai_hub.users.write'
  | 'ai_hub.providers.write'
  | 'ai_hub.routing.write'
  | 'ai_hub.keys.write'
  | 'ai_hub.quota.write'

const ALL_ADMIN_PERMISSIONS: ReadonlySet<AdminPermission> = new Set([
  'admin.view',
  'agentflow.view',
  'agentflow.agents.write',
  'agentflow.providers.write',
  'agentflow.workflows.write',
  'agentflow.runs.write',
  'agentflow.approvals.resolve',
  'agentflow.resources.write',
  'agentflow.settings.write',
  'ai_hub.view',
  'ai_hub.users.write',
  'ai_hub.providers.write',
  'ai_hub.routing.write',
  'ai_hub.keys.write',
  'ai_hub.quota.write',
])

const OPERATOR_PERMISSIONS: ReadonlySet<AdminPermission> = new Set([
  'admin.view',
  'agentflow.view',
  'agentflow.runs.write',
  'agentflow.approvals.resolve',
  'ai_hub.view',
])

const VIEWER_PERMISSIONS: ReadonlySet<AdminPermission> = new Set([
  'admin.view',
  'agentflow.view',
  'ai_hub.view',
])

export function getPermissionsForIdentity(identity: AiHubIdentity | null | undefined): ReadonlySet<AdminPermission> {
  if (!identity) return new Set()
  const roles = new Set(identity.roles.map((r) => r.toLowerCase()))
  const scopes = new Set(identity.scopes.map((s) => s.toLowerCase()))

  if (roles.has('owner') || roles.has('admin') || scopes.has('ai_hub:admin')) {
    return ALL_ADMIN_PERMISSIONS
  }
  if (roles.has('operator') || roles.has('developer')) {
    return OPERATOR_PERMISSIONS
  }
  if (roles.has('viewer')) {
    return VIEWER_PERMISSIONS
  }
  return new Set()
}

export function hasAdminPermission(
  identity: AiHubIdentity | null | undefined,
  permission?: AdminPermission,
): boolean {
  if (!permission) return true
  return getPermissionsForIdentity(identity).has(permission)
}
