export const HC_PROTOCOL = 'bonkimals.v1' as const;
export const HC_GAME_ID = 'bonkimals' as const;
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

/** Room-level mode selection (includes Party Cup rotation). */
export type HCRoomModeChoice = HCGameMode | 'party_cup';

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
export type HCPlushieId =
  | 'bo'
  | 'miu'
  | 'mochi'
  | 'bep'
  | 'com'
  | 'bong'
  | 'hatde'
  | 'bu'
  | 'bang'
  | 'suong'
  | 'gai'
  | 'bot'
  | 'li'
  | 'mai';

/** Map layouts matching Rust `BMMapId` (12 total: 4 per mode). */
export type HCMapId =
  | 'steaming_dimsum_table'
  | 'floating_ducky_tub'
  | 'gummy_spring_box'
  | 'tet_candy_tray'
  | 'boba_milk_tea_factory'
  | 'toy_train_station'
  | 'velvet_valley'
  | 'sweet_canyon'
  | 'marshmallow_maze'
  | 'gummy_plains'
  | 'cotton_peaks'
  | 'bouncy_arena';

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
    id: 'gummy_plains',
    mode: 'color_rush',
    label: 'Gummy Plains',
    viLabel: 'Đồng Cỏ Kẹo Dẻo',
    desc: 'Classic gummy tile meadow with cotton cushions',
    viDesc: 'Thảo nguyên ô màu kẹo dẻo êm ái',
    thumbnail: '🍬',
  },
  {
    id: 'cotton_peaks',
    mode: 'color_rush',
    label: 'Cotton Peaks',
    viLabel: 'Đỉnh Bông Gòn',
    desc: 'Rolling cotton clouds with wind fans & high bounce',
    viDesc: 'Đỉnh mây bông có quạt gió & độ nảy cao',
    thumbnail: '☁️',
  },
  {
    id: 'steaming_dimsum_table',
    mode: 'plushie_knockout',
    label: 'Steaming Dim Sum Table',
    viLabel: 'Bàn Dim Sum Hấp',
    desc: 'Steam pillars & moving lids knock players off',
    viDesc: 'Cột hơi & nắp xửng đẩy bạn xuống vực',
    thumbnail: '🥟',
  },
  {
    id: 'floating_ducky_tub',
    mode: 'plushie_knockout',
    label: 'Floating Ducky Tub',
    viLabel: 'Bồn Phao Vịt Vàng',
    desc: 'Tilted rubber duck tub — floor shifts with rising waves',
    viDesc: 'Bồn vịt vàng nghiêng — sàn rung theo sóng dâng',
    thumbnail: '🛁',
  },
  {
    id: 'velvet_valley',
    mode: 'plushie_knockout',
    label: 'Velvet Valley',
    viLabel: 'Thung Lũng Nhung',
    desc: 'Smooth velvet slopes with fast conveyor currents',
    viDesc: 'Dốc nhung mượt mà cùng băng chuyền tốc độ',
    thumbnail: '🪻',
  },
  {
    id: 'bouncy_arena',
    mode: 'plushie_knockout',
    label: 'Bouncy Arena',
    viLabel: 'Đấu Trường Nhún Nảy',
    desc: 'Spring-loaded launch pads — bounce rivals out!',
    viDesc: 'Sàn nhún lò xo — bật cao hất văng đối thủ!',
    thumbnail: '🤸',
  },
  {
    id: 'boba_milk_tea_factory',
    mode: 'gummy_candy_rush',
    label: 'Boba Milk Tea Factory',
    viLabel: 'Nhà Máy Trà Sữa Trân Châu',
    desc: 'Syrup conveyors & boba pearls around candy baskets',
    viDesc: 'Băng chuyền trân châu & siro quanh rổ kẹo',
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
  {
    id: 'sweet_canyon',
    mode: 'gummy_candy_rush',
    label: 'Sweet Canyon',
    viLabel: 'Hẻm Núi Kẹo Ngọt',
    desc: 'Candy canyon with sticky syrup crossings',
    viDesc: 'Hẻm núi kẹo với đường chạy siro thử thách',
    thumbnail: '🍭',
  },
  {
    id: 'marshmallow_maze',
    mode: 'gummy_candy_rush',
    label: 'Marshmallow Maze',
    viLabel: 'Mê Cung Kẹo Bông',
    desc: 'Soft marshmallow blocks & trapdoors guard candy paths',
    viDesc: 'Mê cung kẹo bông cùng cửa bẫy đóng mở',
    thumbnail: '🍡',
  },
];

/** All 12+ combat & utility weapons matching `bm-sim/src/weapons.rs`. */
export type HCWeaponId =
  | 'toy_hammer'
  | 'lollipop_bat'
  | 'plastic_shovel'
  | 'frying_pan'
  | 'racket'
  | 'sticky_plunger'
  | 'freeze_gun'
  | 'taser_gun'
  | 'plunger_crossbow'
  | 'water_blaster'
  | 'bomb'
  | 'banana'
  | 'water_balloon'
  | 'giant_candy'
  | 'small_candy'
  | 'plunger_bolt';

export interface HCWeaponMeta {
  id: HCWeaponId;
  category: 'melee' | 'gadget' | 'throwable' | 'trap' | 'candy';
  label: string;
  viLabel: string;
  icon: string;
  defaultUses: number;
  sfx: string;
}

