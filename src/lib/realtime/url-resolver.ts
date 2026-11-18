import type { BuildRealtimeWebSocketUrlOptions } from './types';

function resolveWsHostOverride(pageOrigin: string, rawWsHost?: string): string | undefined {
  const value = rawWsHost?.trim();
  if (!value) return undefined;
  const pageUrl = new URL(pageOrigin);
  const wsProtocol = pageUrl.protocol === 'https:' ? 'wss:' : 'ws:';
  if (/^wss?:\/\//i.test(value)) return value;
  if (/^https?:\/\//i.test(value)) {
    const u = new URL(value);
    u.protocol = u.protocol === 'https:' ? 'wss:' : 'ws:';
    return u.origin;
  }
  return `${wsProtocol}//${value}`;
}

export function resolveRealtimeWebSocketUrl(
  rawUrl: string,
  pageOrigin: string,
  apiBaseUrl: string | undefined,
  isDevelopment: boolean,
  wsHostOverride?: string,
): string {
  const value = rawUrl.trim();
  if (!value) throw new Error('Realtime WebSocket URL is empty');

  const pageUrl = new URL(pageOrigin);
  const baseOrigin = isDevelopment
    ? pageUrl.origin
    : new URL(apiBaseUrl || pageUrl.origin, pageUrl.origin).origin;
  const scheme = /^([a-z][a-z\d+.-]*):\/\//i.exec(value)?.[1]?.toLowerCase();
  if (scheme && !['http', 'https', 'ws', 'wss'].includes(scheme)) {
    throw new Error('Realtime WebSocket URL must use HTTP(S) or WS(S)');
  }

  const wsHost = resolveWsHostOverride(pageOrigin, wsHostOverride);
  let url: URL;
  if (scheme) {
    url = new URL(value);
  } else {
    const path = value.startsWith('/') ? value : `/${value}`;
    url = wsHost ? new URL(path, wsHost) : new URL(path, baseOrigin);
  }

  if (url.protocol === 'http:') url.protocol = 'ws:';
  if (url.protocol === 'https:') url.protocol = 'wss:';
  if (url.protocol !== 'ws:' && url.protocol !== 'wss:') {
    throw new Error('Realtime WebSocket URL must use HTTP(S) or WS(S)');
  }
  if (pageUrl.protocol === 'https:' && url.protocol !== 'wss:') {
    throw new Error('HTTPS pages require a secure WebSocket connection');
  }

  return url.toString();
}

export function buildRealtimeWebSocketUrl(
  pathOrUrl: string,
  queryParams?: Record<string, string | number | boolean | undefined | null>,
  options?: BuildRealtimeWebSocketUrlOptions,
): string {
  const pageOrigin =
    options?.pageOrigin ??
    (typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : 'http://localhost:3000');

  const apiBaseUrl =
    options?.apiBaseUrl !== undefined
      ? options.apiBaseUrl
      : typeof import.meta !== 'undefined' && import.meta.env
        ? import.meta.env.VITE_API_URL
        : undefined;

  const isDevelopment =
    options?.isDevelopment !== undefined
      ? options.isDevelopment
      : typeof import.meta !== 'undefined' && import.meta.env
        ? Boolean(import.meta.env.DEV)
        : false;

  const wsHost =
    options?.wsHost !== undefined
      ? options.wsHost
      : options?.pageOrigin === undefined &&
          options?.apiBaseUrl === undefined &&
          typeof import.meta !== 'undefined' &&
          import.meta.env
        ? (import.meta.env.VITE_WS_HOST as string | undefined)
        : undefined;

  const resolved = resolveRealtimeWebSocketUrl(
    pathOrUrl,
    pageOrigin,
    apiBaseUrl,
    isDevelopment,
    wsHost,
  );
  if (!queryParams) return resolved;

  const url = new URL(resolved);
  for (const [key, value] of Object.entries(queryParams)) {
    if (value === undefined || value === null || value === '') continue;
    url.searchParams.set(key, String(value));
  }

  return url.toString();
}
