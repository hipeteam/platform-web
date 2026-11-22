import { CHAOS_CARDS } from '../engine/chaos/chaosCards';
import type { HCPlushieAccessory } from '../theme';
import type { LiveRenderFrame, LiveRenderGhost } from '../three/dioramaTypes';
import type { BMPlayerState, GroundItemSnapshot, RoomSnapshot } from '../transport/roomSnapshot';
import { getMapMeta, type HCGameMode, type HCMapId } from '../types';
import type { PhysicsGameState } from '../engine/partyPhysicsEngine';

const COLOR_TO_SAFE_ICON: Record<string, string> = {
  red: 'heart',
  blue: 'diamond',
  green: 'leaf',
  yellow: 'star',
  purple: 'moon',
  orange: 'cloud',
};

/** Map local PartyPhysicsEngine state → LiveRenderFrame for the WASM local-prediction path. */
export function mapPhysicsStateToLiveFrame(
  st: PhysicsGameState,
  meId: string | null | undefined,
): LiveRenderFrame {
  const players: LiveRenderFrame['players'] = [];
  const ghosts: LiveRenderGhost[] = [];
  let redScore = 0;
  let blueScore = 0;

  st.players.forEach((p, id) => {
    if (p.teamId === 'red') redScore += p.score ?? 0;
    else if (p.teamId === 'blue') blueScore += p.score ?? 0;

    if (p.eliminated) {
      ghosts.push({
        id: `ghost_${id}`,
        playerId: id,
        position: [p.x ?? 0, 1.2, p.y ?? 0],
        hauntCooldown: p.hauntCooldown ?? 0,
      });
    }

    const held = p.heldItem && p.heldItem !== 'none' ? p.heldItem : null;
    const koRemaining = p.dizzyUntil > 1.5 ? p.dizzyUntil : 0;
    const muscleStrength = p.dizzyUntil > 1.5 ? 0.0 : p.dizzyUntil > 0 ? 0.3 : 1.0;

    let resolvedActionState: string = p.actionState ?? 'idle';
    if (st.phase === 'FINISHED') {
      const topScore = Math.max(0, ...Array.from(st.players.values()).map((pl) => pl.score ?? 0));
      resolvedActionState = (p.score ?? 0) >= topScore && !p.eliminated ? 'win' : 'lose';
    } else if (p.eliminated) {
      resolvedActionState = 'ghost';
    } else if (resolvedActionState === 'emote' && (p.emoteIndex ?? 0) >= 1) {
      resolvedActionState = `emote_${p.emoteIndex}`;
    } else if (resolvedActionState === 'idle' && p.animState && p.animState !== 'idle') {
      resolvedActionState = p.animState;
    }

    players.push({
      id,
      name: p.name ?? id,
      plushieId: p.plushieId ?? 'com',
      color: p.color ?? null,
      accessory: (p.accessory ?? 'none') as HCPlushieAccessory,
      x: p.x ?? 0,
      y: p.y ?? 0,
      z: p.z ?? 0,
      vx: p.vx ?? 0,
      vy: p.vy ?? 0,
      yaw: p.yaw ?? 0,
      stamina: p.stamina ?? 100,
      actionState: resolvedActionState,
      squashY: p.squashY ?? 1,
      isMe: id === meId,
      eliminated: p.eliminated ?? false,
      hauntCooldown: p.hauntCooldown ?? 0,
      dizzy: p.dizzyUntil > 0 ? Math.min(100, Math.round(p.dizzyUntil * 40)) : 0,
      koRemaining,
      muscleStrength,
      teamId: p.teamId ?? null,
      heldItem: held ?? '',
      heldItemName: held,
      grabLeft: p.actionState === 'grab' || p.actionState === 'grab_l',
      grabRight: p.actionState === 'grab' || p.actionState === 'grab_r' || Boolean(held),
    });
  });

  const chaosCard = st.chaosCard ?? null;
  const activeChaos = st.activeChaosCard;
  const safeIcon = st.safeColor ? (COLOR_TO_SAFE_ICON[st.safeColor] ?? null) : null;

  return {
    mode: (st.mode === 'party_cup' ? 'color_rush' : (st.mode ?? 'color_rush')) as HCGameMode,
    mapId: (st.mapId ?? 'steaming_dimsum_table') as HCMapId,
    phase: st.phase ?? 'waiting',
    safeColor: st.safeColor ?? null,
    safeIcon,
    tileGrid: st.tileGrid ?? null,
    giantCandy: st.giantCandy ?? null,
    knockoutZone: st.knockoutZone ?? null,
    teamScores: [redScore, blueScore],
    players,
    ghosts,
    chaosCard,
    activeChaosCard: activeChaos
      ? { id: activeChaos.id, name: activeChaos.name, description: activeChaos.description, rarity: activeChaos.rarity }
      : null,
    groundItems: (st.groundItems ?? []).map((it) => ({
      id: it.id,
      kind: it.kind,
      x: it.x,
      y: it.y,
      z: it.z,
      fuse: it.fuse,
    })),
  };
}

