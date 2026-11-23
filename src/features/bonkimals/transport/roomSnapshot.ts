// TypeScript mirrors of the Rust `bm-protocol` wire types
// (games/bonkimals/bm-protocol/src/lib.rs).
//
// The Rust backend is the single source of truth: these interfaces keep the
// exact field names and shapes serialized by `serde` so the online realtime
// layer consumes `RoomSnapshot` directly, without a translation envelope.

export type BMGameMode =
  | 'plushie_knockout'
  | 'color_rush'
  | 'gummy_candy_rush'
  | 'party_cup';

export type BMMapId =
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
  | 'bouncy_arena'
  | 'clockwork_pendulum_tower'
  | 'laser_toy_foundry'
  | 'sky_trampoline_circus'
  | 'slippery_ice_breaker';

export type BMPhase = 'lobby' | 'countdown' | 'scramble' | 'round_end' | 'match_end';

export type BMPlayerState =
  | 'idle'
  | 'running'
  | 'jumping'
  | 'dashing'
  | 'slapping'
  | 'grabbing'
  | 'throwing'
  | 'tumbling'
  | 'ragdoll'
  | 'recovering'
  | 'stunned'
  | 'ledge_hanging'
  | 'ledge_climbing'
  | 'eliminated'
  | 'ghost'
  | 'crouching'
  | 'climbing'
  | 'carrying'
  | 'carried'
  | 'ko_front'
  | 'ko_back'
  | 'ko_side'
  | 'dizzy_stagger'
  | 'celebrate';

export interface GiantCandySnapshot {
  position: [number, number, number];
  carrier_ids: string[];
  holder_count: number;
}

export interface KnockoutZoneSnapshot {
  min_x: number;
  max_x: number;
  min_z: number;
  max_z: number;
  water_level: number;
}

export interface PartyCupStanding {
  player_id: string;
  name: string;
  plushie_type: string;
  crowns: number;
  total_score: number;
  placement: number;
}

export type CombatAttackPhase = 'none' | 'windup' | 'active' | 'recovery';

export interface GrabAnchorSnapshot {
  world_target: [number, number, number];
  target_player_id: string | null;
}

export interface PlayerSnapshot {
  id: string;
  name: string;
  plushie_type: string;
  position: [number, number, number];
  rotation: [number, number, number, number];
  linear_velocity: [number, number, number];
  angular_velocity: [number, number, number];
  state: BMPlayerState;
  stamina: number;
  max_stamina: number;
  score: number;
  round_wins: number;
  is_host: boolean;
  is_eliminated: boolean;
  rig_poses?: Array<[number, number, number, number]> | undefined;
  look_yaw?: number;
  last_processed_input_seq?: number;
  muscle_strength?: number;
  dizzy?: number;
  ko_remaining?: number;
  grab_left_active?: boolean;
  grab_right_active?: boolean;
  left_grab_anchor?: GrabAnchorSnapshot | null;
  right_grab_anchor?: GrabAnchorSnapshot | null;
  combat_phase?: CombatAttackPhase;
  held_item?: string | null;
  team_id?: number | null;
  color?: string | null;
  accessory?: string;
  is_bot?: boolean;
}

export interface PodiumEntry {
  player_id: string;
  name: string;
  plushie_type: string;
  placement: number;
  round_wins: number;
  score: number;
  is_host: boolean;
  is_eliminated: boolean;
}

export interface HazardSnapshot {
  id: string;
  hazard_type: string;
  position: [number, number, number];
  rotation: [number, number, number, number];
  scale: [number, number, number];
  active: boolean;
  params: Record<string, unknown>;
}

export interface GroundItemSnapshot {
  id: string;
  item_type: string;
  position: [number, number, number];
  rotation: [number, number, number, number];
  held_by: string | null;
  state: string;
}

export interface GhostSnapshot {
  id: string;
  player_id: string;
  position: [number, number, number];
  haunt_cooldown: number;
}

export interface RoomSnapshot {
  room_code: string;
  mode: BMGameMode;
  map_id: BMMapId;
  phase: BMPhase;
  tick: number;
  round_number: number;
  max_rounds: number;
  win_target: number;
  round_time_remaining: number;
  players: PlayerSnapshot[];
  hazards: HazardSnapshot[];
  ground_items: GroundItemSnapshot[];
  ghosts: GhostSnapshot[];
  podium: PodiumEntry[];
  winner_id: string | null;
  team_mode?: boolean;
  bot_count?: number;
  bot_difficulty?: string;
  safe_color?: string | null;
  safe_icon?: string | null;
  tile_grid?: string[][] | null;
  giant_candy?: GiantCandySnapshot | null;
  team_scores?: [number, number];
  knockout_zone?: KnockoutZoneSnapshot | null;
  active_chaos_card?: string | null;
  party_cup_standings?: PartyCupStanding[];
}

