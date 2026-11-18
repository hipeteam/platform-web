import { api } from '@/services/api';

export {
  resolveRealtimeWebSocketUrl,
  buildRealtimeWebSocketUrl,
} from '@/lib/realtime/url-resolver';

export interface ResolveHttpApiUrlOptions {
  pageOrigin?: string;
  apiBaseUrl?: string;
  isDevelopment?: boolean;
}

/**
 * Resolves a backend HTTP API path or URL against `VITE_API_URL` in production
 * and the Vite same-origin `/api` proxy in development, merging query params cleanly.
 */
export function resolveHttpApiUrl(
  pathOrUrl: string,
  queryParams?: Record<string, string | number | boolean | undefined | null>,
  options?: ResolveHttpApiUrlOptions,
): string {
  const value = pathOrUrl.trim();
  if (!value) {
    throw new Error('HTTP API URL path is empty');
  }

  const scheme = /^([a-z][a-z\d+.-]*):\/\//i.exec(value)?.[1]?.toLowerCase();
  if (scheme && scheme !== 'http' && scheme !== 'https') {
    throw new Error('HTTP API URL must use HTTP or HTTPS');
  }

  const pageOrigin =
    options?.pageOrigin ??
    (typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : 'http://localhost:3000');

  const isDevelopment =
    options?.isDevelopment !== undefined
      ? options.isDevelopment
      : typeof import.meta !== 'undefined' && import.meta.env
        ? Boolean(import.meta.env.DEV)
        : false;

  const envApiUrl =
    typeof import.meta !== 'undefined' && import.meta.env
      ? (import.meta.env.VITE_API_URL as string | undefined)
      : undefined;

  const rawBaseUrl =
    options?.apiBaseUrl !== undefined
      ? options.apiBaseUrl
      : isDevelopment
        ? '/api'
        : envApiUrl || String(api.defaults.baseURL || '/api');

  let url: URL;
  if (scheme) {
    url = new URL(value);
  } else {
    const resolvedBase = new URL(rawBaseUrl || '/api', pageOrigin);
    const cleanBasePath = resolvedBase.pathname.replace(/\/+$/, '');
    const apiRootPath = cleanBasePath.endsWith('/api')
      ? cleanBasePath
      : `${cleanBasePath}/api`;

    const parsedInput = new URL(value.startsWith('/') ? value : `/${value}`, pageOrigin);
    const inputPath = parsedInput.pathname;
    const relativePath = inputPath.startsWith('/api/')
      ? inputPath.slice(4)
      : inputPath === '/api'
        ? ''
        : inputPath;

    resolvedBase.pathname = `${apiRootPath}${relativePath}`;
    resolvedBase.search = parsedInput.search;
    resolvedBase.hash = parsedInput.hash;
    url = resolvedBase;
  }

  if (queryParams) {
    for (const [key, paramValue] of Object.entries(queryParams)) {
      if (paramValue === undefined || paramValue === null || paramValue === '') continue;
      url.searchParams.set(key, String(paramValue));
    }
  }

  return url.toString();
}