export const HC_WEAPONS: ReadonlyArray<HCWeaponMeta> = [
  { id: 'toy_hammer', category: 'melee', label: 'Toy Hammer', viLabel: 'Búa Đồ Chơi', icon: '🔨', defaultUses: 6, sfx: 'toy_hammer' },
  { id: 'lollipop_bat', category: 'melee', label: 'Lollipop Bat', viLabel: 'Gậy Kẹo Mút', icon: '🍭', defaultUses: 6, sfx: 'heavy_slap' },
  { id: 'plastic_shovel', category: 'melee', label: 'Plastic Shovel', viLabel: 'Xẻng Nhựa', icon: '🪣', defaultUses: 6, sfx: 'plush_thud' },
  { id: 'frying_pan', category: 'melee', label: 'Frying Pan', viLabel: 'Chảo Chống Dính', icon: '🍳', defaultUses: 5, sfx: 'frying_pan_clang' },
  { id: 'racket', category: 'melee', label: 'Tennis Racket', viLabel: 'Vợt Đẩy Đòn', icon: '🎾', defaultUses: 6, sfx: 'heavy_slap' },
  { id: 'sticky_plunger', category: 'melee', label: 'Sticky Plunger', viLabel: 'Thông Cống Kéo', icon: '🪠', defaultUses: 5, sfx: 'grab_latch' },
  { id: 'freeze_gun', category: 'gadget', label: 'Freeze Ray', viLabel: 'Súng Đóng Băng', icon: '❄️', defaultUses: 3, sfx: 'freeze_ray' },
  { id: 'taser_gun', category: 'gadget', label: 'Taser Gun', viLabel: 'Súng Điện Tê', icon: '⚡', defaultUses: 3, sfx: 'taser_zap' },
  { id: 'plunger_crossbow', category: 'gadget', label: 'Plunger Crossbow', viLabel: 'Nỏ Hút Kéo', icon: '🏹', defaultUses: 3, sfx: 'grab_latch' },
  { id: 'water_blaster', category: 'gadget', label: 'Water Blaster', viLabel: 'Súng Phun Nước', icon: '🔫', defaultUses: 12, sfx: 'water_splash' },
  { id: 'bomb', category: 'throwable', label: 'Bomb', viLabel: 'Bom Hẹn Giờ', icon: '💣', defaultUses: 1, sfx: 'bomb_boom' },
  { id: 'banana', category: 'trap', label: 'Banana Peel', viLabel: 'Vỏ Chuối Trơn', icon: '🍌', defaultUses: 1, sfx: 'plush_thud' },
  { id: 'water_balloon', category: 'throwable', label: 'Water Balloon', viLabel: 'Bóng Nước', icon: '💧', defaultUses: 1, sfx: 'water_splash' },
  { id: 'giant_candy', category: 'candy', label: 'Giant Candy', viLabel: 'Kẹo Khổng Lồ', icon: '🍬', defaultUses: 1, sfx: 'bubble_pop' },
  { id: 'small_candy', category: 'candy', label: 'Mini Candy', viLabel: 'Kẹo Nhỏ', icon: '🍬', defaultUses: 1, sfx: 'bubble_pop' },
];

export function getWeaponMeta(weaponId: string | null | undefined): HCWeaponMeta | undefined {
  if (!weaponId || weaponId === 'none') return undefined;
  return HC_WEAPONS.find((w) => w.id === weaponId);
}

/** Get maps filtered by mode. */
export function getMapsForMode(mode: HCGameMode): ReadonlyArray<HCMapId> {
  return HC_MAPS.filter((m) => m.mode === mode).map((m) => m.id);
}

/** Get map metadata by id. */
export function getMapMeta(mapId: HCMapId): typeof HC_MAPS[0] | undefined {
  return HC_MAPS.find((m) => m.id === mapId);
}

export type HCGroundItemKind =
  | 'toy_hammer'
  | 'lollipop_bat'
  | 'plastic_shovel'
  | 'frying_pan'
  | 'racket'
  | 'sticky_plunger'
  | 'freeze_gun'
  | 'taser_gun'
  | 'plunger_crossbow'
  | 'water_blaster'
  | 'bomb'
  | 'banana'
  | 'water_balloon';

export type HCHeldItemKind = 'none' | 'giant_candy' | HCGroundItemKind;

/** Extended player state for bonkimals.v2 (includes stamina, velocity, action state). */
export interface HCEnginePlayerV2 extends HCEnginePlayer {
  vx?: number;
  vy?: number;
  vz?: number;
  stamina?: number;
  actionState?: 'idle' | 'dash' | 'slap' | 'grab' | 'throw' | 'stunned' | 'exhausted' | 'ledge_grab';
  heldItem?: HCHeldItemKind;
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
  plushie_type?: string;
  team_id?: number | null;
  color?: string | null;
  accessory?: string;
  is_bot?: boolean;
}

export interface HCRoomConfigSummary {
  mode?: HCRoomModeChoice;
  map_id?: HCMapId;
  max_players?: number;
  max_rounds?: number;
  win_target?: number;
  round_duration_seconds?: number;
  team_mode?: boolean;
  bot_count?: number;
  bot_difficulty?: string;
}

export interface HCRoomInfo {
  room_code: string;
  room_id: string;
  host_player_id: string;
  status: HCRoomStatus;
  player_count: number;
  max_players: number;
  players: HCRoomPlayer[];
  config?: HCRoomConfigSummary;
  team_mode?: boolean;
  bot_count?: number;
  bot_difficulty?: string;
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
