import React from 'react';
import { burstConfetti } from '../components/ParticleSystem';
import type { MatchHudSnapshot } from '../components/MatchHudOverlay';
import { PartyPhysicsEngine } from '../engine/partyPhysicsEngine';
import { mapBmPlayerState, mapRoomSnapshotToLiveFrame, mapPhysicsStateToLiveFrame } from '../lib/snapshotToLiveFrame';
import { sound } from '../lib/sound';
import type { PredictedFrame } from '../lib/wasmPrediction';
import { normalizeAccessoryForAvatar, PLUSHIES, type HCSocketAccessoryId } from '../theme';
import type { InputRingBuffer } from '../transport/inputBuffer';
import type { BMPhase, ClientInput, RoomSnapshot } from '../transport/roomSnapshot';
import { HC_CR_ROUNDS, HC_MAPS, type HCGameMode, type HCMapId, type HCRoomModeChoice, type HCRoomPlayer } from '../types';
import type { LiveRenderFrame } from '../three/dioramaTypes';
import type { LocalEngineInput } from './useBonkimalsInput';

const BM_PHASE_TO_HUD: Record<BMPhase, string> = {
  lobby: 'WAITING',
  countdown: 'COUNTDOWN',
  scramble: 'SCRAMBLE',
  round_end: 'RESOLVE',
  match_end: 'FINISHED',
};

export function normalizeBmPhase(phase: BMPhase): string {
  return BM_PHASE_TO_HUD[phase] ?? 'SCRAMBLE';
}

export function resolveBmMapId(mapId: string | undefined, fallback: HCMapId): HCMapId {
  if (mapId && HC_MAPS.some((m) => m.id === mapId)) return mapId as HCMapId;
  return fallback;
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
  const myPlayer = snapPlayers.find((p) => p.id === myId);
  const myGhost = snap.ghosts?.find((g) => g.player_id === myId);
  const sorted = [...snapPlayers].sort((a, b) => (b.score ?? 0) - (a.score ?? 0));
  const placements =
    snap.podium && snap.podium.length > 0
      ? snap.podium.map((p) => ({
          player_id: p.player_id,
          display_name: p.name,
          score: p.score,
          safe_rounds: p.round_wins,
          rank: p.placement,
        }))
      : sorted.map((p, i) => ({
          player_id: p.id,
          display_name: p.name,
          score: p.score,
          safe_rounds: p.round_wins,
          rank: i + 1,
        }));

  const kz = snap.knockout_zone;
  const spanX = kz ? Math.max(2, kz.max_x - kz.min_x) : 12;
  const zoneShrinkPercent = kz ? Math.max(0, Math.min(80, Math.round((1 - spanX / 12) * 100))) : 0;
  const waterAlert = Boolean(kz && kz.water_level > -1.1);

  return {
    mode: frame.mode,
    partyCupMode: snap.mode === 'party_cup',
    phase,
    roundNumber: snap.round_number ?? 1,
    maxRounds: snap.max_rounds ?? HC_CR_ROUNDS,
    safeColor: frame.safeColor,
    safeIcon: frame.safeIcon ?? null,
    remainingSec: Math.max(0, Math.ceil(snap.round_time_remaining ?? 0)),
    chaosCard: frame.chaosCard ?? null,
    activeChaosCard: frame.activeChaosCard ?? null,
    mash: null,
    eliminated: !!(myPlayer?.is_eliminated || myPlayer?.state === 'eliminated' || myPlayer?.state === 'ghost'),
    hauntCooldownSec: myGhost ? Math.ceil(myGhost.haunt_cooldown) : 0,
    stamina: myPlayer?.stamina ?? 100,
    maxStamina: myPlayer?.max_stamina ?? 100,
    dizzy: myPlayer?.dizzy ?? 0,
    koRemaining: myPlayer?.ko_remaining ?? 0,
    heldItem: myPlayer?.held_item ?? null,
    grabLeft: Boolean(myPlayer?.grab_left_active),
    grabRight: Boolean(myPlayer?.grab_right_active),
    teamScores: snap.team_scores ?? [0, 0],
    giantCandyHolders: snap.giant_candy?.holder_count ?? 0,
    zoneShrinkPercent,
    waterAlert,
    partyCupStandings: snap.party_cup_standings ?? [],
    placements,
  };
}

interface UseRoomMatchLoopOptions {
  isLocalBotRoom: boolean;
  socketStatus: string;
  inActiveMatch: boolean;
  predictionReady: boolean;
  reducedMotion: boolean;
  skillsEnabled: boolean;
  selectedPlushieId: string;
  selectedColor: string | null;
  selectedAccessory: HCSocketAccessoryId;
  selectedMapId: HCMapId;
  meId: string | null;
  arenaContainerRef: React.RefObject<HTMLDivElement | null>;
  liveFrameRef: React.MutableRefObject<LiveRenderFrame | null>;
  inputRef: React.MutableRefObject<LocalEngineInput>;
  myPlayerIdRef: React.MutableRefObject<string | null>;
  socketInputBufferRef: React.MutableRefObject<InputRingBuffer | undefined>;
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
  rumble: (kind: 'hit' | 'ko' | 'explosion') => boolean;
  setHud: React.Dispatch<React.SetStateAction<MatchHudSnapshot | null>>;
  onLocalMatchStarted: () => void;
}

