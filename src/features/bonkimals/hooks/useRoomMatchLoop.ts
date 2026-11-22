import React from 'react';
import { burstConfetti } from '../components/ParticleSystem';
import type { KillFeedItem, MatchHudSnapshot } from '../components/MatchHudOverlay';
import { PartyPhysicsEngine } from '../engine/partyPhysicsEngine';
import { DEFAULT_PARTY_ROUND_DURATION_SEC, LocalWasmMatchRunner } from '../lib/localWasmMatchRunner';
import { mapBmPlayerState, mapRoomSnapshotToLiveFrame, mapPhysicsStateToLiveFrame } from '../lib/snapshotToLiveFrame';
import { sound, type SfxName } from '../lib/sound';
import type { PredictedFrame } from '../lib/wasmPrediction';
import { normalizeAccessoryForAvatar, PLUSHIES, type HCSocketAccessoryId } from '../theme';
import type { InputRingBuffer } from '../transport/inputBuffer';
import type { BMPhase, ClientInput, GroundItemSnapshot, HazardSnapshot, RoomSnapshot } from '../transport/roomSnapshot';
import { BMInputFlags } from '../transport/roomSnapshot';
import { HC_CR_ROUNDS, HC_MAPS, HC_WEAPONS, type HCGameMode, type HCMapId, type HCRoomModeChoice, type HCRoomPlayer } from '../types';
import type { LiveRenderFrame } from '../three/dioramaTypes';
import type { LocalEngineInput } from './useBonkimalsInput';
import type { GameRenderState } from '../lib/useGameRenderState';

const BM_PHASE_TO_HUD: Record<BMPhase, string> = {
  lobby: 'WAITING',
  countdown: 'COUNTDOWN',
  scramble: 'SCRAMBLE',
  round_end: 'RESOLVE',
  match_end: 'FINISHED',
};

export function resolveWeaponImpactSfx(itemType: string): SfxName {
  const meta = HC_WEAPONS.find((w) => w.id === itemType);
  if (meta?.sfx) return meta.sfx as SfxName;
  switch (itemType) {
    case 'frying_pan': return 'frying_pan_clang';
    case 'toy_hammer': return 'toy_hammer';
    case 'freeze_gun': return 'freeze_ray';
    case 'taser_gun': return 'taser_zap';
    case 'bomb': return 'bomb_boom';
    case 'water_balloon':
    case 'water_blaster': return 'water_splash';
    default: return 'heavy_slap';
  }
}

export function diffEliminationsToKillFeed(
  prevRoster: ReadonlyArray<{ id: string; name: string; eliminated: boolean }>,
  nextRoster: ReadonlyArray<{ id: string; name: string; eliminated: boolean }>,
  existingFeed: ReadonlyArray<KillFeedItem>,
  nowMs: number,
): KillFeedItem[] {
  const prevById = new Map(prevRoster.map((p) => [p.id, p]));
  let updated: KillFeedItem[] | null = null;
  for (const p of nextRoster) {
    if (!p.eliminated) continue;
    const prev = prevById.get(p.id);
    if (prev && !prev.eliminated) {
      if (!updated) updated = [...existingFeed];
      updated.push({
        id: `kf_${p.id}_${nowMs}`,
        victimId: p.id,
        victimName: p.name,
        cause: 'ring_out',
        timestamp: nowMs,
      });
    }
  }
  if (!updated) return [...existingFeed];
  return updated.slice(-4);
}

export function resolveHeldItemHudMeta(
  heldItem: string | null | undefined,
  groundItems?: ReadonlyArray<GroundItemSnapshot>,
  myId?: string | null,
): { heldItemUses: number | null; heldItemMaxUses: number | null; bombFuseSec: number | null } {
  if (!heldItem) return { heldItemUses: null, heldItemMaxUses: null, bombFuseSec: null };
  const weaponMeta = HC_WEAPONS.find((w) => w.id === heldItem);
  const maxUses = weaponMeta?.defaultUses ?? null;
  const itemSnap = myId ? groundItems?.find((g) => g.held_by === myId || g.item_type === heldItem) : undefined;
  const rawUses = (itemSnap as unknown as { uses_left?: number; ammo?: number } | undefined)?.uses_left
    ?? (itemSnap as unknown as { ammo?: number } | undefined)?.ammo;
  const heldItemUses = typeof rawUses === 'number' && Number.isFinite(rawUses) ? Math.max(0, Math.round(rawUses)) : maxUses;
  const rawFuse = (itemSnap as unknown as { fuse_timer?: number | null } | undefined)?.fuse_timer;
  const bombFuseSec =
    heldItem === 'bomb'
      ? typeof rawFuse === 'number' && Number.isFinite(rawFuse) && rawFuse > 0
        ? Number(rawFuse.toFixed(1))
        : 2.5
      : null;
  return { heldItemUses, heldItemMaxUses: maxUses, bombFuseSec };
}

