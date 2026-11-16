import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { api, clearAccessToken, getAccessToken } from '../../services/api';
import {
  checkLoveLabSession,
  lockLoveLab,
  unlockLoveLab,
} from '../../services/loveLabApi';

const adminSession = {
  data: {
    token: 'admin-session-token',
    player: {
      id: 'admin-1',
      username: 'admin',
      email: 'admin@example.com',
      display_name: 'Admin',
      role: 'admin' as const,
    },
  },
};

describe('Love Lab shared authentication', () => {
  beforeEach(() => {
    clearAccessToken();
    vi.spyOn(api, 'get').mockResolvedValue({ data: { authenticated: true } });
    vi.spyOn(api, 'post').mockResolvedValue(adminSession);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('authenticates through the shared login endpoint', async () => {
    const result = await unlockLoveLab('secret', 'admin');

    expect(result.success).toBe(true);
    expect(api.post).toHaveBeenCalledWith('/auth/login', {
      username: 'admin',
      password: 'secret',
    });
    expect(getAccessToken()).toBe('admin-session-token');
    expect(await checkLoveLabSession()).toBe(true);
  });

  it('accepts the owner role through the shared login endpoint', async () => {
    vi.mocked(api.post).mockResolvedValueOnce({
      data: {
        ...adminSession.data,
        player: { ...adminSession.data.player, role: 'owner' },
      },
    });

    const result = await unlockLoveLab('secret', 'owner');

    expect(result.success).toBe(true);
    expect(getAccessToken()).toBe('admin-session-token');
  });

  it('rejects a valid session without the admin role', async () => {
    vi.mocked(api.post).mockResolvedValueOnce({
      data: {
        ...adminSession.data,
        player: { ...adminSession.data.player, role: 'member' },
      },
    });

    const result = await unlockLoveLab('secret', 'member');

    expect(result.success).toBe(false);
    expect(result.message).toContain('quyền quản trị viên');
    expect(api.post).toHaveBeenLastCalledWith('/auth/logout');
    expect(getAccessToken()).toBeNull();
  });

  it('treats a forbidden session check as unauthenticated', async () => {
    vi.mocked(api.get).mockRejectedValueOnce({ response: { status: 401 } });

    expect(await checkLoveLabSession()).toBe(false);
  });

  it('clears the in-memory token even when logout fails', async () => {
    await unlockLoveLab('secret', 'admin');
    vi.mocked(api.post).mockRejectedValueOnce(new Error('network failure'));

    await expect(lockLoveLab()).rejects.toThrow('network failure');
    expect(getAccessToken()).toBeNull();
  });
});
