import { describe, expect, it } from 'vitest'
import { ADMIN_NAV_ITEMS, findActiveNavItem, isNavItemActive } from './admin-nav'
import { getPermissionsForIdentity, hasAdminPermission } from './permissions'
import { extractApiErrorMessage } from './hooks/useEntityCrud'
import type { AiHubIdentity } from '@/features/ai-hub/types'

function makeIdentity(roles: string[], scopes: string[] = []): AiHubIdentity {
  return {
    issuer: 'db://system-users',
    subject: 'u-1',
    email: 'admin@example.com',
    display_name: 'Admin',
    roles,
    scopes,
  }
}

describe('admin permissions', () => {
  it('grants all admin permissions to admin and owner roles', () => {
    const admin = makeIdentity(['admin'])
    expect(hasAdminPermission(admin, 'agentflow.agents.write')).toBe(true)
    expect(hasAdminPermission(admin, 'ai_hub.users.write')).toBe(true)

    const owner = makeIdentity(['owner'])
    expect(getPermissionsForIdentity(owner).size).toBeGreaterThan(10)
  })

  it('restricts operator and viewer roles appropriately', () => {
    const operator = makeIdentity(['operator'])
    expect(hasAdminPermission(operator, 'agentflow.runs.write')).toBe(true)
    expect(hasAdminPermission(operator, 'agentflow.agents.write')).toBe(false)

    const viewer = makeIdentity(['viewer'])
    expect(hasAdminPermission(viewer, 'agentflow.view')).toBe(true)
    expect(hasAdminPermission(viewer, 'agentflow.runs.write')).toBe(false)
  })

  it('denies everything when identity is null', () => {
    expect(hasAdminPermission(null, 'admin.view')).toBe(false)
    expect(hasAdminPermission(null, undefined)).toBe(true)
  })
})

describe('admin navigation config', () => {
  it('has unique paths and ids under /admin/', () => {
    const ids = new Set(ADMIN_NAV_ITEMS.map((i) => i.id))
    const paths = new Set(ADMIN_NAV_ITEMS.map((i) => i.path))
    expect(ids.size).toBe(ADMIN_NAV_ITEMS.length)
    expect(paths.size).toBe(ADMIN_NAV_ITEMS.length)
    for (const item of ADMIN_NAV_ITEMS) {
      expect(item.path.startsWith('/admin/')).toBe(true)
    }
  })

  it('matches exact and nested routes properly', () => {
    const dashboard = ADMIN_NAV_ITEMS.find((i) => i.id === 'af-dashboard')!
    const runs = ADMIN_NAV_ITEMS.find((i) => i.id === 'af-runs')!

    expect(isNavItemActive(dashboard, '/admin/agentflow')).toBe(true)
    expect(isNavItemActive(dashboard, '/admin/agentflow/runs')).toBe(false)
    expect(isNavItemActive(runs, '/admin/agentflow/runs/run-123')).toBe(true)
    expect(findActiveNavItem('/admin/agentflow/runs/run-123')?.id).toBe('af-runs')
    expect(findActiveNavItem('/admin/ai-hub')?.id).toBe('hub-overview')
    expect(findActiveNavItem('/admin/ai-hub/providers')?.id).toBe('hub-providers')
  })
})

describe('extractApiErrorMessage', () => {
  it('extracts detail or message from axios-like error', () => {
    expect(extractApiErrorMessage({ response: { data: { detail: 'Tên đã tồn tại' } } })).toBe('Tên đã tồn tại')
    expect(extractApiErrorMessage(new Error('Network error'))).toBe('Network error')
    expect(extractApiErrorMessage(null, 'Fallback')).toBe('Fallback')
  })
})
