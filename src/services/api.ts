import axios, { AxiosHeaders, type InternalAxiosRequestConfig } from 'axios';
import type { CloudPlayer } from '@/core/auth/authEvents';
import type { VersionCompareResult, VersionItem } from '../types/version';

interface ApiErrorPayload {
  detail?: unknown;
}

export interface AuthSessionResponse {
  access_token?: string;
  token?: string;
  token_type?: 'bearer';
  expires_in?: number;
  workspace_id?: number | null;
  player?: CloudPlayer;
}

export interface RefreshAuthSessionOptions {
  background?: boolean;
}

declare module 'axios' {
  export interface AxiosRequestConfig {
    _skipGlobalAuthLogout?: boolean;
  }
}

interface RetriableRequestConfig extends InternalAxiosRequestConfig {
  _authRetried?: boolean;
  _skipGlobalAuthLogout?: boolean;
}

const api = axios.create({
  baseURL: import.meta.env.DEV ? '/api' : import.meta.env.VITE_API_URL || '/api',
  timeout: 45_000,
  headers: {
    Accept: 'application/json',
  },
  withCredentials: true,
});

export { api };

class AuthTokenStore {
  accessToken: string | null = null;
  loveLabToken: string | null = null;
  roles: string[] = [];
  scopes: string[] = [];
  refreshPromise: Promise<AuthSessionResponse> | null = null;
  refreshIsForeground = false;
}

const authStore = new AuthTokenStore();

export function setAccessToken(token: string | null): void {
  authStore.accessToken = token;
}

export function clearAccessToken(): void {
  authStore.accessToken = null;
  if (typeof window !== 'undefined') window.dispatchEvent(new Event('auth:unauthorized'));
}

export function getAccessToken(): string | null {
  return authStore.accessToken;
}

export function setLoveLabToken(token: string | null): void {
  authStore.loveLabToken = token;
}

export function clearLoveLabToken(): void {
  authStore.loveLabToken = null;
}

export function getLoveLabToken(): string | null {
  return authStore.loveLabToken;
}

export function setClaims(roles: string[], scopes: string[]): void {
  authStore.roles = roles.slice();
  authStore.scopes = scopes.slice();
}

export function clearClaims(): void {
  authStore.roles = [];
  authStore.scopes = [];
}

export function getRoles(): string[] {
  return authStore.roles.slice();
}

export function getScopes(): string[] {
  return authStore.scopes.slice();
}

export function hasScope(scope: string): boolean {
  return authStore.scopes.includes(scope);
}

export function hasRole(role: string): boolean {
  return authStore.roles.some((r) => r.toLowerCase() === role.toLowerCase());
}

export function scopesForRoles(roles: string[]): string[] {
  const roleSet = new Set(roles.map((r) => r.toLowerCase()));
  const scopes: string[] = [];
  if (roleSet.has('admin') || roleSet.has('owner')) {
    scopes.push('ai_hub:admin');
  }
  return scopes;
}

function isRelativeApiRequest(config: InternalAxiosRequestConfig): boolean {
  return Boolean(config.url?.startsWith('/'));
}

function hasAuthorizationHeader(headers: InternalAxiosRequestConfig['headers']): boolean {
  if (!headers) return false;
  if (typeof headers.has === 'function') {
    return headers.has('Authorization') || headers.has('authorization');
  }
  const record = headers as Record<string, unknown>;
  return Boolean(record.Authorization ?? record.authorization);
}

function setAuthorizationHeader(config: InternalAxiosRequestConfig, token: string): void {
  if (!config.headers) {
    config.headers = new AxiosHeaders();
  }
  if (typeof config.headers.set === 'function') {
    config.headers.set('Authorization', `Bearer ${token}`);
  } else {
    (config.headers as Record<string, string>).Authorization = `Bearer ${token}`;
  }
}

api.interceptors.request.use((config) => {
  if (authStore.accessToken && isRelativeApiRequest(config) && !hasAuthorizationHeader(config.headers)) {
    setAuthorizationHeader(config, authStore.accessToken);
  }
  return config;
});

function readLegacyToken(): string | null {
  try {
    return localStorage.getItem('ai_hub_admin_token') || localStorage.getItem('anima_cloud_token');
  } catch {
    return null;
  }
}

function clearLegacyTokens(): void {
  try {
    localStorage.removeItem('ai_hub_admin_token');
    localStorage.removeItem('ai_hub_admin_token_expires_at');
    localStorage.removeItem('anima_cloud_token');
  } catch {
    // The session cookie remains the refresh credential when storage is unavailable.
  }
}

