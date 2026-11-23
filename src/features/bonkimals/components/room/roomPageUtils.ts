import { ARENA_MAP_IDS } from '../LobbySettingsPanel';
import { PLUSHIES, SOCKET_ACCESSORIES, type HCSocketAccessoryId } from '../../theme';
import type { HCMapId, HCRoomInfo, HCRoomModeChoice } from '../../types';

export function readStorage(key: string, fallback: string): string {
  try {
    const val = localStorage.getItem(key);
    if (val && val.trim()) return val.trim();
  } catch { /* ignore */ }
  return fallback;
}

export function readSavedPlushie(): string {
  const saved = readStorage('bonkimals_plushie_id', '');
  return PLUSHIES.some((p) => p.id === saved) ? saved : PLUSHIES[0].id;
}

export function readSavedAccessory(): HCSocketAccessoryId {
  const saved = readStorage('bonkimals_plushie_accessory', 'none');
  if (saved === 'ribbon') return 'bowtie';
  return SOCKET_ACCESSORIES.some((a) => a.id === saved) ? (saved as HCSocketAccessoryId) : 'none';
}

export function resolveModeFromRoomCode(code: string): HCRoomModeChoice {
  if (code.includes('PARTY_CUP')) return 'party_cup';
  if (code.includes('GUMMY_CANDY_RUSH')) return 'gummy_candy_rush';
  if (code.includes('COLOR_RUSH')) return 'color_rush';
  return 'plushie_knockout';
}

export function resolveDefaultMapForMode(_mode: HCRoomModeChoice): HCMapId {
  return ARENA_MAP_IDS[0] ?? 'steaming_dimsum_table';
}

export function roomStateToStatus(state: string): string {
  switch (state) {
    case 'waiting': return 'lobby';
    case 'countdown':
    case 'in_progress':
    case 'round_end': return 'in_match';
    case 'finished': return 'results';
    default: return state;
  }
}

interface RustRoomPlayer {
  id: string;
  name: string;
  plushie_type: string;
  is_host: boolean;
  is_ready: boolean;
  is_guest: boolean;
  team_id?: number | null;
  color?: string | null;
  accessory?: string;
  is_bot?: boolean;
}

interface RustRoomInfo {
  room_code?: string;
  room_id?: string;
  state?: string;
  config?: {
    mode?: HCRoomModeChoice;
    map_id?: HCMapId;
    max_players?: number;
    team_mode?: boolean;
    bot_count?: number;
    bot_difficulty?: string;
  };
  players?: RustRoomPlayer[];
  host_id?: string | null;
}

export function normalizeRustRoom(raw: unknown, fallbackCode: string, userId?: string, userName?: string): HCRoomInfo {
  const r = (raw ?? {}) as RustRoomInfo;
  const players = Array.isArray(r.players) ? r.players : [];
  if (!players.some((p) => p && typeof p.id === 'string')) return raw as HCRoomInfo;
  const isMember = players.some((p) => (userId && p.id === userId) || (userName && p.name === userName));
  return {
    room_code: r.room_code ?? fallbackCode,
    room_id: r.room_id ?? '',
    host_player_id: r.host_id ?? '',
    status: roomStateToStatus(String(r.state ?? '')),
    player_count: players.length,
    max_players: r.config?.max_players ?? 10,
    config: r.config,
    team_mode: r.config?.team_mode,
    bot_count: r.config?.bot_count,
    bot_difficulty: r.config?.bot_difficulty,
    players: players.map((p) => ({
      player_id: p.id,
      display_name: p.name,
      plushie_type: p.plushie_type,
      is_host: p.is_host,
      ready: p.is_ready,
      connected: true,
      team_id: p.team_id ?? null,
      color: p.color ?? null,
      accessory: p.accessory ?? 'none',
      is_bot: Boolean(p.is_bot),
    })),
    you_are_member: isMember,
  };
}

export function isLocalOrBotRoomCode(code: string): boolean {
  return /^(BOT|LOCAL)[-_]/i.test(code.trim());
}

export function computeInActiveMatch(roomStatus: string | undefined, hudPhase: string): boolean {
  return roomStatus === 'in_match' || roomStatus === 'results' || (Boolean(hudPhase) && hudPhase !== 'WAITING');
}