export function resolveHazardTelegraph(
  mapId: string,
  remainingSec: number,
  hazards?: ReadonlyArray<HazardSnapshot>,
): { labelVi: string; labelEn: string; severity: 'warning' | 'error' } | null {
  if (remainingSec > 29 && remainingSec <= 32) {
    return {
      labelVi: '🔥 Sắp vào Tử Chiến (30s cuối)!',
      labelEn: '🔥 Sudden Death Incoming!',
      severity: 'error',
    };
  }
  const activeTypes = new Set((hazards ?? []).filter((h) => h.active).map((h) => h.hazard_type));
  if (mapId === 'toy_train_station' && (activeTypes.has('train') || activeTypes.has('toy_train') || (remainingSec > 0 && remainingSec % 12 >= 10))) {
    return {
      labelVi: '🚂 CẨN THẬN: Tàu hỏa sắp lao ngang sân!',
      labelEn: '🚂 WARNING: Toy Train approaching!',
      severity: 'error',
    };
  }
  if (mapId === 'steaming_dimsum_table' && (activeTypes.has('steam_vent') || activeTypes.has('moving_lid') || (remainingSec > 0 && remainingSec % 10 >= 8))) {
    return {
      labelVi: '💨 Hơi nước xửng hấp sắp phụt mạnh!',
      labelEn: '💨 Steam Lid burst incoming!',
      severity: 'warning',
    };
  }
  if (mapId === 'floating_ducky_tub' && (activeTypes.has('wave_surge') || (remainingSec > 0 && remainingSec % 14 >= 12))) {
    return {
      labelVi: '🌊 Sóng lớn sắp ập vào bồn tắm!',
      labelEn: '🌊 Big Wave Surge incoming!',
      severity: 'warning',
    };
  }
  return null;
}

export function dispatchOnlineCombatEvent(
  kind: 'item_used' | 'item_picked_up' | 'skill_triggered' | 'round_end',
  payload?: Record<string, unknown>,
): void {
  if (kind === 'item_used') {
    const itemType = typeof payload?.item_type === 'string' ? payload.item_type : '';
    sound.play(resolveWeaponImpactSfx(itemType));
  } else if (kind === 'item_picked_up') {
    sound.play('pickup');
  } else if (kind === 'skill_triggered') {
    const species = typeof payload?.plushie_type === 'string' ? payload.plushie_type : '';
    const def = PLUSHIES.find((p) => p.id === species);
    if (def) sound.playPlushieGrunt(def, 'skill');
  } else if (kind === 'round_end') {
    sound.play('crowd_cheer');
  }
}

export function normalizeBmPhase(phase: BMPhase): string {
  return BM_PHASE_TO_HUD[phase] ?? 'SCRAMBLE';
}

export function resolveBmMapId(mapId: string | undefined, fallback: HCMapId): HCMapId {
  if (mapId && HC_MAPS.some((m) => m.id === mapId)) return mapId as HCMapId;
  return fallback;
}

/**
 * Rotate 2D screen-space movement `(dx, dy)` into world-space `(dx, dy)`
 * relative to the active third-person orbit camera yaw.
 * When `cameraYaw === 0`, `(dx, dy)` is returned unchanged.
 */
export function rotateInputByCameraYaw(
  dx: number,
  dy: number,
  cameraYaw: number,
): { dx: number; dy: number } {
  if (!Number.isFinite(cameraYaw) || Math.abs(cameraYaw) < 1e-5) {
    return { dx, dy };
  }
  const c = Math.cos(cameraYaw);
  const s = Math.sin(cameraYaw);
  return {
    dx: dx * c + dy * s,
    dy: -dx * s + dy * c,
  };
}

