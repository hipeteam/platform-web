import {
  buildRealtimeWebSocketUrl,
  issueRealtimeTicketAndUrl,
  type BuildRealtimeWebSocketUrlOptions,
} from '@/core/realtime';
import { api, getAccessToken } from '@/services/api';

export interface SlitherOnlineStatus {
  status: string;
  default_arena_count: number;
  total_online: number;
}

export interface SlitherTicketResponse {
  ticket: string;
  ws_url: string;
  expires_at: number;
  player_id: string;
  skin_id: string;
  [key: string]: unknown;
}

export interface SlitherSegmentPoint {
  x: number;
  y: number;
}

export interface SlitherPeerData {
  id?: string;
  name?: string;
  skinId?: string;
  x?: number;
  y?: number;
  angle?: number;
  speed?: number;
  isBoosting?: boolean;
  score?: number;
  kills?: number;
  segments?: SlitherSegmentPoint[];
  eatenFoods?: number[];
  player_count?: number;
  room_id?: string;
  serverVerified?: boolean;
  killerId?: string;
  killerName?: string;
  victimName?: string;
  receipt?: string;
}

export interface SlitherInboundEnvelope {
  type: string;
  data?: SlitherPeerData;
}

export function sanitizeSlitherRoomId(roomId?: string): string {
  return (roomId || 'lobby').trim().toLowerCase().replace(/[^a-z0-9_-]/g, '_') || 'lobby';
}

/**
 * Queries `/api/slither/online` via the shared `api` client (respecting `VITE_API_URL`)
 * to warm up the realtime service and read current arena headcount.
 */
export async function fetchSlitherOnlineStatus(): Promise<SlitherOnlineStatus | null> {
  try {
    const { data } = await api.get<SlitherOnlineStatus>('/slither/online');
    return data;
  } catch {
    return null;
  }
}

export interface RequestSlitherTicketParams {
  roomId: string;
  skinId: string;
  playerId?: string;
  isAuthenticated?: boolean;
  signal?: AbortSignal;
}

/**
 * Requests a short-lived signed WebSocket ticket from `/api/slither/ticket`
 * binding the selected `skin_id` (and `player_id` for unauthenticated guest sessions).
 */
export async function requestSlitherTicket({
  roomId,
  skinId,
  playerId,
  isAuthenticated = Boolean(getAccessToken()),
  signal,
}: RequestSlitherTicketParams): Promise<SlitherTicketResponse> {
  const cleanRoomId = sanitizeSlitherRoomId(roomId);
  const cleanSkinId = skinId.trim() || 'gold';
  const body: Record<string, string> = {
    room_id: cleanRoomId,
    skin_id: cleanSkinId,
  };

  if (!isAuthenticated && playerId?.trim()) {
    body.player_id = playerId.trim();
  }

  const { data } = await api.post<SlitherTicketResponse>('/slither/ticket', body, { signal });
  return data;
}

export interface BuildSlitherWsUrlParams {
  ticketResponse: Pick<SlitherTicketResponse, 'ticket' | 'ws_url'>;
  roomId: string;
  playerName: string;
  urlOptions?: BuildRealtimeWebSocketUrlOptions;
}

/**
 * Resolves the signed Slither WebSocket URL (`/api/slither/ws/:room_id?ticket=...`)
 * respecting `VITE_WS_HOST` and `VITE_API_URL`.
 */
export function buildSlitherWebSocketUrl({
  ticketResponse,
  roomId,
  playerName,
  urlOptions,
}: BuildSlitherWsUrlParams): string {
  const cleanRoomId = sanitizeSlitherRoomId(roomId);
  const rawPath = ticketResponse.ws_url?.trim() || `/api/slither/ws/${cleanRoomId}`;

  return buildRealtimeWebSocketUrl(
    rawPath,
    {
      ticket: ticketResponse.ticket,
      player_name: playerName.trim() || 'Chiến Xà',
    },
    urlOptions,
  );
}

export interface IssueSlitherTicketAndWsUrlParams {
  roomId: string;
  skinId: string;
  playerId?: string;
  playerName: string;
  isAuthenticated?: boolean;
  signal?: AbortSignal;
  urlOptions?: BuildRealtimeWebSocketUrlOptions;
}

/**
 * Issues a signed Slither ticket and resolves the final WebSocket connection URL.
 */
export async function issueSlitherTicketAndWsUrl({
  roomId,
  skinId,
  playerId,
  playerName,
  isAuthenticated,
  signal,
  urlOptions,
}: IssueSlitherTicketAndWsUrlParams): Promise<{
  url: string;
  ticketData: SlitherTicketResponse;
}> {
  const cleanRoomId = sanitizeSlitherRoomId(roomId);
  return issueRealtimeTicketAndUrl<SlitherTicketResponse>({
    issueTicket: (abortSignal) =>
      requestSlitherTicket({
        roomId: cleanRoomId,
        skinId,
        playerId,
        isAuthenticated,
        signal: abortSignal,
      }),
    wsPath: `/api/slither/ws/${cleanRoomId}`,
    queryParams: {
      player_name: playerName.trim() || 'Chiến Xà',
    },
    urlOptions,
    signal,
  });
}
