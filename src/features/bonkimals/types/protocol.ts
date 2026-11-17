export enum BMGameMode {
  PlushieKnockout = 'plushie_knockout',
  ColorRush = 'color_rush',
  GummyCandyRush = 'gummy_candy_rush',
  PartyCup = 'party_cup',
}

export enum BMMapId {
  SteamingDimsumTable = 'steaming_dimsum_table',
  FloatingDuckyTub = 'floating_ducky_tub',
  GummySpringBox = 'gummy_spring_box',
  TetCandyTray = 'tet_candy_tray',
  BobaMilkTeaFactory = 'boba_milk_tea_factory',
  ToyTrainStation = 'toy_train_station',
  VelvetValley = 'velvet_valley',
  SweetCanyon = 'sweet_canyon',
  MarshmallowMaze = 'marshmallow_maze',
  GummyPlains = 'gummy_plains',
  CottonPeaks = 'cotton_peaks',
  BouncyArena = 'bouncy_arena',
}

export enum BMActionType {
  Move = 'move',
  Jump = 'jump',
  Dash = 'dash',
  Slap = 'slap',
  Grab = 'grab',
  Throw = 'throw',
  Skill = 'skill',
  Taunt = 'taunt',
  Mash = 'mash',
  LedgeGrab = 'ledge_grab',
  Haunt = 'haunt',
  None = 'none',
}

export enum BMPlayerState {
  Idle = 'idle',
  Running = 'running',
  Jumping = 'jumping',
  Dashing = 'dashing',
  Slapping = 'slapping',
  Grabbing = 'grabbing',
  Throwing = 'throwing',
  Tumbling = 'tumbling',
  Ragdoll = 'ragdoll',
  Recovering = 'recovering',
  Stunned = 'stunned',
  LedgeHanging = 'ledge_hanging',
  LedgeClimbing = 'ledge_climbing',
  Eliminated = 'eliminated',
  Ghost = 'ghost',
}

export enum BMPhase {
  Lobby = 'lobby',
  Countdown = 'countdown',
  Scramble = 'scramble',
  RoundEnd = 'round_end',
  MatchEnd = 'match_end',
}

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
} as const;

export type BMInputFlags = number;

export interface ClientInput {
  player_id: string;
  sequence: number;
  tick: number;
  flags: BMInputFlags;
  move_x: number;
  move_z: number;
  look_yaw: number;
  look_pitch: number;
  timestamp_ms: number;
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
  rig_poses?: Array<[number, number, number, number]>;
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
  round_time_remaining: number;
  players: PlayerSnapshot[];
  hazards: HazardSnapshot[];
  ground_items: GroundItemSnapshot[];
  ghosts: GhostSnapshot[];
}

export enum ServerMessageType {
  Welcome = 'welcome',
  RoomState = 'room_state',
  PlayerJoined = 'player_joined',
  PlayerLeft = 'player_left',
  InputAck = 'input_ack',
  Snapshot = 'snapshot',
  PhaseChange = 'phase_change',
  RoundEnd = 'round_end',
  MatchEnd = 'match_end',
  Error = 'error',
  Ping = 'ping',
  Pong = 'pong',
  ChaosCard = 'chaos_card',
  SkillTriggered = 'skill_triggered',
  ItemSpawned = 'item_spawned',
  ItemPickedUp = 'item_picked_up',
  ItemDropped = 'item_dropped',
  GhostHaunt = 'ghost_haunt',
}

export interface ServerMessage {
  message_type: ServerMessageType;
  payload: Record<string, unknown>;
}

export enum ClientMessageType {
  JoinRoom = 'join_room',
  LeaveRoom = 'leave_room',
  Ready = 'ready',
  Input = 'input',
  Chat = 'chat',
  RequestStart = 'request_start',
  UseSkill = 'use_skill',
  Mash = 'mash',
  Haunt = 'haunt',
}

export interface ClientMessage {
  message_type: ClientMessageType;
  payload: Record<string, unknown>;
}

export interface JoinRoomPayload {
  room_code: string;
  player_name: string;
  plushie_type: string;
  is_guest: boolean;
}

export interface RoomConfig {
  mode: BMGameMode;
  map_id: BMMapId;
  max_players: number;
  max_rounds: number;
  round_duration_seconds: number;
  is_private: boolean;
  password?: string;
}

export const DEFAULT_ROOM_CONFIG: RoomConfig = {
  mode: BMGameMode.PlushieKnockout,
  map_id: BMMapId.SteamingDimsumTable,
  max_players: 8,
  max_rounds: 3,
  round_duration_seconds: 120,
  is_private: false,
};