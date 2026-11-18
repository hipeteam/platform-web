import axios, { AxiosError, AxiosHeaders, type AxiosAdapter, type InternalAxiosRequestConfig } from 'axios';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  api,
  getAccessToken,
  getApiErrorMessage,
  getAuthLoginErrorMessage,
  refreshAuthSession,
  setAccessToken,
} from './api';

function makeAxiosError(status?: number, data?: unknown, code?: string): AxiosError {
  return new AxiosError(
    'Request failed',
    code,
    undefined,
    undefined,
    status === undefined
      ? undefined
      : {
          status,
          statusText: 'Error',
          headers: new AxiosHeaders(),
          config: { headers: new AxiosHeaders() },
          data,
        },
  );
}

function makeAdapterError(config: InternalAxiosRequestConfig, status: number, data: unknown = {}): AxiosError {
  return new AxiosError(
    `Request failed with status code ${status}`,
    AxiosError.ERR_BAD_REQUEST,
    config,
    undefined,
    {
      status,
      statusText: status === 401 ? 'Unauthorized' : 'Error',
      headers: new AxiosHeaders(),
      config,
      data,
    },
  );
}

describe('getApiErrorMessage & getAuthLoginErrorMessage', () => {
  it('localizes timeout and network errors in vi and en', () => {
    const timeoutErr = makeAxiosError(undefined, undefined, 'ECONNABORTED');
    expect(getApiErrorMessage(timeoutErr, 'fallback', 'vi')).toContain('quá thời gian chờ');
    expect(getApiErrorMessage(timeoutErr, 'fallback', 'en')).toContain('timed out');

    const netErr = makeAxiosError(undefined);
    expect(getApiErrorMessage(netErr, 'fallback', 'vi')).toContain('Không thể kết nối');
    expect(getApiErrorMessage(netErr, 'fallback', 'en')).toContain('Unable to reach the API');
  });

  it('maps 401, 422, 429, 503 login errors accurately with i18n', () => {
    const err401 = makeAxiosError(401, { detail: 'Mật khẩu không đúng.' });
    expect(getAuthLoginErrorMessage(err401, 'vi')).toBe('Mật khẩu không đúng.');
    expect(getAuthLoginErrorMessage(err401, 'en')).toBe('Invalid username/email or password.');

    const err422 = makeAxiosError(422, {
      detail: [{ loc: ['body', 'password'], msg: 'String should have at least 6 characters', type: 'string_too_short' }],
    });
    expect(getAuthLoginErrorMessage(err422, 'vi')).toContain('tối thiểu 6 ký tự');
    expect(getAuthLoginErrorMessage(err422, 'en')).toContain('at least 6 characters');

    const err429 = makeAxiosError(429, { detail: 'Too many login attempts' });
    expect(getAuthLoginErrorMessage(err429, 'vi')).toContain('quá nhiều lần');
    expect(getAuthLoginErrorMessage(err429, 'en')).toContain('Too many login attempts');

    const err503 = makeAxiosError(503, { detail: 'Authentication service temporarily unavailable' });
    expect(getAuthLoginErrorMessage(err503, 'vi')).toContain('tạm gián đoạn');
    expect(getAuthLoginErrorMessage(err503, 'en')).toContain('temporarily unavailable');
  });

  it('maps admin access error in vi and en', () => {
    const adminErr = new Error('AI Hub admin access required');
    expect(getAuthLoginErrorMessage(adminErr, 'vi')).toContain('quyền quản trị viên');
    expect(getAuthLoginErrorMessage(adminErr, 'en')).toContain('administrator privileges');
  });

  it('uses a cold-start-safe default timeout for production API requests', () => {
    expect(api.defaults.timeout).toBeGreaterThanOrEqual(45_000);
  });
});

