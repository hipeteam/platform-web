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
import type { PhysicsGameState, PhysicsPlayerState } from '../engine/partyPhysicsEngine';

export type DioramaMode = 'title' | 'lobby' | 'match';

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
  onStageReady?: () => void;
  onWebglError?: (reason: string) => void;
}

export function worldToScene(wx: number, wy: number): { sx: number; sz: number } {
  return {
    sx: wx - HC_CR_GRID_COLS / 2,
    sz: wy - HC_CR_GRID_ROWS / 2,
  };
}

export function shortestAngleDiff(current: number, target: number): number {
  let diff = ((target - current + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return diff;
}

/** Helper to map PhysicsGameState -> LiveRenderFrame for 60fps Three.js / 2.5D Canvas. */
export function mapPhysicsStateToLiveFrame(
  state: PhysicsGameState,
  myId: string | null,
): LiveRenderFrame {
  const players: LiveRenderPlayer[] = [];
  state.players.forEach((p: PhysicsPlayerState) => {
    players.push({
      id: p.id,
      name: p.name,
      plushieId: p.plushieId,
      color: p.color,
      accessory: p.accessory,
      x: p.x,
      y: p.y,
      z: p.z,
      vx: p.vx,
      vy: p.vy,
      yaw: p.yaw,
      stamina: p.stamina,
      actionState: p.actionState,
      heldItem: p.heldItem,
      heldItemName: p.heldItem === 'none' ? null : p.heldItem,
      isMe: p.id === myId,
      squashY: p.squashY,
      mashPresses: p.mashPresses,
      mashRequired: p.mashRequired,
      mashRemaining: p.mashRemaining,
      carriedPlayerId: p.carriedPlayerId,
      itemUsesLeft: p.itemUsesLeft,
      eliminated: p.eliminated,
      hauntCooldown: p.hauntCooldown,
      teamId: p.teamId,
      dizzy: p.dizzyUntil > 0 ? Math.min(100, Math.round(p.dizzyUntil * 40)) : 0,
      grabLeft: p.actionState === 'grab',
      grabRight: p.actionState === 'grab',
    });
  });

  const chaosCard = state.chaosCard;
  const activeChaos = state.activeChaosCard;
  return {
    mode: state.mode === 'party_cup' ? 'color_rush' : state.mode,
    mapId: state.mapId,
    phase: state.phase,
    safeColor: state.safeColor,
    tileGrid: state.tileGrid,
    giantCandy: state.giantCandy,
    knockoutZone: state.knockoutZone,
    players,
    chaosCard,
    activeChaosCard: activeChaos
      ? { id: activeChaos.id, name: activeChaos.name, description: activeChaos.description, rarity: activeChaos.rarity }
      : null,
    groundItems: state.groundItems.map((it) => ({
      id: it.id,
      kind: it.kind,
      x: it.x,
      y: it.y,
      z: it.z,
      fuse: it.fuse,
    })),
  };
}
