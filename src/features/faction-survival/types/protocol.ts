/**
 * Faction Survival Warfare — Client Protocol Types.
 * Mirrors apps/realtime/src/protocol/faction-survival-schemas.ts.
 */

export const FS_PROTOCOL_VERSION = 'v1';

export type Faction = 'BLUE' | 'RED' | 'ZOMBIE';
export type HumanClass = 'WARRIOR' | 'RANGER' | 'TANK';
export type PreferredRole = 'BLUE' | 'RED' | 'VOLUNTEER_ZOMBIE' | 'AUTO';
export type CharacterClass = HumanClass | 'ZOMBIE_DEFAULT';
export type ControlMode = 'mouse-aim' | 'keyboard-aim';
export type FlagState = 'AT_BASE' | 'CARRIED' | 'DROPPED';
export type StructureType = 'GATE' | 'WALL' | 'DEFENSIVE_TURRET';
export type MatchMode = 'CTF' | 'CONTROL';
export type MapVariantId = 'PLAINS_VALLEY' | 'ROCKY_HIGHLANDS' | 'FOREST_EDGE' | 'GRAVEYARD_FOG';
export type ActionType =
  | 'USE_SKILL'
  | 'LIGHT_ATTACK'
  | 'HEAVY_STRIKE'
  | 'WHIRLWIND'
  | 'CHARGE'
  | 'RANGED_SHOT'
  | 'MULTI_SHOT'
  | 'SHIELD_BLOCK'
  | 'ZOMBIE_CLAW'
  | 'ZOMBIE_POUNCE'
  | 'SCENT_PULSE'
  | 'CONSUME_BIOMASS'
  | 'REPAIR_STRUCTURE'
  | 'PLACE_TRAP'
  | 'USE_POTION'
  | 'USE_ANTIDOTE'
  | 'INTERACT_FLAG';
export type ActiveSkillId =
  | 'HEAVY_STRIKE'
  | 'WHIRLWIND'
  | 'CHARGE'
  | 'MULTI_SHOT'
  | 'EXPLOSIVE_ARROW'
  | 'SNARE_TRAP'
  | 'SHIELD_WALL'
  | 'TAUNT'
  | 'FORTIFY';

export interface FsPlayerSnapshot {
  playerId: string;
  faction: Faction;
  characterClass: CharacterClass;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 'left' | 'right';
  aimAngle?: number;
  hp: number;
  maxHp: number;
  shieldHp?: number;
  infectionMeter: number;
  isDowned: boolean;
  downedTimeRemainingSec?: number;
  carriedFlag: 'BLUE' | 'RED' | null;
  isAlive: boolean;
  inGraveyardHabitat: boolean;
}

export interface FsStructureSnapshot {
  structureId: string;
  structureType: StructureType;
  ownerFaction: 'BLUE' | 'RED';
  currentHp: number;
  maxHp: number;
  isBreached: boolean;
}

export interface FsFlagSnapshot {
  faction: 'BLUE' | 'RED';
  state: FlagState;
  carrierPlayerId: string | null;
  x: number;
  y: number;
  baseX: number;
  baseY: number;
}

export interface FsStateSnapshot {
  protocol: typeof FS_PROTOCOL_VERSION;
  type: 'FS_STATE_SNAPSHOT';
  roomId: string;
  serverTick: number;
  sequenceNumber: number;
  timestamp: string;
  matchTimeRemainingSec: number;
  isOvertime: boolean;
  status: 'WAITING' | 'STARTING' | 'ACTIVE' | 'COMPLETED' | 'CANCELLED';
  matchMode: MatchMode;
  mapVariantId: MapVariantId;
  scores: { blue: number; red: number; zombieConversions: number };
  players: FsPlayerSnapshot[];
  structures: FsStructureSnapshot[];
  flags: { blue: FsFlagSnapshot; red: FsFlagSnapshot };
}

export interface FsMatchEvent {
  protocol: typeof FS_PROTOCOL_VERSION;
  type: 'FS_MATCH_EVENT';
  roomId: string;
  sequenceNumber: number;
  timestamp: string;
  eventType: string;
  actorPlayerId?: string;
  payload: Record<string, unknown>;
}

export interface FsActionAcknowledgement {
  protocol: typeof FS_PROTOCOL_VERSION;
  type: 'FS_ACTION_ACK';
  roomId: string;
  actionId: string;
  success: boolean;
  reason?: string;
}

export interface FsLobbyState {
  protocol: typeof FS_PROTOCOL_VERSION;
  type: 'FS_LOBBY_STATE';
  roomId: string;
  hostPlayerId: string;
  players: Array<{ playerId: string; isReady: boolean }>;
  canStart: boolean;
  countdownDeadlineMs?: number | null;
  status?: 'lobby' | 'starting';
}

export interface FsRoomJoined {
  protocol: typeof FS_PROTOCOL_VERSION;
  type: 'FS_ROOM_JOINED';
  roomId: string;
  playerId: string;
  hostPlayerId: string;
  isHost: boolean;
}

export interface FsError {
  protocol: typeof FS_PROTOCOL_VERSION;
  type: 'FS_ERROR';
  code: string;
  message: string;
}

export interface FsPong {
  protocol: typeof FS_PROTOCOL_VERSION;
  type: 'FS_PONG';
  timestamp?: number;
}

export type FsOutboundMessage =
  | FsStateSnapshot
  | FsMatchEvent
  | FsActionAcknowledgement
  | FsLobbyState
  | FsRoomJoined
  | FsError
  | FsPong;
