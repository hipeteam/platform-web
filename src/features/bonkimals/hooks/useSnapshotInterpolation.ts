import { useRef, useCallback } from 'react';
import type { RoomSnapshot, PlayerSnapshot } from '../transport/roomSnapshot';

interface BufferedSnapshot {
  snapshot: RoomSnapshot;
  receivedAt: number;
}

/**
 * Giữ buffer 3 snapshot gần nhất. Khi render, nội suy tại
 * renderTime = now - RENDER_DELAY_MS để tránh teleport giữa 2 frame 50ms.
 */
const RENDER_DELAY_MS = 100;

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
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
    // Gần giống nhau → lerp thường
    return [
      lerp(a[0], bx, t),
      lerp(a[1], by, t),
      lerp(a[2], bz, t),
      lerp(a[3], bw, t),
    ];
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

function interpolatePlayers(
  from: PlayerSnapshot[],
  to: PlayerSnapshot[],
  t: number,
): PlayerSnapshot[] {
  const toMap = new Map(to.map(p => [p.id, p]));
  return from.map(pFrom => {
    const pTo = toMap.get(pFrom.id);
    if (!pTo) return pFrom;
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
      rig_poses: rigPoses as Array<[number,number,number,number]>,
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
        return {
          ...to.snapshot,
          players: interpolatePlayers(from.snapshot.players, to.snapshot.players, Math.min(t, 1)),
        };
      }
    }

    // renderTime sau snapshot mới nhất → trả snapshot mới nhất
    return buf[buf.length - 1].snapshot;
  }, []);

  return { pushSnapshot, getInterpolated };
}
