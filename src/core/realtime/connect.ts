import { api } from '@/services/api';
import { buildRealtimeWebSocketUrl } from '@/lib/realtime/url-resolver';
import type { BuildRealtimeWebSocketUrlOptions } from '@/lib/realtime/types';

export interface RealtimeTicketPayload {
  ticket?: string;
  ws_url?: string;
  wsUrl?: string;
  expires_at?: number;
  [key: string]: unknown;
}

export interface IssueRealtimeTicketOptions<
  TTicket extends RealtimeTicketPayload = RealtimeTicketPayload,
> {
  /** Backend API endpoint relative to `api.defaults.baseURL` (e.g. `/slither/ticket`). */
  ticketPath?: string;
  /** JSON body sent to `ticketPath` via `api.post`. */
  ticketBody?: Record<string, unknown>;
  /** Custom ticket issuer overriding the default `api.post(ticketPath, ticketBody)` call. */
  issueTicket?: (signal?: AbortSignal) => Promise<TTicket>;
  /** Fallback WebSocket path used when the ticket response omits `ws_url` / `wsUrl`. */
  wsPath?: string;
  /** Additional query parameters merged onto the resolved WebSocket URL. */
  queryParams?: Record<string, string | number | boolean | undefined | null>;
  /** Optional URL resolution overrides (`VITE_API_URL`, `VITE_WS_HOST`, etc.). */
  urlOptions?: BuildRealtimeWebSocketUrlOptions;
  signal?: AbortSignal;
}

export interface IssuedRealtimeUrl<
  TTicket extends RealtimeTicketPayload = RealtimeTicketPayload,
> {
  url: string;
  ticketData: TTicket;
}

export interface IssueAndConnectRealtimeWsOptions<
  TTicket extends RealtimeTicketPayload = RealtimeTicketPayload,
> extends IssueRealtimeTicketOptions<TTicket> {
  protocols?: string | string[];
  createWebSocket?: (url: string, protocols?: string | string[]) => WebSocket;
}

export interface IssuedRealtimeConnection<
  TTicket extends RealtimeTicketPayload = RealtimeTicketPayload,
> extends IssuedRealtimeUrl<TTicket> {
  socket: WebSocket;
}

/**
 * Requests a short-lived signed WebSocket ticket and merges it cleanly onto
 * the resolved cross-origin WebSocket URL (`VITE_WS_HOST` -> `VITE_API_URL` -> page origin).
 */
export async function issueRealtimeTicketAndUrl<
  TTicket extends RealtimeTicketPayload = RealtimeTicketPayload,
>(
  options: IssueRealtimeTicketOptions<TTicket>,
): Promise<IssuedRealtimeUrl<TTicket>> {
  let ticketData: TTicket;

  if (options.issueTicket) {
    ticketData = await options.issueTicket(options.signal);
  } else if (options.ticketPath) {
    const { data } = await api.post<TTicket>(
      options.ticketPath,
      options.ticketBody ?? {},
      { signal: options.signal },
    );
    ticketData = data;
  } else {
    throw new Error('Either issueTicket or ticketPath must be provided');
  }

  if (options.signal?.aborted) {
    throw new DOMException('Realtime connection aborted', 'AbortError');
  }

  const rawWsPath =
    (typeof ticketData.ws_url === 'string' && ticketData.ws_url.trim()) ||
    (typeof ticketData.wsUrl === 'string' && ticketData.wsUrl.trim()) ||
    options.wsPath?.trim() ||
    '';

  if (!rawWsPath) {
    throw new Error('Realtime ticket response did not include a WebSocket path');
  }

  const mergedParams: Record<string, string | number | boolean | undefined | null> = {
    ...(options.queryParams ?? {}),
  };
  if (typeof ticketData.ticket === 'string' && ticketData.ticket.trim()) {
    mergedParams.ticket = ticketData.ticket.trim();
  }

  const url = buildRealtimeWebSocketUrl(rawWsPath, mergedParams, options.urlOptions);
  return { url, ticketData };
}

/**
 * Issues a short-lived realtime ticket via HTTP API and opens a `WebSocket`
 * connection to the resolved endpoint.
 */
export async function issueAndConnectRealtimeWs<
  TTicket extends RealtimeTicketPayload = RealtimeTicketPayload,
>(
  options: IssueAndConnectRealtimeWsOptions<TTicket>,
): Promise<IssuedRealtimeConnection<TTicket>> {
  const { url, ticketData } = await issueRealtimeTicketAndUrl(options);

  if (options.signal?.aborted) {
    throw new DOMException('Realtime connection aborted', 'AbortError');
  }

  const socket = options.createWebSocket
    ? options.createWebSocket(url, options.protocols)
    : options.protocols !== undefined
      ? new WebSocket(url, options.protocols)
      : new WebSocket(url);

  return { socket, url, ticketData };
}