const RUST_CHAOS_CARD_META: Record<
  string,
  { id: string; name: string; description: string; rarity: string }
> = {
  low_gravity: {
    id: 'low_gravity',
    name: 'Low Gravity',
    description: 'Plushies bounce & float higher across the arena!',
    rarity: 'rare',
  },
  giant_plushies: {
    id: 'giant_plushies',
    name: 'Giant Plushies',
    description: 'Everyone grows 1.5x bigger with heavier bumps!',
    rarity: 'uncommon',
  },
  ice_floor: {
    id: 'ice_floor',
    name: 'Ice Floor',
    description: 'Slippery arena floor — watch the edges!',
    rarity: 'uncommon',
  },
  bomb_rain: {
    id: 'bomb_rain',
    name: 'Bomb Rain',
    description: 'Ticking bombs rain down from the sky!',
    rarity: 'rare',
  },
  turbo_stamina: {
    id: 'turbo_stamina',
    name: 'Turbo Stamina',
    description: '200 Max Stamina & rapid action recovery!',
    rarity: 'legendary',
  },
};

function resolveActiveChaosCardView(
  id: string | null | undefined,
  explicit?: LiveRenderFrame['activeChaosCard'],
): LiveRenderFrame['activeChaosCard'] {
  if (explicit) return explicit;
  if (!id) return null;
  if (RUST_CHAOS_CARD_META[id]) return RUST_CHAOS_CARD_META[id];
  const localCard = CHAOS_CARDS.find((c) => c.id === id);
  if (localCard) {
    return {
      id: localCard.id,
      name: localCard.name,
      description: localCard.description,
      rarity: localCard.rarity,
    };
  }
  return {
    id,
    name: id.replace(/_/g, ' '),
    description: id.replace(/_/g, ' '),
    rarity: 'rare',
  };
}

function resolveRenderMode(snap: RoomSnapshot): HCGameMode {
  if (snap.mode !== 'party_cup') return snap.mode as HCGameMode;
  if (snap.giant_candy) return 'gummy_candy_rush';
  if (snap.tile_grid || snap.safe_color) return 'color_rush';
  return getMapMeta(snap.map_id as HCMapId)?.mode ?? 'color_rush';
}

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
  const chaosId = options?.chaosCard ?? snap.active_chaos_card ?? options?.activeChaosCard?.id ?? null;
  const activeChaosCard = resolveActiveChaosCardView(chaosId, options?.activeChaosCard ?? null);
  const chaosCard = chaosId ?? activeChaosCard?.id ?? null;

  return {
    isOnline: true,
    mode: resolveRenderMode(snap),
    partyCupMode: snap.mode === 'party_cup',
    mapId: snap.map_id as HCMapId,
    phase: snap.phase,
    safeColor: snap.safe_color ?? null,
    safeIcon: snap.safe_icon ?? null,
    tileGrid: snap.tile_grid ?? null,
    giantCandy: snap.giant_candy
      ? {
          x: snap.giant_candy.position[0],
          y: snap.giant_candy.position[2],
          holderId: snap.giant_candy.carrier_ids?.[0] ?? null,
          carrierIds: snap.giant_candy.carrier_ids ?? [],
          holderCount: snap.giant_candy.holder_count ?? 0,
        }
      : null,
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
    partyCupStandings: snap.party_cup_standings ?? [],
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
