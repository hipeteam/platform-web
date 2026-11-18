import type { RoomSnapshot } from '../transport/roomSnapshot';
import type { LiveRenderFrame } from '../three/BonkimalsDiorama3D';
import type { HCGameMode, HCMapId } from '../types';
import type { HCPlushieAccessory } from '../theme';

/**
 * Extract yaw (rotation around Y-up axis) from a quaternion [x, y, z, w].
 * Standard formula for Y-axis rotation in a Y-up right-handed system.
 */
function extractYawFromQuat(q: [number, number, number, number]): number {
  const [qx, qy, qz, qw] = q;
  return Math.atan2(2 * (qx * qz + qw * qy), 1 - 2 * (qy * qy + qz * qz));
}

const YAW_STABLE_SPEED = 0.35;

function resolveYaw(
  p: { rotation: [number, number, number, number]; linear_velocity: [number, number, number]; look_yaw?: number },
): number {
  if (typeof p.look_yaw === 'number' && Number.isFinite(p.look_yaw)) return p.look_yaw;
  const [vx, , vz] = p.linear_velocity;
  const speed = Math.hypot(vx, vz);
  if (speed > YAW_STABLE_SPEED) return extractYawFromQuat(p.rotation);
  // Low speed: keep heading from velocity if meaningful, else derive from rotation without forcing 0.
  if (speed > 0.05) return Math.atan2(vx, vz);
  return extractYawFromQuat(p.rotation);
}

export function mapRoomSnapshotToLiveFrame(
  snap: RoomSnapshot,
  meId: string | null,
): LiveRenderFrame {
  return {
    isOnline: true,
    mode: snap.mode as HCGameMode,
    mapId: snap.map_id as HCMapId,
    phase: snap.phase,
    safeColor: null,
    tileGrid: null,
    giantCandy: null,
    knockoutZone: null,
    players: snap.players.map(p => {
      // Rapier3D / bm-sim uses Y-up coordinate system:
      //   position = [x, y_up, z]
      //   linear_velocity = [vx, vy_up, vz]
      // Three.js scene uses Y-up as well, but the worldToScene helper
      // maps horizontal plane to (x, z) → scene X, scene Z.
      // LiveRenderPlayer expects:
      //   x, y = horizontal plane coordinates
      //   z = height
      //   vx, vy = horizontal velocities
      const [px, pyUp, pz] = p.position;
      const [vx, , vz] = p.linear_velocity;
      return {
        id: p.id,
        name: p.name,
        plushieId: p.plushie_type,
        color: null,
        accessory: 'none' as HCPlushieAccessory,
        x: px,
        y: pz,            // Z in Y-up → horizontal depth (world Y in scene)
        z: pyUp,          // Y in Y-up → height
        vx,
        vy: vz,           // Z velocity in Y-up → horizontal velocity along depth
        yaw: resolveYaw(p as typeof p & { look_yaw?: number }),
        stamina: p.stamina,
        actionState: p.state,
        heldItem: '',
        isMe: p.id === meId,
        eliminated: p.is_eliminated,
        rig_poses: p.rig_poses ?? undefined,
      };
    }),
    groundItems: snap.ground_items?.map(item => ({
      id: item.id,
      kind: item.item_type,
      x: item.position[0],
      y: item.position[2],  // Y-up → horizontal depth
      z: item.position[1],  // Y-up → height
      fuse: 0,
    })),
    hazards: snap.hazards?.map(h => ({
      id: h.id,
      hazardType: h.hazard_type,
      position: h.position,
      rotation: h.rotation,
      scale: h.scale,
      active: h.active,
      params: h.params,
    })),
    activeChaosCard: null,
    chaosCard: null,
  };
}
