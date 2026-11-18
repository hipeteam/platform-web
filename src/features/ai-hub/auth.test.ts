import { describe, expect, it, vi } from 'vitest'

vi.mock('@/services/api', () => ({
  api: { post: vi.fn(), get: vi.fn() },
  setAccessToken: vi.fn(),
}))

import { toAiHubIdentity } from './api'
import { isAiHubAdminIdentity } from './auth'
import type { AiHubIdentity } from './types'

function identity(roles: string[] = [], scopes: string[] = []): AiHubIdentity {
  return {
    issuer: 'https://identity.example',
    subject: 'user-1',
    email: null,
    display_name: null,
    roles,
    scopes,
  }
}

describe('isAiHubAdminIdentity', () => {
  it('accepts admin and owner roles case-insensitively', () => {
    expect(isAiHubAdminIdentity(identity(['ADMIN']))).toBe(true)
    expect(isAiHubAdminIdentity(identity(['owner']))).toBe(true)
  })

  it('accepts the explicit admin scope', () => {
    expect(isAiHubAdminIdentity(identity([], ['ai_hub:admin']))).toBe(true)
  })

  it('rejects normal members', () => {
    expect(isAiHubAdminIdentity(identity(['member'], ['ai_hub:read']))).toBe(false)
  })

  it('maps unified CloudPlayer records to admin or non-admin AI Hub identities', () => {
    const adminIdentity = toAiHubIdentity({
      id: 'adm-1',
      username: 'rootadmin',
      email: 'root@example.com',
      display_name: 'Root Admin',
      role: 'admin',
    })
    expect(adminIdentity.scopes).toContain('ai_hub:admin')
    expect(isAiHubAdminIdentity(adminIdentity)).toBe(true)

    const memberIdentity = toAiHubIdentity({
      id: 'mem-1',
      username: 'alice',
      email: 'alice@example.com',
      display_name: 'Alice',
      role: 'member',
    })
    expect(memberIdentity.scopes).toEqual([])
    expect(isAiHubAdminIdentity(memberIdentity)).toBe(false)
  })
})
