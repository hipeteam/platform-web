import type { RoomSnapshot } from '../transport/roomSnapshot';
import type { LiveRenderFrame } from '../three/BonkimalsDiorama3D';
import type { HCGameMode, HCMapId } from '../types';
import type { HCPlushieAccessory } from '../theme';

export function mapRoomSnapshotToLiveFrame(
  snap: RoomSnapshot,
  meId: string | null,
): LiveRenderFrame {
  return {
    mode: snap.mode as HCGameMode,
    mapId: snap.map_id as HCMapId,
    phase: snap.phase,
    safeColor: null,
    tileGrid: null,
    giantCandy: null,
    knockoutZone: null,
    players: snap.players.map(p => ({
      id: p.id,
      name: p.name,
      plushieId: p.plushie_type,
      color: null,
      accessory: 'none' as HCPlushieAccessory,
      x: p.position[0],
      y: p.position[1],
      z: p.position[2],
      vx: p.linear_velocity[0],
      vy: p.linear_velocity[1],
      yaw: 0,
      stamina: p.stamina,
      actionState: p.state,
      heldItem: '',
      isMe: p.id === meId,
      eliminated: p.is_eliminated,
      rig_poses: p.rig_poses ?? undefined,
    })),
    groundItems: snap.ground_items?.map(item => ({
      id: item.id,
      kind: item.item_type,
      x: item.position[0],
      y: item.position[1],
      z: item.position[2],
      fuse: 0,
    })),
    activeChaosCard: null,
    chaosCard: null,
  };
}
