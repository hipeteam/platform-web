import { api, getAccessToken } from '@/services/api';
import type {
  HCCreateRoomResponse,
  HCMatchStatusResponse,
  HCRoomInfo,
  HCStartMatchResponse,
  HCTicketResponse,
} from '../types';

function requireAuth(): void {
  if (!getAccessToken()) {
    throw new Error('Authentication required');
  }
}

export async function createHappyClubRoom(): Promise<HCCreateRoomResponse> {
  requireAuth();
  const { data } = await api.post<HCCreateRoomResponse>('/happy-club/rooms');
  return data;
}

export async function joinHappyClubRoom(roomCode: string): Promise<HCRoomInfo> {
  requireAuth();
  const { data } = await api.post<HCRoomInfo>('/happy-club/rooms/join', {
    room_code: roomCode.trim().toUpperCase(),
  });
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
