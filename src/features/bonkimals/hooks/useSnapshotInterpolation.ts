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

function safeNum(v: number, fallback = 0): number {
  return Number.isFinite(v) ? v : fallback;
}

function lerp(a: number, b: number, t: number): number {
  const sa = safeNum(a);
  const sb = safeNum(b, sa);
  const st = Math.max(0, Math.min(1, safeNum(t, 1)));
  return sa + (sb - sa) * st;
}

function lerpAngle(a: number, b: number, t: number): number {
  const sa = safeNum(a);
  const sb = safeNum(b, sa);
  const st = Math.max(0, Math.min(1, safeNum(t, 1)));
  let diff = ((sb - sa + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return sa + diff * st;
}

export function slerpQuat(
  a: readonly [number, number, number, number],
  b: readonly [number, number, number, number],
  t: number,
): [number, number, number, number] {
  const ax = safeNum(a[0], 0);
  const ay = safeNum(a[1], 0);
  const az = safeNum(a[2], 0);
  const aw = safeNum(a[3], 1);
  const rbx = safeNum(b[0], 0);
  const rby = safeNum(b[1], 0);
  const rbz = safeNum(b[2], 0);
  const rbw = safeNum(b[3], 1);
  const st = Math.max(0, Math.min(1, safeNum(t, 1)));

  let dot = ax * rbx + ay * rby + az * rbz + aw * rbw;
  const bx = dot < 0 ? -rbx : rbx;
  const by = dot < 0 ? -rby : rby;
  const bz = dot < 0 ? -rbz : rbz;
  const bw = dot < 0 ? -rbw : rbw;
  dot = Math.min(1, Math.abs(dot));

  if (dot > 0.9995) {
    const lx = lerp(ax, bx, st);
    const ly = lerp(ay, by, st);
    const lz = lerp(az, bz, st);
    const lw = lerp(aw, bw, st);
    const len = Math.hypot(lx, ly, lz, lw) || 1;
    return [lx / len, ly / len, lz / len, lw / len];
  }
  const theta0 = Math.acos(dot);
  const theta = theta0 * st;
  const sinTheta = Math.sin(theta);
  const sinTheta0 = Math.sin(theta0) || 1;
  const s0 = Math.cos(theta) - (dot * sinTheta) / sinTheta0;
  const s1 = sinTheta / sinTheta0;
  return [
    s0 * ax + s1 * bx,
    s0 * ay + s1 * by,
    s0 * az + s1 * bz,
    s0 * aw + s1 * bw,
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

export class SnapshotBuffer {
  private readonly buf: BufferedSnapshot[] = [];

  reset(): void {
    this.buf.length = 0;
  }

  size(): number {
    return this.buf.length;
  }

  /**
   * Push a snapshot into the interpolation ring buffer.
   * - Resets cleanly on room, phase, or round transitions.
   * - Drops stale or out-of-order ticks within the same phase & round.
   * Returns `true` if accepted, `false` if dropped as stale.
   */
  push(snapshot: RoomSnapshot, receivedAt = performance.now()): boolean {
    const prev = this.buf[this.buf.length - 1]?.snapshot;
    if (prev) {
      const transitioned =
        prev.room_code !== snapshot.room_code ||
        prev.phase !== snapshot.phase ||
        prev.round_number !== snapshot.round_number;

      if (transitioned) {
        this.buf.length = 0;
      } else if (snapshot.tick <= prev.tick) {
        // Ignore stale or duplicate out-of-order snapshot inside the same round/phase
        return false;
      }
    }

    this.buf.push({ snapshot, receivedAt });
    while (this.buf.length > MAX_SNAPSHOT_BUFFER) {
      this.buf.shift();
    }
    return true;
  }

  getInterpolated(nowMs = performance.now()): RoomSnapshot | null {
    if (this.buf.length === 0) return null;
    if (this.buf.length === 1) return this.buf[0].snapshot;

    const renderTime = nowMs - RENDER_DELAY_MS;
    if (renderTime <= this.buf[0].receivedAt) {
      return this.buf[0].snapshot;
    }

    for (let i = this.buf.length - 1; i > 0; i -= 1) {
      const to = this.buf[i];
      const from = this.buf[i - 1];
      if (renderTime >= from.receivedAt && renderTime <= to.receivedAt) {
        const duration = to.receivedAt - from.receivedAt;
        const t = duration > 0 ? (renderTime - from.receivedAt) / duration : 1;
        return interpolateSnapshots(from.snapshot, to.snapshot, t);
      }
    }

    return this.buf[this.buf.length - 1].snapshot;
  }
}

export function useSnapshotInterpolation() {
  const bufferRef = useRef<SnapshotBuffer>(new SnapshotBuffer());

  const resetBuffer = useCallback(() => {
    bufferRef.current.reset();
  }, []);

  const pushSnapshot = useCallback((snapshot: RoomSnapshot) => {
    bufferRef.current.push(snapshot, performance.now());
  }, []);

  const getInterpolated = useCallback((): RoomSnapshot | null => {
    return bufferRef.current.getInterpolated(performance.now());
  }, []);

  return { pushSnapshot, getInterpolated, resetBuffer };
}