export function buildHudFromRoomSnapshot(
  snap: RoomSnapshot,
  myId: string | null,
  activeChaosOverride: MatchHudSnapshot['activeChaosCard'] = null,
): MatchHudSnapshot {
  const phase = normalizeBmPhase(snap.phase);
  const frame = mapRoomSnapshotToLiveFrame(snap, myId, {
    activeChaosCard: activeChaosOverride,
  });
  const snapPlayers = snap.players ?? [];
  const playerById = new Map(snapPlayers.map((p) => [p.id, p]));
  const myPlayer = snapPlayers.find((p) => p.id === myId);
  const myGhost = snap.ghosts?.find((g) => g.player_id === myId);
  const sorted = [...snapPlayers].sort((a, b) => (b.score ?? 0) - (a.score ?? 0));
  const placements =
    snap.podium && snap.podium.length > 0
      ? snap.podium.map((p) => {
          const sp = playerById.get(p.player_id);
          return {
            player_id: p.player_id,
            display_name: p.name,
            score: p.score,
            safe_rounds: p.round_wins,
            rank: p.placement,
            plushie_type: sp?.plushie_type ?? p.plushie_type,
            color: sp?.color ?? null,
            accessory: sp?.accessory ?? 'none',
          };
        })
      : sorted.map((p, i) => ({
          player_id: p.id,
          display_name: p.name,
          score: p.score,
          safe_rounds: p.round_wins,
          rank: i + 1,
          plushie_type: p.plushie_type,
          color: p.color ?? null,
          accessory: p.accessory ?? 'none',
        }));

  const myEliminated = !!(
    myPlayer?.is_eliminated ||
    myPlayer?.state === 'eliminated' ||
    myPlayer?.state === 'ghost'
  );
  const myKoRemaining = myPlayer?.ko_remaining ?? 0;
  const isMyMashState = Boolean(
    myPlayer &&
      !myEliminated &&
      (myKoRemaining > 0 ||
        myPlayer.state === 'stunned' ||
        myPlayer.state === 'ragdoll' ||
        myPlayer.state === 'carried' ||
        myPlayer.state === 'ko_front' ||
        myPlayer.state === 'ko_back' ||
        myPlayer.state === 'ko_side'),
  );
  const mashRem = myKoRemaining > 0 ? myKoRemaining : 1.5;
  const mash = isMyMashState
    ? {
        presses: Math.min(8, Math.max(0, Math.round((4.0 - Math.min(4.0, mashRem)) * 2))),
        required: 8,
        remaining: Number(mashRem.toFixed(1)),
      }
    : null;

  const kz = snap.knockout_zone;
  const spanX = kz ? Math.max(2, kz.max_x - kz.min_x) : 12;
  const zoneShrinkPercent = kz ? Math.max(0, Math.min(80, Math.round((1 - spanX / 12) * 100))) : 0;
  const waterAlert = Boolean(kz && kz.water_level > -1.1);
  const remainingSec = Math.max(0, Math.ceil(snap.round_time_remaining ?? 0));
  const aliveCount = snapPlayers.filter(
    (p) => !p.is_eliminated && p.state !== 'eliminated' && p.state !== 'ghost',
  ).length;
  const winnerPlayer = snap.winner_id
    ? snapPlayers.find((p) => p.id === snap.winner_id)
    : sorted[0];

  return {
    mode: frame.mode,
    partyCupMode: snap.mode === 'party_cup',
    phase,
    roundNumber: snap.round_number ?? 1,
    maxRounds: snap.max_rounds ?? HC_CR_ROUNDS,
    safeColor: frame.safeColor,
    safeIcon: frame.safeIcon ?? null,
    remainingSec,
    countdownSec: phase === 'COUNTDOWN' ? remainingSec : null,
    chaosCard: frame.chaosCard ?? null,
    activeChaosCard: frame.activeChaosCard ?? null,
    mash,
    eliminated: myEliminated,
    hauntCooldownSec: myGhost ? Math.ceil(myGhost.haunt_cooldown) : 0,
    stamina: myPlayer?.stamina ?? 100,
    maxStamina: myPlayer?.max_stamina ?? 100,
    dizzy: myPlayer?.dizzy ?? 0,
    koRemaining: myPlayer?.ko_remaining ?? 0,
    heldItem: myPlayer?.held_item ?? null,
    ...resolveHeldItemHudMeta(myPlayer?.held_item ?? null, snap.ground_items, myId),
    hazardTelegraph:
      phase === 'SCRAMBLE'
        ? resolveHazardTelegraph(snap.map_id, remainingSec, snap.hazards)
        : null,
    grabLeft: Boolean(myPlayer?.grab_left_active),
    grabRight: Boolean(myPlayer?.grab_right_active),
    teamScores: snap.team_scores ?? [0, 0],
    giantCandyHolders: snap.giant_candy?.holder_count ?? 0,
    zoneShrinkPercent,
    waterAlert,
    partyCupStandings: snap.party_cup_standings ?? [],
    placements,
    aliveCount,
    totalCount: snapPlayers.length,
    roundWinnerId: phase === 'RESOLVE' ? (winnerPlayer?.id ?? null) : null,
    roundWinnerName: phase === 'RESOLVE' ? (winnerPlayer?.name ?? null) : null,
    playerRoster: sorted.map((p) => ({
      id: p.id,
      name: p.name,
      plushieId: p.plushie_type,
      score: p.score ?? 0,
      roundWins: p.round_wins ?? 0,
      eliminated: Boolean(p.is_eliminated || p.state === 'eliminated' || p.state === 'ghost'),
      dizzy: p.dizzy ?? 0,
      isBot: Boolean(p.is_bot),
    })),
  };
}