describe('cookie-backed refresh & 401 cloud-save isolation', () => {
  const originalAdapter = api.defaults.adapter;
  const originalWindow = globalThis.window;
  let eventTarget: EventTarget;

  beforeEach(() => {
    setAccessToken(null);
    eventTarget = new EventTarget();
    Object.defineProperty(globalThis, 'window', {
      configurable: true,
      value: {
        dispatchEvent: (event: Event) => eventTarget.dispatchEvent(event),
        addEventListener: eventTarget.addEventListener.bind(eventTarget),
        removeEventListener: eventTarget.removeEventListener.bind(eventTarget),
      },
    });
    const store = new Map<string, string>();
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      value: {
        getItem: (key: string) => store.get(key) ?? null,
        setItem: (key: string, value: string) => { store.set(key, value); },
        removeItem: (key: string) => { store.delete(key); },
        clear: () => { store.clear(); },
      },
    });
  });

  afterEach(() => {
    api.defaults.adapter = originalAdapter;
    if (originalWindow === undefined) {
      delete (globalThis as { window?: unknown }).window;
    } else {
      Object.defineProperty(globalThis, 'window', { configurable: true, value: originalWindow });
    }
    vi.restoreAllMocks();
    setAccessToken(null);
  });

  it('refreshes session via HttpOnly cookie withCredentials and single-flight deduplication', async () => {
    const refreshedListener = vi.fn();
    eventTarget.addEventListener('auth:session-refreshed', refreshedListener);

    let resolveRefresh!: (value: unknown) => void;
    const postSpy = vi.spyOn(axios, 'post').mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveRefresh = resolve;
        }),
    );

    const adapterSpy = vi.fn<AxiosAdapter>(async (config) => {
      const auth = config.headers?.get?.('Authorization') ?? (config.headers as Record<string, unknown>)?.Authorization;
      if (auth !== 'Bearer fresh-token') {
        throw makeAdapterError(config, 401);
      }
      return {
        data: { ok: true, url: config.url },
        status: 200,
        statusText: 'OK',
        headers: new AxiosHeaders(),
        config,
      };
    });
    api.defaults.adapter = adapterSpy;

    const p1 = api.get('/auth/me');
    const p2 = api.get('/versions');

    await vi.waitFor(() => {
      expect(postSpy).toHaveBeenCalledTimes(1);
    });
    expect(postSpy).toHaveBeenCalledWith(
      '/api/auth/refresh',
      {},
      expect.objectContaining({ withCredentials: true }),
    );

    resolveRefresh({
      data: {
        access_token: 'fresh-token',
        token_type: 'bearer',
        workspace_id: 3,
        player: {
          id: 'u1',
          username: 'nova',
          email: 'nova@example.com',
          display_name: 'Nova',
        },
      },
    });

    const [r1, r2] = await Promise.all([p1, p2]);
    expect(r1.data.ok).toBe(true);
    expect(r2.data.ok).toBe(true);
    expect(getAccessToken()).toBe('fresh-token');
    expect(refreshedListener).toHaveBeenCalledTimes(1);
  });

  it('does not trigger global logout when background /accounts/save gets 401 and refresh fails', async () => {
    setAccessToken('active-platform-token');
    const unauthorizedListener = vi.fn();
    eventTarget.addEventListener('auth:unauthorized', unauthorizedListener);

    const postSpy = vi.spyOn(axios, 'post').mockRejectedValueOnce(makeAxiosError(401, { detail: 'No cookie' }));
    api.defaults.adapter = vi.fn<AxiosAdapter>(async (config) => {
      throw makeAdapterError(config, 401, { detail: 'Cloud save unauthorized' });
    });

    await expect(api.get('/accounts/save')).rejects.toThrow();

    expect(postSpy).toHaveBeenCalledTimes(1);
    expect(getAccessToken()).toBe('active-platform-token');
    expect(unauthorizedListener).not.toHaveBeenCalled();
  });

  it('does not loop or log out when retried /anima/accounts/save still returns 401', async () => {
    setAccessToken('old-token');
    const unauthorizedListener = vi.fn();
    eventTarget.addEventListener('auth:unauthorized', unauthorizedListener);

    const postSpy = vi.spyOn(axios, 'post').mockResolvedValueOnce({
      data: { access_token: 'new-token', token_type: 'bearer' },
    });
    const adapterSpy = vi.fn<AxiosAdapter>(async (config) => {
      throw makeAdapterError(config, 401);
    });
    api.defaults.adapter = adapterSpy;

    await expect(api.put('/anima/accounts/save', { base_revision: 1, snapshot: {} })).rejects.toThrow();

    expect(postSpy).toHaveBeenCalledTimes(1);
    expect(adapterSpy).toHaveBeenCalledTimes(2);
    expect(getAccessToken()).toBe('new-token');
    expect(unauthorizedListener).not.toHaveBeenCalled();
  });

  it('clears token and dispatches auth:unauthorized when foreground /auth/me refresh fails', async () => {
    setAccessToken('stale-token');
    const unauthorizedListener = vi.fn();
    eventTarget.addEventListener('auth:unauthorized', unauthorizedListener);

    vi.spyOn(axios, 'post').mockRejectedValueOnce(makeAxiosError(401, { detail: 'Session expired' }));
    api.defaults.adapter = vi.fn<AxiosAdapter>(async (config) => {
      throw makeAdapterError(config, 401);
    });

    await expect(api.get('/auth/me')).rejects.toThrow();

    expect(getAccessToken()).toBeNull();
    expect(unauthorizedListener).toHaveBeenCalledTimes(1);
  });

  it('does not trigger refreshAuthSession on /auth/login 401 or standalone refreshAuthSession failure logout check', async () => {
    const postSpy = vi.spyOn(axios, 'post').mockRejectedValue(makeAxiosError(401));
    api.defaults.adapter = vi.fn<AxiosAdapter>(async (config) => {
      throw makeAdapterError(config, 401);
    });

    await expect(api.post('/auth/login', { username: 'a', password: 'b' })).rejects.toThrow();
    expect(postSpy).not.toHaveBeenCalled();

    await expect(refreshAuthSession()).rejects.toThrow();
    expect(postSpy).toHaveBeenCalledTimes(1);
  });

  it('isolates Love Lab unlock/session/public 401 errors from platform refresh or global logout', async () => {
    setAccessToken('main-platform-token');
    const unauthorizedListener = vi.fn();
    eventTarget.addEventListener('auth:unauthorized', unauthorizedListener);

    const postSpy = vi.spyOn(axios, 'post').mockRejectedValue(makeAxiosError(401));
    api.defaults.adapter = vi.fn<AxiosAdapter>(async (config) => {
      throw makeAdapterError(config, 401, { detail: 'Invalid Love Lab credentials or passcode' });
    });

    await expect(
      api.post('/love-lab/unlock', { username: 'admin', password: 'wrong' }, { _skipGlobalAuthLogout: true })
    ).rejects.toThrow();
    await expect(api.get('/love-lab/session')).rejects.toThrow();
    await expect(api.post('/love-lab/public/rose-slug/verify', { passcode: '0000' })).rejects.toThrow();

    expect(postSpy).not.toHaveBeenCalled();
    expect(getAccessToken()).toBe('main-platform-token');
    expect(unauthorizedListener).not.toHaveBeenCalled();
  });
});