export function useRoomMatchLoop(opts: UseRoomMatchLoopOptions) {
  const {
    isLocalBotRoom, socketStatus, inActiveMatch, predictionReady, reducedMotion,
    skillsEnabled, selectedPlushieId, selectedColor, selectedAccessory, selectedMapId,
    meId, arenaContainerRef, liveFrameRef, inputRef, myPlayerIdRef,
    getInterpolated, predictFrame, sendClientInput, sendRawInput, pollCombinedInput,
    rumble, setHud, onLocalMatchStarted,
  } = opts;

  const engineRef = React.useRef<PartyPhysicsEngine | null>(null);
  const rafSimRef = React.useRef<number>(0);
  const rafOnlineRef = React.useRef<number>(0);
  const prevDizzyRef = React.useRef<number>(0);
  const prevKoRef = React.useRef<number>(0);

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
    if (rafSimRef.current) {
      cancelAnimationFrame(rafSimRef.current);
      rafSimRef.current = 0;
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

      const { dx, dy, flags } = pollRef.current();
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
  }, [isLocalBotRoom, socketStatus, stopOnlineRaf, liveFrameRef, myPlayerIdRef, rumble]);

  const startLocalMatch = React.useCallback(
    (
      lobbyMode: HCRoomModeChoice,
      mapId: HCMapId,
      players: HCRoomPlayer[],
      teamMode: boolean,
      botCount: number,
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
          };
        }),
      ];

      const engine = new PartyPhysicsEngine(
        lobbyMode as HCGameMode,
        mapId,
        simPlayers,
        meId ?? 'guest_player',
        HC_CR_ROUNDS,
      );
      engine.startMatch();
      engineRef.current = engine;
      onLocalMatchStarted();
      sound.play('go');

      let lastTs = performance.now();
      let lastHudSync = 0;
      let prevPhase = '';

      const stepLoop = (now: number) => {
        const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
        lastTs = now;
        pollRef.current();

        engine.setLocalInput({
          ...inputRef.current,
          skill: skillsEnabled ? inputRef.current.skill : false,
        });
        engine.step(dt);

        const st = engine.getState();
        liveFrameRef.current = mapPhysicsStateToLiveFrame(st, meId);

        if (now - lastHudSync >= 200 || st.phase !== prevPhase) {
          lastHudSync = now;
          prevPhase = st.phase;
          const remainingTicks = Math.max(0, st.phaseEndsAt - engine.getTick());
          const sorted = Array.from(st.players.values()).sort((a, b) => b.score - a.score);
          const me = meId ? st.players.get(meId) : undefined;
          setHud({
            mode: st.mode === 'party_cup' ? 'color_rush' : st.mode,
            partyCupMode: st.mode === 'party_cup',
            phase: st.phase,
            roundNumber: st.roundNumber,
            maxRounds: st.maxRounds,
            safeColor: st.safeColor,
            safeIcon: null,
            remainingSec: Math.ceil(remainingTicks / 60),
            chaosCard: st.chaosCard,
            activeChaosCard: st.activeChaosCard
              ? { id: st.activeChaosCard.id, name: st.activeChaosCard.name, description: st.activeChaosCard.description, rarity: st.activeChaosCard.rarity }
              : null,
            mash: me && !me.eliminated && (me.actionState === 'stunned' || me.carriedPlayerId)
              ? { presses: me.mashPresses, required: me.mashRequired, remaining: me.mashRemaining }
              : null,
            eliminated: !!me?.eliminated,
            hauntCooldownSec: me?.eliminated ? Math.ceil(me.hauntCooldown) : 0,
            stamina: me?.stamina ?? 100,
            maxStamina: 100,
            dizzy: me && me.dizzyUntil > 0 ? Math.min(100, Math.round(me.dizzyUntil * 40)) : 0,
            koRemaining: 0,
            heldItem: me && me.heldItem !== 'none' ? me.heldItem : null,
            grabLeft: me?.actionState === 'grab',
            grabRight: me?.actionState === 'grab',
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
    },
    [
      arenaContainerRef, inputRef, liveFrameRef, meId, onLocalMatchStarted, reducedMotion,
      selectedAccessory, selectedColor, selectedPlushieId, setHud, skillsEnabled, stopLocalSimulation,
    ],
  );

  return { startLocalMatch, stopLocalSimulation };
}
