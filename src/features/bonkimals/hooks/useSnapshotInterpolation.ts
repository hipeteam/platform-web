import { useRef, useCallback } from 'react';
import type {
  GhostSnapshot,
  GroundItemSnapshot,
  HazardSnapshot,
  PlayerSnapshot,
  RoomSnapshot,
} from '../transport/roomSnapshot';

interface BufferedSnapshot {
  snapshot: RoomSnapshot;
  receivedAt: number;
}

/**
 * Buffer recent 20Hz snapshots and interpolate at `now - RENDER_DELAY_MS` (85ms)
 * so remote entities move smoothly even across minor network jitter.
 */
export const RENDER_DELAY_MS = 85;
const MAX_SNAPSHOT_BUFFER = 6;

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function lerpAngle(a: number, b: number, t: number): number {
  let diff = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return a + diff * t;
}

export function slerpQuat(
  a: readonly [number, number, number, number],
  b: readonly [number, number, number, number],
  t: number,
): [number, number, number, number] {
  let dot = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3];
  const bx = dot < 0 ? -b[0] : b[0];
  const by = dot < 0 ? -b[1] : b[1];
  const bz = dot < 0 ? -b[2] : b[2];
  const bw = dot < 0 ? -b[3] : b[3];
  dot = Math.min(1, Math.abs(dot));

  if (dot > 0.9995) {
    const lx = lerp(a[0], bx, t);
    const ly = lerp(a[1], by, t);
    const lz = lerp(a[2], bz, t);
    const lw = lerp(a[3], bw, t);
    const len = Math.hypot(lx, ly, lz, lw) || 1;
    return [lx / len, ly / len, lz / len, lw / len];
  }
  const theta0 = Math.acos(dot);
  const theta = theta0 * t;
  const sinTheta = Math.sin(theta);
  const sinTheta0 = Math.sin(theta0);
  const s0 = Math.cos(theta) - (dot * sinTheta) / sinTheta0;
  const s1 = sinTheta / sinTheta0;
  return [
    s0 * a[0] + s1 * bx,
    s0 * a[1] + s1 * by,
    s0 * a[2] + s1 * bz,
    s0 * a[3] + s1 * bw,
  ];
}

export function interpolatePlayers(
  from: PlayerSnapshot[],
  to: PlayerSnapshot[],
  t: number,
): PlayerSnapshot[] {
  const fromMap = new Map(from.map((p) => [p.id, p]));
  const toMap = new Map(to.map((p) => [p.id, p]));
  const players = [...to, ...from.filter((p) => !toMap.has(p.id))];

  return players.map((player) => {
    const pFrom = fromMap.get(player.id);
    const pTo = toMap.get(player.id);
    if (!pFrom || !pTo) return pTo ?? pFrom ?? player;

    const rigPoses =
      pFrom.rig_poses && pTo.rig_poses && pFrom.rig_poses.length === pTo.rig_poses.length
        ? pFrom.rig_poses.map((q, i) => slerpQuat(q, pTo.rig_poses![i], t))
        : pTo.rig_poses ?? pFrom.rig_poses;

    const fromMuscle = typeof pFrom.muscle_strength === 'number' ? pFrom.muscle_strength : 1.0;
    const toMuscle = typeof pTo.muscle_strength === 'number' ? pTo.muscle_strength : 1.0;

    return {
      ...pTo,
      position: [
        lerp(pFrom.position[0], pTo.position[0], t),
        lerp(pFrom.position[1], pTo.position[1], t),
        lerp(pFrom.position[2], pTo.position[2], t),
      ],
      rotation: slerpQuat(pFrom.rotation, pTo.rotation, t),
      linear_velocity: [
        lerp(pFrom.linear_velocity[0], pTo.linear_velocity[0], t),
        lerp(pFrom.linear_velocity[1], pTo.linear_velocity[1], t),
        lerp(pFrom.linear_velocity[2], pTo.linear_velocity[2], t),
      ],
      angular_velocity: [
        lerp(pFrom.angular_velocity[0], pTo.angular_velocity[0], t),
        lerp(pFrom.angular_velocity[1], pTo.angular_velocity[1], t),
        lerp(pFrom.angular_velocity[2], pTo.angular_velocity[2], t),
      ],
      stamina: lerp(pFrom.stamina, pTo.stamina, t),
      muscle_strength: lerp(fromMuscle, toMuscle, t),
      look_yaw:
        typeof pFrom.look_yaw === 'number' && typeof pTo.look_yaw === 'number'
          ? lerpAngle(pFrom.look_yaw, pTo.look_yaw, t)
          : pTo.look_yaw ?? pFrom.look_yaw,
      rig_poses: rigPoses,
    };
  });
}

