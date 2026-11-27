import React from 'react';
import { Alert, Box } from '@mui/material';
import { useTheme } from '@mui/material/styles';
import { useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '@/lib/auth-context';
import { useLanguage } from '@/lib/language-context';
import { getApiErrorMessage } from '@/services/api';
import { leaveBonkimalsRoom } from '../api/bonkimalsApi';
import type { ActiveEmoteToast } from '../components/EmoteWheelHud';
import { buildDisplayRoster, LobbySettingsPanel } from '../components/LobbySettingsPanel';
import { MatchHudOverlay, type MatchHudSnapshot } from '../components/MatchHudOverlay';
import { BonkimalsMatchOverlays } from '../components/BonkimalsMatchOverlays';
import { burstConfetti } from '../components/ParticleSystem';
import { isTutorialCompleted } from '../components/BonkimalsTutorialModal';
import {
  RoomStageLayer,
  type LobbyLineupPlayer,
  type PodiumWinnerEntry,
} from '../components/room/RoomStageLayer';
import { RoomTopBar } from '../components/room/RoomTopBar';
import { RoomModals } from '../components/room/RoomModals';
import { useRoomLoadoutState } from '../components/room/useRoomLoadoutState';
import { useRoomHttpLoader } from '../components/room/useRoomHttpLoader';
import { useRoomSpectate } from '../components/room/useRoomSpectate';
import {
  computeInActiveMatch,
  isLocalOrBotRoomCode,
  readStorage,
  roomStateToStatus,
} from '../components/room/roomPageUtils';
import { useBonkimalsInput } from '../hooks/useBonkimalsInput';
import { useBonkimalsSocket } from '../hooks/useBonkimalsSocket';
import {
  buildHudFromRoomSnapshot,
  diffEliminationsToKillFeed,
  dispatchOnlineCombatEvent,
  normalizeBmPhase,
  resolveBmMapId,
  useRoomMatchLoop,
} from '../hooks/useRoomMatchLoop';
import { useSnapshotInterpolation } from '../hooks/useSnapshotInterpolation';
import { useWasmPrediction } from '../hooks/useWasmPrediction';
import { ARENA_SIZE_SCALES } from '../lib/bonkimalsSettings';
import { sound } from '../lib/sound';
import { useMuted } from '../lib/useMuted';
import { useReducedMotion } from '../lib/useReducedMotion';
import { useRenderMode } from '../lib/useRenderMode';
import { useGameRenderState, type GameRenderState } from '../lib/useGameRenderState';
import type { HCPlushieAccessory } from '../theme';
import type { LiveRenderFrame } from '../three/BonkimalsDiorama3D';
import type { RoomSnapshot } from '../transport/roomSnapshot';
import type { HCGameMode } from '../types';

export { computeInActiveMatch, isLocalOrBotRoomCode } from '../components/room/roomPageUtils';

export function BonkimalsRoomPage(): React.JSX.Element {
  const { roomCode: roomCodeParam } = useParams();
  const roomCode = (roomCodeParam ?? '').toUpperCase();
  const navigate = useNavigate();
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const { user, status: authStatus } = useAuth();
  const { lang } = useLanguage();
  const vi = lang === 'vi';
  const { muted, toggle: toggleMute } = useMuted();
  const reducedMotion = useReducedMotion();
  const compact = false;
  const { renderMode, setRenderMode, webglSupported } = useRenderMode();

  const isLocalBotRoom = isLocalOrBotRoomCode(roomCode);
  const loadout = useRoomLoadoutState(roomCode, isLocalBotRoom);

  const [busy, setBusy] = React.useState<string | null>(null);
  const [confirmLeave, setConfirmLeave] = React.useState(false);
  const [tutorialOpen, setTutorialOpen] = React.useState(false);
  const [pauseOpen, setPauseOpen] = React.useState(false);
  const [keymapOpen, setKeymapOpen] = React.useState(false);
  const [mobileTab, setMobileTab] = React.useState<'character' | 'match'>('character');
  const [stageError, setStageError] = React.useState<string | null>(null);
  const [stageReady, setStageReady] = React.useState(false);
  const [recentEmote, setRecentEmote] = React.useState<ActiveEmoteToast | null>(null);

  const handleStageReady = React.useCallback(() => setStageReady(true), []);
  const handleWebglError = React.useCallback((reason: string) => {
    setStageError(reason);
    setStageReady(true);
  }, []);

  const { room, setRoom, loading, error, setError } = useRoomHttpLoader({
    roomCode,
    isLocalBotRoom,
    authStatus,
    user,
    selectedPlushieId: loadout.selectedPlushieId,
    vi,
    onSyncConfig: (cfg) => {
      if (cfg.mapId) loadout.setSelectedMapId(resolveBmMapId(cfg.mapId, 'steaming_dimsum_table'));
      if (typeof cfg.teamMode === 'boolean') loadout.setTeamMode(cfg.teamMode);
      if (typeof cfg.botCount === 'number') loadout.setBotCount(cfg.botCount);
      if (cfg.botDifficulty) loadout.setBotDifficulty(cfg.botDifficulty);
    },
  });

  const { renderState, getRenderState, setRenderState, resetRenderState } = useGameRenderState();
  const liveFrameRef = React.useRef<LiveRenderFrame | null>(null);
  const cameraYawRef = React.useRef<number>(0);
  const arenaContainerRef = React.useRef<HTMLDivElement | null>(null);
  const myPlayerIdRef = React.useRef<string | null>(null);
  const prevHudPhaseRef = React.useRef<string>('');
  const emoteTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const onlinePrevRosterRef = React.useRef<Array<{ id: string; name: string; eliminated: boolean }>>([]);
  const onlineKillFeedRef = React.useRef<NonNullable<MatchHudSnapshot['killFeed']>>([]);
  const onlineRoundRef = React.useRef<number>(1);

  const { pushSnapshot, getInterpolated, resetBuffer } = useSnapshotInterpolation();
  const meId = user?.id ?? (isLocalBotRoom ? 'guest_player' : null);
  const inActiveMatch = computeInActiveMatch(room?.status, renderState.phase);
  const matchFinished = renderState.phase === 'FINISHED';

  const prediction = useWasmPrediction(!isLocalBotRoom && Boolean(room?.you_are_member));
  const reconcileRef = React.useRef(prediction.reconcile);
  reconcileRef.current = prediction.reconcile;
  const socketBufRef = React.useRef(undefined as ReturnType<typeof useBonkimalsSocket>['inputBuffer'] | undefined);

  React.useEffect(() => {
    const unlock = () => sound.unlock();
    window.addEventListener('pointerdown', unlock, { once: true });
    window.addEventListener('keydown', unlock, { once: true });
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, []);
  React.useEffect(() => { if (!isTutorialCompleted()) setTutorialOpen(true); }, []);

  const socket = useBonkimalsSocket({
    roomCode,
    enabled: !!roomCode && !isLocalBotRoom && Boolean(room?.you_are_member),
    playerName: user?.displayName || readStorage('bonkimals_guest_name', 'Bạn'),
    plushieType: loadout.selectedPlushieId,
    isGuest: !user,
    onRoomState: (payload) => {
      if (payload.config) {
        loadout.setSelectedMapId(resolveBmMapId(payload.config.map_id, 'steaming_dimsum_table'));
        loadout.setTeamMode(Boolean(payload.config.team_mode));
        loadout.setBotCount(payload.config.bot_count ?? 0);
        loadout.setBotDifficulty(payload.config.bot_difficulty || 'normal');
      }
      const myPlayer = payload.players?.find((p) => p.id === (myPlayerIdRef.current ?? meId));
      if (myPlayer && myPlayer.team_id !== undefined) loadout.setMyTeamId(myPlayer.team_id);
      setRoom((prev) => ({
        room_code: payload.room_code || prev?.room_code || roomCode,
        room_id: prev?.room_id ?? '',
        host_player_id: payload.host_id ?? prev?.host_player_id ?? '',
        status: roomStateToStatus(payload.state) || prev?.status || 'lobby',
        player_count: payload.players?.length ?? prev?.player_count ?? 0,
        max_players: payload.config?.max_players ?? prev?.max_players ?? 10,
        players: (payload.players ?? []).map((p) => ({
          player_id: p.id, display_name: p.name, plushie_type: p.plushie_type,
          is_host: p.is_host, ready: p.is_ready, connected: p.connected ?? true,
          team_id: p.team_id ?? null, color: p.color ?? null, accessory: p.accessory ?? 'none', is_bot: Boolean(p.is_bot),
        })),
        you_are_member: true,
      }));
    },
    onPhaseChange: () => { resetBuffer(); },
    onRoundEnd: () => { dispatchOnlineCombatEvent('round_end'); },
    onSkillTriggered: (ev) => { dispatchOnlineCombatEvent('skill_triggered', ev as unknown as Record<string, unknown>); },
    onItemEvent: (ev) => {
      const e = ev as unknown as Record<string, unknown>;
      if (e.kind === 'used' || e.type === 'item_used') dispatchOnlineCombatEvent('item_used', e);
      else if (e.kind === 'picked_up' || e.type === 'item_picked_up') dispatchOnlineCombatEvent('item_picked_up', e);
    },
    onEmoteTriggered: (ev) => {
      const sender = room?.players.find((p) => p.player_id === ev.player_id);
      setRecentEmote({ id: `${ev.player_id}-${Date.now()}`, playerName: sender?.display_name ?? 'Plushie', emoteIndex: ev.emote_index });
      if (sender?.plushie_type) sound.playSpeciesVocal(sender.plushie_type, 'happy');
      if (emoteTimerRef.current) clearTimeout(emoteTimerRef.current);
      emoteTimerRef.current = setTimeout(() => setRecentEmote(null), 2600);
    },
    onSnapshot: (snap: RoomSnapshot) => {
      pushSnapshot(snap);
      const myId = myPlayerIdRef.current;
      if (myId) reconcileRef.current(snap, myId, socketBufRef.current);
      const phase = normalizeBmPhase(snap.phase);
      if (phase === 'FINISHED' && prevHudPhaseRef.current !== 'FINISHED' && !reducedMotion && arenaContainerRef.current) {
        burstConfetti(arenaContainerRef.current, 64);
      }
      prevHudPhaseRef.current = phase;
      const hud = buildHudFromRoomSnapshot(snap, myId);
      if (hud.roundNumber !== onlineRoundRef.current) {
        onlineRoundRef.current = hud.roundNumber;
        onlineKillFeedRef.current = [];
      }
      const nextRoster = hud.playerRoster ?? [];
      const nextFeed = diffEliminationsToKillFeed(onlinePrevRosterRef.current, nextRoster, onlineKillFeedRef.current, Date.now());
      if (nextFeed.length !== onlineKillFeedRef.current.length) {
        onlineKillFeedRef.current = nextFeed;
        sound.play('ko_ding');
      }
      onlinePrevRosterRef.current = nextRoster;
      hud.killFeed = onlineKillFeedRef.current;
      setRenderState(hud as Partial<GameRenderState>);
    },
  });

  myPlayerIdRef.current = socket.playerId ?? meId;
  socketBufRef.current = socket.inputBuffer;

  const players = React.useMemo(() => room?.players ?? [], [room?.players]);
  const matchModalOpen = pauseOpen || tutorialOpen || confirmLeave || keymapOpen;
  const { spectateTargetId, spectatedPlayerName, handleCycleSpectate } = useRoomSpectate(
    renderState,
    getRenderState,
    myPlayerIdRef,
    players,
  );

  const input = useBonkimalsInput({
    inActiveMatch: inActiveMatch && !matchFinished && !matchModalOpen,
    isLocalBotRoom,
    socketConnected: socket.status === 'connected',
    skillsEnabled: loadout.skillsEnabled,
    reducedMotion,
    mashActive: !!(renderState.mash && renderState.mash.remaining > 0),
    eliminated: !!renderState.eliminated,
    arenaContainerRef,
    emitSocketAction: socket.sendAction,
    emitEmote: socket.sendEmote,
    onLocalEmote: (emoteIndex) => {
      const me = players.find((p) => p.player_id === (effectiveMeId ?? meId));
      setRecentEmote({
        id: `${me?.player_id ?? 'local'}-${Date.now()}`,
        playerName: me?.display_name ?? 'Bạn',
        emoteIndex,
      });
      sound.playSpeciesVocal(loadout.selectedPlushieId, 'happy');
      if (emoteTimerRef.current) clearTimeout(emoteTimerRef.current);
      emoteTimerRef.current = setTimeout(() => setRecentEmote(null), 2600);
    },
    onCycleSpectate: handleCycleSpectate,
    keymap: loadout.keymap,
    gamepadDeadzone: loadout.settings.gamepadDeadzone,
  });

  const { startLocalMatch, stopLocalSimulation } = useRoomMatchLoop({
    isLocalBotRoom,
    socketStatus: socket.status,
    inActiveMatch: inActiveMatch && !matchFinished,
    paused: matchModalOpen,
    predictionReady: prediction.ready,
    reducedMotion,
    skillsEnabled: loadout.skillsEnabled,
    selectedPlushieId: loadout.selectedPlushieId,
    selectedColor: loadout.selectedColor,
    selectedAccessory: loadout.selectedAccessory,
    selectedMapId: loadout.selectedMapId,
    arenaScale: ARENA_SIZE_SCALES[loadout.settings.arenaSize],
    meId: myPlayerIdRef.current,
    arenaContainerRef,
    liveFrameRef,
    inputRef: input.inputRef,
    myPlayerIdRef,
    socketInputBufferRef: socketBufRef,
    cameraYawRef,
    getInterpolated,
    predictFrame: prediction.predictFrame,
    sendClientInput: socket.sendClientInput,
    sendRawInput: socket.sendRawInput,
    pollCombinedInput: input.pollCombinedInput,
    rumble: input.rumble,
    stopRumble: input.stopRumble,
    setRenderState,
    onLocalMatchStarted: () => setRoom((prev) => (prev ? { ...prev, status: 'in_match' } : prev)),
  });

  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (!inActiveMatch || getRenderState().phase === 'FINISHED' || tutorialOpen || confirmLeave || keymapOpen) return;
      e.preventDefault();
      setPauseOpen((prev) => !prev);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [inActiveMatch, getRenderState, tutorialOpen, confirmLeave, keymapOpen]);

  const effectiveMeId = socket.playerId ?? user?.id ?? (isLocalBotRoom ? 'guest_player' : null);
  const isHost = isLocalBotRoom || Boolean(room && effectiveMeId && room.host_player_id === effectiveMeId);
  const myMember = players.find((p) => p.player_id === (effectiveMeId ?? meId));

  const syncHandlers = loadout.createSocketHandlers({
    connected: socket.status === 'connected',
    sendUpdateCustomization: socket.sendUpdateCustomization,
    sendUpdateConfig: socket.sendUpdateConfig,
    sendSelectTeam: socket.sendSelectTeam,
    sendConfigureBots: socket.sendConfigureBots,
  });

  const startLocalOptions = () => ({
    maxRounds: 3,
    roundDurationSec: loadout.roundDurationSec,
    botDifficulty: loadout.botDifficulty,
    chaosEnabled: false,
  });

  const onStart = async () => {
    if (!roomCode) return;
    setPauseOpen(false);
    sound.play('click');
    if (isLocalBotRoom) {
      startLocalMatch('plushie_knockout', loadout.selectedMapId, players, loadout.teamMode, loadout.botCount, startLocalOptions());
      return;
    }
    setBusy('start');
    setError(null);
    try { socket.sendRequestStart(); }
    catch (e) { setError(getApiErrorMessage(e, vi ? 'Không thể bắt đầu trận' : 'Failed to start match')); }
    finally { setBusy(null); }
  };

  const onQuickRematch = async () => {
    if (!roomCode) return;
    setPauseOpen(false);
    sound.play('click');
    setBusy('rematch');
    if (isLocalBotRoom) {
      startLocalMatch('plushie_knockout', loadout.selectedMapId, players, loadout.teamMode, loadout.botCount, startLocalOptions());
      setBusy(null);
      return;
    }
    try { socket.sendRematch(); resetRenderState(); }
    catch (e) { setError(getApiErrorMessage(e, vi ? 'Không thể chơi lại' : 'Failed to rematch')); }
    finally { setBusy(null); }
  };

  const doLeave = async () => {
    if (!roomCode) return;
    setBusy('leave');
    setConfirmLeave(false);
    stopLocalSimulation();
    if (!isLocalBotRoom) { try { await leaveBonkimalsRoom(roomCode); } catch { /* ignore */ } }
    socket.disconnect();
    navigate('/bonkimals');
  };

  // Build 3D Party Lineup players for Screen 2 (mode="lobby")
  const lobbyPlayers: LobbyLineupPlayer[] = React.useMemo(() => {
    const roster = buildDisplayRoster(players, loadout.botCount, loadout.teamMode).slice(0, 8);
    return roster.map((p) => {
      const isMe = p.player_id === (effectiveMeId ?? meId);
      const rawAcc = isMe ? loadout.selectedAccessory : (p.accessory ?? 'none');
      const accessory = (rawAcc === 'ribbon' ? 'bowtie' : rawAcc) as HCPlushieAccessory | 'bowtie';
      return {
        id: p.player_id,
        name: p.display_name,
        plushieId: isMe ? loadout.selectedPlushieId : (p.plushie_type ?? 'bo'),
        color: isMe ? loadout.selectedColor : (p.color ?? null),
        accessory,
        isHost: p.is_host,
        isReady: p.ready,
        isBot: Boolean(p.is_bot),
        isMe,
      };
    });
  }, [
    players,
    loadout.botCount,
    loadout.teamMode,
    loadout.selectedPlushieId,
    loadout.selectedColor,
    loadout.selectedAccessory,
    effectiveMeId,
    meId,
  ]);

  // Build Top 3 3D Podium Winners for Screen 4 (mode="podium")
  const podiumWinners: PodiumWinnerEntry[] = React.useMemo(() => {
    if (!matchFinished) return [];
    const sorted = [...(renderState.placements ?? [])]
      .sort((a, b) => (a.rank ?? 99) - (b.rank ?? 99))
      .slice(0, 3);
    return sorted.map((p, idx) => {
      const isMe = p.player_id === (effectiveMeId ?? meId);
      const rawAcc = isMe ? loadout.selectedAccessory : (p.accessory ?? 'none');
      const accessory = (rawAcc === 'ribbon' ? 'bowtie' : rawAcc) as HCPlushieAccessory | 'bowtie';
      return {
        id: p.player_id,
        name: p.display_name ?? p.player_id,
        plushieId: isMe ? loadout.selectedPlushieId : (p.plushie_type ?? 'bo'),
        color: isMe ? loadout.selectedColor : (p.color ?? null),
        accessory,
        rank: p.rank ?? idx + 1,
        crowns: p.safe_rounds ?? 0,
        score: p.score ?? 0,
        isMe,
      };
    });
  }, [
    matchFinished,
    renderState.placements,
    effectiveMeId,
    meId,
    loadout.selectedPlushieId,
    loadout.selectedColor,
    loadout.selectedAccessory,
  ]);

  if (!roomCode) return <Alert severity="warning">{vi ? 'Thiếu mã phòng' : 'Missing room code'}</Alert>;

  const pillSx = {
    borderRadius: '999px',
    backdropFilter: 'blur(12px)',
    backgroundColor: isDark ? 'rgba(7, 11, 20, 0.86)' : 'rgba(255, 255, 255, 0.92)',
    border: isDark ? '1px solid rgba(255, 255, 255, 0.14)' : '1px solid rgba(203, 213, 225, 0.88)',
  };
  const stageMode: HCGameMode = 'plushie_knockout';
  const use3DStage = webglSupported && !stageError;

  return (
    <Box sx={{ position: 'relative', width: '100%', height: '100dvh', minHeight: '100dvh', overflow: 'hidden' }}>
      <RoomStageLayer
        vi={vi} arenaContainerRef={arenaContainerRef} use3DStage={use3DStage} stageReady={stageReady}
        inActiveMatch={inActiveMatch} matchFinished={matchFinished} renderMode={renderMode}
        selectedPlushieId={loadout.selectedPlushieId} selectedColor={loadout.selectedColor}
        selectedAccessory={loadout.selectedAccessory} stageMode={stageMode}
        selectedMapId={loadout.selectedMapId} lobbyPlayers={lobbyPlayers} podiumWinners={podiumWinners}
        liveFrameRef={liveFrameRef} cameraYawRef={cameraYawRef}
        settings={loadout.settings} paused={pauseOpen} spectateTargetId={renderState.eliminated ? spectateTargetId : null}
        pillSx={pillSx} stageError={stageError} onStageReady={handleStageReady} onWebglError={handleWebglError}
        onRetryWebgl={() => { setStageError(null); setStageReady(false); }}
      />

      <RoomTopBar
        vi={vi} roomCode={roomCode} inActiveMatch={inActiveMatch} matchFinished={matchFinished}
        isLocalBotRoom={isLocalBotRoom} socketStatus={socket.status} busy={busy} loading={loading}
        use3DStage={use3DStage} stageError={stageError} errorMessage={error ?? socket.error}
        webglSupported={webglSupported} renderMode={renderMode} muted={muted} pillSx={pillSx}
        onLeaveClick={() => setConfirmLeave(true)} onRenderModeChange={setRenderMode}
        onOpenTutorial={() => setTutorialOpen(true)} onToggleMute={toggleMute} onOpenPause={() => setPauseOpen(true)}
      />

      {!inActiveMatch && (
        <LobbySettingsPanel
          vi={vi} isHost={isHost} isLocalBotRoom={isLocalBotRoom} busy={busy} meId={myPlayerIdRef.current}
          maxPlayers={room?.max_players ?? 10} players={players} myReady={Boolean(myMember?.ready)}
          myTeamId={loadout.myTeamId} selectedPlushieId={loadout.selectedPlushieId}
          selectedColor={loadout.selectedColor} selectedAccessory={loadout.selectedAccessory}
          selectedMapId={loadout.selectedMapId}
          teamMode={loadout.teamMode} botCount={loadout.botCount} botDifficulty={loadout.botDifficulty}
          mobileTab={mobileTab} roomCode={roomCode}
          roundDurationSec={loadout.roundDurationSec}
          onMobileTabChange={setMobileTab} onSelectPlushie={syncHandlers.handleSelectPlushie}
          onSelectColor={syncHandlers.handleSelectColor} onSelectAccessory={syncHandlers.handleSelectAccessory}
          onSelectMap={syncHandlers.handleSelectMap}
          onSelectRoundDuration={syncHandlers.handleSelectRoundDuration}
          onToggleTeamMode={syncHandlers.handleToggleTeamMode}
          onSelectTeam={syncHandlers.handleSelectTeam} onConfigureBots={syncHandlers.handleConfigureBots}
          onStart={() => void onStart()}
          onReady={(r) => { sound.play('click'); socket.sendReady(r); }}
        />
      )}

      {inActiveMatch && (
        <>
          <MatchHudOverlay
            vi={vi} hud={renderState as MatchHudSnapshot} meId={myPlayerIdRef.current} busy={busy}
            skillsEnabled={loadout.skillsEnabled} reducedMotion={reducedMotion} compact={compact}
            highContrast={loadout.settings.highContrast === 'on'} selectedPlushieId={loadout.selectedPlushieId}
            selectedColor={loadout.selectedColor} selectedAccessory={loadout.selectedAccessory}
            emoteWheelOpen={input.emoteWheelOpen} recentEmote={recentEmote} chargeProgress={input.chargeProgress}
            spectatedPlayerName={spectatedPlayerName} onCycleSpectate={handleCycleSpectate}
            onJoystickMove={input.setJoystickMove} onTriggerAction={input.triggerAction}
            onHoldAction={input.setHoldAction} onToggleEmoteWheel={input.toggleEmoteWheel}
            onSelectEmote={input.fireEmote} onCloseEmoteWheel={() => input.setEmoteWheelOpen(false)}
            onQuickRematch={() => void onQuickRematch()} onRestart={() => void onStart()}
            onBackToLobby={() => {
              setPauseOpen(false);
              stopLocalSimulation();
              resetRenderState();
              setRoom((prev) => (prev ? { ...prev, status: 'lobby' } : prev));
            }}
          />
          <BonkimalsMatchOverlays vi={vi} renderState={renderState} />
        </>
      )}

      <RoomModals
        vi={vi} inActiveMatch={inActiveMatch} busy={busy} muted={muted} reducedMotion={reducedMotion}
        settings={loadout.settings} keymap={loadout.keymap} confirmLeave={confirmLeave} pauseOpen={pauseOpen}
        keymapOpen={keymapOpen} tutorialOpen={tutorialOpen} onCloseConfirmLeave={() => setConfirmLeave(false)}
        onConfirmLeave={() => void doLeave()} onClosePause={() => setPauseOpen(false)} onToggleMute={toggleMute}
        onSettingsChange={loadout.handleSettingsChange}
        onOpenTutorialFromPause={() => { setPauseOpen(false); setTutorialOpen(true); }}
        onOpenLeaveFromPause={() => { setPauseOpen(false); setConfirmLeave(true); }}
        onOpenRemap={() => setKeymapOpen(true)} onCloseRemap={() => setKeymapOpen(false)}
        onKeymapChange={loadout.handleKeymapChange} onResetKeymap={loadout.handleResetKeymap}
        onCloseTutorial={() => setTutorialOpen(false)}
      />
    </Box>
  );
}