/** Bit flags matching Rust `BMInputFlags`. */
export const BMInputFlags = {
  NONE: 0,
  MOVE_LEFT: 1 << 0,
  MOVE_RIGHT: 1 << 1,
  MOVE_FORWARD: 1 << 2,
  MOVE_BACKWARD: 1 << 3,
  JUMP: 1 << 4,
  DASH: 1 << 5,
  SLAP: 1 << 6,
  GRAB: 1 << 7,
  THROW: 1 << 8,
  SKILL: 1 << 9,
  TAUNT: 1 << 10,
  MASH: 1 << 11,
  LEDGE_GRAB: 1 << 12,
  HAUNT: 1 << 13,
  GRAB_LEFT: 1 << 14,
  GRAB_RIGHT: 1 << 15,
  CHARGED_SLAP: 1 << 16,
  KICK: 1 << 17,
  HEADBUTT: 1 << 18,
  DROPKICK: 1 << 19,
  WAKE_UP: 1 << 20,
  BLOCK: 1 << 21,
  ROLL: 1 << 22,
  CROUCH: 1 << 23,
  LIGHT_ATTACK: 1 << 24,
  HEAVY_ATTACK: 1 << 25,
  PARRY: 1 << 26,
  /** Composite skill-charge flag for Ultimate (never collides with CROUCH bit 23). */
  ULTIMATE: (1 << 9) | (1 << 16),
} as const;

export interface ClientInput {
  player_id: string;
  sequence: number;
  tick: number;
  flags: number;
  move_x: number;
  move_z: number;
  look_yaw: number;
  look_pitch: number;
  timestamp_ms: number;
}

export type ServerMessageType =
  | 'welcome'
  | 'room_state'
  | 'player_joined'
  | 'player_left'
  | 'input_ack'
  | 'snapshot'
  | 'phase_change'
  | 'round_end'
  | 'match_end'
  | 'error'
  | 'ping'
  | 'pong'
  | 'chaos_card'
  | 'skill_triggered'
  | 'item_spawned'
  | 'item_picked_up'
  | 'item_used'
  | 'item_dropped'
  | 'ghost_haunt'
  | 'emote_triggered';

export type ClientMessageType =
  | 'join_room'
  | 'leave_room'
  | 'ready'
  | 'input'
  | 'chat'
  | 'request_start'
  | 'use_skill'
  | 'mash'
  | 'haunt'
  | 'rematch'
  | 'update_config'
  | 'update_customization'
  | 'select_team'
  | 'configure_bots'
  | 'emote';

export interface ServerMessage<T = unknown> {
  message_type: ServerMessageType;
  payload: T;
}

export interface ClientMessage<T = unknown> {
  message_type: ClientMessageType;
  payload: T;
}

export interface JoinRoomPayload {
  room_code: string;
  player_name: string;
  plushie_type: string;
  is_guest: boolean;
}

export interface UpdateConfigPayload {
  mode?: BMGameMode | null;
  map_id?: BMMapId | null;
  max_rounds?: number | null;
  win_target?: number | null;
  round_duration_seconds?: number | null;
  team_mode?: boolean | null;
}

export interface UpdateCustomizationPayload {
  plushie_type?: string | null;
  color?: string | null;
  accessory?: string | null;
}

export interface SelectTeamPayload {
  team_id: number | null;
}

export interface ConfigureBotsPayload {
  bot_count: number;
  bot_difficulty?: string | null;
}

export interface EmotePayload {
  emote_id?: string | null;
  emote_index?: number | null;
}

export interface EmoteTriggeredPayload {
  player_id: string;
  emote_index: number;
  emote_id: string;
}

export interface RoomConfigPayload {
  mode: BMGameMode;
  map_id: BMMapId;
  max_players: number;
  max_rounds: number;
  win_target: number;
  round_duration_seconds: number;
  is_private: boolean;
  password: string | null;
  team_mode: boolean;
  bot_count: number;
  bot_difficulty: string;
}

export interface WelcomePayload {
  player_id: string;
  room_code: string;
}

export interface RoomStatePlayer {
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
  connected?: boolean;
}

export interface RoomStatePayload {
  room_code: string;
  state: string;
  config?: RoomConfigPayload;
  players: RoomStatePlayer[];
  host_id: string | null;
}

export interface InputAckPayload {
  player_id: string;
  last_processed_input_seq: number;
  server_tick: number;
}

export interface PhaseChangePayload {
  from: BMPhase;
  to: BMPhase;
  round_number: number;
}

export interface RoundEndPayload {
  round_number: number;
  winner_id: string | null;
  podium: PodiumEntry[];
}

export interface MatchEndPayload {
  winner_id: string | null;
  podium: PodiumEntry[];
}

export interface ChaosCardPayload {
  id: string;
  name: string;
  duration: number;
}

export interface SkillTriggeredPayload {
  player_id: string;
  plushie_type: string;
  position: [number, number, number];
  look_yaw: number;
}

export type ItemEventKind = 'item_spawned' | 'item_picked_up' | 'item_used' | 'item_dropped';

export interface ItemEventPayload {
  kind: ItemEventKind;
  item_id: string;
  item_type: string;
  player_id?: string | null;
  position?: [number, number, number];
}

export interface GhostHauntPayload {
  ghost_id: string;
  player_id: string;
  target_player_id: string | null;
  position: [number, number, number];
}

export interface PlayerJoinedPayload {
  player_id: string;
  name?: string;
  plushie_type?: string;
}

export interface PlayerLeftPayload {
  player_id: string;
  reason?: string;
}