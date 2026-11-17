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

export interface HappyClubRoomAuthOptions {
  playerName?: string;
  plushieType?: string;
  isGuest?: boolean;
}

function requireAuth(): void {
  if (!getAccessToken()) {
    throw new Error('Authentication required');
  }
}

function roomQueryParams(opts: HappyClubRoomAuthOptions): Record<string, string | boolean> {
  const params: Record<string, string | boolean> = {};
  if (opts.playerName) params.player_name = opts.playerName;
  if (opts.plushieType) params.plushie_type = opts.plushieType;
  if (opts.isGuest !== undefined) params.is_guest = opts.isGuest;
  return params;
}

export async function createHappyClubRoom(
  opts: HappyClubRoomAuthOptions = {},
): Promise<RustRoomCreateResponse> {
  requireAuth();
  const { data } = await api.post<RustRoomCreateResponse>('/happy-club/rooms', null, {
    params: roomQueryParams(opts),
  });
  return data;
}

export async function joinHappyClubRoom(
  roomCode: string,
  opts: HappyClubRoomAuthOptions = {},
): Promise<RustRoomCreateResponse> {
  requireAuth();
  const code = encodeURIComponent(roomCode.trim().toUpperCase());
  const { data } = await api.post<RustRoomCreateResponse>(
    `/happy-club/rooms/${code}/join`,
    null,
    { params: roomQueryParams(opts) },
  );
  return data;
}

export async function getHappyClubRoom(roomCode: string): Promise<HCRoomInfo> {
  requireAuth();
  const { data } = await api.get<HCRoomInfo>(`/happy-club/rooms/${encodeURIComponent(roomCode)}`);
  return data;
}

export async function setHappyClubReady(roomCode: string, ready: boolean): Promise<HCRoomInfo> {
  requireAuth();
  const { data } = await api.post<HCRoomInfo>(`/happy-club/rooms/${encodeURIComponent(roomCode)}/ready`, {
    ready,
  });
  return data;
}

export async function startHappyClubMatch(roomCode: string, skipCountdown = false): Promise<HCStartMatchResponse> {
  requireAuth();
  const { data } = await api.post<HCStartMatchResponse>(
    `/happy-club/rooms/${encodeURIComponent(roomCode)}/start`,
    { skip_countdown: skipCountdown },
  );
  return data;
}

export async function cancelHappyClubMatch(roomCode: string): Promise<HCRoomInfo> {
  requireAuth();
  const { data } = await api.post<HCRoomInfo>(
    `/happy-club/rooms/${encodeURIComponent(roomCode)}/start/cancel`,
  );
  return data;
}

export async function rematchHappyClubMatch(roomCode: string): Promise<HCRoomInfo> {
  requireAuth();
  const { data } = await api.post<HCRoomInfo>(
    `/happy-club/rooms/${encodeURIComponent(roomCode)}/rematch`,
  );
  return data;
}

export async function getHappyClubMatchStatus(roomCode: string): Promise<HCMatchStatusResponse> {
  requireAuth();
  const { data } = await api.get<HCMatchStatusResponse>(`/happy-club/rooms/${encodeURIComponent(roomCode)}/match`);
  return data;
}

export async function leaveHappyClubRoom(roomCode: string): Promise<HCRoomInfo> {
  requireAuth();
  const { data } = await api.post<HCRoomInfo>(`/happy-club/rooms/${encodeURIComponent(roomCode)}/leave`);
  return data;
}

export async function reconnectHappyClubRoom(roomCode: string): Promise<HCMatchStatusResponse> {
  requireAuth();
  const { data } = await api.post<HCMatchStatusResponse>(`/happy-club/rooms/${encodeURIComponent(roomCode)}/reconnect`);
  return data;
}

export async function issueHappyClubTicket(roomCode: string): Promise<HCTicketResponse> {
  requireAuth();
  const { data } = await api.post<HCTicketResponse>('/happy-club/rooms/ticket', {
    room_code: roomCode.trim().toUpperCase(),
  });
  return data;
}

