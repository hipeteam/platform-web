export const HC_PROTOCOL = 'happy-club.v1' as const;
export const HC_GAME_ID = 'happy-club' as const;
export const HC_GAME_TYPE_COLOR_RUSH = 'color-rush' as const;
export const HC_MIN_PLAYERS = 2;
export const HC_MAX_PLAYERS = 10;
export const HC_RECONNECT_GRACE_S = 30;

/** Cozy Toybox Arena — 12×8 large tiles (was 24×14). */
export const HC_CR_GRID_ROWS = 8;
export const HC_CR_GRID_COLS = 12;
export const HC_CR_WORLD_WIDTH = 12;
export const HC_CR_WORLD_HEIGHT = 8;
export const HC_CR_ROUNDS = 6;

/** Tile size in world units (1 unit = 1 tile). */
export const HC_CR_TILE_SIZE = 1;

/** Game mode types. */
export type HCGameMode = 'color_rush' | 'plushie_knockout' | 'gummy_candy_rush';

/** Party Cup rotation: 3 rounds, 1 of each mode. */
export const HC_PARTY_CUP_MODES: HCGameMode[] = ['color_rush', 'plushie_knockout', 'gummy_candy_rush'];

/** Input action types for party mechanics. */
export type HCActionType = 'move' | 'bump' | 'slap' | 'grab' | 'skill' | 'emote' | 'mash' | 'haunt';

/** Stamina system constants. */
export const HC_STAMINA_MAX = 100;
export const HC_STAMINA_COST_BUMP = 35;
export const HC_STAMINA_COST_SLAP = 20;
export const HC_STAMINA_COST_GRAB_PER_S = 12;
export const HC_STAMINA_COST_LEDGE_PER_S = 12;
export const HC_STAMINA_REGEN_PER_S = 28; // when walking/standing
export const HC_STAMINA_EXHAUSTED_DURATION = 1.2; // seconds of "out of breath"

/** Team mode constants. */
export type HCTeamId = 'red' | 'blue' | 'green' | 'yellow' | null;
export const HC_TEAM_COLORS: Record<Exclude<HCTeamId, null>, string> = {
  red: '#FF6B6B',
  blue: '#4DABF7',
  green: '#51CF66',
  yellow: '#FFD43B',
};

/** Accessory types for plushie customization. */
// Defined in theme.ts to avoid duplicate exports
// export type HCPlushieAccessory = 'none' | 'crown' | 'sunglasses' | 'headphones' | 'sprout' | 'ribbon';

/** Plushie species IDs for customization. */
export type HCPlushieId = 'bo' | 'miu' | 'mochi' | 'bep' | 'com' | 'bong' | 'hatde' | 'bu';

/** Map layouts for each game mode (6 total: 2 per mode). */
export type HCMapId = 
  | 'gummy_spring_box'    // Color Rush: Candy conveyor belt
  | 'tet_candy_tray'      // Color Rush: Tet candy tray with lotus bumpers
  | 'steaming_dimsum_table' // Plushie Knockout: Steaming dim sum table
  | 'floating_ducky_tub'  // Plushie Knockout: Floating duck tub with tilted waves
  | 'boba_milk_tea_factory' // Gummy Candy Rush: Boba factory with syrup puddles
  | 'toy_train_station';  // Gummy Candy Rush: Toy train station

export const HC_MAPS: ReadonlyArray<{
  id: HCMapId;
  mode: HCGameMode;
  label: string;
  viLabel: string;
  desc: string;
  viDesc: string;
  thumbnail: string;
}> = [
  {
    id: 'gummy_spring_box',
    mode: 'color_rush',
    label: 'Gummy Spring Box',
    viLabel: 'Hộp Kẹo Mùa Xuân',
    desc: 'Conveyor belt of gummy candies with spring bumpers',
    viDesc: 'Băng chuyền kẹo dẻo có đệm nảy mùa xuân',
    thumbnail: '📦',
  },
  {
    id: 'tet_candy_tray',
    mode: 'color_rush',
    label: 'Tet Candy Tray',
    viLabel: 'Khay Mứt Tết',
    desc: 'Traditional tray with lotus bumpers pushing tiles',
    viDesc: 'Khay mứt truyền thống có đài sen đẩy ô',
    thumbnail: '🥮',
  },
  {
    id: 'steaming_dimsum_table',
    mode: 'plushie_knockout',
    label: 'Steaming Dim Sum Table',
    viLabel: 'Bàn Dim Sum Hấp',
    desc: 'Steam pillars & rolling buns knock players off',
    viDesc: 'Cột hơi & bánh bao lăn đẩy bạn xuống vực',
    thumbnail: '🥟',
  },
  {
    id: 'floating_ducky_tub',
    mode: 'plushie_knockout',
    label: 'Floating Ducky Tub',
    viLabel: 'Bồn Phao Vịt Vàng',
    desc: 'Tilted rubber duck tub — floor shifts with waves',
    viDesc: 'Bồn vịt vàng nghiêng — sàn dịch chuyển theo sóng',
    thumbnail: '🛁',
  },
  {
    id: 'boba_milk_tea_factory',
    mode: 'gummy_candy_rush',
    label: 'Boba Milk Tea Factory',
    viLabel: 'Nhà Máy Trà Sữa Trân Châu',
    desc: 'Syrup puddles slow you down; pearls bounce wildly',
    viDesc: 'Vũng siro làm chậm; trân châu nảy loạn',
    thumbnail: '🧋',
  },
  {
    id: 'toy_train_station',
    mode: 'gummy_candy_rush',
    label: 'Toy Train Station',
    viLabel: 'Ga Tàu Hỏa Đồ Chơi',
    desc: 'Train cuts through arena — dodge or ride the wagons',
    viDesc: 'Tàu chạy xuyên sân — tránh hoặc nhảy lên toa',
    thumbnail: '🚂',
  },
];

/** Get maps filtered by mode. */
export function getMapsForMode(mode: HCGameMode): ReadonlyArray<HCMapId> {
  return HC_MAPS.filter((m) => m.mode === mode).map((m) => m.id);
}

/** Get map metadata by id. */
export function getMapMeta(mapId: HCMapId): typeof HC_MAPS[0] | undefined {
  return HC_MAPS.find((m) => m.id === mapId);
}

/** Extended player state for happy-club.v2 (includes stamina, velocity, action state). */
export interface HCEnginePlayerV2 extends HCEnginePlayer {
  vx?: number;
  vy?: number;
  vz?: number;
  stamina?: number;
  actionState?: 'idle' | 'dash' | 'slap' | 'grab' | 'throw' | 'stunned' | 'exhausted' | 'ledge_grab';
  heldItem?: 'none' | 'giant_candy' | 'banana' | 'water_balloon' | 'toy_hammer' | 'bomb';
  dizzyUntil?: number;
  teamId?: HCTeamId;
}

export interface HCWsActionPayload {
  type: 'action';
  protocol: typeof HC_PROTOCOL;
  seq: number;
  action: HCActionType;
  /** For bump/slap: direction vector. */
  dx?: number;
  dy?: number;
  /** For emote: emote index 1-4. */
  emoteIndex?: number;
}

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
  countdown_deadline_s?: number | null;
  countdown_duration_s?: number;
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
  countdown_deadline_s?: number | null;
  countdown_duration_s?: number;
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
  mode?: HCGameMode | string;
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
