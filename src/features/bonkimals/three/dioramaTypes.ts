import type React from 'react';
import type { GraphicsQuality } from '../lib/bonkimalsSettings';
import type { PlushieMeshStyle } from './plushie3DBuilder';
import type { HCPlushieAccessory } from '../theme';
import {
  HC_CR_GRID_COLS,
  HC_CR_GRID_ROWS,
  type HCGameMode,
  type HCMapId,
} from '../types';
import type { PartyCupStanding } from '../transport/roomSnapshot';

export type DioramaMode = 'title' | 'lobby' | 'match' | 'podium';

export interface LobbyLineupEntry {
  id: string;
  name: string;
  plushieId: string;
  color: string | null;
  accessory: HCPlushieAccessory | 'bowtie';
  isHost?: boolean;
  isReady?: boolean;
  isBot?: boolean;
  isMe?: boolean;
}

export interface PodiumWinnerEntry {
  id: string;
  name: string;
  plushieId: string;
  color?: string | null;
  accessory?: HCPlushieAccessory | 'bowtie';
  rank: number;
  crowns: number;
  score: number;
  isMe?: boolean;
}

export interface LiveRenderPlayer {
  id: string;
  name: string;
  plushieId: string;
  color: string | null;
  accessory: HCPlushieAccessory | 'bowtie';
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  yaw: number;
  stamina: number;
  maxStamina?: number;
  actionState: string;
  heldItem: string;
  isMe: boolean;
  /** Squash & stretch scale on Y (1 = neutral, <1 squashed, >1 stretched). */
  squashY?: number;
  /** Active Mash progress (0..required) while stunned or carried. */
  mashPresses?: number;
  mashRequired?: number;
  mashRemaining?: number;
  carriedPlayerId?: string | null;
  itemUsesLeft?: number;
  /** True once this player is knocked out and becomes a ghost spectator. */
  eliminated?: boolean;
  /** Ghost haunt cooldown (seconds) remaining. */
  hauntCooldown?: number;
  /** Bone quaternions from Rapier server (12 Tier-1 bones or legacy 6-bone array). */
  rig_poses?: Array<[number, number, number, number]>;
  /** CamelCase alias for Tier-1 bone quaternions. */
  rigPoses?: Array<[number, number, number, number]>;
  /** Active ragdoll muscle strength [0..1] (default 1.0). */
  muscleStrength?: number;
  /** Dizzy meter [0..100]. */
  dizzy?: number;
  /** Remaining KO sleep duration in seconds. */
  koRemaining?: number;
  /** Team identifier (e.g. 'red' | 'blue'). */
  teamId?: string | null;
  /** Numeric team index (0 = red, 1 = blue). */
  teamIndex?: number | null;
  /** True for AI bots. */
  isBot?: boolean;
  /** Held item identifier override. */
  heldItemName?: string | null;
  /** Left hand grab active indicator. */
  grabLeft?: boolean;
  /** Right hand grab active indicator. */
  grabRight?: boolean;
  /** World-space left-hand grab anchor for Two-Bone Arm Grab IK. */
  leftGrabAnchor?: { worldTarget: [number, number, number]; targetPlayerId: string | null } | null;
  /** World-space right-hand grab anchor for Two-Bone Arm Grab IK. */
  rightGrabAnchor?: { worldTarget: [number, number, number]; targetPlayerId: string | null } | null;
  /** Authoritative combat attack phase (`none` | `windup` | `active` | `recovery`). */
  combatPhase?: 'none' | 'windup' | 'active' | 'recovery';
}

export interface LiveRenderGhost {
  id: string;
  playerId: string;
  position: [number, number, number];
  hauntCooldown: number;
  targetX?: number;
  targetZ?: number;
}

export interface LiveRenderBomb {
  id: string;
  x: number;
  y: number;
  z: number;
  fuse: number;
  radius?: number;
}

export interface LiveRenderFrame {
  isOnline?: boolean;
  mode: HCGameMode;
  partyCupMode?: boolean;
  mapId: HCMapId;
  phase: string;
  safeColor: string | null;
  safeIcon?: string | null;
  tileGrid: string[][] | null;
  giantCandy: {
    x: number;
    y: number;
    holderId: string | null;
    carrierIds?: string[];
    holderCount?: number;
  } | null;
  knockoutZone: {
    minX: number;
    maxX: number;
    minY: number;
    maxY: number;
    waterLevel?: number;
  } | null;
  teamScores?: [number, number];
  partyCupStandings?: PartyCupStanding[];
  players: LiveRenderPlayer[];
  /** Active chaos card id (for banner overlay) and ground items. */
  chaosCard?: string | null;
  activeChaosCard?: { id: string; name: string; description: string; rarity: string } | null;
  /** Optional simulation impact pulse forwarded from WASM/Server HitPause & ScreenShake events. */
  impactPulse?: { seq: number; hitStopSec: number; trauma: number } | null;
  groundItems?: Array<{
    id: string;
    kind: string;
    x: number;
    y: number;
    z: number;
    fuse: number;
  }>;
  hazards?: Array<{
    id: string;
    hazardType: string;
    position: [number, number, number];
    rotation: [number, number, number, number];
    scale: [number, number, number];
    active: boolean;
    params?: Record<string, unknown>;
  }>;
  ghosts?: LiveRenderGhost[];
  bombs?: LiveRenderBomb[];
  roundTimeRemaining?: number;
  remainingSec?: number;
}

export interface BonkimalsDiorama3DProps {
  mode: DioramaMode;
  meshStyle?: PlushieMeshStyle;
  plushieId?: string;
  customColor?: string | null;
  accessory?: HCPlushieAccessory | 'bowtie';
  gameMode?: HCGameMode;
  mapId?: HCMapId;
  renderFrameRef?: React.MutableRefObject<LiveRenderFrame | null>;
  cameraYawRef?: React.MutableRefObject<number>;
  cameraSensitivity?: number;
  graphicsQuality?: GraphicsQuality;
  targetFps?: '30' | '60' | 'uncapped' | number;
  arenaScale?: number;
  paused?: boolean;
  spectateTargetId?: string | null;
  lobbyPlayers?: LobbyLineupEntry[];
  podiumWinners?: PodiumWinnerEntry[];
  onPlushieInteract?: () => void;
  onStageReady?: () => void;
  onWebglError?: (reason: string) => void;
}

/**
 * Convert centered Rapier3D / bm-sim world coordinates (meters, origin at arena center)
 * 1:1 into Three.js scene XZ coordinates.
 */
export function worldToScene(wx: number, wz: number): { sx: number; sz: number } {
  return {
    sx: wx,
    sz: wz,
  };
}

/**
 * Convert a 12x8 ColorRush grid cell `(col, row)` (0-indexed) into centered Three.js scene XZ.
 */
export function gridCellToScene(col: number, row: number): { sx: number; sz: number } {
  return {
    sx: col + 0.5 - HC_CR_GRID_COLS / 2,
    sz: row + 0.5 - HC_CR_GRID_ROWS / 2,
  };
}

/**
 * Convert a continuous `0..12 x 0..8` legacy grid coordinate into centered Three.js scene XZ.
 */
export function gridCoordToScene(gx: number, gy: number): { sx: number; sz: number } {
  return {
    sx: gx - HC_CR_GRID_COLS / 2,
    sz: gy - HC_CR_GRID_ROWS / 2,
  };
}

export function shortestAngleDiff(current: number, target: number): number {
  let diff = ((target - current + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return diff;
}
