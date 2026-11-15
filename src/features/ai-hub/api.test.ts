import { beforeEach, describe, expect, it, vi } from 'vitest'

const { post } = vi.hoisted(() => ({ post: vi.fn() }))

vi.mock('@/services/api', () => ({
  api: { post },
  setAccessToken: vi.fn(),
}))

import { loginAiHubAdmin } from './api'

describe('loginAiHubAdmin', () => {
  beforeEach(() => {
    post.mockReset()
  })

  it('uses the canonical login endpoint and receives the workspace', async () => {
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
})