function hudToRenderState(hud: MatchHudSnapshot): Partial<GameRenderState> {
  return {
    ...hud,
    placements: (hud.placements ?? []).map((p, idx) => ({
      player_id: p.player_id,
      display_name: p.display_name ?? p.player_id,
      score: p.score ?? 0,
      safe_rounds: p.safe_rounds ?? 0,
      rank: p.rank ?? idx + 1,
      plushie_type: p.plushie_type,
      color: p.color ?? null,
      accessory: p.accessory ?? 'none',
    })),
    playerRoster: (hud.playerRoster ?? []).map((r) => ({
      ...r,
      isBot: Boolean(r.isBot),
    })),
  };
}

interface UseRoomMatchLoopOptions {
  isLocalBotRoom: boolean;
  socketStatus: string;
  inActiveMatch: boolean;
  paused?: boolean;
  predictionReady: boolean;
  reducedMotion: boolean;
  skillsEnabled: boolean;
  selectedPlushieId: string;
  selectedColor: string | null;
  selectedAccessory: HCSocketAccessoryId;
  selectedMapId: HCMapId;
  arenaScale?: number;
  meId: string | null;
  arenaContainerRef: React.RefObject<HTMLDivElement | null>;
  liveFrameRef: React.MutableRefObject<LiveRenderFrame | null>;
  inputRef: React.MutableRefObject<LocalEngineInput>;
  myPlayerIdRef: React.MutableRefObject<string | null>;
  socketInputBufferRef: React.MutableRefObject<InputRingBuffer | undefined>;
  cameraYawRef?: React.MutableRefObject<number>;
  getInterpolated: () => RoomSnapshot | null;
  predictFrame: (
    move: { dx: number; dy: number },
    dtSeconds: number,
    flags?: number,
    lookYaw?: number,
    onFixedStep?: (input: ClientInput) => void,
  ) => PredictedFrame | null;
  sendClientInput: (input: ClientInput) => void;
  sendRawInput: (flags: number, dx: number, dy: number, lookYaw?: number) => void;
  pollCombinedInput: () => { dx: number; dy: number; flags: number };
  rumble: (kind: 'hit' | 'ko' | 'explosion' | 'grab' | 'throw' | 'slap' | 'charged_punch') => boolean;
  stopRumble?: () => boolean;
  setRenderState: (next: Partial<GameRenderState>) => void;
  onLocalMatchStarted: () => void;
}