export async function refreshAuthSession(options?: RefreshAuthSessionOptions): Promise<AuthSessionResponse> {
  if (!options?.background) {
    authStore.refreshIsForeground = true;
  }
  if (authStore.refreshPromise) return authStore.refreshPromise;

  const legacyToken = readLegacyToken();
  const headers = legacyToken ? { Authorization: `Bearer ${legacyToken}` } : undefined;
  const baseUrl = String(api.defaults.baseURL ?? '/api').replace(/\/$/, '');
  const refreshUrl = `${baseUrl}/auth/refresh`;
  const refresh = (requestHeaders?: typeof headers) =>
    axios.post<AuthSessionResponse>(refreshUrl, {}, { withCredentials: true, headers: requestHeaders });

  authStore.refreshPromise = refresh(headers)
    .catch((error: unknown) => {
      if (!legacyToken || !axios.isAxiosError(error) || error.response?.status !== 401) throw error;
      clearLegacyTokens();
      return refresh();
    })
    .then(({ data }) => {
      const token = data.access_token || data.token;
      if (!token) throw new Error('Authentication refresh response did not include an access token');
      setAccessToken(token);
      clearLegacyTokens();
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('auth:session-refreshed', {
          detail: { token, player: data.player, workspaceId: data.workspace_id },
        }));
      }
      return data;
    })
    .catch((error: unknown) => {
      if (authStore.refreshIsForeground) {
        setAccessToken(null);
        clearLegacyTokens();
        if (typeof window !== 'undefined') window.dispatchEvent(new Event('auth:unauthorized'));
      }
      throw error;
    })
    .finally(() => {
      authStore.refreshPromise = null;
      authStore.refreshIsForeground = false;
    });

  return authStore.refreshPromise;
}

function stripQueryString(url: string): string {
  return url.split('?')[0] ?? url;
}

function isAuthEndpoint(url: string): boolean {
  const path = stripQueryString(url);
  return /\/(auth|ai-hub\/auth)\/(login|register|refresh|logout|forgot-password|reset-password)$/.test(path);
}

function isLoveLabAuthOrPublicEndpoint(url: string): boolean {
  const path = stripQueryString(url);
  return /\/love-lab\/(unlock|lock|session|public\/.+)$/.test(path);
}

function isBackgroundCloudSaveEndpoint(url: string): boolean {
  const path = stripQueryString(url);
  return /(^|\/)(anima\/)?accounts\/save$/.test(path);
}

api.interceptors.response.use(
  (response) => response,
  async (error: unknown) => {
    if (!axios.isAxiosError(error) || error.response?.status !== 401 || typeof window === 'undefined') {
      return Promise.reject(error);
    }

    const originalRequest = error.config as RetriableRequestConfig | undefined;
    const requestUrl = originalRequest?.url ?? '';
    if (
      !originalRequest ||
      originalRequest._authRetried ||
      originalRequest._skipGlobalAuthLogout ||
      isAuthEndpoint(requestUrl) ||
      isLoveLabAuthOrPublicEndpoint(requestUrl)
    ) {
      return Promise.reject(error);
    }

    const isBackground = isBackgroundCloudSaveEndpoint(requestUrl) || Boolean(originalRequest._skipGlobalAuthLogout);
    originalRequest._authRetried = true;

    let token: string;
    try {
      const session = await refreshAuthSession({ background: isBackground });
      const nextToken = session.access_token || session.token;
      if (!nextToken) throw new Error('Authentication refresh response did not include an access token');
      token = nextToken;
    } catch {
      return Promise.reject(error);
    }

    setAuthorizationHeader(originalRequest, token);
    return api(originalRequest);
  },
);

function getCurrentLang(): 'vi' | 'en' {
  try {
    if (typeof localStorage !== 'undefined') {
      const saved = localStorage.getItem('daylight-lang') || localStorage.getItem('app-lang');
      if (saved === 'en') return 'en';
    }
  } catch {
    // Ignore storage access failures.
  }
  return 'vi';
}

function extractValidationMessage(detail: unknown, isVi: boolean): string | null {
  if (!Array.isArray(detail) || detail.length === 0) return null;
  const first = detail[0] as { loc?: unknown[]; msg?: unknown; type?: unknown } | undefined;
  if (!first || typeof first !== 'object') return null;

  const loc = Array.isArray(first.loc) ? first.loc.map(String) : [];
  if (loc.includes('password') && first.type === 'string_too_short') {
    return isVi ? 'Mật khẩu cần tối thiểu 6 ký tự.' : 'Password must be at least 6 characters.';
  }
  if (typeof first.msg === 'string' && first.msg.trim()) {
    return first.msg.trim();
  }
  return null;
}

