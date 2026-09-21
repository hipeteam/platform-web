import { describe, expect, it } from 'vitest'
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
})
