import { beforeEach, describe, expect, it, vi } from 'vitest'

const { post, get } = vi.hoisted(() => ({ post: vi.fn(), get: vi.fn() }))

vi.mock('@/services/api', () => ({
  api: { post, get },
  setAccessToken: vi.fn(),
}))

import {
  getAiHubCurrentIdentity,
  loginAiHubAdmin,
  logoutAiHub,
  refreshAiHubSession,
} from './api'

describe('AI Hub unified auth API', () => {
  beforeEach(() => {
    post.mockReset()
    get.mockReset()
  })

  it('uses the canonical /auth/login endpoint and receives the workspace', async () => {
    const response = {
      access_token: 'session-token',
      token_type: 'bearer' as const,
      expires_in: 3600,
      workspace_id: 7,
    }
    post.mockResolvedValueOnce({ data: response })

    await expect(loginAiHubAdmin('admin', 'correct-password')).resolves.toEqual(response)
    expect(post).toHaveBeenCalledWith('/auth/login', {
      username: 'admin',
      password: 'correct-password',
    })
  })

  it('reads current identity from unified /auth/me and maps player records cleanly', async () => {
    get.mockResolvedValueOnce({
      data: {
        id: 'admin-1',
        username: 'admin',
        email: 'admin@example.com',
        display_name: 'Admin User',
        role: 'owner',
      },
    })

    await expect(getAiHubCurrentIdentity()).resolves.toEqual({
      issuer: 'db://system-users',
      subject: 'admin-1',
      email: 'admin@example.com',
      display_name: 'Admin User',
      roles: ['owner'],
      scopes: ['ai_hub:admin'],
    })
    expect(get).toHaveBeenCalledWith('/auth/me')
  })

  it('preserves native AiHubIdentity payloads from /auth/me', async () => {
    const nativeIdentity = {
      issuer: 'devnexus-rust',
      subject: 'u-2',
      email: 'dev@example.com',
      display_name: 'Dev',
      roles: ['admin'],
      scopes: ['ai_hub:admin'],
    }
    get.mockResolvedValueOnce({ data: nativeIdentity })

    await expect(getAiHubCurrentIdentity()).resolves.toEqual(nativeIdentity)
    expect(get).toHaveBeenCalledWith('/auth/me')
  })

  it('uses unified /auth/logout and /auth/refresh routes', async () => {
    post.mockResolvedValueOnce({ data: undefined })
    await expect(logoutAiHub()).resolves.toBeUndefined()
    expect(post).toHaveBeenCalledWith('/auth/logout')

    const refreshed = {
      access_token: 'refreshed-token',
      token_type: 'bearer' as const,
      expires_in: 3600,
    }
    post.mockResolvedValueOnce({ data: refreshed })
    await expect(refreshAiHubSession()).resolves.toEqual(refreshed)
    expect(post).toHaveBeenCalledWith('/auth/refresh')
  })
})
