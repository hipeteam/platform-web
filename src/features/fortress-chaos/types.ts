export type Side = 'North' | 'South' | 'East' | 'West';
export type CarryItem = 'Ammo' | 'WoodPlank';
export type EnemyKind = 'Goblin' | 'Orc' | 'Sapper';

export interface WallSegment {
  side: Side;
  hp: number;
  max_hp: number;
}

export interface Cannon {
  side: Side;
  x: number;
  y: number;
  aim_offset_rad: number;
  ammo: number;
  cooldown: number;
}

export interface PlayerEntity {
  id: string;
  name: string;
  color_idx: number;
  x: number;
  y: number;
  hp: number;
  max_hp: number;
  downed: boolean;
  revive_progress: number;
  carrying: CarryItem | null;
}

export interface EnemyEntity {
  id: number;
  kind: EnemyKind;
  side: Side;
  x: number;
  y: number;
  hp: number;
  attack_cooldown: number;
}

export interface Projectile {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  ttl: number;
}

export interface GroundItem {
  id: number;
  kind: CarryItem;
  x: number;
  y: number;
}

export type MatchPhase =
  | { phase: 'Lobby' }
  | { phase: 'Playing' }
  | { phase: 'Victory'; reason: number }
  | { phase: 'Defeat'; reason: string };

export interface FortressSnapshot {
  tick: number;
  elapsed: number;
  core_hp: number;
  core_max_hp: number;
  wave: number;
  wave_break_timer: number;
  walls: WallSegment[];
  cannons: Cannon[];
  players: PlayerEntity[];
  enemies: EnemyEntity[];
  projectiles: Projectile[];
  ground_items: GroundItem[];
}

export type ServerMsg =
  | { type: 'RoomState'; data: { room_code: string; host_id: string; players: Array<{ id: string; name: string; color_idx: number; ready: boolean }>; phase: MatchPhase } }
  | { type: 'Snapshot'; data: FortressSnapshot }
  | { type: 'MatchEnd'; data: { result: string; reason: string; elapsed: number } };

export type ClientMsg =
  | { type: 'Ready'; data: { ready: boolean } }
  | { type: 'Start'; data: Record<string, never> }
  | { type: 'Input'; data: { seq: number; dx: number; dy: number; action_pressed: boolean; action_held: boolean; drop_pressed: boolean } }
  | { type: 'Rematch'; data: Record<string, never> };