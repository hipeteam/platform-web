export function resolveRealtimeWebSocketUrl(
  rawUrl: string,
  pageOrigin: string,
  apiBaseUrl: string | undefined,
  isDevelopment: boolean,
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

  const url = scheme
    ? new URL(value)
    : new URL(value.startsWith('/') ? value : `/${value}`, baseOrigin);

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
