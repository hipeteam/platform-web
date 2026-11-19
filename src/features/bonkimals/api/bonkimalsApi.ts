import { api, getAccessToken } from '@/services/api';
import type {
  HCMatchStatusResponse,
  HCRoomInfo,
  HCStartMatchResponse,
  HCTicketResponse,
} from '../types';

/** Shape returned by the Rust `create_room` / `join_room` handlers. */
export interface RustRoomCreateResponse {
  room_code: string;
  player_id: string;
  token: string;
}

export interface BonkimalsRoomAuthOptions {
  playerName?: string;
  plushieType?: string;
  isGuest?: boolean;
}

function requireAuth(): void {
  if (!getAccessToken()) {
    throw new Error('Authentication required');
  }
}

function roomQueryParams(opts: BonkimalsRoomAuthOptions): Record<string, string | boolean> {
  const params: Record<string, string | boolean> = {};
  if (opts.playerName) params.player_name = opts.playerName;
  if (opts.plushieType) params.plushie_type = opts.plushieType;
  if (opts.isGuest !== undefined) params.is_guest = opts.isGuest;
  return params;
}

export async function createBonkimalsRoom(
  opts: BonkimalsRoomAuthOptions = {},
): Promise<RustRoomCreateResponse> {
  requireAuth();
  const { data } = await api.post<RustRoomCreateResponse>('/bonkimals/rooms', null, {
    params: roomQueryParams(opts),
  });
  return data;
}

export async function joinBonkimalsRoom(
  roomCode: string,
  opts: BonkimalsRoomAuthOptions = {},
): Promise<RustRoomCreateResponse> {
  requireAuth();
  const code = encodeURIComponent(roomCode.trim().toUpperCase());
  const { data } = await api.post<RustRoomCreateResponse>(
    `/bonkimals/rooms/${code}/join`,
    null,
    { params: roomQueryParams(opts) },
  );
  return data;
}

export async function getBonkimalsRoom(roomCode: string): Promise<HCRoomInfo> {
  requireAuth();
  const { data } = await api.get<HCRoomInfo>(`/bonkimals/rooms/${encodeURIComponent(roomCode)}`);
  return data;
}

export async function setBonkimalsReady(roomCode: string, ready: boolean): Promise<HCRoomInfo> {
  requireAuth();
  const { data } = await api.post<HCRoomInfo>(`/bonkimals/rooms/${encodeURIComponent(roomCode)}/ready`, {
    ready,
  });
  return data;
}

export async function startBonkimalsMatch(roomCode: string, skipCountdown = false): Promise<HCStartMatchResponse> {
  requireAuth();
  const { data } = await api.post<HCStartMatchResponse>(
    `/bonkimals/rooms/${encodeURIComponent(roomCode)}/start`,
    { skip_countdown: skipCountdown },
  );
  return data;
}

export async function cancelBonkimalsMatch(roomCode: string): Promise<HCRoomInfo> {
  requireAuth();
  const { data } = await api.post<HCRoomInfo>(
    `/bonkimals/rooms/${encodeURIComponent(roomCode)}/start/cancel`,
  );
  return data;
}

export async function rematchBonkimalsMatch(roomCode: string): Promise<HCRoomInfo> {
  requireAuth();
  const { data } = await api.post<HCRoomInfo>(
    `/bonkimals/rooms/${encodeURIComponent(roomCode)}/rematch`,
  );
  return data;
}

export async function getBonkimalsMatchStatus(roomCode: string): Promise<HCMatchStatusResponse> {
  requireAuth();
  const { data } = await api.get<HCMatchStatusResponse>(`/bonkimals/rooms/${encodeURIComponent(roomCode)}/match`);
  return data;
}

export async function leaveBonkimalsRoom(roomCode: string): Promise<HCRoomInfo> {
  requireAuth();
  const { data } = await api.post<HCRoomInfo>(`/bonkimals/rooms/${encodeURIComponent(roomCode)}/leave`);
  return data;
}

export async function reconnectBonkimalsRoom(roomCode: string): Promise<HCMatchStatusResponse> {
  requireAuth();
  const { data } = await api.post<HCMatchStatusResponse>(`/bonkimals/rooms/${encodeURIComponent(roomCode)}/reconnect`);
  return data;
}

export interface BonkimalsLeaderboardEntry {
  subject_id: string;
  display_name: string;
  wins: number;
  matches_played: number;
  total_score: number;
  best_score: number;
  rank: number;
}

export async function issueBonkimalsTicket(roomCode: string): Promise<HCTicketResponse> {
  requireAuth();
  const { data } = await api.post<HCTicketResponse>('/bonkimals/rooms/ticket', {
    room_code: roomCode.trim().toUpperCase(),
  });
  return data;
}

export interface BonkimalsPublicRoomSummary {
  room_code: string;
  state: string;
  player_count: number;
  max_players: number;
  mode?: string;
  map_id?: string;
}

export async function listBonkimalsRooms(): Promise<BonkimalsPublicRoomSummary[]> {
  try {
    const { data } = await api.get<unknown>('/bonkimals/rooms', { timeout: 3500 });
    if (Array.isArray(data)) return data as BonkimalsPublicRoomSummary[];
    if (data && typeof data === 'object' && Array.isArray((data as { rooms?: unknown }).rooms)) {
      return (data as { rooms: BonkimalsPublicRoomSummary[] }).rooms;
    }
    return [];
  } catch {
    return [];
  }
}

export async function fetchBonkimalsLeaderboard(
  limit = 10,
): Promise<BonkimalsLeaderboardEntry[]> {
  const { data } = await api.get<BonkimalsLeaderboardEntry[]>('/bonkimals/leaderboard', {
    params: { limit },
  });
  return Array.isArray(data) ? data : [];
}
