export const HC_PROTOCOL = 'happy-club.v1' as const;
export const HC_GAME_ID = 'happy-club' as const;
export const HC_GAME_TYPE_COLOR_RUSH = 'color-rush' as const;
export const HC_MIN_PLAYERS = 2;
export const HC_MAX_PLAYERS = 10;
export const HC_RECONNECT_GRACE_S = 30;

export const HC_CR_GRID_ROWS = 14;
export const HC_CR_GRID_COLS = 24;
export const HC_CR_WORLD_WIDTH = 24;
export const HC_CR_WORLD_HEIGHT = 14;
export const HC_CR_ROUNDS = 6;

export type HCMatchState =
  | 'WAITING'
  | 'COUNTDOWN'
  | 'ANNOUNCE'
  | 'SCRAMBLE'
  | 'RESOLVE'
  | 'INTER_ROUND'
  | 'FINISHED'
  | 'CANCELLED'
  | 'INTERRUPTED'
  | 'UNKNOWN';

export type HCRoomStatus = 'lobby' | 'in_match' | 'results' | 'closed' | string;

export interface HCRoomPlayer {
  player_id: string;
  display_name: string;
  is_host: boolean;
  ready: boolean;
  connected: boolean;
}

export interface HCRoomInfo {
  room_code: string;
  room_id: string;
  host_player_id: string;
  status: HCRoomStatus;
  player_count: number;
  max_players: number;
  players: HCRoomPlayer[];
  you_are_member?: boolean;
}

export interface HCCreateRoomResponse {
  room_code: string;
  room_id: string;
  host_player_id: string;
  status: HCRoomStatus;
  player_count: number;
  max_players: number;
}

export interface HCStartMatchResponse {
  room_code: string;
  room_id: string;
  match_id: string;
  status: HCRoomStatus;
  state: string;
  round_number: number;
  player_count: number;
}

export interface HCMatchResultPlacement {
  player_id: string;
  rank?: number;
  placement?: number;
  score?: number;
  [key: string]: unknown;
}

export interface HCMatchResult {
  placements?: HCMatchResultPlacement[] | Record<string, unknown>;
  summary?: Record<string, unknown>;
  [key: string]: unknown;
}

export interface HCMatchStatusResponse {
  room_code: string;
  room_id: string;
  status: HCRoomStatus;
  match_id?: string | null;
  match_status?: string | null;
  state?: string | null;
  round_number?: number | null;
  interrupted: boolean;
  interrupted_reason?: string | null;
  result?: HCMatchResult | null;
  you_are_member?: boolean;
}

export interface HCTicketRequest {
  room_code: string;
}

export interface HCTicketResponse {
  ticket: string;
  ws_url: string;
  player_id: string;
  room_id: string;
  room_code: string;
  expires_at: number;
  protocol_version: string | number;
}

export interface HCEnginePlayer {
  player_id: string;
  display_name: string;
  is_guest?: boolean;
  is_host?: boolean;
  x: number;
  y: number;
  score: number;
  safe_rounds: number;
  connected: boolean;
  grace_expired?: boolean;
}

export interface HCEngineRound {
  round_number: number;
  safe_color: string | null;
  tile_grid?: string[][];
  resolved: boolean;
}

export interface HCEngineSnapshot {
  match_id: string;
  room_code: string;
  host_subject_id: string;
  state: HCMatchState | string;
  round_number: number;
  now_s?: number;
  state_ends_at?: number | null;
  current_round: HCEngineRound | null;
  players: HCEnginePlayer[];
  result: unknown;
  cancel_reason?: string | null;
}

export interface HCSnapshotMessage {
  type?: string;
  protocol?: string;
  v?: string | number;
  room_code?: string;
  room_id?: string;
  player_id?: string;
  room?: {
    room_code: string;
    room_id: string;
    host_player_id: string;
    status: HCRoomStatus;
    match_id?: string | null;
    players?: HCRoomPlayer[];
  };
  match?: HCMatchStatusResponse | Record<string, unknown> | null;
  engine?: HCEngineSnapshot | null;
  runtime_available?: boolean;
  interrupted?: boolean;
  interrupted_reason?: string | null;
  code?: string;
  message?: string;
  reason?: string;
  event?: Record<string, unknown>;
  [key: string]: unknown;
}

export interface HCWsMovePayload {
  type: 'move';
  protocol: typeof HC_PROTOCOL;
  seq: number;
  dx: number;
  dy: number;
}

export interface HCWsJoinPayload {
  type: 'join';
  protocol: typeof HC_PROTOCOL;
  ticket: string;
  roomCode: string;
}
