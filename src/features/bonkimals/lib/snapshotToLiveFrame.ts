import type { HCPlushieAccessory } from '../theme';
import type { LiveRenderFrame, LiveRenderGhost } from '../three/dioramaTypes';
import type { BMPlayerState, GroundItemSnapshot, RoomSnapshot } from '../transport/roomSnapshot';
import type { HCGameMode, HCMapId } from '../types';

export const ALL_GROUND_ITEM_KINDS = [
  'toy_hammer',
  'lollipop_bat',
  'plastic_shovel',
  'frying_pan',
  'racket',
  'sticky_plunger',
  'freeze_gun',
  'taser_gun',
  'plunger_crossbow',
  'water_blaster',
  'bomb',
  'banana',
  'water_balloon',
] as const;

function mapTeamId(teamId: number | null | undefined): string | null {
  if (teamId === 0) return 'red';
  if (teamId === 1) return 'blue';
  if (typeof teamId === 'number') return String(teamId);
  return null;
}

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
  'crouching',
  'climbing',
  'carrying',
  'carried',
  'ko_front',
  'ko_back',
  'ko_side',
  'dizzy_stagger',
  'celebrate',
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
  crouching: 'crouching',
  climbing: 'climbing',
  carrying: 'carrying',
  carried: 'carried',
  ko_front: 'ko_front',
  ko_back: 'ko_back',
  ko_side: 'ko_side',
  dizzy_stagger: 'dizzy_stagger',
  celebrate: 'celebrate',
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

export function mapRoomSnapshotToLiveFrame(
  snap: RoomSnapshot,
  meId: string | null,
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

  return {
    isOnline: true,
    mode: 'plushie_knockout' as HCGameMode,
    partyCupMode: false,
    mapId: snap.map_id as HCMapId,
    phase: snap.phase,
    safeColor: null,
    safeIcon: null,
    tileGrid: null,
    giantCandy: null,
    knockoutZone: snap.knockout_zone
      ? {
          minX: snap.knockout_zone.min_x,
          maxX: snap.knockout_zone.max_x,
          minY: snap.knockout_zone.min_z,
          maxY: snap.knockout_zone.max_z,
          waterLevel: snap.knockout_zone.water_level,
        }
      : null,
    teamScores: snap.team_scores ?? [0, 0],
    partyCupStandings: [],
    roundTimeRemaining,
    remainingSec,
    chaosCard: null,
    activeChaosCard: null,
    players: snap.players.map((p) => {
      // Rapier3D / bm-sim uses Y-up coordinate system (1:1 centered meters):
      //   position = [x, y_up, z]
      //   linear_velocity = [vx, vy_up, vz]
      // LiveRenderPlayer expects:
      //   x = p.position[0], y = p.position[2], z = p.position[1] (pyUp)
      //   vx = p.linear_velocity[0], vy = p.linear_velocity[2]
      const [px, pyUp, pz] = p.position;
      const [vx, , vz] = p.linear_velocity;
      const actionState = mapBmPlayerState(p.state);
      const held = heldByPlayer.get(p.id);
      const resolvedHeldItem = p.held_item ?? held?.item_type ?? null;
      const heldItem = resolvedHeldItem ?? '';
      const heldItemName = resolvedHeldItem;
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
      const accessory = (p.accessory && p.accessory.trim() ? p.accessory.trim() : 'none') as
        | HCPlushieAccessory
        | 'bowtie';

      return {
        id: p.id,
        name: p.name,
        plushieId: p.plushie_type,
        color: p.color ?? null,
        accessory,
        x: px,
        y: pz,
        z: pyUp,
        vx,
        vy: vz,
        yaw: resolveYaw(p),
        stamina: p.stamina,
        maxStamina: p.max_stamina,
        actionState,
        heldItem,
        heldItemName,
        isMe: p.id === meId,
        eliminated,
        hauntCooldown: ghost?.hauntCooldown,
        rig_poses: rigPoses,
        rigPoses,
        muscleStrength,
        dizzy: typeof p.dizzy === 'number' && Number.isFinite(p.dizzy) ? p.dizzy : 0,
        koRemaining:
          typeof p.ko_remaining === 'number' && Number.isFinite(p.ko_remaining)
            ? p.ko_remaining
            : 0,
        teamId: mapTeamId(p.team_id),
        teamIndex: typeof p.team_id === 'number' ? p.team_id : null,
        isBot: Boolean(p.is_bot),
        grabLeft: Boolean(p.grab_left_active || actionState === 'grabbing'),
        grabRight: Boolean(
          p.grab_right_active || actionState === 'grabbing' || Boolean(resolvedHeldItem),
        ),
        leftGrabAnchor: p.left_grab_anchor
          ? {
              worldTarget: [
                p.left_grab_anchor.world_target[0],
                p.left_grab_anchor.world_target[1],
                p.left_grab_anchor.world_target[2],
              ],
              targetPlayerId: p.left_grab_anchor.target_player_id ?? null,
            }
          : null,
        rightGrabAnchor: p.right_grab_anchor
          ? {
              worldTarget: [
                p.right_grab_anchor.world_target[0],
                p.right_grab_anchor.world_target[1],
                p.right_grab_anchor.world_target[2],
              ],
              targetPlayerId: p.right_grab_anchor.target_player_id ?? null,
            }
          : null,
        combatPhase: p.combat_phase ?? 'none',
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
