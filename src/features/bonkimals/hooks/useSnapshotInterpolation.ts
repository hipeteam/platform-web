import { useRef, useCallback } from 'react';
import type { RoomSnapshot, PlayerSnapshot, HazardSnapshot } from '../transport/roomSnapshot';

interface BufferedSnapshot {
  snapshot: RoomSnapshot;
  receivedAt: number;
}

/**
 * Giữ buffer 3 snapshot gần nhất. Khi render, nội suy tại
 * renderTime = now - RENDER_DELAY_MS để tránh teleport giữa 2 frame 33ms (30Hz).
 */
const RENDER_DELAY_MS = 60;

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function lerpAngle(a: number, b: number, t: number): number {
  let diff = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return a + diff * t;
}

function slerpQuat(
  a: [number, number, number, number],
  b: [number, number, number, number],
  t: number,
): [number, number, number, number] {
  let dot = a[0]*b[0] + a[1]*b[1] + a[2]*b[2] + a[3]*b[3];
  // Nếu dot âm, đảo b để lấy đường slerp ngắn hơn
  const bx = dot < 0 ? -b[0] : b[0];
  const by = dot < 0 ? -b[1] : b[1];
  const bz = dot < 0 ? -b[2] : b[2];
  const bw = dot < 0 ? -b[3] : b[3];
  dot = Math.abs(dot);

  if (dot > 0.9995) {
    // Gần giống nhau → lerp thường rồi chuẩn hóa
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
  const s0 = Math.cos(theta) - dot * sinTheta / sinTheta0;
  const s1 = sinTheta / sinTheta0;
  return [
    s0*a[0] + s1*bx,
    s0*a[1] + s1*by,
    s0*a[2] + s1*bz,
    s0*a[3] + s1*bw,
  ];
}

export function interpolatePlayers(
  from: PlayerSnapshot[],
  to: PlayerSnapshot[],
  t: number,
): PlayerSnapshot[] {
  const fromMap = new Map(from.map(p => [p.id, p]));
  const toMap = new Map(to.map(p => [p.id, p]));
  const players = [...to, ...from.filter(p => !toMap.has(p.id))];
  return players.map(player => {
    const pFrom = fromMap.get(player.id);
    const pTo = toMap.get(player.id);
    if (!pFrom || !pTo) return pTo ?? pFrom ?? player;
    const rigPoses = (pFrom.rig_poses && pTo.rig_poses && pFrom.rig_poses.length === pTo.rig_poses.length)
      ? pFrom.rig_poses.map((q, i) => slerpQuat(q as [number,number,number,number], pTo.rig_poses![i] as [number,number,number,number], t))
      : pTo.rig_poses ?? pFrom.rig_poses;
    return {
      ...pTo,
      position: [
        lerp(pFrom.position[0], pTo.position[0], t),
        lerp(pFrom.position[1], pTo.position[1], t),
        lerp(pFrom.position[2], pTo.position[2], t),
      ] as [number, number, number],
      rotation: slerpQuat(
        pFrom.rotation as [number,number,number,number],
        pTo.rotation as [number,number,number,number],
        t,
      ),
      linear_velocity: [
        lerp(pFrom.linear_velocity[0], pTo.linear_velocity[0], t),
        lerp(pFrom.linear_velocity[1], pTo.linear_velocity[1], t),
        lerp(pFrom.linear_velocity[2], pTo.linear_velocity[2], t),
      ] as [number, number, number],
      look_yaw:
        typeof pFrom.look_yaw === 'number' && typeof pTo.look_yaw === 'number'
          ? lerpAngle(pFrom.look_yaw, pTo.look_yaw, t)
          : pTo.look_yaw ?? pFrom.look_yaw,
      rig_poses: rigPoses as Array<[number,number,number,number]>,
    };
  });
}

function interpolateHazards(
  from: HazardSnapshot[],
  to: HazardSnapshot[],
  t: number,
): HazardSnapshot[] {
  if (!to.length) return to;
  const fromMap = new Map(from.map(h => [h.id, h]));
  return to.map(hTo => {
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

export function useSnapshotInterpolation() {
  const bufferRef = useRef<BufferedSnapshot[]>([]);

  const pushSnapshot = useCallback((snapshot: RoomSnapshot) => {
    const now = performance.now();
    bufferRef.current.push({ snapshot, receivedAt: now });
    // Giữ tối đa 3 snapshot
    if (bufferRef.current.length > 3) {
      bufferRef.current.shift();
    }
  }, []);

  const getInterpolated = useCallback((): RoomSnapshot | null => {
    const buf = bufferRef.current;
    if (buf.length === 0) return null;
    if (buf.length === 1) return buf[0].snapshot;

    const renderTime = performance.now() - RENDER_DELAY_MS;

    // Tìm cặp [from, to] bao quanh renderTime
    for (let i = buf.length - 1; i > 0; i--) {
      const to = buf[i];
      const from = buf[i - 1];
      if (renderTime >= from.receivedAt && renderTime <= to.receivedAt) {
        const duration = to.receivedAt - from.receivedAt;
        const t = duration > 0 ? (renderTime - from.receivedAt) / duration : 1;
        const clampedT = Math.min(t, 1);
        return {
          ...to.snapshot,
          players: interpolatePlayers(from.snapshot.players, to.snapshot.players, clampedT),
          hazards: interpolateHazards(from.snapshot.hazards ?? [], to.snapshot.hazards ?? [], clampedT),
        };
      }
    }

    // renderTime sau snapshot mới nhất → trả snapshot mới nhất
    return buf[buf.length - 1].snapshot;
  }, []);

  return { pushSnapshot, getInterpolated };
}