export function getApiErrorMessage(error: unknown, fallback: string, lang?: 'vi' | 'en'): string {
  const isVi = (lang ?? getCurrentLang()) === 'vi';
  if (!axios.isAxiosError<ApiErrorPayload>(error)) return fallback;
  if (error.code === 'ECONNABORTED') {
    return isVi
      ? 'Yêu cầu quá thời gian chờ. Vui lòng thử lại.'
      : 'The request timed out. Please try again.';
  }
  if (!error.response) {
    return isVi
      ? 'Không thể kết nối đến máy chủ. Vui lòng kiểm tra mạng và thử lại.'
      : 'Unable to reach the API. Check your connection and try again.';
  }

  const status = error.response.status;
  const detail = error.response.data?.detail;

  if (status === 429) {
    return isVi
      ? 'Bạn đã thao tác quá nhiều lần. Vui lòng đợi vài phút rồi thử lại.'
      : 'Too many attempts. Please wait a few minutes and try again.';
  }

  if (status === 503) {
    return isVi
      ? 'Dịch vụ đang tạm thời gián đoạn hoặc chưa sẵn sàng. Vui lòng thử lại sau.'
      : 'Service is temporarily unavailable. Please try again later.';
  }

  if (typeof detail === 'string' && detail.trim()) {
    if (!isVi && detail.trim() === 'Mật khẩu không đúng.') {
      return 'Invalid username/email or password.';
    }
    return detail;
  }

  const validationMsg = extractValidationMessage(detail, isVi);
  if (validationMsg) return validationMsg;

  return fallback;
}

export function getAuthLoginErrorMessage(error: unknown, lang?: 'vi' | 'en'): string {
  const activeLang = lang ?? getCurrentLang();
  const isVi = activeLang === 'vi';

  if (error instanceof Error && error.message === 'AI Hub admin access required') {
    return isVi
      ? 'Tài khoản này không có quyền quản trị viên.'
      : 'This account does not have administrator privileges.';
  }

  if (!axios.isAxiosError<ApiErrorPayload>(error)) {
    return isVi
      ? 'Không thể đăng nhập. Vui lòng thử lại.'
      : 'Unable to sign in. Please try again.';
  }

  const status = error.response?.status;
  if (status === 401) {
    return isVi ? 'Mật khẩu không đúng.' : 'Invalid username/email or password.';
  }
  if (status === 403) {
    return isVi
      ? 'Tài khoản này không có quyền truy cập.'
      : 'This account does not have access permission.';
  }
  if (status === 422) {
    return extractValidationMessage(error.response?.data?.detail, isVi)
      ?? (isVi
        ? 'Thông tin đăng nhập không hợp lệ (mật khẩu tối thiểu 6 ký tự).'
        : 'Invalid login input (password must be at least 6 characters).');
  }
  if (status === 429) {
    return isVi
      ? 'Bạn đã thử đăng nhập quá nhiều lần. Vui lòng đợi vài phút rồi thử lại.'
      : 'Too many login attempts. Please wait a few minutes and try again.';
  }
  if (status === 500 || status === 502 || status === 503) {
    return isVi
      ? 'Dịch vụ xác thực đang tạm gián đoạn. Vui lòng thử lại sau.'
      : 'Authentication service is temporarily unavailable. Please try again later.';
  }

  return getApiErrorMessage(
    error,
    isVi ? 'Không thể đăng nhập. Vui lòng thử lại.' : 'Unable to sign in. Please try again.',
    activeLang,
  );
}

export async function getVersions(product?: string): Promise<VersionItem[]> {
  const url = product ? `/versions?product=${encodeURIComponent(product)}` : '/versions';
  const { data } = await api.get<VersionItem[]>(url);
  return data;
}

export async function fetchLatest(product?: string): Promise<VersionItem | null> {
  try {
    const url = product ? `/versions/latest?product=${encodeURIComponent(product)}` : '/versions/latest';
    const { data } = await api.get<VersionItem>(url);
    return data;
  } catch (error) {
    if (!axios.isAxiosError(error) || error.response?.status !== 404) throw error;
    const versions = await getVersions(product);
    return versions.find((version) => version.is_latest) ?? versions[0] ?? null;
  }
}

export async function compareVersion(currentVersion: string, product?: string): Promise<VersionCompareResult> {
  const { data } = await api.post<VersionCompareResult>('/versions/compare', {
    current_version: currentVersion,
    product_slug: product || 'backlog2redmine',
  });
  return data;
}

export async function getHealth(): Promise<{ status: string; service: string }> {
  const { data } = await api.get('/health');
  return data;
}
