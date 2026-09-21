import type { AiHubIdentity } from './types'

export function isAiHubAdminIdentity(identity: AiHubIdentity): boolean {
  const roles = new Set(identity.roles.map((role) => role.toLowerCase()))
  return roles.has('admin') || roles.has('owner') || identity.scopes.includes('ai_hub:admin')
}