function interpolateHazards(
  from: HazardSnapshot[],
  to: HazardSnapshot[],
  t: number,
): HazardSnapshot[] {
  if (!to.length) return to;
  const fromMap = new Map(from.map((h) => [h.id, h]));
  return to.map((hTo) => {
    const hFrom = fromMap.get(hTo.id);
    if (!hFrom) return hTo;
    return {
      ...hTo,
      position: [
        lerp(hFrom.position[0], hTo.position[0], t),
        lerp(hFrom.position[1], hTo.position[1], t),
        lerp(hFrom.position[2], hTo.position[2], t),
      ],
      rotation: slerpQuat(hFrom.rotation, hTo.rotation, t),
    };
  });
}

function interpolateGroundItems(
  from: GroundItemSnapshot[],
  to: GroundItemSnapshot[],
  t: number,
): GroundItemSnapshot[] {
  if (!to.length) return to;
  const fromMap = new Map(from.map((item) => [item.id, item]));
  return to.map((itemTo) => {
    const itemFrom = fromMap.get(itemTo.id);
    if (!itemFrom) return itemTo;
    return {
      ...itemTo,
      position: [
        lerp(itemFrom.position[0], itemTo.position[0], t),
        lerp(itemFrom.position[1], itemTo.position[1], t),
        lerp(itemFrom.position[2], itemTo.position[2], t),
      ],
      rotation: slerpQuat(itemFrom.rotation, itemTo.rotation, t),
    };
  });
}

function interpolateGhosts(
  from: GhostSnapshot[],
  to: GhostSnapshot[],
  t: number,
): GhostSnapshot[] {
  if (!to.length) return to;
  const fromMap = new Map(from.map((g) => [g.id, g]));
  return to.map((gTo) => {
    const gFrom = fromMap.get(gTo.id);
    if (!gFrom) return gTo;
    return {
      ...gTo,
      position: [
        lerp(gFrom.position[0], gTo.position[0], t),
        lerp(gFrom.position[1], gTo.position[1], t),
        lerp(gFrom.position[2], gTo.position[2], t),
      ],
      haunt_cooldown: lerp(gFrom.haunt_cooldown, gTo.haunt_cooldown, t),
    };
  });
}

export function interpolateSnapshots(
  from: RoomSnapshot,
  to: RoomSnapshot,
  t: number,
): RoomSnapshot {
  const clampedT = Math.max(0, Math.min(1, t));
  return {
    ...to,
    round_time_remaining: lerp(from.round_time_remaining, to.round_time_remaining, clampedT),
    players: interpolatePlayers(from.players, to.players, clampedT),
    hazards: interpolateHazards(from.hazards ?? [], to.hazards ?? [], clampedT),
    ground_items: interpolateGroundItems(from.ground_items ?? [], to.ground_items ?? [], clampedT),
    ghosts: interpolateGhosts(from.ghosts ?? [], to.ghosts ?? [], clampedT),
  };
}

export function useSnapshotInterpolation() {
  const bufferRef = useRef<BufferedSnapshot[]>([]);

  const resetBuffer = useCallback(() => {
    bufferRef.current = [];
  }, []);

  const pushSnapshot = useCallback((snapshot: RoomSnapshot) => {
    const now = performance.now();
    const buf = bufferRef.current;
    const prev = buf[buf.length - 1]?.snapshot;
    if (
      prev &&
      (prev.room_code !== snapshot.room_code ||
        prev.phase !== snapshot.phase ||
        snapshot.tick < prev.tick)
    ) {
      buf.length = 0;
    }

    buf.push({ snapshot, receivedAt: now });
    while (buf.length > MAX_SNAPSHOT_BUFFER) {
      buf.shift();
    }
  }, []);

  const getInterpolated = useCallback((): RoomSnapshot | null => {
    const buf = bufferRef.current;
    if (buf.length === 0) return null;
    if (buf.length === 1) return buf[0].snapshot;

    const renderTime = performance.now() - RENDER_DELAY_MS;
    if (renderTime <= buf[0].receivedAt) {
      return buf[0].snapshot;
    }

    for (let i = buf.length - 1; i > 0; i -= 1) {
      const to = buf[i];
      const from = buf[i - 1];
      if (renderTime >= from.receivedAt && renderTime <= to.receivedAt) {
        const duration = to.receivedAt - from.receivedAt;
        const t = duration > 0 ? (renderTime - from.receivedAt) / duration : 1;
        return interpolateSnapshots(from.snapshot, to.snapshot, t);
      }
    }

    return buf[buf.length - 1].snapshot;
  }, []);

  return { pushSnapshot, getInterpolated, resetBuffer };
}
