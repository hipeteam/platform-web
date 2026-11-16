import { AxiosError, AxiosHeaders } from 'axios';
import { describe, expect, it } from 'vitest';
import { api, getApiErrorMessage, getAuthLoginErrorMessage } from './api';

function makeAxiosError(status?: number, data?: unknown, code?: string): AxiosError {
  const error = new AxiosError(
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
  return error;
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
