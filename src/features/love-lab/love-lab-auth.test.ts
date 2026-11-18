import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  api,
  clearAccessToken,
  getAccessToken,
  setAccessToken,
} from '../../services/api';
import {
  checkLoveLabSession,
  clearLoveLabToken,
  deleteLoveExperience,
  getLoveExperience,
  getLoveLabToken,
  lockLoveLab,
  unlockLoveLab,
  verifyExperiencePasscode,
} from '../../services/loveLabApi';

describe('Love Lab isolated studio authentication & CRUD API', () => {
  beforeEach(() => {
    clearAccessToken();
    clearLoveLabToken();
  });

  afterEach(() => {
    clearLoveLabToken();
    vi.restoreAllMocks();
  });

  it('unlocks via POST /love-lab/unlock without overwriting main platform access token', async () => {
    setAccessToken('main-platform-token');
    const postSpy = vi.spyOn(api, 'post').mockResolvedValueOnce({
      data: {
        authenticated: true,
        message: 'Mở khóa thành công',
        access_token: 'love-lab-token',
        expires_in: 3600,
      },
    });

    const result = await unlockLoveLab('secret', 'admin');

    expect(result.success).toBe(true);
    expect(postSpy).toHaveBeenCalledWith(
      '/love-lab/unlock',
      { username: 'admin', password: 'secret' },
      expect.objectContaining({
        withCredentials: true,
        _skipGlobalAuthLogout: true,
      })
    );
    expect(postSpy).not.toHaveBeenCalledWith('/auth/login', expect.anything(), expect.anything());
    expect(getLoveLabToken()).toBe('love-lab-token');
    expect(getAccessToken()).toBe('main-platform-token');
  });

  it('rejects unlock when backend returns authenticated=false without clearing platform token', async () => {
    setAccessToken('main-platform-token');
    vi.spyOn(api, 'post').mockResolvedValueOnce({
      data: {
        authenticated: false,
        message: 'Denied',
      },
    });

    const result = await unlockLoveLab('wrong', 'member');

    expect(result.success).toBe(false);
    expect(result.message).toBe('Denied');
    expect(getLoveLabToken()).toBeNull();
    expect(getAccessToken()).toBe('main-platform-token');
  });

  it('checks session with cold-start safe default timeout (no 5s timeout override)', async () => {
    vi.spyOn(api, 'post').mockResolvedValueOnce({
      data: { authenticated: true, access_token: 'love-lab-token' },
    });
    await unlockLoveLab('secret', 'admin');

    const getSpy = vi.spyOn(api, 'get').mockResolvedValueOnce({
      data: { authenticated: true },
    });

    expect(await checkLoveLabSession()).toBe(true);
    const [, config] = getSpy.mock.calls[0];
    expect(config).toMatchObject({
      withCredentials: true,
      _skipGlobalAuthLogout: true,
      headers: { Authorization: 'Bearer love-lab-token' },
    });
    expect(config?.timeout).toBeUndefined();
  });

  it('treats 401/403 session check as false', async () => {
    vi.spyOn(api, 'get').mockRejectedValueOnce({ response: { status: 401 } });
    expect(await checkLoveLabSession()).toBe(false);
  });

  it('locks via POST /love-lab/lock without calling /auth/logout or clearing platform session', async () => {
    setAccessToken('main-platform-token');
    vi.spyOn(api, 'post')
      .mockResolvedValueOnce({
        data: { authenticated: true, access_token: 'love-lab-token' },
      })
      .mockResolvedValueOnce({
        data: { authenticated: false },
      });

    await unlockLoveLab('secret', 'admin');
    expect(getLoveLabToken()).toBe('love-lab-token');

    await lockLoveLab();

    expect(api.post).toHaveBeenLastCalledWith(
      '/love-lab/lock',
      {},
      expect.objectContaining({
        withCredentials: true,
        _skipGlobalAuthLogout: true,
      })
    );
    expect(api.post).not.toHaveBeenCalledWith('/auth/logout', expect.anything(), expect.anything());
    expect(getLoveLabToken()).toBeNull();
    expect(getAccessToken()).toBe('main-platform-token');
  });

  it('clears only loveLabToken when /love-lab/lock network fails while keeping platform session', async () => {
    setAccessToken('main-platform-token');
    vi.spyOn(api, 'post')
      .mockResolvedValueOnce({
        data: { authenticated: true, access_token: 'love-lab-token' },
      })
      .mockRejectedValueOnce(new Error('network failure'));

    await unlockLoveLab('secret', 'admin');
    await expect(lockLoveLab()).rejects.toThrow('network failure');

    expect(getLoveLabToken()).toBeNull();
    expect(getAccessToken()).toBe('main-platform-token');
  });

  it('supports getLoveExperience, deleteLoveExperience, and verifyExperiencePasscode', async () => {
    const getSpy = vi.spyOn(api, 'get').mockResolvedValueOnce({
      data: {
        id: 'exp-1',
        type: 'confession',
        title: 'Love',
        slug: 'abc123',
        recipient_name: 'Linh',
        status: 'published',
        view_count: 1,
        created_at: '2026-01-01T00:00:00Z',
        updated_at: '2026-01-01T00:00:00Z',
        theme_config: {},
        content_config: { question: 'Yes?' },
      },
    });
    const deleteSpy = vi.spyOn(api, 'delete').mockResolvedValueOnce({ data: {} });
    const postSpy = vi.spyOn(api, 'post').mockResolvedValueOnce({
      data: {
        id: 'exp-1',
        type: 'confession',
        title: 'Love',
        slug: 'abc123',
        recipient_name: 'Linh',
        theme_config: {},
        content_config: { question: 'Unlocked?' },
        has_passcode: true,
      },
    });

    const detail = await getLoveExperience('exp-1');
    expect(detail.content_config.question).toBe('Yes?');
    expect(getSpy).toHaveBeenCalledWith(
      '/love-lab/experiences/exp-1',
      expect.objectContaining({ _skipGlobalAuthLogout: true })
    );

    const unlocked = await verifyExperiencePasscode('abc123', '2402');
    expect(unlocked.content_config.question).toBe('Unlocked?');
    expect(postSpy).toHaveBeenCalledWith(
      '/love-lab/public/abc123/verify',
      { passcode: '2402' },
      expect.objectContaining({ withCredentials: true, _skipGlobalAuthLogout: true })
    );

    await deleteLoveExperience('exp-1');
    expect(deleteSpy).toHaveBeenCalledWith(
      '/love-lab/experiences/exp-1',
      expect.objectContaining({ _skipGlobalAuthLogout: true })
    );
  });
});
