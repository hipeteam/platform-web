import type { HCPlushieAccessory } from '../theme';
import type { LiveRenderFrame, LiveRenderGhost } from '../three/dioramaTypes';
import type { BMPlayerState, GroundItemSnapshot, RoomSnapshot } from '../transport/roomSnapshot';
import type { HCGameMode, HCMapId } from '../types';

export const ALL_BM_PLAYER_STATES: readonly BMPlayerState[] = [
  'idle',
  'running',
  'jumping',
  'dashing',
  'slapping',
  'grabbing',
  'throwing',
  'tumbling',
  'ragdoll',
  'recovering',
  'stunned',
  'ledge_hanging',
  'ledge_climbing',
  'eliminated',
  'ghost',
];

const BM_PLAYER_STATE_ACTION_MAP: Record<BMPlayerState, BMPlayerState> = {
  idle: 'idle',
  running: 'running',
  jumping: 'jumping',
  dashing: 'dashing',
  slapping: 'slapping',
  grabbing: 'grabbing',
  throwing: 'throwing',
  tumbling: 'tumbling',
  ragdoll: 'ragdoll',
  recovering: 'recovering',
  stunned: 'stunned',
  ledge_hanging: 'ledge_hanging',
  ledge_climbing: 'ledge_climbing',
  eliminated: 'eliminated',
  ghost: 'ghost',
};

export function mapBmPlayerState(state: string | undefined): BMPlayerState {
  if (state && Object.prototype.hasOwnProperty.call(BM_PLAYER_STATE_ACTION_MAP, state)) {
    return BM_PLAYER_STATE_ACTION_MAP[state as BMPlayerState];
  }
  return 'idle';
}

/**
 * Extract yaw (rotation around Y-up axis) from a quaternion [x, y, z, w].
 * Standard formula for Y-axis rotation in a Y-up right-handed system.
 */
function extractYawFromQuat(q: [number, number, number, number]): number {
  const [qx, qy, qz, qw] = q;
  return Math.atan2(2 * (qx * qz + qw * qy), 1 - 2 * (qy * qy + qz * qz));
}

const YAW_STABLE_SPEED = 0.35;

function resolveYaw(p: {
  rotation: [number, number, number, number];
  linear_velocity: [number, number, number];
  look_yaw?: number;
}): number {
  if (typeof p.look_yaw === 'number' && Number.isFinite(p.look_yaw) && Math.abs(p.look_yaw) > 1e-4) {
    return p.look_yaw;
  }
  const [vx, , vz] = p.linear_velocity;
  const speed = Math.hypot(vx, vz);
  if (speed > YAW_STABLE_SPEED) return extractYawFromQuat(p.rotation);
  if (speed > 0.05) return Math.atan2(vx, vz);
  if (typeof p.look_yaw === 'number' && Number.isFinite(p.look_yaw)) return p.look_yaw;
  return extractYawFromQuat(p.rotation);
}

export interface LiveFrameMappingOptions {
  chaosCard?: string | null;
  activeChaosCard?: LiveRenderFrame['activeChaosCard'];
}

export function mapRoomSnapshotToLiveFrame(
  snap: RoomSnapshot,
  meId: string | null,
  options?: LiveFrameMappingOptions,
): LiveRenderFrame {
  const heldByPlayer = new Map<string, GroundItemSnapshot>();
  const groundItems: NonNullable<LiveRenderFrame['groundItems']> = [];

  for (const item of snap.ground_items ?? []) {
    if (item.held_by) {
      heldByPlayer.set(item.held_by, item);
    } else {
      groundItems.push({
        id: item.id,
        kind: item.item_type,
        x: item.position[0],
        y: item.position[2], // Y-up -> horizontal depth
        z: item.position[1], // Y-up -> height
        fuse: 0,
      });
    }
  }

  const ghostByPlayer = new Map<string, LiveRenderGhost>();
  const ghosts: LiveRenderGhost[] = (snap.ghosts ?? []).map((g) => {
    const mapped: LiveRenderGhost = {
      id: g.id,
      playerId: g.player_id,
      position: [g.position[0], g.position[1], g.position[2]],
      hauntCooldown: g.haunt_cooldown,
    };
    ghostByPlayer.set(g.player_id, mapped);
    return mapped;
  });

  const roundTimeRemaining = Math.max(0, snap.round_time_remaining ?? 0);
  const remainingSec = Math.max(0, Math.ceil(roundTimeRemaining));
  const activeChaosCard = options?.activeChaosCard ?? null;
  const chaosCard = options?.chaosCard ?? activeChaosCard?.id ?? null;

  return {
    isOnline: true,
    mode: snap.mode === 'party_cup' ? 'color_rush' : (snap.mode as HCGameMode),
    mapId: snap.map_id as HCMapId,
    phase: snap.phase,
    safeColor: null,
    tileGrid: null,
    giantCandy: null,
    knockoutZone: null,
    roundTimeRemaining,
    remainingSec,
    chaosCard,
    activeChaosCard,
    players: snap.players.map((p) => {
      // Rapier3D / bm-sim uses Y-up coordinate system:
      //   position = [x, y_up, z]
      //   linear_velocity = [vx, vy_up, vz]
      // LiveRenderPlayer expects:
      //   x, y = horizontal plane coordinates (x, z)
      //   z = height (y_up)
      //   vx, vy = horizontal velocities (vx, vz)
      const [px, pyUp, pz] = p.position;
      const [vx, , vz] = p.linear_velocity;
      const actionState = mapBmPlayerState(p.state);
      const held = heldByPlayer.get(p.id);
      const heldItem = held?.item_type ?? '';
      const heldItemName = held?.item_type ?? null;
      const rigPoses = p.rig_poses
        ? p.rig_poses.map((q) => [q[0], q[1], q[2], q[3]] as [number, number, number, number])
        : undefined;
      const muscleStrength =
        typeof p.muscle_strength === 'number' && Number.isFinite(p.muscle_strength)
          ? p.muscle_strength
          : 1.0;
      const ghost = ghostByPlayer.get(p.id);
      const eliminated = Boolean(
        p.is_eliminated || actionState === 'eliminated' || actionState === 'ghost',
      );

      return {
        id: p.id,
        name: p.name,
        plushieId: p.plushie_type,
        color: null,
        accessory: 'none' as HCPlushieAccessory,
        x: px,
        y: pz,
        z: pyUp,
        vx,
        vy: vz,
        yaw: resolveYaw(p),
        stamina: p.stamina,
        actionState,
        heldItem,
        heldItemName,
        isMe: p.id === meId,
        eliminated,
        hauntCooldown: ghost?.hauntCooldown,
        rig_poses: rigPoses,
        rigPoses,
        muscleStrength,
        grabLeft: actionState === 'grabbing',
        grabRight: actionState === 'grabbing' || Boolean(held),
      };
    }),
    groundItems,
    hazards: snap.hazards?.map((h) => ({
      id: h.id,
      hazardType: h.hazard_type,
      position: h.position,
      rotation: h.rotation,
      scale: h.scale,
      active: h.active,
      params: h.params,
    })),
    ghosts,
  };
}
