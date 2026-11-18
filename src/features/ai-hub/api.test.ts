import { beforeEach, describe, expect, it, vi } from 'vitest'

const { post, get, put, del } = vi.hoisted(() => ({
  post: vi.fn(),
  get: vi.fn(),
  put: vi.fn(),
  del: vi.fn(),
}))

vi.mock('@/services/api', () => ({
  api: { post, get, put, delete: del },
  setAccessToken: vi.fn(),
}))

import {
  checkAiHubAccountHealth,
  createAiHubCombo,
  createAiHubProvider,
  deleteAiHubCombo,
  getAiHubCombos,
  getAiHubCurrentIdentity,
  loginAiHubAdmin,
  logoutAiHub,
  refreshAiHubSession,
  runAiHubPlaygroundChat,
  seedAiHubPresetProviders,
} from './api'

describe('AI Gateway unified auth and management API', () => {
  beforeEach(() => {
    post.mockReset()
    get.mockReset()
    put.mockReset()
    del.mockReset()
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

  it('calls provider CRUD, preset seeding, account health, combo CRUD, and playground endpoints', async () => {
    post.mockResolvedValueOnce({ data: { seeded_count: 10, providers: [] } })
    await seedAiHubPresetProviders()
    expect(post).toHaveBeenCalledWith('/ai-hub/providers/seed-presets')

    post.mockResolvedValueOnce({ data: { id: 12, key: 'groq', display_name: 'Groq', enabled: true, capabilities_json: {} } })
    await createAiHubProvider({ key: 'groq', display_name: 'Groq', capabilities_json: {} })
    expect(post).toHaveBeenCalledWith('/ai-hub/providers', {
      key: 'groq',
      display_name: 'Groq',
      capabilities_json: {},
    })

    post.mockResolvedValueOnce({ data: { account_id: 5, healthy: true, latency_ms: 42 } })
    await checkAiHubAccountHealth(5)
    expect(post).toHaveBeenCalledWith('/ai-hub/accounts/5/health')

    get.mockResolvedValueOnce({ data: [] })
    await getAiHubCombos(1)
    expect(get).toHaveBeenCalledWith('/ai-hub/combos', { params: { workspace_id: 1 } })

    post.mockResolvedValueOnce({ data: { id: 3, name: 'auto-free', targets: ['gemini:gemini-2.5-flash'] } })
    await createAiHubCombo({ workspace_id: 1, name: 'auto-free', targets: ['gemini:gemini-2.5-flash'] })
    expect(post).toHaveBeenCalledWith('/ai-hub/combos', {
      workspace_id: 1,
      name: 'auto-free',
      targets: ['gemini:gemini-2.5-flash'],
    })

    del.mockResolvedValueOnce({ data: undefined })
    await deleteAiHubCombo(3)
    expect(del).toHaveBeenCalledWith('/ai-hub/combos/3')

    post.mockResolvedValueOnce({ data: { reply: 'ok', provider_key: 'gemini', resolved_model: 'gemini-2.5-flash' } })
    await runAiHubPlaygroundChat({ workspace_id: 1, model: 'auto-free', prompt: 'hi', token_saver: 'rtk' })
    expect(post).toHaveBeenCalledWith('/ai-hub/playground/chat', {
      workspace_id: 1,
      model: 'auto-free',
      prompt: 'hi',
      token_saver: 'rtk',
    })
  })
})
