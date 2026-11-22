import React from 'react';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  IconButton,
  LinearProgress,
  Paper,
  Stack,
  Tooltip,
  Typography,
} from '@mui/material';
import { useTheme } from '@mui/material/styles';
import {
  ContentCopy as ContentCopyIcon,
  Layers as LayersIcon,
  Pause as PauseIcon,
  ViewInAr as ViewInArIcon,
  VolumeOff as VolumeOffIcon,
  VolumeUp as VolumeUpIcon,
} from '@mui/icons-material';
import { useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '@/lib/auth-context';
import { useLanguage } from '@/lib/language-context';
import { getApiErrorMessage } from '@/services/api';
import { getBonkimalsRoom, joinBonkimalsRoom, leaveBonkimalsRoom } from '../api/bonkimalsApi';
import type { ActiveEmoteToast } from '../components/EmoteWheelHud';
import { ARENA_MAP_IDS, LobbySettingsPanel } from '../components/LobbySettingsPanel';
import { MatchHudOverlay, type MatchHudSnapshot } from '../components/MatchHudOverlay';
import { BonkimalsMatchOverlays } from '../components/BonkimalsMatchOverlays';
import { ObliqueArena25D } from '../components/ObliqueArena25D';
import { PauseSettingsModal } from '../components/PauseSettingsModal';
import { RemapButtons } from '../components/RemapButtons';
import { StageErrorBoundary } from '../components/StageErrorBoundary';
import { burstConfetti } from '../components/ParticleSystem';
import { BonkimalsTutorialModal, isTutorialCompleted } from '../components/BonkimalsTutorialModal';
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
import {
  ARENA_SIZE_SCALES,
  loadBonkimalsSettings,
  saveBonkimalsSettings,
  type BonkimalsSettings,
} from '../lib/bonkimalsSettings';
import { loadKeymap, resetKeymap, saveKeymap, type KeyMap } from '../lib/bonkimalsKeymap';
import { DEFAULT_PARTY_ROUND_DURATION_SEC } from '../lib/localWasmMatchRunner';
import { sound } from '../lib/sound';
import { useMuted } from '../lib/useMuted';
import { useReducedMotion } from '../lib/useReducedMotion';
import { useRenderMode } from '../lib/useRenderMode';
import { useGameRenderState } from '../lib/useGameRenderState';
import type { GameRenderState } from '../lib/useGameRenderState';
import { normalizeAccessoryForAvatar, PLUSHIES, SOCKET_ACCESSORIES, type HCSocketAccessoryId } from '../theme';
import { BonkimalsDiorama3D, type LiveRenderFrame } from '../three/BonkimalsDiorama3D';
import type { BMGameMode, BMMapId, RoomSnapshot } from '../transport/roomSnapshot';
import { getMapsForMode, type HCGameMode, type HCMapId, type HCRoomInfo, type HCRoomModeChoice } from '../types';

function readStorage(key: string, fallback: string): string {
  try {
    const val = localStorage.getItem(key);
    if (val && val.trim()) return val.trim();
  } catch { /* ignore */ }
  return fallback;
}

function readSavedPlushie(): string {
  const saved = readStorage('bonkimals_plushie_id', '');
  return PLUSHIES.some((p) => p.id === saved) ? saved : PLUSHIES[0].id;
}

function readSavedAccessory(): HCSocketAccessoryId {
  const saved = readStorage('bonkimals_plushie_accessory', 'none');
  if (saved === 'ribbon') return 'bowtie';
  return SOCKET_ACCESSORIES.some((a) => a.id === saved) ? (saved as HCSocketAccessoryId) : 'none';
}

function resolveModeFromRoomCode(code: string): HCRoomModeChoice {
  if (code.includes('PARTY_CUP')) return 'party_cup';
  if (code.includes('GUMMY_CANDY_RUSH')) return 'gummy_candy_rush';
  if (code.includes('COLOR_RUSH')) return 'color_rush';
  return 'plushie_knockout';
}

function resolveDefaultMapForMode(_mode: HCRoomModeChoice): HCMapId {
  return ARENA_MAP_IDS[0] ?? 'steaming_dimsum_table';
}

function roomStateToStatus(state: string): string {
  switch (state) {
    case 'waiting': return 'lobby';
    case 'countdown':
    case 'in_progress':
    case 'round_end': return 'in_match';
    case 'finished': return 'results';
    default: return state;
  }
}

interface RustRoomPlayer {
  id: string;
  name: string;
  plushie_type: string;
  is_host: boolean;
  is_ready: boolean;
  is_guest: boolean;
  team_id?: number | null;
  color?: string | null;
  accessory?: string;
  is_bot?: boolean;
}

interface RustRoomInfo {
  room_code?: string;
  room_id?: string;
  state?: string;
  config?: {
    mode?: HCRoomModeChoice;
    map_id?: HCMapId;
    max_players?: number;
    team_mode?: boolean;
    bot_count?: number;
    bot_difficulty?: string;
  };
  players?: RustRoomPlayer[];
  host_id?: string | null;
}

function normalizeRustRoom(raw: unknown, fallbackCode: string, userId?: string, userName?: string): HCRoomInfo {
  const r = (raw ?? {}) as RustRoomInfo;
  const players = Array.isArray(r.players) ? r.players : [];
  if (!players.some((p) => p && typeof p.id === 'string')) return raw as HCRoomInfo;
  const isMember = players.some((p) => (userId && p.id === userId) || (userName && p.name === userName));
  return {
    room_code: r.room_code ?? fallbackCode,
    room_id: r.room_id ?? '',
    host_player_id: r.host_id ?? '',
    status: roomStateToStatus(String(r.state ?? '')),
    player_count: players.length,
    max_players: r.config?.max_players ?? 10,
    config: r.config,
    team_mode: r.config?.team_mode,
    bot_count: r.config?.bot_count,
    bot_difficulty: r.config?.bot_difficulty,
    players: players.map((p) => ({
      player_id: p.id,
      display_name: p.name,
      plushie_type: p.plushie_type,
      is_host: p.is_host,
      ready: p.is_ready,
      connected: true,
      team_id: p.team_id ?? null,
      color: p.color ?? null,
      accessory: p.accessory ?? 'none',
      is_bot: Boolean(p.is_bot),
    })),
    you_are_member: isMember,
  };
}

export function BonkimalsRoomPage(): React.JSX.Element {
  const { roomCode: roomCodeParam } = useParams();
  const roomCode = (roomCodeParam ?? '').toUpperCase();
  const navigate = useNavigate();
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const { user, status: authStatus } = useAuth();
  const { lang, t } = useLanguage();
  const vi = lang === 'vi';
  const { muted, toggle: toggleMute } = useMuted();
  const reducedMotion = useReducedMotion();
  const compact = reducedMotion;
  const { renderMode, setRenderMode, webglSupported } = useRenderMode();

  const [room, setRoom] = React.useState<HCRoomInfo | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [busy, setBusy] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [copied, setCopied] = React.useState(false);
  const [confirmLeave, setConfirmLeave] = React.useState(false);
  const [tutorialOpen, setTutorialOpen] = React.useState(false);
  const [pauseOpen, setPauseOpen] = React.useState(false);
  const [settings, setSettings] = React.useState<BonkimalsSettings>(loadBonkimalsSettings);
  const [keymap, setKeymap] = React.useState<KeyMap>(loadKeymap);
  const [keymapOpen, setKeymapOpen] = React.useState(false);
  const [mobileTab, setMobileTab] = React.useState<'character' | 'match'>('character');
  const [spectateTargetId, setSpectateTargetId] = React.useState<string | null>(null);

  const [selectedPlushieId, setSelectedPlushieId] = React.useState<string>(readSavedPlushie);
  const [selectedColor, setSelectedColor] = React.useState<string | null>(() => {
    try { return localStorage.getItem('bonkimals_plushie_color'); } catch { return null; }
  });
  const [selectedAccessory, setSelectedAccessory] = React.useState<HCSocketAccessoryId>(readSavedAccessory);
  const [selectedLobbyMode, setSelectedLobbyMode] = React.useState<HCRoomModeChoice>(() => resolveModeFromRoomCode(roomCode));
  const [selectedMapId, setSelectedMapId] = React.useState<HCMapId>(() =>
    resolveDefaultMapForMode(resolveModeFromRoomCode(roomCode)),
  );
  const [stageError, setStageError] = React.useState<string | null>(null);
  const [stageReady, setStageReady] = React.useState(false);
  const handleStageReady = React.useCallback(() => setStageReady(true), []);
  const handleWebglError = React.useCallback((reason: string) => {
    setStageError(reason);
    setStageReady(true);
  }, []);
  const [teamMode, setTeamMode] = React.useState(false);
  const [myTeamId, setMyTeamId] = React.useState<number | null>(0);
  const [botCount, setBotCount] = React.useState(0);
  const [botDifficulty, setBotDifficulty] = React.useState('normal');
  const [maxRounds, setMaxRounds] = React.useState<number>(3);
  const [roundDurationSec, setRoundDurationSec] = React.useState<number>(DEFAULT_PARTY_ROUND_DURATION_SEC);
  const [chaosEnabled, setChaosEnabled] = React.useState(true);
  const [skillsEnabled, setSkillsEnabled] = React.useState(true);
  const { getRenderState, setRenderState, resetRenderState } = useGameRenderState();
  const [recentEmote, setRecentEmote] = React.useState<ActiveEmoteToast | null>(null);

  const liveFrameRef = React.useRef<LiveRenderFrame | null>(null);
  const cameraYawRef = React.useRef<number>(0);
  const arenaContainerRef = React.useRef<HTMLDivElement | null>(null);
  const myPlayerIdRef = React.useRef<string | null>(null);
  const prevHudPhaseRef = React.useRef<string>('');
  const activeChaosRef = React.useRef<{ card: NonNullable<MatchHudSnapshot['activeChaosCard']>; expiresAt: number } | null>(null);
  const emoteTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  const { pushSnapshot, getInterpolated, resetBuffer } = useSnapshotInterpolation();
  const isLocalBotRoom = /^(BOT-|LOCAL-)/i.test(roomCode);
  const meId = user?.id ?? (isLocalBotRoom ? 'guest_player' : null);
  const inActiveMatch = !!(getRenderState() || room?.status === 'in_match' || room?.status === 'results');

  const prediction = useWasmPrediction(!isLocalBotRoom && Boolean(room?.you_are_member));
  const reconcileRef = React.useRef(prediction.reconcile);
  reconcileRef.current = prediction.reconcile;
  const socketBufRef = React.useRef(undefined as ReturnType<typeof useBonkimalsSocket>['inputBuffer'] | undefined);

  const loadRoom = React.useCallback(async () => {
    if (!roomCode) return;
    if (isLocalBotRoom) {
      const playerName = user?.displayName || readStorage('bonkimals_guest_name', 'Bạn');
      const localId = user?.id ?? 'guest_player';
      setBotCount(5);
      setRoom({
        room_code: roomCode, room_id: roomCode, host_player_id: localId, status: 'lobby',
        player_count: 1, max_players: 10, you_are_member: true, bot_count: 3, bot_difficulty: 'normal',
        players: [{ player_id: localId, display_name: playerName, is_host: true, ready: true, connected: true, team_id: 0 }],
      });
      setError(null);
      setLoading(false);
      return;
    }
    if (authStatus === 'loading') return;
    try {
      const playerName = user?.displayName || readStorage('bonkimals_guest_name', 'Bạn');
      let raw = await getBonkimalsRoom(roomCode);
      let norm = normalizeRustRoom(raw, roomCode, user?.id, playerName);
      if (!norm.you_are_member) {
        await joinBonkimalsRoom(roomCode, { playerName, plushieType: selectedPlushieId, isGuest: !user });
        raw = await getBonkimalsRoom(roomCode);
        norm = normalizeRustRoom(raw, roomCode, user?.id, playerName);
        if (!norm.you_are_member) norm = { ...norm, you_are_member: true };
      }
      if (norm.config?.mode) setSelectedLobbyMode(norm.config.mode);
      if (norm.config?.map_id) setSelectedMapId(resolveBmMapId(norm.config.map_id, 'bouncy_arena'));
      if (typeof norm.config?.team_mode === 'boolean') setTeamMode(norm.config.team_mode);
      if (typeof norm.config?.bot_count === 'number') setBotCount(norm.config.bot_count);
      if (norm.config?.bot_difficulty) setBotDifficulty(norm.config.bot_difficulty);
      setRoom(norm);
      setError(null);
    } catch (e) {
      setError(getApiErrorMessage(e, vi ? 'Không tải được phòng' : 'Failed to load room'));
    } finally {
      setLoading(false);
    }
  }, [roomCode, isLocalBotRoom, authStatus, user, selectedPlushieId, vi]);

  React.useEffect(() => { void loadRoom(); }, [loadRoom]);
  React.useEffect(() => {
    const unlock = () => sound.unlock();
    window.addEventListener('pointerdown', unlock, { once: true });
    window.addEventListener('keydown', unlock, { once: true });
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, []);

  React.useEffect(() => {
    if (!isTutorialCompleted()) setTutorialOpen(true);
  }, []);

  const onlinePrevRosterRef = React.useRef<Array<{ id: string; name: string; eliminated: boolean }>>([]);
  const onlineKillFeedRef = React.useRef<NonNullable<MatchHudSnapshot['killFeed']>>([]);
  const onlineRoundRef = React.useRef<number>(1);

  const socket = useBonkimalsSocket({
    roomCode,
    enabled: !!roomCode && !isLocalBotRoom && Boolean(room?.you_are_member),
    playerName: user?.displayName || readStorage('bonkimals_guest_name', 'Bạn'),
    plushieType: selectedPlushieId,
    isGuest: !user,
    onRoomState: (payload) => {
      if (payload.config) {
        setSelectedLobbyMode(payload.config.mode);
        setSelectedMapId(resolveBmMapId(payload.config.map_id, 'bouncy_arena'));
        setTeamMode(Boolean(payload.config.team_mode));
        setBotCount(payload.config.bot_count ?? 0);
        setBotDifficulty(payload.config.bot_difficulty || 'normal');
      }
      const myPlayer = payload.players?.find((p) => p.id === (myPlayerIdRef.current ?? meId));
      if (myPlayer && myPlayer.team_id !== undefined) setMyTeamId(myPlayer.team_id);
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
    onRoundEnd: () => {
      dispatchOnlineCombatEvent('round_end');
    },
    onSkillTriggered: (ev) => {
      dispatchOnlineCombatEvent('skill_triggered', ev as unknown as Record<string, unknown>);
    },
    onItemEvent: (ev) => {
      const e = ev as unknown as Record<string, unknown>;
      if (e.kind === 'used' || e.type === 'item_used') {
        dispatchOnlineCombatEvent('item_used', e);
      } else if (e.kind === 'picked_up' || e.type === 'item_picked_up') {
        dispatchOnlineCombatEvent('item_picked_up', e);
      }
    },
    onChaosCard: (card) => {
      activeChaosRef.current = {
        card: { id: card.id, name: card.name, description: card.name, rarity: 'rare' },
        expiresAt: performance.now() + Math.max(1, card.duration) * 1000,
      };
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
      const activeChaos = activeChaosRef.current && performance.now() < activeChaosRef.current.expiresAt ? activeChaosRef.current.card : null;
      if (phase === 'FINISHED' && prevHudPhaseRef.current !== 'FINISHED' && !reducedMotion && arenaContainerRef.current) {
        burstConfetti(arenaContainerRef.current, 64);
      }
      prevHudPhaseRef.current = phase;
      const hud = buildHudFromRoomSnapshot(snap, myId, activeChaos);
      if (hud.roundNumber !== onlineRoundRef.current) {
        onlineRoundRef.current = hud.roundNumber;
        onlineKillFeedRef.current = [];
      }
      const nextRoster = hud.playerRoster ?? [];
      const nextFeed = diffEliminationsToKillFeed(
        onlinePrevRosterRef.current,
        nextRoster,
        onlineKillFeedRef.current,
        Date.now(),
      );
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

  const matchModalOpen = pauseOpen || tutorialOpen || confirmLeave;
  const currentHudState = getRenderState();

  const handleCycleSpectate = React.useCallback(() => {
    const roster = getRenderState().playerRoster ?? [];
    const aliveIds = roster
      .filter((p) => !p.eliminated && p.id !== myPlayerIdRef.current)
      .map((p) => p.id);
    if (aliveIds.length === 0) {
      setSpectateTargetId(null);
      return;
    }
    sound.play('click');
    setSpectateTargetId((prev) => {
      if (!prev) return aliveIds[0];
      const idx = aliveIds.indexOf(prev);
      if (idx === -1) return aliveIds[0];
      return idx + 1 < aliveIds.length ? aliveIds[idx + 1] : null;
    });
  }, [getRenderState]);

  React.useEffect(() => {
    if (!currentHudState.eliminated || currentHudState.phase === 'FINISHED') {
      setSpectateTargetId((prev) => (prev === null ? prev : null));
    }
  }, [currentHudState.eliminated, currentHudState.phase]);

  const spectatedPlayerName = React.useMemo(() => {
    if (!spectateTargetId) return null;
    const fromRoster = currentHudState.playerRoster?.find((p) => p.id === spectateTargetId);
    if (fromRoster) return fromRoster.name;
    const fromRoom = room?.players.find((p) => p.player_id === spectateTargetId);
    return fromRoom?.display_name ?? null;
  }, [currentHudState.playerRoster, room?.players, spectateTargetId]);

  const input = useBonkimalsInput({
    inActiveMatch: inActiveMatch && getRenderState().phase !== 'FINISHED' && !matchModalOpen,
    isLocalBotRoom,
    socketConnected: socket.status === 'connected',
    skillsEnabled,
    reducedMotion,
    mashActive: !!(getRenderState().mash?.remaining ?? 0 > 0),
    eliminated: !!getRenderState().eliminated,
    arenaContainerRef,
    emitSocketAction: socket.sendAction,
    emitEmote: socket.sendEmote,
    onCycleSpectate: handleCycleSpectate,
    keymap,
    gamepadDeadzone: settings.gamepadDeadzone,
  });

  const { startLocalMatch, stopLocalSimulation } = useRoomMatchLoop({
    isLocalBotRoom,
    socketStatus: socket.status,
    inActiveMatch: inActiveMatch && getRenderState().phase !== 'FINISHED',
    paused: matchModalOpen,
    predictionReady: prediction.ready,
    reducedMotion,
    skillsEnabled,
    selectedPlushieId,
    selectedColor,
    selectedAccessory,
    selectedMapId,
    arenaScale: ARENA_SIZE_SCALES[settings.arenaSize],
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
      const rs = getRenderState();
      if (!inActiveMatch || rs.phase === 'FINISHED' || tutorialOpen || confirmLeave) return;
      e.preventDefault();
      setPauseOpen((prev) => !prev);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [inActiveMatch, getRenderState, tutorialOpen, confirmLeave]);

  const handleSettingsChange = React.useCallback((next: BonkimalsSettings) => {
    setSettings(saveBonkimalsSettings(next));
  }, []);

  const handleKeymapChange = React.useCallback((action: string, key: string) => {
    const normalized = key.trim();
    if (!normalized) return;
    const next = { ...keymap, [action]: normalized };
    setKeymap(next);
    saveKeymap(next);
  }, [keymap]);

  const handleResetKeymap = React.useCallback(() => {
    setKeymap(resetKeymap());
  }, []);

  const players = room?.players ?? [];
  const effectiveMeId = socket.playerId ?? user?.id ?? (isLocalBotRoom ? 'guest_player' : null);
  const isHost = isLocalBotRoom || Boolean(room && effectiveMeId && room.host_player_id === effectiveMeId);
  const myMember = players.find((p) => p.player_id === (effectiveMeId ?? meId));

  const handleSelectPlushie = (id: string) => {
    setSelectedPlushieId(id);
    sound.play('click');
    sound.playSpeciesVocal(id, 'happy');
    try { localStorage.setItem('bonkimals_plushie_id', id); } catch { /* ignore */ }
    if (!isLocalBotRoom && socket.status === 'connected') socket.sendUpdateCustomization({ plushie_type: id });
  };

  const handleSelectColor = (color: string | null) => {
    setSelectedColor(color);
    try {
      if (color) localStorage.setItem('bonkimals_plushie_color', color);
      else localStorage.removeItem('bonkimals_plushie_color');
    } catch { /* ignore */ }
    if (!isLocalBotRoom && socket.status === 'connected') socket.sendUpdateCustomization({ color: color ?? '' });
  };

  const handleSelectAccessory = (acc: HCSocketAccessoryId) => {
    setSelectedAccessory(acc);
    sound.play('click');
    try { localStorage.setItem('bonkimals_plushie_accessory', acc); } catch { /* ignore */ }
    if (!isLocalBotRoom && socket.status === 'connected') socket.sendUpdateCustomization({ accessory: acc });
  };

  const handleSelectMode = (mode: HCRoomModeChoice) => {
    setSelectedLobbyMode(mode);
    const sub: HCGameMode = mode === 'party_cup' ? 'plushie_knockout' : mode;
    const validMaps = getMapsForMode(sub);
    const nextMap = validMaps.includes(selectedMapId) ? selectedMapId : (validMaps[0] ?? selectedMapId);
    setSelectedMapId(nextMap);
    const nextTeam = mode === 'gummy_candy_rush' ? true : teamMode;
    setTeamMode(nextTeam);
    try { localStorage.setItem('bonkimals_game_mode', mode); } catch { /* ignore */ }
    if (!isLocalBotRoom && socket.status === 'connected') {
      socket.sendUpdateConfig({ mode: mode as BMGameMode, map_id: nextMap as BMMapId, team_mode: nextTeam });
    }
  };

  const handleSelectMap = (mapId: HCMapId) => {
    setSelectedMapId(mapId);
    if (!isLocalBotRoom && socket.status === 'connected') {
      socket.sendUpdateConfig({ map_id: mapId as BMMapId });
    }
  };

  const handleSelectRoundDuration = (sec: number) => {
    setRoundDurationSec(sec);
    if (!isLocalBotRoom && socket.status === 'connected') {
      socket.sendUpdateConfig({ round_duration_seconds: sec });
    }
  };

  const handleToggleTeamMode = (enabled: boolean) => {
    setTeamMode(enabled);
    if (!isLocalBotRoom && socket.status === 'connected') socket.sendUpdateConfig({ team_mode: enabled });
  };

  const handleSelectTeam = (tid: number | null) => {
    setMyTeamId(tid);
    if (!isLocalBotRoom && socket.status === 'connected') socket.sendSelectTeam(tid);
  };

  const handleConfigureBots = (count: number, diff: string) => {
    setBotCount(count);
    setBotDifficulty(diff);
    if (!isLocalBotRoom && socket.status === 'connected') socket.sendConfigureBots(count, diff);
  };

  const onStart = async () => {
    if (!roomCode) return;
    setPauseOpen(false);
    sound.play('click');
    if (isLocalBotRoom) {
      startLocalMatch(selectedLobbyMode, selectedMapId, players, teamMode, botCount, {
        maxRounds,
        roundDurationSec,
        botDifficulty,
        chaosEnabled,
      });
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
      startLocalMatch(selectedLobbyMode, selectedMapId, players, teamMode, botCount, {
        maxRounds,
        roundDurationSec,
        botDifficulty,
        chaosEnabled,
      });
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

  if (!roomCode) return <Alert severity="warning">{vi ? 'Thiếu mã phòng' : 'Missing room code'}</Alert>;

  const pillSx = {
    borderRadius: '999px',
    backdropFilter: 'blur(12px)',
    backgroundColor: isDark ? 'rgba(15, 23, 42, 0.86)' : 'rgba(255, 255, 255, 0.92)',
    border: isDark ? '1px solid rgba(255, 255, 255, 0.14)' : '1px solid rgba(203, 213, 225, 0.88)',
  };
  const stageMode: HCGameMode = (getRenderState().mode ?? (selectedLobbyMode === 'party_cup' ? 'plushie_knockout' : selectedLobbyMode)) as HCGameMode;
  const use3DStage = webglSupported && !stageError;

  const fallback25D = (
    <ObliqueArena25D
      mode={inActiveMatch ? 'match' : 'lobby'}
      plushieId={selectedPlushieId}
      customColor={selectedColor}
      accessory={normalizeAccessoryForAvatar(selectedAccessory)}
      gameMode={stageMode}
      renderFrameRef={liveFrameRef}
    />
  );

  return (
    <Box sx={{ position: 'relative', width: '100%', height: '100dvh', minHeight: '100dvh', overflow: 'hidden' }}>
      <Box ref={arenaContainerRef} sx={{ position: 'absolute', inset: 0, zIndex: 0 }}>
        {use3DStage ? (
          <StageErrorBoundary
            fallback={fallback25D}
            onError={(err) => handleWebglError(err.message)}
          >
            <BonkimalsDiorama3D
              mode={inActiveMatch ? 'match' : 'lobby'}
              meshStyle={renderMode}
              plushieId={selectedPlushieId}
              customColor={selectedColor}
              accessory={selectedAccessory}
              gameMode={stageMode}
              mapId={selectedMapId}
              renderFrameRef={liveFrameRef}
              cameraYawRef={cameraYawRef}
              cameraSensitivity={settings.cameraSensitivity}
              graphicsQuality={settings.graphicsQuality}
              targetFps={settings.fpsLimit}
              arenaScale={ARENA_SIZE_SCALES[settings.arenaSize]}
              paused={pauseOpen}
              spectateTargetId={currentHudState.eliminated ? spectateTargetId : null}
              onStageReady={handleStageReady}
              onWebglError={handleWebglError}
            />
          </StageErrorBoundary>
        ) : (
          fallback25D
        )}

        {use3DStage && !stageReady && (
          <Box
            data-testid="bonkimals-stage-loading"
            sx={{
              position: 'absolute',
              inset: 0,
              zIndex: 2,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              pointerEvents: 'none',
              bgcolor: 'rgba(252, 225, 212, 0.45)',
              backdropFilter: 'blur(4px)',
            }}
          >
            <Paper
              elevation={0}
              sx={{
                ...pillSx,
                px: 2.2,
                py: 1.1,
                display: 'flex',
                alignItems: 'center',
                gap: 1.25,
              }}
            >
              <CircularProgress size={20} />
              <Typography variant="body2" sx={{ fontWeight: 700 }}>
                {vi ? 'Đang tải sân 3D…' : 'Loading 3D arena…'}
              </Typography>
            </Paper>
          </Box>
        )}
      </Box>

      {/* Top Floating Bar — ultra-clean during active match (only Ping + Mute + Pause), full room controls in lobby */}
      <Box
        sx={{
          position: 'absolute',
          top: 12,
          left: 12,
          right: 12,
          zIndex: 5,
          display: 'flex',
          alignItems: 'center',
          justifyContent: inActiveMatch ? 'flex-end' : 'space-between',
          gap: 0.75,
          flexWrap: 'wrap',
          pointerEvents: 'none',
        }}
      >
        {!inActiveMatch && (
          <Stack direction="row" spacing={0.75} alignItems="center" sx={{ pointerEvents: 'auto' }}>
            <Button
              size="small"
              variant="contained"
              onClick={() => setConfirmLeave(true)}
              disabled={busy !== null}
              sx={{
                borderRadius: '999px',
                fontWeight: 800,
                minWidth: 0,
                px: { xs: 1.2, sm: 1.6 },
                py: 0.4,
                fontSize: { xs: '0.72rem', sm: '0.82rem' },
              }}
            >
              {vi ? '← Sảnh' : '← Lobby'}
            </Button>
            <Paper elevation={0} sx={{ ...pillSx, px: 1.25, py: 0.3, display: 'flex', alignItems: 'center', gap: 0.4 }}>
              <Typography variant="body2" sx={{ fontWeight: 800, fontSize: { xs: '0.72rem', sm: '0.88rem' } }}>{roomCode}</Typography>
              <Tooltip title={copied ? t('Đã chép!', 'Copied!') : t('Chép mã phòng', 'Copy code')}>
                <IconButton aria-label={t('Chép mã phòng', 'Copy room code')} onClick={() => { void navigator.clipboard?.writeText(roomCode); setCopied(true); setTimeout(() => setCopied(false), 1500); }} size="small">
                  <ContentCopyIcon sx={{ fontSize: 14 }} />
                </IconButton>
              </Tooltip>
            </Paper>
          </Stack>
        )}

        <Stack direction="row" spacing={0.5} alignItems="center" sx={{ pointerEvents: 'auto' }}>
          {inActiveMatch && (
            <Paper
              elevation={0}
              data-testid="bonkimals-ping-pill"
              sx={{
                ...pillSx,
                px: 1.1,
                py: 0.35,
                display: 'flex',
                alignItems: 'center',
                gap: 0.5,
              }}
            >
              <Box
                sx={{
                  width: 7,
                  height: 7,
                  borderRadius: '50%',
                  bgcolor: isLocalBotRoom ? '#22c55e' : socket.status === 'connected' ? '#22c55e' : '#f59e0b',
                }}
              />
              <Typography variant="caption" sx={{ fontWeight: 800, fontSize: '0.7rem', letterSpacing: 0.2 }}>
                {isLocalBotRoom ? 'LOCAL' : socket.status === 'connected' ? 'ONLINE' : '...'}
              </Typography>
            </Paper>
          )}
          {/* 3D Render mode toggle — dev-only & lobby-only */}
          {!inActiveMatch && webglSupported && import.meta.env.DEV && (
            <Paper elevation={0} sx={{ ...pillSx, p: 0.25, display: 'flex', alignItems: 'center' }}>
              <Button size="small" onClick={() => setRenderMode('3d-glb')} variant={renderMode === '3d-glb' ? 'contained' : 'text'} startIcon={<ViewInArIcon sx={{ fontSize: 14 }} />} sx={{ minWidth: 0, py: 0.2, px: { xs: 0.7, sm: 1 }, borderRadius: '999px', fontSize: { xs: '0.66rem', sm: '0.74rem' }, fontWeight: 800, whiteSpace: 'nowrap' }}>
                GLB
              </Button>
              <Button size="small" onClick={() => setRenderMode('3d-geo')} variant={renderMode === '3d-geo' ? 'contained' : 'text'} startIcon={<LayersIcon sx={{ fontSize: 14 }} />} sx={{ minWidth: 0, py: 0.2, px: { xs: 0.7, sm: 1 }, borderRadius: '999px', fontSize: { xs: '0.66rem', sm: '0.74rem' }, fontWeight: 800, whiteSpace: 'nowrap' }}>
                Geo
              </Button>
            </Paper>
          )}
          {!inActiveMatch && (
            <Button
              data-testid="bonkimals-tutorial-btn"
              size="small"
              variant="outlined"
              onClick={() => setTutorialOpen(true)}
              sx={{
                ...pillSx,
                minWidth: 0,
                px: { xs: 0.9, sm: 1.25 },
                py: 0.3,
                fontWeight: 800,
                fontSize: { xs: '0.68rem', sm: '0.76rem' },
                whiteSpace: 'nowrap',
              }}
            >
              {vi ? 'Hướng dẫn' : 'Tutorial'}
            </Button>
          )}
          <Paper elevation={0} sx={pillSx}>
            <IconButton aria-label={t('Bật/tắt âm thanh', 'Toggle sound')} onClick={toggleMute} size="small">
              {muted ? <VolumeOffIcon fontSize="small" /> : <VolumeUpIcon fontSize="small" />}
            </IconButton>
          </Paper>
          {inActiveMatch && getRenderState().phase !== 'FINISHED' && (
            <Paper elevation={0} sx={pillSx}>
              <Tooltip title={vi ? 'Tạm dừng (Esc)' : 'Pause (Esc)'}>
                <IconButton
                  data-testid="bonkimals-pause-btn"
                  aria-label={vi ? 'Tạm dừng' : 'Pause'}
                  onClick={() => setPauseOpen(true)}
                  size="small"
                >
                  <PauseIcon fontSize="small" />
                </IconButton>
              </Tooltip>
            </Paper>
          )}
        </Stack>
      </Box>

      {loading && <LinearProgress sx={{ position: 'absolute', top: 0, left: 0, right: 0, zIndex: 10 }} />}
      {!use3DStage && (
        <Alert
          severity="warning"
          variant="filled"
          data-testid="bonkimals-webgl-fallback-banner"
          sx={{ position: 'absolute', top: 56, left: '50%', transform: 'translateX(-50%)', zIndex: 10, fontWeight: 700 }}
        >
          {stageError
            ? (vi ? `Không thể hiển thị 3D (${stageError}) — đã chuyển sang chế độ 2.5D.` : `3D stage unavailable (${stageError}) — switched to 2.5D fallback.`)
            : (vi ? 'Trình duyệt không hỗ trợ WebGL — đang chạy chế độ 2.5D.' : 'WebGL unavailable — running 2.5D fallback.')}
        </Alert>
      )}
      {(error || socket.error) && (
        <Alert severity="error" sx={{ position: 'absolute', top: 64, left: '50%', transform: 'translateX(-50%)', zIndex: 10 }}>
          {error ?? socket.error}
        </Alert>
      )}

      {!inActiveMatch && (
        <LobbySettingsPanel
          vi={vi}
          isHost={isHost}
          isLocalBotRoom={isLocalBotRoom}
          busy={busy}
          meId={myPlayerIdRef.current}
          maxPlayers={room?.max_players ?? 10}
          players={players}
          myReady={Boolean(myMember?.ready)}
          myTeamId={myTeamId}
          selectedPlushieId={selectedPlushieId}
          selectedColor={selectedColor}
          selectedAccessory={selectedAccessory}
          selectedLobbyMode={selectedLobbyMode}
          selectedMapId={selectedMapId}
          teamMode={teamMode}
          botCount={botCount}
          botDifficulty={botDifficulty}
          skillsEnabled={skillsEnabled}
          meshStyle={renderMode}
          reducedMotion={reducedMotion}
          mobileTab={mobileTab}
          roomCode={roomCode}
          maxRounds={maxRounds}
          roundDurationSec={roundDurationSec}
          chaosEnabled={chaosEnabled}
          onMobileTabChange={setMobileTab}
          onSelectPlushie={handleSelectPlushie}
          onSelectColor={handleSelectColor}
          onSelectAccessory={handleSelectAccessory}
          onSelectMode={handleSelectMode}
          onSelectMap={handleSelectMap}
          onSelectMaxRounds={setMaxRounds}
          onSelectRoundDuration={handleSelectRoundDuration}
          onToggleChaos={setChaosEnabled}
          onToggleTeamMode={handleToggleTeamMode}
          onSelectTeam={handleSelectTeam}
          onConfigureBots={handleConfigureBots}
          onToggleSkills={setSkillsEnabled}
          onStart={() => void onStart()}
          onReady={(r) => { sound.play('click'); socket.sendReady(r); }}
        />
      )}

      {inActiveMatch && (
        <MatchHudOverlay
          vi={vi}
          hud={getRenderState() as MatchHudSnapshot}
          meId={myPlayerIdRef.current}
          busy={busy}
          skillsEnabled={skillsEnabled}
          reducedMotion={reducedMotion}
          compact={compact}
          highContrast={settings.highContrast === 'on'}
          selectedPlushieId={selectedPlushieId}
          selectedColor={selectedColor}
          selectedAccessory={selectedAccessory}
          emoteWheelOpen={input.emoteWheelOpen}
          recentEmote={recentEmote}
          chargeProgress={input.chargeProgress}
          spectatedPlayerName={spectatedPlayerName}
          onCycleSpectate={handleCycleSpectate}
          onJoystickMove={input.setJoystickMove}
          onTriggerAction={input.triggerAction}
          onHoldAction={input.setHoldAction}
          onToggleEmoteWheel={input.toggleEmoteWheel}
          onSelectEmote={input.fireEmote}
          onCloseEmoteWheel={() => input.setEmoteWheelOpen(false)}
          onQuickRematch={() => void onQuickRematch()}
          onRestart={() => void onStart()}
          onBackToLobby={() => {
            setPauseOpen(false);
            stopLocalSimulation();
            resetRenderState();
            setRoom((prev) => (prev ? { ...prev, status: 'lobby' } : prev));
          }}
        />
      )}

      {inActiveMatch && (
        <BonkimalsMatchOverlays vi={vi} />
      )}

      <Dialog open={confirmLeave} onClose={() => setConfirmLeave(false)}>
        <DialogTitle>{vi ? 'Rời phòng?' : 'Leave room?'}</DialogTitle>
        <DialogContent>
          <DialogContentText>
            {inActiveMatch
              ? (vi ? 'Bạn đang ở trong trận. Nếu rời đi, kết quả hiệp này sẽ không được lưu.' : 'Match is in progress. Leaving now will forfeit this round.')
              : (vi ? 'Bạn có chắc muốn rời khỏi phòng này không?' : 'Are you sure you want to leave this room?')}
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setConfirmLeave(false)}>{vi ? 'Ở lại' : 'Stay'}</Button>
          <Button color="error" variant="contained" onClick={() => void doLeave()} disabled={busy === 'leave'}>
            {vi ? 'Rời phòng' : 'Leave'}
          </Button>
        </DialogActions>
      </Dialog>

<PauseSettingsModal
          open={pauseOpen}
          vi={vi}
          muted={muted}
          settings={settings}
          onResume={() => setPauseOpen(false)}
          onToggleMute={toggleMute}
          onSettingsChange={handleSettingsChange}
          onOpenTutorial={() => {
            setPauseOpen(false);
            setTutorialOpen(true);
          }}
          onLeaveRoom={() => {
            setPauseOpen(false);
            setConfirmLeave(true);
          }}
          onOpenRemap={() => setKeymapOpen(true)}
        />

      <RemapButtons
        open={keymapOpen}
        vi={vi}
        settings={settings}
        onClose={() => setKeymapOpen(false)}
        onKeymapChange={handleKeymapChange}
        onResetKeymap={handleResetKeymap}
      />

      <BonkimalsTutorialModal
        open={tutorialOpen}
        vi={vi}
        reducedMotion={reducedMotion}
        onClose={() => setTutorialOpen(false)}
      />

      {getRenderState().phase === 'FINISHED' && (
        <Box sx={{ mt: 2, p: 1.5, borderRadius: 2, bgcolor: 'rgba(15, 23, 42, 0.05)', border: '1px dashed', borderColor: 'divider' }}>
          <Typography variant="subtitle2" sx={{ fontWeight: 900, mb: 1, textTransform: 'uppercase', fontSize: '0.7rem', letterSpacing: '0.08em', color: 'text.secondary' }}>
            {vi ? 'MẪU LẠI TRẬN ĐẤU' : 'POST-MATCH TIPS'}
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.6, mb: 1 }}>
            {vi
              ? 'Thử nghiệm tổ hợp Đấm + Đá bay để gây Dizzy nhanh, giữ LMB để Túm đối thủ trước khi Ném, và nhấn R để tung Chiêu đặc biệt trong khoảnh khắc quyết định.'
              : 'Try Punch + Drop Kick combos to build Dizzy fast, Hold LMB to Grab rivals before Throwing, and press R to unleash your Signature Skill at key moments.'}
          </Typography>
          <Button
            size="small"
            variant="outlined"
            onClick={() => setTutorialOpen(true)}
            sx={{ borderRadius: '999px', fontWeight: 800 }}
          >
            {vi ? 'Xem lại Hướng dẫn' : 'Review Tutorial'}
          </Button>
        </Box>
      )}
    </Box>
  );
}
