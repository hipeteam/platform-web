import { api, getApiErrorMessage } from "@/services/api";
import type { Creature, StarterSpecies } from "./types";

export interface RealtimeTicketResponse {
  ticket: string;
  ws_url: string;
  guest_id: string;
  room_id: string;
  expires_at: number;
}

export async function fetchStarterCreatures(): Promise<StarterSpecies[]> {
  try {
    const { data } = await api.get<StarterSpecies[]>("/battle-pets/starters");
    return data;
  } catch (error) {
    throw new Error(getApiErrorMessage(error, "Không thể tải danh sách Linh thú khởi đầu"));
  }
}

export async function adoptStarterCreature(
  guestId: string,
  speciesId: string,
  nickname: string
): Promise<Creature> {
  try {
    const { data } = await api.post<Creature>("/battle-pets/adopt-starter", {
      guest_id: guestId,
      species_id: speciesId,
      nickname,
    });
    return data;
  } catch (error) {
    throw new Error(getApiErrorMessage(error, "Không thể nhận Linh thú khởi đầu"));
  }
}

export async function fetchMyCreatures(guestId: string): Promise<Creature[]> {
  try {
    const { data } = await api.get<Creature[]>(`/battle-pets/my-creatures?guest_id=${encodeURIComponent(guestId)}`);
    return data;
  } catch (error) {
    throw new Error(getApiErrorMessage(error, "Không thể tải danh sách Linh thú của bạn"));
  }
}

export async function fetchRealtimeTicket(
  guestId: string,
  roomId = "lobby"
): Promise<RealtimeTicketResponse> {
  try {
    const { data } = await api.post<RealtimeTicketResponse>("/battle-pets/realtime/ticket", {
      guest_id: guestId,
      room_id: roomId,
    });
    return data;
  } catch (error) {
    throw new Error(getApiErrorMessage(error, "Không thể lấy vé kết nối Realtime"));
  }
}

export async function trainCreature(guestId: string, creatureId: string): Promise<Creature> {
  try {
    const { data } = await api.post<Creature>(
      `/battle-pets/train/${encodeURIComponent(creatureId)}?guest_id=${encodeURIComponent(guestId)}`
    );
    return data;
  } catch (error) {
    throw new Error(getApiErrorMessage(error, "Luyện tập thất bại"));
  }
}
