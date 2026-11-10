import axios, { type InternalAxiosRequestConfig } from 'axios';
import type { VersionCompareResult, VersionItem } from '../types/version';

interface ApiErrorPayload {
  detail?: unknown;
}

export interface AuthSessionResponse {
  access_token?: string;
  token?: string;
  token_type?: 'bearer';
  expires_in?: number;
  player?: {
    id: string;
    username: string;
    email: string;
    display_name: string;
    role?: 'developer' | 'member' | 'admin';
    starter_claimed?: boolean;
  };
}

interface RetriableRequestConfig extends InternalAxiosRequestConfig {
  _authRetried?: boolean;
}

const api = axios.create({
  baseURL: import.meta.env.DEV ? '/api' : import.meta.env.VITE_API_URL || '/api',
  timeout: 10_000,
  headers: {
    Accept: 'application/json',
  },
  withCredentials: true,
});

export { api };

let accessToken: string | null = null;
let refreshPromise: Promise<AuthSessionResponse> | null = null;

export function setAccessToken(token: string | null): void {
  accessToken = token;
}

export function clearAccessToken(): void {
  accessToken = null;
  if (typeof window !== 'undefined') window.dispatchEvent(new Event('auth:unauthorized'));
}

export function getAccessToken(): string | null {
  return accessToken;
}

function isRelativeApiRequest(config: InternalAxiosRequestConfig): boolean {
  return Boolean(config.url?.startsWith('/'));
}

api.interceptors.request.use((config) => {
  if (accessToken && isRelativeApiRequest(config) && !config.headers.Authorization) {
    config.headers.Authorization = `Bearer ${accessToken}`;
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

export async function refreshAuthSession(): Promise<AuthSessionResponse> {
  if (refreshPromise) return refreshPromise;

  const legacyToken = readLegacyToken();
  const headers = legacyToken ? { Authorization: `Bearer ${legacyToken}` } : undefined;
  const baseUrl = String(api.defaults.baseURL ?? '/api').replace(/\/$/, '');
  const refreshUrl = `${baseUrl}/auth/refresh`;
  const refresh = (requestHeaders?: typeof headers) =>
    axios.post<AuthSessionResponse>(refreshUrl, {}, { withCredentials: true, headers: requestHeaders });

  refreshPromise = refresh(headers)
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
        window.dispatchEvent(new CustomEvent('auth:session-refreshed', { detail: { token, player: data.player } }));
      }
      return data;
    })
    .finally(() => {
      refreshPromise = null;
    });

  try {
    return await refreshPromise;
  } catch (error) {
    setAccessToken(null);
    clearLegacyTokens();
    if (typeof window !== 'undefined') window.dispatchEvent(new Event('auth:unauthorized'));
    throw error;
  }
}

function isAuthEndpoint(url: string): boolean {
  return /\/(auth|ai-hub\/auth)\/(login|register|refresh|logout)$/.test(url)
    || url.endsWith('/love-lab/unlock');
}

api.interceptors.response.use(
  (response) => response,
  async (error: unknown) => {
    if (!axios.isAxiosError(error) || error.response?.status !== 401 || typeof window === 'undefined') {
      return Promise.reject(error);
    }

    const originalRequest = error.config as RetriableRequestConfig | undefined;
    if (!originalRequest || originalRequest._authRetried || isAuthEndpoint(originalRequest.url ?? '')) {
      return Promise.reject(error);
    }

    originalRequest._authRetried = true;
    try {
      const session = await refreshAuthSession();
      const token = session.access_token || session.token;
      if (!token) throw new Error('Authentication refresh response did not include an access token');
      originalRequest.headers.Authorization = `Bearer ${token}`;
      return await api(originalRequest);
    } catch {
      return Promise.reject(error);
    }
  },
);

export function getApiErrorMessage(error: unknown, fallback: string): string {
  if (!axios.isAxiosError<ApiErrorPayload>(error)) return fallback;
  if (error.code === 'ECONNABORTED') return 'The request timed out. Please try again.';
  if (!error.response) return 'Unable to reach the API. Check your connection and try again.';
  const detail = error.response.data?.detail;
  return typeof detail === 'string' && detail.trim() ? detail : fallback;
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
