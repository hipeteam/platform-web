/**
 * Faction Survival Warfare — Realtime Ticket API client.
 * Calls FastAPI POST /api/realtime/games/faction-survival/ticket
 */

import { api } from '@/services/api';
import type { PreferredRole } from '../types/protocol';

export const ANIMA_CLOUD_TOKEN_KEY = 'anima_cloud_token';

export interface FactionSurvivalTicketRequest {
  room_id: string;
  preferred_role?: PreferredRole;
}

export interface FactionSurvivalTicketResponse {
  ticket: string;
  ws_url: string;
  player_id: string;
  room_id: string;
  expires_at: number;
}

/**
 * Fetch a signed realtime connection ticket for Faction Survival Warfare.
 * Requires an active Anima account session.
 */
export async function fetchFactionSurvivalTicket(
  roomId: string,
  preferredRole?: PreferredRole
): Promise<FactionSurvivalTicketResponse> {
  const token = localStorage.getItem(ANIMA_CLOUD_TOKEN_KEY);
  if (!token) {
    throw new Error('Authentication required: please log in to Anima account');
  }

  const payload: FactionSurvivalTicketRequest = {
    room_id: roomId,
  };
  if (preferredRole) {
    payload.preferred_role = preferredRole;
  }

  const response = await api.post<FactionSurvivalTicketResponse>(
    '/realtime/games/faction-survival/ticket',
    payload,
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );

  return response.data;
}