export function useRoomMatchLoop(opts: UseRoomMatchLoopOptions) {
  const {
    isLocalBotRoom, socketStatus, inActiveMatch, paused = false, predictionReady, reducedMotion,
    skillsEnabled, selectedPlushieId, selectedColor, selectedAccessory, selectedMapId, arenaScale = 1.0,
    meId, arenaContainerRef, liveFrameRef, inputRef, myPlayerIdRef, cameraYawRef,
    getInterpolated, predictFrame, sendClientInput, sendRawInput,     pollCombinedInput,
    rumble,
    stopRumble,
    setRenderState,
    onLocalMatchStarted,
  } = opts;

  const camYawRef = React.useRef(cameraYawRef);
  camYawRef.current = cameraYawRef;
  React.useEffect(() => {
    engineRef.current?.setArenaScale(arenaScale);
  }, [arenaScale]);
  const pausedRef = React.useRef(paused);
  pausedRef.current = paused;

  const engineRef = React.useRef<PartyPhysicsEngine | null>(null);
  const wasmRunnerRef = React.useRef<LocalWasmMatchRunner | null>(null);
  const localMatchGenRef = React.useRef<number>(0);
  const rafSimRef = React.useRef<number>(0);
  const rafOnlineRef = React.useRef<number>(0);
  const prevDizzyRef = React.useRef<number>(0);
  const prevKoRef = React.useRef<number>(0);
  const prevGrabRef = React.useRef(false);
  const prevThrowRef = React.useRef(false);
  const stopRumbleRef = React.useRef(stopRumble);
  stopRumbleRef.current = stopRumble;

  const selRef = React.useRef({ selectedPlushieId, selectedColor, selectedAccessory, selectedMapId });
  selRef.current = { selectedPlushieId, selectedColor, selectedAccessory, selectedMapId };
  const interpRef = React.useRef(getInterpolated);
  interpRef.current = getInterpolated;
  const predictRef = React.useRef(predictFrame);
  predictRef.current = predictFrame;
  const sendClientRef = React.useRef(sendClientInput);
  sendClientRef.current = sendClientInput;
  const sendRawRef = React.useRef(sendRawInput);
  sendRawRef.current = sendRawInput;
  const pollRef = React.useRef(pollCombinedInput);
  pollRef.current = pollCombinedInput;
  const inMatchRef = React.useRef(inActiveMatch);
  inMatchRef.current = inActiveMatch;
  const predReadyRef = React.useRef(predictionReady);
  predReadyRef.current = predictionReady;

  const stopOnlineRaf = React.useCallback(() => {
    if (rafOnlineRef.current) {
      cancelAnimationFrame(rafOnlineRef.current);
      rafOnlineRef.current = 0;
    }
  }, []);

  const stopLocalSimulation = React.useCallback(() => {
    localMatchGenRef.current += 1;
    if (rafSimRef.current) {
      cancelAnimationFrame(rafSimRef.current);
      rafSimRef.current = 0;
    }
    if (wasmRunnerRef.current) {
      wasmRunnerRef.current.dispose();
      wasmRunnerRef.current = null;
    }
    if (engineRef.current) {
      engineRef.current.dispose();
      engineRef.current = null;
    }
  }, []);

  React.useEffect(() => () => {
    stopOnlineRaf();
    stopLocalSimulation();
  }, [stopOnlineRaf, stopLocalSimulation]);

  // Online RAF interpolation + WASM prediction
  React.useEffect(() => {
    if (isLocalBotRoom || socketStatus !== 'connected') {
      stopOnlineRaf();
      return;
    }

    let running = true;
    let lastTime = performance.now();
    let lastFallbackSend = 0;
    let lastLookYaw = 0;

    const renderLoop = () => {
      if (!running) return;
      const nowMs = performance.now();
      const dtSec = Math.min(0.1, Math.max(0.0005, (nowMs - lastTime) / 1000));
      lastTime = nowMs;

      const polled = pollRef.current();
      const camYaw = camYawRef.current?.current ?? 0;
      const { dx, dy } = rotateInputByCameraYaw(polled.dx, polled.dy, camYaw);
      const flags = polled.flags;
      if (Math.hypot(dx, dy) > 0.05) lastLookYaw = Math.atan2(dx, dy);

      const snap = interpRef.current();
      if (snap) {
        const myId = myPlayerIdRef.current;
        const mapId = resolveBmMapId(snap.map_id, selRef.current.selectedMapId);
        const frame = mapRoomSnapshotToLiveFrame(snap, myId);
        frame.mapId = mapId;

        const meSnap = snap.players.find((p) => p.id === myId);
        if (meSnap) {
          const dizzy = meSnap.dizzy ?? 0;
          const ko = meSnap.ko_remaining ?? 0;
          if (ko > 0 && prevKoRef.current <= 0) rumble('ko');
          else if (dizzy - prevDizzyRef.current >= 15) rumble('hit');
          prevDizzyRef.current = dizzy;
          prevKoRef.current = ko;
        }

        const curGrab = (flags & (BMInputFlags.GRAB_LEFT | BMInputFlags.GRAB_RIGHT)) !== 0;
        const curThrow = (flags & BMInputFlags.THROW) !== 0;
        if (curGrab && !prevGrabRef.current) rumble('grab');
        if (curThrow && !prevThrowRef.current) rumble('throw');
        prevGrabRef.current = curGrab;
        prevThrowRef.current = curThrow;

        let predicted: PredictedFrame | null = null;
        if (predReadyRef.current && myId) {
          predicted = predictRef.current({ dx, dy }, dtSec, flags, lastLookYaw, (inp) => {
            if (inMatchRef.current) sendClientRef.current(inp);
          });
        } else if (inMatchRef.current && nowMs - lastFallbackSend >= 50) {
          lastFallbackSend = nowMs;
          sendRawRef.current(flags, dx, dy, lastLookYaw);
        }

        frame.players = frame.players.map((p) => {
          if (!p.isMe) return p;
          const custom = {
            ...p,
            plushieId: selRef.current.selectedPlushieId,
            color: selRef.current.selectedColor,
            accessory: selRef.current.selectedAccessory,
          };
          if (predicted && !p.eliminated && p.actionState !== 'ghost') {
            const predSpeed = Math.hypot(predicted.vx, predicted.vz);
            const resolvedYaw =
              Math.abs(predicted.look_yaw) > 1e-4
                ? predicted.look_yaw
                : predSpeed > 0.05
                  ? Math.atan2(predicted.vx, predicted.vz)
                  : custom.yaw;
            return {
              ...custom,
              x: predicted.x,
              y: predicted.z,
              z: predicted.y,
              vx: predicted.vx,
              vy: predicted.vz,
              yaw: resolvedYaw,
              stamina: predicted.stamina,
              actionState: mapBmPlayerState(predicted.state),
              rig_poses: predicted.rig_poses ?? custom.rig_poses,
              rigPoses: predicted.rig_poses ?? custom.rigPoses,
              muscleStrength: predicted.muscle_strength ?? custom.muscleStrength,
            };
          }
          return custom;
        });

        liveFrameRef.current = frame;
      }

      rafOnlineRef.current = requestAnimationFrame(renderLoop);
    };

    rafOnlineRef.current = requestAnimationFrame(renderLoop);
    return () => {
      running = false;
      stopOnlineRaf();
    };
  }, [isLocalBotRoom, socketStatus, stopOnlineRaf, liveFrameRef, myPlayerIdRef, rumble, stopRumble]);

  const startLocalMatch = React.useCallback(
    (
      lobbyMode: HCRoomModeChoice,
      mapId: HCMapId,
      players: HCRoomPlayer[],
      teamMode: boolean,
      botCount: number,
      options?: { maxRounds?: number; roundDurationSec?: number; botDifficulty?: string; chaosEnabled?: boolean },
    ) => {
      stopLocalSimulation();
      const myDef = PLUSHIES.find((p) => p.id === selectedPlushieId) ?? PLUSHIES[0];
      const botSpecies = ['mochi', 'com', 'bong', 'miu', 'bep', 'hatde', 'bu'];
      const baseHumans = players.filter((p) => !p.is_bot);
      const effectiveHumans = baseHumans.length > 0 ? baseHumans : players;
      const totalBots = Math.max(1, Math.min(7, botCount || 3));
      const simPlayers = [
        ...effectiveHumans.map((p, i) => {
          const isMe = p.player_id === meId;
          const pId = isMe ? selectedPlushieId : botSpecies[i % botSpecies.length];
          const pDef = PLUSHIES.find((x) => x.id === pId) ?? myDef;
          return {
            id: p.player_id,
            name: p.display_name,
            plushieId: pId,
            color: isMe ? (selectedColor ?? pDef.color) : pDef.color,
            accessory: normalizeAccessoryForAvatar(isMe ? selectedAccessory : 'none'),
            teamId: teamMode || lobbyMode === 'gummy_candy_rush' ? (p.team_id === 1 ? ('blue' as const) : ('red' as const)) : null,
            isHost: p.is_host,
            isLocal: isMe,
            isBot: false,
          };
        }),
        ...Array.from({ length: totalBots }, (_, idx) => {
          const sp = botSpecies[(idx + 1) % botSpecies.length];
          const pDef = PLUSHIES.find((x) => x.id === sp) ?? myDef;
          return {
            id: `bot_${idx + 1}`,
            name: `${pDef.name} Bot`,
            plushieId: sp,
            color: pDef.color,
            accessory: 'none' as const,
            teamId: teamMode || lobbyMode === 'gummy_candy_rush' ? ((idx + 1) % 2 === 0 ? ('red' as const) : ('blue' as const)) : null,
            isHost: false,
            isLocal: false,
            isBot: true,
          };
        }),
      ];

      const effectiveMaxRounds = Math.max(1, Math.min(9, options?.maxRounds ?? HC_CR_ROUNDS));
      const matchGen = localMatchGenRef.current;

      const startPartyPhysicsFallback = () => {
        if (matchGen !== localMatchGenRef.current) return;
        const engine = new PartyPhysicsEngine(
          lobbyMode as HCGameMode,
          mapId,
          simPlayers,
          meId ?? 'guest_player',
          effectiveMaxRounds,
          {
            botDifficulty: options?.botDifficulty,
            chaosEnabled: options?.chaosEnabled,
          },
        );
        engine.setArenaScale(arenaScale);
        engine.startMatch();
        engineRef.current = engine;
        liveFrameRef.current = mapPhysicsStateToLiveFrame(engine.getState(), meId);
        onLocalMatchStarted();
        sound.play('go');

        let lastTs = performance.now();
        let lastHudSync = 0;
        let prevPhase = '';

        const stepLoop = (now: number) => {
          if (matchGen !== localMatchGenRef.current || engineRef.current !== engine) return;
          const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
          lastTs = now;
          if (pausedRef.current) {
            rafSimRef.current = requestAnimationFrame(stepLoop);
            return;
          }
          pollRef.current();
          const camYaw = camYawRef.current?.current ?? 0;
          const rotatedMove = rotateInputByCameraYaw(inputRef.current.dx, inputRef.current.dy, camYaw);

          engine.setLocalInput({
            ...inputRef.current,
            dx: rotatedMove.dx,
            dy: rotatedMove.dy,
            skill: skillsEnabled ? inputRef.current.skill : false,
          });
          engine.step(dt);

          const st = engine.getState();
          liveFrameRef.current = mapPhysicsStateToLiveFrame(st, meId);

          if (now - lastHudSync >= 200 || st.phase !== prevPhase) {
            lastHudSync = now;
            prevPhase = st.phase;
            const remainingTicks = Math.max(0, st.phaseEndsAt - engine.getTick());
            const remainingSec = Math.ceil(remainingTicks / 60);
            const allPlayers = Array.from(st.players.values());
            const sorted = [...allPlayers].sort((a, b) => (b.safeRounds - a.safeRounds) || (b.score - a.score));
            const me = meId ? st.players.get(meId) : undefined;
            const aliveCount = allPlayers.filter((p) => p.connected && !p.eliminated).length;
            const spanX = Math.max(2, st.knockoutZone.maxX - st.knockoutZone.minX);
            const zoneShrinkPercent = Math.max(0, Math.min(80, Math.round((1 - spanX / 11) * 100)));
            setRenderState({
              mode: st.mode === 'party_cup' ? 'color_rush' : st.mode,
              partyCupMode: st.mode === 'party_cup',
              phase: st.phase,
              roundNumber: st.roundNumber,
              maxRounds: st.maxRounds,
              safeColor: st.safeColor,
              safeIcon: null,
              remainingSec,
              countdownSec: st.phase === 'COUNTDOWN' ? remainingSec : null,
              chaosCard: st.chaosCard,
              activeChaosCard: st.activeChaosCard
                ? { id: st.activeChaosCard.id, name: st.activeChaosCard.name, description: st.activeChaosCard.description, rarity: st.activeChaosCard.rarity }
                : null,
              mash: me && !me.eliminated && (me.actionState === 'stunned' || Boolean(me.isBeingCarried))
                ? { presses: me.mashPresses, required: me.mashRequired, remaining: me.mashRemaining }
                : null,
              eliminated: !!me?.eliminated,
              hauntCooldownSec: me?.eliminated ? Math.ceil(me.hauntCooldown) : 0,
              stamina: me?.stamina ?? 100,
              maxStamina: 100,
              dizzy: me && me.dizzyUntil > 0 ? Math.min(100, Math.round(me.dizzyUntil * 40)) : 0,
              koRemaining: 0,
              heldItem: me && me.heldItem !== 'none' ? me.heldItem : null,
              grabLeft: me?.actionState === 'grab' || me?.actionState === 'grab_l',
              grabRight: me?.actionState === 'grab' || me?.actionState === 'grab_r',
              zoneShrinkPercent,
              killFeed: [...st.killFeed],
              roundWinnerId: st.roundWinnerId,
              roundWinnerName: st.roundWinnerName,
              aliveCount,
              totalCount: allPlayers.length,
              playerRoster: sorted.map((p) => ({
                id: p.id,
                name: p.name,
                plushieId: p.plushieId,
                score: p.score,
                roundWins: p.safeRounds,
                eliminated: p.eliminated,
                dizzy: p.dizzyUntil > 0 ? Math.min(100, Math.round(p.dizzyUntil * 40)) : 0,
                isBot: Boolean(p.isBot),
              })),
              placements: sorted.map((p, idx) => ({
                player_id: p.id,
                display_name: p.name,
                score: p.score,
                safe_rounds: p.safeRounds,
                rank: idx + 1,
              })),
            });
          }

          if (st.phase !== 'FINISHED') {
            rafSimRef.current = requestAnimationFrame(stepLoop);
          } else {
            sound.play('finish');
            if (!reducedMotion && arenaContainerRef.current) {
              burstConfetti(arenaContainerRef.current, 72);
            }
          }
        };

        rafSimRef.current = requestAnimationFrame(stepLoop);
      };

      void LocalWasmMatchRunner.create({
        mode: lobbyMode,
        mapId,
        meId: meId ?? 'guest_player',
        maxRounds: effectiveMaxRounds,
        roundDurationSec: options?.roundDurationSec ?? DEFAULT_PARTY_ROUND_DURATION_SEC,
        teamMode,
        botDifficulty: options?.botDifficulty,
        players: simPlayers.map((p) => ({
          id: p.id,
          name: p.name,
          plushieId: p.plushieId,
          color: p.color,
          accessory: p.accessory,
          teamId: p.teamId === 'blue' ? 1 : p.teamId === 'red' ? 0 : null,
          isHost: p.isHost,
          isLocal: p.isLocal,
          isBot: p.isBot,
        })),
      })
        .then((runner) => {
          if (matchGen !== localMatchGenRef.current) {
            runner.dispose();
            return;
          }
          wasmRunnerRef.current = runner;

          const initial = runner.step(1 / 60);
          if (initial) {
            liveFrameRef.current = initial.liveFrame;
            setRenderState(hudToRenderState(initial.hud));
          }
          onLocalMatchStarted();
          sound.play('go');

          let lastTs = performance.now();
          let lastHudSync = 0;
          let prevPhase = initial?.hud.phase ?? '';
          let prevRoundNumber = initial?.hud.roundNumber ?? 1;
          let prevRoster = initial?.hud.playerRoster ?? [];
          let activeKillFeed: KillFeedItem[] = [];
          let impactSeq = 0;
          let lastLookYaw = 0;

          const stepWasmLoop = (now: number) => {
            if (matchGen !== localMatchGenRef.current || wasmRunnerRef.current !== runner) return;
            const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
            lastTs = now;
            if (pausedRef.current) {
              rafSimRef.current = requestAnimationFrame(stepWasmLoop);
              return;
            }

            const polled = pollRef.current();
            const camYaw = camYawRef.current?.current ?? 0;
            const { dx, dy } = rotateInputByCameraYaw(polled.dx, polled.dy, camYaw);
            const flags = skillsEnabled ? polled.flags : polled.flags & ~BMInputFlags.SKILL;
            if (Math.hypot(dx, dy) > 0.05) lastLookYaw = Math.atan2(dx, dy);

            runner.setLocalInput(dx, dy, flags, lastLookYaw);
            const out = runner.step(dt);
            if (!out) return;

            let hitStopSec = 0;
            let trauma = 0;

            for (const ev of out.events) {
              if (ev && typeof ev === 'object') {
                if ('HitPause' in ev) {
                  const hp = (ev as { HitPause?: { duration_ms?: number } }).HitPause;
                  hitStopSec = Math.max(hitStopSec, Math.min(0.12, (hp?.duration_ms ?? 60) / 1000));
                  rumble('hit');
                } else if ('ScreenShake' in ev) {
                  const shake = (ev as { ScreenShake?: { intensity?: number } }).ScreenShake;
                  const intensity = shake?.intensity ?? 0.35;
                  trauma = Math.max(trauma, Math.min(0.85, intensity));
                  rumble(intensity >= 0.7 ? 'explosion' : 'hit');
                } else if ('ItemUsed' in ev) {
                  const used = (ev as { ItemUsed?: { item_type?: string } }).ItemUsed;
                  sound.play(resolveWeaponImpactSfx(used?.item_type ?? ''));
                } else if ('ItemPickedUp' in ev) {
                  sound.play('pickup');
                } else if ('SkillTriggered' in ev) {
                  const sk = (ev as { SkillTriggered?: { plushie_type?: string } }).SkillTriggered;
                  if (sk?.plushie_type) {
                    const def = PLUSHIES.find((p) => p.id === sk.plushie_type);
                    if (def) sound.playPlushieGrunt(def, 'skill');
                  }
                } else if ('RoundEnd' in ev) {
                  sound.play('crowd_cheer');
                }
              }
            }

            if (hitStopSec > 0 || trauma > 0) {
              impactSeq += 1;
              out.liveFrame.impactPulse = { seq: impactSeq, hitStopSec, trauma };
            }
            liveFrameRef.current = out.liveFrame;

            if (out.hud.roundNumber !== prevRoundNumber) {
              prevRoundNumber = out.hud.roundNumber;
              activeKillFeed = [];
            }
            const nextRoster = out.hud.playerRoster ?? [];
            const nextFeed = diffEliminationsToKillFeed(prevRoster, nextRoster, activeKillFeed, now);
            const feedChanged = nextFeed.length !== activeKillFeed.length;
            if (feedChanged) {
              activeKillFeed = nextFeed;
              sound.play('ko_ding');
            }
            prevRoster = nextRoster;
            out.hud.killFeed = activeKillFeed;

            if (out.hud.koRemaining > 0 && prevKoRef.current <= 0) {
              rumble('ko');
            }
            prevKoRef.current = out.hud.koRemaining;

            if (now - lastHudSync >= 200 || out.hud.phase !== prevPhase || feedChanged) {
              lastHudSync = now;
              prevPhase = out.hud.phase;
              setRenderState(hudToRenderState(out.hud));
            }

            if (out.hud.phase !== 'FINISHED') {
              rafSimRef.current = requestAnimationFrame(stepWasmLoop);
            } else {
              sound.play('finish');
              if (!reducedMotion && arenaContainerRef.current) {
                burstConfetti(arenaContainerRef.current, 72);
              }
            }
          };

          rafSimRef.current = requestAnimationFrame(stepWasmLoop);
        })
        .catch(() => {
          startPartyPhysicsFallback();
        });
    },
    [
      arenaContainerRef, arenaScale, inputRef, liveFrameRef, meId, onLocalMatchStarted, reducedMotion,
      rumble, selectedAccessory, selectedColor, selectedPlushieId, setRenderState, skillsEnabled,
      stopLocalSimulation,
    ],
  );

  return { startLocalMatch, stopLocalSimulation };
}
