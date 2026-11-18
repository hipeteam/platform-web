import React from 'react';
import {
  Alert,
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  IconButton,
  LinearProgress,
  Paper,
  Stack,
  Switch,
  Tab,
  Tabs,
  Tooltip,
  Typography,
} from '@mui/material';
import { useTheme } from '@mui/material/styles';
import {
  Check as CheckIcon,
  ContentCopy as ContentCopyIcon,
  ViewInAr as ViewInArIcon,
  Layers as LayersIcon,
  VolumeUp as VolumeUpIcon,
  VolumeOff as VolumeOffIcon,
} from '@mui/icons-material';
import { useNavigate, useParams } from 'react-router-dom';
import { getApiErrorMessage } from '@/services/api';
import { useAuth } from '@/lib/auth-context';
import { useLanguage } from '@/lib/language-context';
import {
  getBonkimalsRoom,
  joinBonkimalsRoom,
  leaveBonkimalsRoom,
} from '../api/bonkimalsApi';
import { useBonkimalsSocket } from '../hooks/useBonkimalsSocket';
import { useSnapshotInterpolation } from '../hooks/useSnapshotInterpolation';
import { useWasmPrediction } from '../hooks/useWasmPrediction';
import { mapRoomSnapshotToLiveFrame } from '../lib/snapshotToLiveFrame';


import { ResultsPodium, type PodiumPlacement } from '../components/ResultsPodium';
import { ChaosCardOverlay } from '../components/ChaosCardOverlay';
import { VirtualJoystick } from '../components/VirtualJoystick';
import {
  GUMMY_TILE_COLORS,
  PLUSHIES,
  PLUSHIE_ACCESSORIES,
  PLUSHIE_COLOR_SWATCHES,
  type HCPlushieAccessory,
} from '../theme';
import { sound } from '../lib/sound';
import { useMuted } from '../lib/useMuted';
import { useReducedMotion } from '../lib/useReducedMotion';
import { useRenderMode } from '../lib/useRenderMode';
import { burstConfetti, spawnHitSparks } from '../components/ParticleSystem';
import {
  BonkimalsDiorama3D,
  mapPhysicsStateToLiveFrame,
  type LiveRenderFrame,
} from '../three/BonkimalsDiorama3D';
import { ObliqueArena25D } from '../components/ObliqueArena25D';
import { PartyPhysicsEngine } from '../engine/partyPhysicsEngine';
import { getCrossTabChannel, type CrossTabVFXPayload, type CrossTabChaosCardDrawPayload } from '../lib/CrossTabChannel';
import {
  HC_CR_ROUNDS,
  HC_MAPS,
  HC_MIN_PLAYERS,
  getMapsForMode,
  type HCGameMode,
  type HCMapId,
  type HCPlushieId,
  type HCRoomInfo,
} from '../types';
import type { BMPhase, RoomSnapshot } from '../transport/roomSnapshot';

type HCRoomModeChoice = HCGameMode | 'party_cup';

const ROOM_MODE_OPTIONS: ReadonlyArray<{ id: HCRoomModeChoice; label: string; viLabel: string }> = [
  { id: 'party_cup', label: 'Party Cup', viLabel: 'Party Cup' },
  { id: 'color_rush', label: 'Color Rush', viLabel: 'Sàn Màu' },
  { id: 'plushie_knockout', label: 'Knockout', viLabel: 'Ð?u Tru?ng' },
  { id: 'gummy_candy_rush', label: 'Candy Rush', viLabel: 'Tranh K?o' },
];

const PLUSHIE_SKILLS: Record<string, { name: string; viName: string; viDesc: string; desc: string }> = {
  bo: { name: 'Hip Bump', viName: 'Lu?t Mông 180°', desc: 'Knocks rivals behind and beside you', viDesc: 'Xoay ngu?i h?t vang d?i th? xung quanh' },
  miu: { name: 'Quick Pounce', viName: 'V? Nhanh', desc: 'Lunges forward to disrupt carriers', viDesc: 'Lao v? t?i phá nh?p d?i th?' },
  mochi: { name: 'Bunny Hop', viName: 'Nh?y Lò Xo', desc: 'Leaps high over traps & falling tiles', viDesc: 'B?t cao vu?t b?y & ô s?p s?p' },
  bep: { name: 'Sonic Quack', viName: 'Qu?c Sóng Âm', desc: 'Pushes nearby rivals in 360°', viDesc: 'Phát sóng âm d?y lùi xung quanh 360°' },
  com: { name: 'Puff Shield', viName: 'Ph?ng Má Ph?n Ðòn', desc: 'Reflects bumps while puffed', viDesc: 'Ph?n l?i l?c d?y khi b? húc' },
  bong: { name: 'Fluff Roll', viName: 'Cu?n Tròn Bông Xù', desc: 'Rolls fast knocking rivals aside', viDesc: 'Lan nhanh h?t ngã d?i th? trên du?ng' },
  hatde: { name: 'Tangerine Drop', viName: 'Quýt V? Tron', desc: 'Drops slippery peel behind', viDesc: 'Th? v? quýt làm tron d?i th?' },
  bu: { name: 'Dino Stomp', viName: 'D?m Rung Sàn', desc: 'Shockwave staggers nearby rivals', viDesc: 'Sóng rung làm d?i th? l?o d?o' },
};

function readLocalGuestName(): string {
  try {
    const saved = localStorage.getItem('bonkimals_guest_name');
    if (saved && saved.trim()) return saved.trim();
  } catch { /* ignore */ }
  return 'B?n';
}

function readSavedPlushie(): string {
  try {
    const saved = localStorage.getItem('bonkimals_plushie_id');
    if (saved && PLUSHIES.some((p) => p.id === saved)) return saved;
  } catch { /* ignore */ }
  return PLUSHIES[0].id;
}

function readSavedColor(): string | null {
  try {
    return localStorage.getItem('bonkimals_plushie_color');
  } catch { return null; }
}

function readSavedAccessory(): HCPlushieAccessory {
  try {
    const saved = localStorage.getItem('bonkimals_plushie_accessory');
    if (saved && PLUSHIE_ACCESSORIES.some((a) => a.id === saved)) {
      return saved as HCPlushieAccessory;
    }
  } catch { /* ignore */ }
  return 'none';
}

function resolveModeFromRoomCode(code: string): HCRoomModeChoice {
  if (code.includes('PLUSHIE_KNOCKOUT')) return 'plushie_knockout';
  if (code.includes('GUMMY_CANDY_RUSH')) return 'gummy_candy_rush';
  if (code.includes('COLOR_RUSH')) return 'color_rush';
  try {
    const saved = localStorage.getItem('bonkimals_game_mode');
    if (saved === 'plushie_knockout' || saved === 'gummy_candy_rush' || saved === 'color_rush' || saved === 'party_cup') {
      return saved;
    }
  } catch { /* ignore */ }
  return 'party_cup';
}

/** Map Rust `BMPhase` to the uppercase phase strings the renderer/HUD expect. */
const BM_PHASE_TO_HUD: Record<BMPhase, string> = {
  lobby: 'WAITING',
  countdown: 'COUNTDOWN',
  scramble: 'SCRAMBLE',
  round_end: 'RESOLVE',
  match_end: 'FINISHED',
};
function normalizeBmPhase(phase: BMPhase): string {
  return BM_PHASE_TO_HUD[phase] ?? 'SCRAMBLE';
}

/** Map Rust `RoomState` (snake_case) to the frontend room status vocabulary. */
function resolveBmMapId(mapId: string | undefined, fallback: HCMapId): HCMapId {
  if (mapId && getMapsForMode((mapId as HCMapId) ? 'color_rush' : 'color_rush')) {
    const all = ['gummy_spring_box','tet_candy_tray','steaming_dimsum_table','floating_ducky_tub','boba_milk_tea_factory','toy_train_station','velvet_valley','sweet_canyon','marshmallow_maze','gummy_plains','cotton_peaks','bouncy_arena'];
    if (all.includes(mapId)) return mapId as HCMapId;
  }
  return fallback;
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
}
interface RustRoomInfo {
  room_code?: string;
  room_id?: string;
  state?: string;
  config?: { max_players?: number };
  players?: RustRoomPlayer[];
  host_id?: string | null;
}

/**
 * The Rust `GET /rooms/:code` handler returns `PlayerInfoPublic[]`
 * (`{id, name, ...}`) rather than the frontend `HCRoomPlayer` shape. Normalize it
 * so the lobby renders without a flash of malformed data; the WS `room_state`
 * broadcast keeps it fresh afterwards.
 */
function normalizeRustRoom(
  raw: unknown,
  fallbackCode: string,
  currentUserId?: string,
  currentUserName?: string,
): HCRoomInfo {
  const r = (raw ?? {}) as RustRoomInfo;
  const players = Array.isArray(r.players) ? r.players : [];
  const hasRustShape = players.some((p) => p && typeof p.id === 'string');
  if (!hasRustShape) return raw as HCRoomInfo;
  const isMember = players.some(
    (p) =>
      (currentUserId && p.id === currentUserId) ||
      (currentUserName && p.name === currentUserName),
  );
  return {
    room_code: r.room_code ?? fallbackCode,
    room_id: r.room_id ?? '',
    host_player_id: r.host_id ?? '',
    status: roomStateToStatus(String(r.state ?? '')),
    player_count: players.length,
    max_players: r.config?.max_players ?? 10,
    players: players.map((p) => ({
      player_id: p.id,
      display_name: p.name,
      is_host: p.is_host,
      ready: p.is_ready,
      connected: true,
    })),
    you_are_member: isMember,
  };
}

interface MatchHudSnapshot {
  mode: HCGameMode;
  phase: string;
  roundNumber: number;
  maxRounds: number;
  safeColor: string | null;
  remainingSec: number;
  chaosCard: string | null;
  activeChaosCard?: { id: string; name: string; description: string; rarity: string } | null;
  mash?: { presses: number; required: number; remaining: number } | null;
  eliminated?: boolean;
  hauntCooldownSec?: number;
  placements: PodiumPlacement[];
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
  const { renderMode, setRenderMode, webglSupported } = useRenderMode();

  const [room, setRoom] = React.useState<HCRoomInfo | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [busy, setBusy] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [copied, setCopied] = React.useState(false);
  const [confirmLeave, setConfirmLeave] = React.useState(false);
  const [mobileLobbyTab, setMobileLobbyTab] = React.useState<'character' | 'match'>('character');

  // Player customization
  const [selectedPlushieId, setSelectedPlushieId] = React.useState<string>(readSavedPlushie);
  const [selectedColor, setSelectedColor] = React.useState<string | null>(readSavedColor);
  const [selectedAccessory, setSelectedAccessory] = React.useState<HCPlushieAccessory>(readSavedAccessory);

  // Match setup
  const [selectedLobbyMode, setSelectedLobbyMode] = React.useState<HCRoomModeChoice>(() => resolveModeFromRoomCode(roomCode));
  const [selectedMapId, setSelectedMapId] = React.useState<HCMapId>('gummy_spring_box');
  const [skillsEnabled, setSkillsEnabled] = React.useState(true);

  // Live 60fps simulation refs (zero React re-renders per frame)
  const liveFrameRef = React.useRef<LiveRenderFrame | null>(null);
  const engineRef = React.useRef<PartyPhysicsEngine | null>(null);
  const rafSimRef = React.useRef<number>(0);
  const arenaContainerRef = React.useRef<HTMLDivElement | null>(null);
  const prevHudPhaseRef = React.useRef<string>('');
  const inputRef = React.useRef({
    dx: 0,
    dy: 0,
    bump: false,
    slap: false,
    grab: false,
    skill: false,
    emote: 0,
    mash: false,
    haunt: false,
  });
  const keysRef = React.useRef<Set<string>>(new Set());
  // Player id reported by the Rust server (WS welcome / ticket), used to flag "me".
  const myPlayerIdRef = React.useRef<string | null>(null);

  // Snapshot interpolation for online mode (bypasses PartyPhysicsEngine)
  const { pushSnapshot, getInterpolated } = useSnapshotInterpolation();
  const rafOnlineRef = React.useRef<number>(0);

  // Client-side prediction (bm-sim wasm) — populated once the socket connects.
  // Refs are used so the socket `onSnapshot` closure and the render loop can
  // reach the predictor without stale closures or temporal-dead-zone hazards.
  const reconcilePredictionRef = React.useRef<
    ((snap: RoomSnapshot, playerId: string) => void) | null
  >(null);
  const predictLocalPredictionRef = React.useRef<
    | ((
        move: { dx: number; dy: number },
        ticks: number,
        flags?: number,
      ) => { x: number; y: number; z: number } | null)
    | null
  >(null);
  const predictionReadyRef = React.useRef(false);

  // Lightweight HUD state (synced ~5Hz or on phase change)
  const [hud, setHud] = React.useState<MatchHudSnapshot | null>(null);

  const isLocalBotRoom = /^(BOT-|LOCAL-)/i.test(roomCode);
  const meId = user?.id ?? (isLocalBotRoom ? 'guest_player' : null);
  const isHost = !!(room && meId && room.host_player_id === meId);
  const myMember = room?.players.find((p) => p.player_id === meId);
  const inActiveMatch = !!(hud || room?.status === 'in_match' || room?.status === 'results');

  // Keep map selection valid for the chosen mode
  React.useEffect(() => {
    const subMode: HCGameMode = selectedLobbyMode === 'party_cup' ? 'color_rush' : selectedLobbyMode;
    const validMaps = getMapsForMode(subMode);
    if (!validMaps.includes(selectedMapId) && validMaps.length > 0) {
      setSelectedMapId(validMaps[0]);
    }
  }, [selectedLobbyMode, selectedMapId]);

  const handleSelectPlushie = (id: string) => {
    setSelectedPlushieId(id);
    sound.play('click');
    try { localStorage.setItem('bonkimals_plushie_id', id); } catch { /* ignore */ }
  };

  const handleSelectColor = (color: string | null) => {
    setSelectedColor(color);
    try {
      if (color) localStorage.setItem('bonkimals_plushie_color', color);
      else localStorage.removeItem('bonkimals_plushie_color');
    } catch { /* ignore */ }
  };

  const handleSelectAccessory = (acc: HCPlushieAccessory) => {
    setSelectedAccessory(acc);
    try { localStorage.setItem('bonkimals_plushie_accessory', acc); } catch { /* ignore */ }
  };

  const handleSelectLobbyMode = (m: HCRoomModeChoice) => {
    setSelectedLobbyMode(m);
    try { localStorage.setItem('bonkimals_game_mode', m); } catch { /* ignore */ }
  };

  const loadRoom = React.useCallback(async () => {
    if (!roomCode) return;
    if (isLocalBotRoom) {
      const playerName = user?.displayName || readLocalGuestName();
      const playerIdLocal = user?.id ?? 'guest_player';
      setRoom({
        room_code: roomCode,
        room_id: roomCode,
        host_player_id: playerIdLocal,
        status: 'lobby',
        player_count: 4,
        max_players: 10,
        you_are_member: true,
        players: [
          { player_id: playerIdLocal, display_name: playerName, is_host: true, ready: true, connected: true },
          { player_id: 'bot_mochi', display_name: 'Mochi Bot', is_host: false, ready: true, connected: true },
          { player_id: 'bot_com', display_name: 'C?m Bot', is_host: false, ready: true, connected: true },
          { player_id: 'bot_xu', display_name: 'Xù Bot', is_host: false, ready: true, connected: true },
        ],
      });
      setError(null);
      setLoading(false);
      return;
    }
    if (authStatus === 'loading') return;
    try {
      const playerName = user?.displayName || readLocalGuestName();
      let raw = await getBonkimalsRoom(roomCode);
      let normalized = normalizeRustRoom(raw, roomCode, user?.id, playerName);
      if (!normalized.you_are_member) {
        await joinBonkimalsRoom(roomCode, {
          playerName,
          plushieType: selectedPlushieId,
          isGuest: !user,
        });
        raw = await getBonkimalsRoom(roomCode);
        normalized = normalizeRustRoom(raw, roomCode, user?.id, playerName);
        if (!normalized.you_are_member) {
          normalized = { ...normalized, you_are_member: true };
        }
      }
      setRoom(normalized);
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

  // Online socket support for authenticated rooms
  const socket = useBonkimalsSocket({
    roomCode,
    enabled: !!roomCode && !isLocalBotRoom && Boolean(room?.you_are_member),
    playerName: user?.displayName || readLocalGuestName(),
    plushieType: selectedPlushieId,
    isGuest: !user,
    onRoomState: (payload) => {
      setRoom((prev) => ({
        room_code: payload.room_code || prev?.room_code || roomCode,
        room_id: prev?.room_id ?? '',
        host_player_id: payload.host_id ?? prev?.host_player_id ?? '',
        status: roomStateToStatus(payload.state) || prev?.status || 'lobby',
        player_count: payload.players?.length ?? prev?.player_count ?? 0,
        max_players: prev?.max_players ?? 10,
        players: (payload.players ?? []).map((p) => ({
          player_id: p.id,
          display_name: p.name,
          is_host: p.is_host,
          ready: p.is_ready,
          connected: true,
        })),
        you_are_member: true,
      }));
    },
    onSnapshot: (snap: RoomSnapshot) => {
      pushSnapshot(snap);

      const phase = normalizeBmPhase(snap.phase);
      const gMode: HCGameMode = snap.mode === 'party_cup' ? 'color_rush' : (snap.mode as HCGameMode);
      const myId = myPlayerIdRef.current;
      if (myId) reconcilePredictionRef.current?.(snap, myId);
      const snapPlayers = snap.players ?? [];
      const myPlayer = snapPlayers.find((p) => p.id === myId);
      const sorted = [...snapPlayers].sort((a, b) => (b.score ?? 0) - (a.score ?? 0));
      const placements = (snap.podium && snap.podium.length > 0)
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
      if (phase === 'FINISHED' && prevHudPhaseRef.current !== 'FINISHED' && !reducedMotion && arenaContainerRef.current) {
        burstConfetti(arenaContainerRef.current, 64);
      }
      prevHudPhaseRef.current = phase;
      setHud({
        mode: gMode,
        phase,
        roundNumber: snap.round_number ?? 1,
        maxRounds: snap.max_rounds ?? HC_CR_ROUNDS,
        safeColor: null,
        remainingSec: Math.max(0, Math.ceil(snap.round_time_remaining ?? 0)),
        chaosCard: null,
        activeChaosCard: null,
        mash: null,
        eliminated: !!myPlayer?.is_eliminated,
        hauntCooldownSec: 0,
        placements,
      });
    },
  });

  myPlayerIdRef.current = socket.playerId ?? meId;

  const { status: socketStatus, error: socketError, sendMove, sendAction: emitSocketAction, sendReady: emitSocketReady, sendRequestStart, sendRematch, disconnect } = socket;

  // Client-side prediction: reconcile with server snapshots (onSnapshot above)
  // and predict local movement each render frame. Disabled for local bot rooms,
  // which already run the in-browser PartyPhysicsEngine.
  const prediction = useWasmPrediction(socketStatus === 'connected' && !isLocalBotRoom);
  reconcilePredictionRef.current = prediction.reconcile;
  predictLocalPredictionRef.current = prediction.predictLocal;
  predictionReadyRef.current = prediction.ready;

  // Stable refs so the online interpolation RAF loop can read current values without stale closures
  const selectedPlushieIdRef = React.useRef(selectedPlushieId);
  selectedPlushieIdRef.current = selectedPlushieId;
  const selectedColorRef = React.useRef(selectedColor);
  selectedColorRef.current = selectedColor;
  const selectedAccessoryRef = React.useRef(selectedAccessory);
  selectedAccessoryRef.current = selectedAccessory;
  const selectedMapIdRef = React.useRef(selectedMapId);
  selectedMapIdRef.current = selectedMapId;
  const getInterpolatedRef = React.useRef(getInterpolated);
  getInterpolatedRef.current = getInterpolated;

  // Cross-tab synchronization for local/bot rooms
  React.useEffect(() => {
    if (!isLocalBotRoom) return;
    
    const crossTabChannel = getCrossTabChannel();
    
    // Listen for VFX triggers from other tabs
    const offVfx = crossTabChannel.on('vfx-trigger', (payload: CrossTabVFXPayload, _fromTabId: string) => {
      if (!reducedMotion && arenaContainerRef.current) {
        const rect = arenaContainerRef.current.getBoundingClientRect();
        const x = payload.x * rect.width;
        const y = payload.y * rect.height;
        
        switch (payload.type) {
          case 'confetti':
            burstConfetti(arenaContainerRef.current, payload.count);
            break;
          case 'sparks':
            spawnHitSparks(arenaContainerRef.current, x, y, payload.count);
            break;
          case 'pop':
            // Pop particles at position
            spawnHitSparks(arenaContainerRef.current, x, y, payload.count);
            break;
          case 'hearts':
          case 'stars':
            // Use spawnHitSparks for hearts/stars too (could be extended)
            spawnHitSparks(arenaContainerRef.current, x, y, payload.count);
            break;
          case 'victory-stars':
            // Victory stars at center top
            spawnHitSparks(arenaContainerRef.current, rect.width * 0.5, rect.height * 0.3, payload.count);
            break;
        }
      }
    });
    
    // Listen for chaos card draw from other tabs
    const offChaosCard = crossTabChannel.on('chaos-card-draw', (payload: CrossTabChaosCardDrawPayload, _fromTabId: string) => {
      // The chaos card will be reflected in the next snapshot from the host
      // But we can also trigger the VFX immediately based on the vfxKey
      if (!reducedMotion && arenaContainerRef.current && payload.card.vfxKey) {
        const rect = arenaContainerRef.current.getBoundingClientRect();
        // Trigger VFX based on the chaos card's vfxKey
        switch (payload.card.vfxKey) {
          case 'gravity_flip':
          case 'speed_boost':
          case 'shrink':
          case 'giant':
          case 'reverse_controls':
          case 'sticky_floor':
          case 'ice_rink':
          case 'chaos_wind':
          case 'time_warp':
          case 'phantom_tiles':
          case 'magnet':
          case 'shield_burst':
            // Spawn sparks/particles at center for chaos card activation
            spawnHitSparks(arenaContainerRef.current, rect.width * 0.5, rect.height * 0.5, 20);
            break;
        }
      }
    });
    
    return () => {
      offVfx();
      offChaosCard();
    };
  }, [isLocalBotRoom, reducedMotion]);

  // Online interpolation RAF loop — only active when socket is connected, skips PartyPhysicsEngine
  const stopOnlineRaf = React.useCallback(() => {
    if (rafOnlineRef.current) {
      cancelAnimationFrame(rafOnlineRef.current);
      rafOnlineRef.current = 0;
    }
  }, []);

  React.useEffect(() => {
    if (isLocalBotRoom || socketStatus !== 'connected') {
      stopOnlineRaf();
      return;
    }

    let running = true;

    // Fixed-timestep accumulator so prediction advances at 60 Hz regardless of
    // display refresh rate (144 Hz monitors would otherwise over-step).
    const FIXED_DT_MS = 1000 / 60;
    let lastPredictTime = performance.now();
    let predictAccumulator = 0;

    const renderLoop = () => {
      if (!running) return;
      const snap = getInterpolatedRef.current();
      if (snap) {
        const myId = myPlayerIdRef.current;
        const mapId = resolveBmMapId(snap.map_id, selectedMapIdRef.current);
        const gMode: HCGameMode = snap.mode === 'party_cup' ? 'color_rush' : (snap.mode as HCGameMode);
        const frame = mapRoomSnapshotToLiveFrame(snap, myId);
        // Overlay local player customizations on top of server data
        frame.mode = gMode;
        frame.mapId = mapId;
        frame.players = frame.players.map((p: (typeof frame.players)[number]) => {
          if (p.isMe) {
            return {
              ...p,
              plushieId: selectedPlushieIdRef.current,
              color: selectedColorRef.current,
              accessory: selectedAccessoryRef.current,
            };
          }
          return p;
        });
        // Client-side prediction: advance the wasm world by the elapsed fixed
        // ticks and override the local player's rendered position. Server
        // snapshots reconcile (snap back) via onSnapshot above.
        if (predictionReadyRef.current && myId) {
          const nowMs = performance.now();
          predictAccumulator += nowMs - lastPredictTime;
          lastPredictTime = nowMs;
          let ticks = Math.floor(predictAccumulator / FIXED_DT_MS);
          if (ticks > 6) ticks = 6;
          if (ticks >= 1) {
            predictAccumulator -= ticks * FIXED_DT_MS;
            const predicted = predictLocalPredictionRef.current?.(inputRef.current, ticks);
            if (predicted) {
              frame.players = frame.players.map((p) =>
                p.isMe
                  ? { ...p, x: predicted.x, y: predicted.z, z: predicted.y }
                  : p,
              );
            }
          }
        }
        liveFrameRef.current = frame;
      }
      rafOnlineRef.current = requestAnimationFrame(renderLoop);
    };

    rafOnlineRef.current = requestAnimationFrame(renderLoop);
    return () => {
      running = false;
      stopOnlineRaf();
    };
  }, [isLocalBotRoom, socketStatus, stopOnlineRaf]);

  React.useEffect(() => () => stopOnlineRaf(), [stopOnlineRaf]);

  const updateDirFromKeys = React.useCallback(() => {
    const k = keysRef.current;
    const dx = (k.has('ArrowRight') || k.has('d') || k.has('D') ? 1 : 0) - (k.has('ArrowLeft') || k.has('a') || k.has('A') ? 1 : 0);
    const dy = (k.has('ArrowDown') || k.has('s') || k.has('S') ? 1 : 0) - (k.has('ArrowUp') || k.has('w') || k.has('W') ? 1 : 0);
    inputRef.current.dx = dx;
    inputRef.current.dy = dy;
  }, []);

  const triggerAction = React.useCallback((action: 'bump' | 'slap' | 'grab' | 'skill' | 'mash' | 'haunt') => {
    sound.play('click');
    if (!reducedMotion && arenaContainerRef.current && (action === 'bump' || action === 'slap' || action === 'skill')) {
      const rect = arenaContainerRef.current.getBoundingClientRect();
      spawnHitSparks(arenaContainerRef.current, rect.width * 0.5, rect.height * 0.55, action === 'slap' ? 14 : 10);
      
      // Cross-tab: broadcast VFX to other tabs for local bot rooms
      if (isLocalBotRoom) {
        const crossTabChannel = getCrossTabChannel();
        crossTabChannel.broadcastVFX({
          type: 'sparks',
          x: 0.5,
          y: 0.55,
          count: action === 'slap' ? 14 : 10,
        });
      }
    }
    if (isLocalBotRoom) {
      inputRef.current[action] = true;
      window.setTimeout(() => {
        inputRef.current[action] = false;
      }, 120);
    } else if (socketStatus === 'connected') {
      emitSocketAction(action);
    }
  }, [isLocalBotRoom, socketStatus, emitSocketAction, reducedMotion]);

  // Space doubles as the mash key while stunned / carried, or haunt while eliminated.
  const mashActive = !!(hud?.mash && hud.mash.remaining > 0);
  const mashActiveRef = React.useRef(mashActive);
  mashActiveRef.current = mashActive;
  const eliminatedRef = React.useRef(!!hud?.eliminated);
  eliminatedRef.current = !!hud?.eliminated;
  const triggerActionRef = React.useRef(triggerAction);
  triggerActionRef.current = triggerAction;

  React.useEffect(() => {
    const onDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) return;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) e.preventDefault();
      if (inActiveMatch && !e.repeat) {
        if (e.code === 'Space') {
          e.preventDefault();
          if (eliminatedRef.current) {
            triggerActionRef.current('haunt');
          } else {
            triggerActionRef.current(mashActiveRef.current ? 'mash' : 'bump');
          }
          return;
        }
        if (e.key === 'h' || e.key === 'H') {
          if (eliminatedRef.current) {
            triggerActionRef.current('haunt');
            return;
          }
        }
        if (e.key === 'j' || e.key === 'J') { triggerAction('slap'); return; }
        if (e.key === 'k' || e.key === 'K') { triggerAction('grab'); return; }
        if ((e.key === 'e' || e.key === 'E') && skillsEnabled) { triggerAction('skill'); return; }
      }
      keysRef.current.add(e.key);
      updateDirFromKeys();
    };
    const onUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.key);
      keysRef.current.delete(e.key.toLowerCase());
      keysRef.current.delete(e.key.toUpperCase());
      updateDirFromKeys();
    };
    const onBlur = () => {
      keysRef.current.clear();
      updateDirFromKeys();
    };
    window.addEventListener('keydown', onDown);
    window.addEventListener('keyup', onUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onDown);
      window.removeEventListener('keyup', onUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [inActiveMatch, skillsEnabled, triggerAction, updateDirFromKeys]);

  // Online 20Hz move emitter
  React.useEffect(() => {
    if (!inActiveMatch || isLocalBotRoom || socketStatus !== 'connected') return;
    const id = window.setInterval(() => {
      sendMove(inputRef.current.dx, inputRef.current.dy);
    }, 50);
    return () => window.clearInterval(id);
  }, [inActiveMatch, isLocalBotRoom, socketStatus, sendMove]);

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

  React.useEffect(() => () => stopLocalSimulation(), [stopLocalSimulation]);

  const onStart = async () => {
    if (!roomCode) return;
    sound.play('click');
    if (isLocalBotRoom) {
      stopLocalSimulation();
      const myDef = PLUSHIES.find((p) => p.id === selectedPlushieId) ?? PLUSHIES[0];
      const botSpecies = ['mochi', 'com', 'bong'];
      const simPlayers = (room?.players ?? []).map((p, i) => {
        const isMe = p.player_id === meId;
        const pId = isMe ? selectedPlushieId : botSpecies[(i - 1) % botSpecies.length];
        const pDef = PLUSHIES.find((x) => x.id === pId) ?? myDef;
        return {
          id: p.player_id,
          name: p.display_name,
          plushieId: pId,
          color: isMe ? (selectedColor ?? pDef.color) : pDef.color,
          accessory: isMe ? selectedAccessory : ('none' as HCPlushieAccessory),
          teamId: null,
          isHost: p.is_host,
          isLocal: isMe,
        };
      });

      const startMode: HCGameMode = selectedLobbyMode === 'party_cup' ? 'color_rush' : selectedLobbyMode;
      const engine = new PartyPhysicsEngine(
        selectedLobbyMode === 'party_cup' ? ('party_cup' as HCGameMode) : startMode,
        selectedMapId,
        simPlayers,
        meId ?? 'guest_player',
        HC_CR_ROUNDS,
      );
      engine.startMatch();
      engineRef.current = engine;
      setRoom((prev) => (prev ? { ...prev, status: 'in_match' } : prev));
      sound.play('go');

      // Track last chaos card for cross-tab VFX sync
      let lastActiveChaosCardId: string | null = null;
      const crossTabChannel = getCrossTabChannel();

      let lastTs = performance.now();
      let lastHudSync = 0;
      let prevPhase = '';

      const stepLoop = (now: number) => {
        const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
        lastTs = now;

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
            phase: st.phase,
            roundNumber: st.roundNumber,
            maxRounds: st.maxRounds,
            safeColor: st.safeColor,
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
            placements: sorted.map((p, idx) => ({
              player_id: p.id,
              display_name: p.name,
              score: p.score,
              safe_rounds: p.safeRounds,
              rank: idx + 1,
            })),
          });

          // Cross-tab: broadcast chaos card VFX when a new card is drawn
          if (st.activeChaosCard && st.activeChaosCard.id !== lastActiveChaosCardId) {
            lastActiveChaosCardId = st.activeChaosCard.id;
            crossTabChannel.broadcastChaosCardDraw({
              card: {
                id: st.activeChaosCard.id,
                name: st.activeChaosCard.name,
                description: st.activeChaosCard.description,
                rarity: st.activeChaosCard.rarity,
                vfxKey: st.activeChaosCard.vfxKey,
                sfxKey: st.activeChaosCard.sfxKey,
                duration: st.activeChaosCard.duration,
              },
            });
          } else if (!st.activeChaosCard) {
            lastActiveChaosCardId = null;
          }
        }

        if (st.phase !== 'FINISHED') {
          rafSimRef.current = requestAnimationFrame(stepLoop);
        } else {
          sound.play('finish');
          if (!reducedMotion && arenaContainerRef.current) {
            burstConfetti(arenaContainerRef.current, 72);
            
            // Cross-tab: broadcast victory confetti
            if (isLocalBotRoom) {
              const crossTabChannel = getCrossTabChannel();
              crossTabChannel.broadcastVFX({
                type: 'confetti',
                x: 0.5,
                y: 0.3,
                count: 72,
              });
            }
          }
        }
      };

      rafSimRef.current = requestAnimationFrame(stepLoop);
      return;
    }

    setBusy('start');
    setError(null);
    try {
      // Online: the host asks the server to start over the WS (request_start).
      sendRequestStart();
    } catch (e) {
      setError(getApiErrorMessage(e, vi ? 'Không th? b?t d?u tr?n' : 'Failed to start match'));
    } finally {
      setBusy(null);
    }
  };

  const onQuickRematch = async () => {
    if (!roomCode) return;
    sound.play('click');
    setBusy('rematch');
    setError(null);
    try {
      if (isLocalBotRoom) {
        // Local practice: restart the client-authoritative engine immediately.
        await onStart();
      } else {
        // Online: ask the host-authoritative server to reset the match over the WS.
        sendRematch();
        setHud(null);
      }
    } catch (e) {
      setError(getApiErrorMessage(e, vi ? 'Không th? choi l?i' : 'Failed to rematch'));
    } finally {
      setBusy(null);
    }
  };

  const onReady = async (ready: boolean) => {
    if (!roomCode) return;
    sound.play('click');
    setBusy('ready');
    setError(null);
    try {
      // Online: toggle ready over the WS; room_state broadcast updates the lobby.
      emitSocketReady(ready);
    } catch (e) {
      setError(getApiErrorMessage(e, vi ? 'Không c?p nh?t du?c tr?ng thái' : 'Failed to update ready state'));
    } finally {
      setBusy(null);
    }
  };

  const doLeave = async () => {
    if (!roomCode) return;
    setBusy('leave');
    setConfirmLeave(false);
    stopLocalSimulation();
    if (!isLocalBotRoom) {
      try { await leaveBonkimalsRoom(roomCode); } catch { /* ignore */ }
    }
    disconnect();
    navigate('/bonkimals');
  };

  const onCopy = async () => {
    sound.play('click');
    try {
      await navigator.clipboard.writeText(roomCode);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch { /* ignore */ }
  };

  if (!roomCode) {
    return <Alert severity="warning">{vi ? 'Thi?u mã phòng' : 'Missing room code'}</Alert>;
  }

  const players = room?.players ?? [];
  const allReady = players.length >= HC_MIN_PLAYERS && players.every((p) => p.is_host || p.ready);
  const activePlushie = PLUSHIES.find((p) => p.id === selectedPlushieId) ?? PLUSHIES[0];
  const activeSkill = PLUSHIE_SKILLS[selectedPlushieId] ?? PLUSHIE_SKILLS.bo;
  const subModeForMaps: HCGameMode = selectedLobbyMode === 'party_cup' ? 'color_rush' : selectedLobbyMode;
  const availableMaps = HC_MAPS.filter((m) => m.mode === subModeForMaps);

  const floatingPanelSx = {
    borderRadius: '20px',
    backdropFilter: 'blur(12px)',
    backgroundColor: isDark ? 'rgba(15, 23, 42, 0.84)' : 'rgba(255, 255, 255, 0.90)',
    border: isDark ? '1px solid rgba(255, 255, 255, 0.12)' : '1px solid rgba(203, 213, 225, 0.85)',
    boxShadow: isDark ? '0 16px 40px rgba(0, 0, 0, 0.4)' : '0 16px 40px rgba(15, 23, 42, 0.1)',
  };

  const safeTileMeta = hud?.safeColor ? GUMMY_TILE_COLORS[hud.safeColor] : null;

  return (
    <Box
      sx={{
        position: 'relative',
        width: '100%',
        height: '100dvh',
        minHeight: '100dvh',
        overflow: 'hidden',
      }}
    >
      {/* Full-Viewport 3D Stage (3D GLB vs 3D Hình h?c; 2.5D fallback if no WebGL) */}
      <Box ref={arenaContainerRef} sx={{ position: 'absolute', inset: 0, zIndex: 0 }}>
        {webglSupported ? (
          <BonkimalsDiorama3D
            mode={inActiveMatch ? 'match' : 'lobby'}
            meshStyle={renderMode}
            plushieId={selectedPlushieId}
            customColor={selectedColor}
            accessory={selectedAccessory}
            gameMode={hud?.mode ?? subModeForMaps}
            mapId={selectedMapId}
            renderFrameRef={liveFrameRef}
          />
        ) : (
          <ObliqueArena25D
            mode={inActiveMatch ? 'match' : 'lobby'}
            plushieId={selectedPlushieId}
            customColor={selectedColor}
            accessory={selectedAccessory}
            gameMode={hud?.mode ?? subModeForMaps}
            renderFrameRef={liveFrameRef}
          />
        )}
      </Box>

      {/* Top Floating Bar */}
      <Box
        sx={{
          position: 'absolute',
          top: 12,
          left: { xs: 112, sm: 132 },
          right: 12,
          zIndex: 5,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 1,
          pointerEvents: 'none',
        }}
      >
        <Paper
          elevation={0}
          sx={{
            ...floatingPanelSx,
            borderRadius: '999px',
            px: 1.5,
            py: 0.4,
            display: 'flex',
            alignItems: 'center',
            gap: 0.5,
            pointerEvents: 'auto',
          }}
        >
          <Typography variant="body2" sx={{ fontWeight: 800, fontSize: { xs: '0.78rem', sm: '0.88rem' } }}>
            {roomCode}
          </Typography>
          <Tooltip title={copied ? t('Ðã chép!', 'Copied!') : t('Chép mã phòng', 'Copy code')}>
            <IconButton aria-label={t('Chép mã phòng', 'Copy room code')} onClick={() => void onCopy()} size="small">
              <ContentCopyIcon sx={{ fontSize: 15 }} />
            </IconButton>
          </Tooltip>
        </Paper>

        <Stack direction="row" spacing={0.75} alignItems="center" sx={{ pointerEvents: 'auto' }}>
          {webglSupported && (
            <Paper
              elevation={0}
              sx={{
                ...floatingPanelSx,
                borderRadius: '999px',
                p: 0.35,
                display: 'flex',
                alignItems: 'center',
              }}
            >
              <Button
                size="small"
                onClick={() => setRenderMode('3d-glb')}
                variant={renderMode === '3d-glb' ? 'contained' : 'text'}
                startIcon={<ViewInArIcon sx={{ fontSize: 15 }} />}
                sx={{ minWidth: 74, py: 0.25, px: 1, borderRadius: '999px', fontSize: '0.74rem', fontWeight: 800, whiteSpace: 'nowrap' }}
              >
                3D GLB
              </Button>
              <Button
                size="small"
                onClick={() => setRenderMode('3d-geo')}
                variant={renderMode === '3d-geo' ? 'contained' : 'text'}
                startIcon={<LayersIcon sx={{ fontSize: 15 }} />}
                sx={{ minWidth: 82, py: 0.25, px: 1, borderRadius: '999px', fontSize: '0.74rem', fontWeight: 800, whiteSpace: 'nowrap' }}
              >
                {vi ? '3D Hình h?c' : '3D Geo'}
              </Button>
            </Paper>
          )}

          <Paper elevation={0} sx={{ ...floatingPanelSx, borderRadius: '999px' }}>
            <IconButton aria-label={t('B?t/t?t âm thanh', 'Toggle sound')} onClick={toggleMute} size="small">
              {muted ? <VolumeOffIcon fontSize="small" /> : <VolumeUpIcon fontSize="small" />}
            </IconButton>
          </Paper>

          <Button
            size="small"
            variant="contained"
            onClick={() => setConfirmLeave(true)}
            disabled={busy !== null}
            sx={{
              borderRadius: '999px',
              fontWeight: 700,
              backgroundColor: isDark ? 'rgba(15, 23, 42, 0.88)' : 'rgba(255, 255, 255, 0.92)',
              color: isDark ? '#f8fafc' : '#0f172a',
              '&:hover': { backgroundColor: isDark ? 'rgba(30,41,59,0.95)' : '#ffffff' },
            }}
          >
            {vi ? 'R?i phòng' : 'Leave'}
          </Button>
        </Stack>
      </Box>

      {loading && <LinearProgress sx={{ position: 'absolute', top: 0, left: 0, right: 0, zIndex: 10 }} />}
      {(error || socketError) && (
        <Alert severity="error" sx={{ position: 'absolute', top: 64, left: '50%', transform: 'translateX(-50%)', zIndex: 10 }}>
          {error ?? socketError}
        </Alert>
      )}

      {/* INNER LOBBY — Floating Side Panels around Center 3D Character */}
      {!inActiveMatch && (
        <Box
          sx={{
            position: 'absolute',
            inset: 0,
            zIndex: 3,
            pointerEvents: 'none',
            display: 'flex',
            flexDirection: { xs: 'column', md: 'row' },
            justifyContent: { xs: 'flex-end', md: 'space-between' },
            alignItems: { xs: 'stretch', md: 'center' },
            px: { xs: 1.25, sm: 2.5 },
            pt: { xs: 7, md: 8 },
            pb: { xs: 1.5, md: 2.5 },
            gap: 1.5,
          }}
        >
          {/* Mobile Switcher Tabs */}
          <Box sx={{ display: { xs: 'flex', md: 'none' }, justifyContent: 'center', pointerEvents: 'auto' }}>
            <Paper elevation={0} sx={{ ...floatingPanelSx, borderRadius: '999px', px: 1 }}>
              <Tabs
                value={mobileLobbyTab}
                onChange={(_, val: 'character' | 'match') => setMobileLobbyTab(val)}
                sx={{ minHeight: 36, '& .MuiTab-root': { minHeight: 36, py: 0.5, fontWeight: 800, fontSize: '0.78rem' } }}
              >
                <Tab value="character" label={vi ? 'Nhân vật' : 'Character'} />
                <Tab value="match" label={vi ? 'Trận đấu' : 'Match'} />
              </Tabs>
            </Paper>
          </Box>

          {/* Left Floating Panel: Pick Plushie + Color + Accessories */}
          <Paper
            elevation={0}
            sx={{
              ...floatingPanelSx,
              width: { xs: '100%', md: 292 },
              maxHeight: { xs: '44dvh', md: 'calc(100dvh - 104px)' },
              overflowY: 'auto',
              p: 1.75,
              pointerEvents: 'auto',
              display: { xs: mobileLobbyTab === 'character' ? 'flex' : 'none', md: 'flex' },
              flexDirection: 'column',
              gap: 1.25,
            }}
          >
            <Typography variant="subtitle2" sx={{ fontWeight: 800 }}>
              {vi ? 'Ch?n thú bông' : 'Pick your plushie'}
            </Typography>

            <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 0.75 }}>
              {PLUSHIES.map((plushie) => {
                const selected = plushie.id === selectedPlushieId;
                return (
                  <Box
                    key={plushie.id}
                    role="button"
                    tabIndex={0}
                    aria-pressed={selected}
                    onClick={() => handleSelectPlushie(plushie.id)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleSelectPlushie(plushie.id);
                      }
                    }}
                    sx={{
                      position: 'relative',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      py: 0.75,
                      px: 0.5,
                      borderRadius: '12px',
                      cursor: 'pointer',
                      border: selected ? `2px solid ${theme.palette.primary.main}` : '1px solid transparent',
                      backgroundColor: selected
                        ? isDark ? 'rgba(56, 189, 248, 0.16)' : 'rgba(3, 105, 161, 0.10)'
                        : isDark ? 'rgba(255,255,255,0.04)' : 'rgba(15,23,42,0.04)',
                      transition: 'all 0.18s cubic-bezier(0.16, 1, 0.3, 1)',
                    }}
                  >
                    {selected && (
                      <Box
                        sx={{
                          position: 'absolute',
                          top: 3,
                          right: 3,
                          width: 14,
                          height: 14,
                          borderRadius: '50%',
                          bgcolor: 'primary.main',
                          color: 'primary.contrastText',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <CheckIcon sx={{ fontSize: 10 }} />
                      </Box>
                    )}
                    <Box
                      sx={{
                        width: 34,
                        height: 34,
                        borderRadius: '50%',
                        backgroundColor: plushie.color,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '1.15rem',
                        mb: 0.35,
                      }}
                    >
                      {plushie.emoji}
                    </Box>
                    <Typography sx={{ fontSize: '0.7rem', fontWeight: 700, lineHeight: 1.1, textAlign: 'center' }}>
                      {plushie.name}
                    </Typography>
                  </Box>
                );
              })}
            </Box>

            <Box>
              <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 700, display: 'block', mb: 0.6 }}>
                {vi ? 'Màu lông' : 'Color'}
              </Typography>
              <Stack direction="row" spacing={0.75} flexWrap="wrap" useFlexGap>
                {PLUSHIE_COLOR_SWATCHES.map((swatch) => {
                  const swatchHex = swatch.color ?? activePlushie.color;
                  const active = selectedColor === swatch.color;
                  return (
                    <Tooltip key={swatch.id} title={vi ? swatch.viLabel : swatch.label} arrow>
                      <Box
                        role="button"
                        tabIndex={0}
                        aria-label={vi ? swatch.viLabel : swatch.label}
                        onClick={() => handleSelectColor(swatch.color)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            handleSelectColor(swatch.color);
                          }
                        }}
                        sx={{
                          width: 22,
                          height: 22,
                          borderRadius: '50%',
                          bgcolor: swatchHex,
                          border: active ? '2.5px solid #ffffff' : '1.5px solid rgba(15,23,42,0.2)',
                          boxShadow: active ? `0 0 0 2px ${theme.palette.primary.main}` : 'none',
                          cursor: 'pointer',
                        }}
                      />
                    </Tooltip>
                  );
                })}
              </Stack>
            </Box>

            <Box>
              <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 700, display: 'block', mb: 0.6 }}>
                {vi ? 'Ph? ki?n' : 'Accessory'}
              </Typography>
              <Stack direction="row" spacing={0.5} flexWrap="wrap" useFlexGap>
                {PLUSHIE_ACCESSORIES.map((acc) => {
                  const active = selectedAccessory === acc.id;
                  return (
                    <Chip
                      key={acc.id}
                      size="small"
                      label={acc.id === 'none' ? (vi ? 'Không' : 'None') : acc.icon}
                      onClick={() => handleSelectAccessory(acc.id)}
                      color={active ? 'primary' : 'default'}
                      variant={active ? 'filled' : 'outlined'}
                      sx={{ fontWeight: 700, cursor: 'pointer' }}
                    />
                  );
                })}
              </Stack>
            </Box>

            <Box
              sx={{
                p: 1,
                borderRadius: '12px',
                backgroundColor: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(15,23,42,0.04)',
              }}
            >
              <Typography sx={{ fontWeight: 800, fontSize: '0.84rem' }}>
                {activePlushie.name} • {vi ? activeSkill.viName : activeSkill.name}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                {vi ? activeSkill.viDesc : activeSkill.desc}
              </Typography>
            </Box>
          </Paper>

          {/* Right Floating Panel: Mode, Map Thumbnails, Skills, Start */}
          <Paper
            elevation={0}
            sx={{
              ...floatingPanelSx,
              width: { xs: '100%', md: 304 },
              maxHeight: { xs: '44dvh', md: 'calc(100dvh - 104px)' },
              overflowY: 'auto',
              p: 1.75,
              pointerEvents: 'auto',
              display: { xs: mobileLobbyTab === 'match' ? 'flex' : 'none', md: 'flex' },
              flexDirection: 'column',
              gap: 1.25,
            }}
          >
            <Box>
              <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 800, textTransform: 'uppercase' }}>
                {vi ? 'Ch? d? choi' : 'Mode'}
              </Typography>
              <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 0.75, mt: 0.6 }}>
                {ROOM_MODE_OPTIONS.map((opt) => {
                  const active = selectedLobbyMode === opt.id;
                  return (
                    <Button
                      key={opt.id}
                      size="small"
                      variant={active ? 'contained' : 'outlined'}
                      onClick={() => handleSelectLobbyMode(opt.id)}
                      sx={{ borderRadius: '10px', fontWeight: 700, fontSize: '0.78rem', py: 0.7 }}
                    >
                      {vi ? opt.viLabel : opt.label}
                    </Button>
                  );
                })}
              </Box>
            </Box>

            <Box>
              <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 800, textTransform: 'uppercase' }}>
                {vi ? 'B?n d?' : 'Map'}
              </Typography>
              <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 0.75, mt: 0.6 }}>
                {availableMaps.map((m) => {
                  const active = selectedMapId === m.id;
                  return (
                    <Box
                      key={m.id}
                      role="button"
                      tabIndex={0}
                      onClick={() => setSelectedMapId(m.id)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setSelectedMapId(m.id);
                        }
                      }}
                      sx={{
                        p: 0.9,
                        borderRadius: '12px',
                        cursor: 'pointer',
                        border: active ? `2px solid ${theme.palette.primary.main}` : '1px solid rgba(148,163,184,0.28)',
                        backgroundColor: active
                          ? isDark ? 'rgba(56,189,248,0.14)' : 'rgba(3,105,161,0.08)'
                          : 'transparent',
                      }}
                    >
                      <Typography sx={{ fontSize: '1.1rem', lineHeight: 1 }}>{m.thumbnail}</Typography>
                      <Typography sx={{ fontWeight: 800, fontSize: '0.74rem', mt: 0.35 }}>
                        {vi ? m.viLabel : m.label}
                      </Typography>
                    </Box>
                  );
                })}
              </Box>
            </Box>

            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <Typography variant="body2" sx={{ fontWeight: 700 }}>
                {vi ? 'K? nang thú' : 'Plushie skills'}
              </Typography>
              <Switch checked={skillsEnabled} onChange={(e) => setSkillsEnabled(e.target.checked)} size="small" />
            </Box>

            <Box>
              <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 700 }}>
                {vi ? `Thành viên (${players.length}/${room?.max_players ?? 10})` : `Players (${players.length}/${room?.max_players ?? 10})`}
              </Typography>
              <Stack direction="row" spacing={0.5} flexWrap="wrap" useFlexGap sx={{ mt: 0.5 }}>
                {players.map((p) => (
                  <Chip
                    key={p.player_id}
                    size="small"
                    label={p.display_name}
                    variant={p.player_id === meId ? 'filled' : 'outlined'}
                    color={p.player_id === meId ? 'primary' : 'default'}
                    sx={{ fontWeight: 700, fontSize: '0.72rem' }}
                  />
                ))}
              </Stack>
            </Box>

            {isHost ? (
              <Button
                variant="contained"
                size="large"
                fullWidth
                onClick={() => void onStart()}
                disabled={busy !== null || (!isLocalBotRoom && !allReady)}
                sx={{ borderRadius: '999px', fontWeight: 800, py: 1.1 }}
              >
                {vi ? 'Bắt đầu trận' : 'Start match'}
              </Button>
            ) : (
              <Button
                variant="contained"
                size="large"
                fullWidth
                onClick={() => void onReady(!myMember?.ready)}
                disabled={busy !== null}
                sx={{ borderRadius: '999px', fontWeight: 800, py: 1.1 }}
              >
                {myMember?.ready ? (vi ? 'Hủy sẵn sàng' : 'Unready') : (vi ? 'Sẵn sàng' : 'Ready')}
              </Button>
            )}
          </Paper>
        </Box>
      )}

      {/* IN-MATCH HUD OVERLAY */}
      {inActiveMatch && hud && (
        <>
          {/* Top-Center Match Banner (Safe color + Timer + Round) */}
          <Box
            sx={{
              position: 'absolute',
              top: { xs: 56, sm: 14 },
              left: '50%',
              transform: 'translateX(-50%)',
              zIndex: 5,
              pointerEvents: 'none',
            }}
          >
            <Paper
              elevation={0}
              sx={{
                ...floatingPanelSx,
                borderRadius: '999px',
                px: 2,
                py: 0.65,
                display: 'flex',
                alignItems: 'center',
                gap: 1.5,
              }}
            >
              <Typography sx={{ fontWeight: 800, fontSize: '0.82rem' }}>
                {vi ? `Hiệp ${hud.roundNumber}/${hud.maxRounds}` : `R${hud.roundNumber}/${hud.maxRounds}`}
              </Typography>
              {hud.mode === 'color_rush' && safeTileMeta && (
                <Chip
                  size="small"
                  label={`${safeTileMeta.icon} ${hud.safeColor?.toUpperCase()}`}
                  sx={{
                    fontWeight: 900,
                    bgcolor: safeTileMeta.surface,
                    color: '#0b1220',
                    border: '1.5px solid #ffffff',
                  }}
                />
              )}
              <Typography sx={{ fontWeight: 900, fontSize: '0.95rem', color: 'primary.main' }}>
                {hud.remainingSec}s
              </Typography>
            </Paper>
          </Box>

          {/* Chaos Card banner (drawn every 25–30s) */}
          <ChaosCardOverlay
            card={hud.activeChaosCard ?? null}
            reducedMotion={reducedMotion}
            topOffset={68}
          />

          {/* Active Mash prompt (pulses while stunned / carried) */}
          {hud.mash && hud.mash.remaining > 0 && hud.phase !== 'FINISHED' && (
            <Box
              sx={{
                position: 'absolute',
                bottom: { xs: 132, sm: 96 },
                left: '50%',
                transform: 'translateX(-50%)',
                zIndex: 7,
                pointerEvents: 'none',
              }}
            >
              <Paper
                elevation={0}
                sx={{
                  ...floatingPanelSx,
                  borderRadius: '999px',
                  px: 2,
                  py: 0.8,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: 0.5,
                  border: '2px solid',
                  borderColor: 'warning.main',
                }}
              >
                <Typography sx={{ fontWeight: 900, fontSize: '0.82rem' }}>
                  {vi ? 'Giãy thoát! Nh?n' : 'Mash'} <kbd>SPACE</kbd> / TAP
                </Typography>
                <Box sx={{ width: 160, height: 6, borderRadius: 999, bgcolor: isDark ? 'rgba(255,255,255,0.15)' : 'rgba(15,23,42,0.12)', overflow: 'hidden' }}>
                  <Box
                    sx={{
                      width: `${Math.min(100, (hud.mash.presses / Math.max(1, hud.mash.required)) * 100)}%`,
                      height: '100%',
                      bgcolor: 'warning.main',
                      transition: 'width 80ms linear',
                    }}
                  />
                </Box>
              </Paper>
            </Box>
          )}

          {/* Bottom Controls: Virtual Joystick + Action Buttons */}
          {hud.phase !== 'FINISHED' && (
            <Box
              sx={{
                position: 'absolute',
                bottom: 16,
                left: 16,
                right: 16,
                zIndex: 5,
                display: 'flex',
                alignItems: 'flex-end',
                justifyContent: 'space-between',
                pointerEvents: 'none',
              }}
            >
              <Box sx={{ pointerEvents: 'auto' }}>
                <VirtualJoystick
                  size={108}
                  active={hud.phase !== 'FINISHED'}
                  onChange={(dx, dy) => {
                    inputRef.current.dx = dx;
                    inputRef.current.dy = dy;
                  }}
                />
              </Box>

              <Stack direction="row" spacing={1} sx={{ pointerEvents: 'auto' }}>
                {hud.eliminated ? (
                  <Button
                    variant="contained"
                    color="info"
                    disabled={(hud.hauntCooldownSec ?? 0) > 0}
                    onClick={() => triggerAction('haunt')}
                    sx={{ borderRadius: '999px', fontWeight: 800, minWidth: 128 }}
                  >
                    {(hud.hauntCooldownSec ?? 0) > 0
                      ? `?? ${vi ? 'Ch?' : 'Haunt'} (${hud.hauntCooldownSec}s)`
                      : `?? ${vi ? 'Phá r?i [H]' : 'Haunt [H]'}`}
                  </Button>
                ) : (
                  <>
                    <Button
                      variant="contained"
                      onClick={() => triggerAction('bump')}
                      sx={{ borderRadius: '999px', fontWeight: 800, minWidth: 68 }}
                    >
                      {vi ? 'Húc' : 'Bump'}
                    </Button>
                    <Button
                      variant="contained"
                      color="warning"
                      onClick={() => triggerAction('slap')}
                      sx={{ borderRadius: '999px', fontWeight: 800, minWidth: 64 }}
                    >
                      {vi ? 'Tát' : 'Slap'}
                    </Button>
                    <Button
                      variant="contained"
                      color="secondary"
                      onClick={() => triggerAction('grab')}
                      sx={{ borderRadius: '999px', fontWeight: 800, minWidth: 64 }}
                    >
                      {vi ? 'Túm' : 'Grab'}
                    </Button>
                    {skillsEnabled && (
                      <Button
                        variant="contained"
                        color="success"
                        onClick={() => triggerAction('skill')}
                        sx={{ borderRadius: '999px', fontWeight: 800, minWidth: 72 }}
                      >
                        {vi ? 'Chiêu' : 'Skill'}
                      </Button>
                    )}
                  </>
                )}
              </Stack>
            </Box>
          )}

          {/* Match Finished Podium Modal */}
          {hud.phase === 'FINISHED' && (
            <Box
              sx={{
                position: 'absolute',
                inset: 0,
                zIndex: 8,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                p: 2,
                bgcolor: 'rgba(7, 11, 20, 0.62)',
                backdropFilter: 'blur(6px)',
              }}
            >
              <Paper elevation={0} sx={{ ...floatingPanelSx, p: 3, maxWidth: 520, width: '100%' }}>
                <ResultsPodium
                  placements={hud.placements}
                  myPlayerId={meId}
                  plushieIdOverride={selectedPlushieId as HCPlushieId}
                  customColor={selectedColor}
                  selectedAccessory={selectedAccessory}
                />
                <Stack direction="row" spacing={1.5} justifyContent="center" sx={{ mt: 2.5 }}>
                  <Button
                    variant="contained"
                    onClick={() => void onQuickRematch()}
                    disabled={busy === 'rematch'}
                    sx={{ borderRadius: '999px', fontWeight: 800 }}
                  >
                    {vi ? 'Ð?u l?i (Quick Rematch)' : 'Quick Rematch'}
                  </Button>
                  <Button variant="outlined" onClick={() => void onStart()} sx={{ borderRadius: '999px', fontWeight: 800 }}>
                    {vi ? 'Choi l?i' : 'Play again'}
                  </Button>
                  <Button
                    variant="outlined"
                    onClick={() => {
                      stopLocalSimulation();
                      setHud(null);
                      setRoom((prev) => (prev ? { ...prev, status: 'lobby' } : prev));
                    }}
                    sx={{ borderRadius: '999px', fontWeight: 800 }}
                  >
                    {vi ? 'V? s?nh phòng' : 'Back to lobby'}
                  </Button>
                </Stack>
              </Paper>
            </Box>
          )}
        </>
      )}

      <Dialog open={confirmLeave} onClose={() => setConfirmLeave(false)}>
        <DialogTitle>{vi ? 'R?i phòng?' : 'Leave room?'}</DialogTitle>
        <DialogContent>
          <DialogContentText>
            {inActiveMatch
              ? (vi ? 'B?n dang ? trong tr?n. N?u r?i di, k?t qu? hi?p này s? không du?c luu.' : 'Match is in progress. Leaving now will forfeit this round.')
              : (vi ? 'B?n có ch?c mu?n r?i kh?i phòng này không?' : 'Are you sure you want to leave this room?')}
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setConfirmLeave(false)}>{vi ? '? l?i' : 'Stay'}</Button>
          <Button color="error" variant="contained" onClick={() => void doLeave()} disabled={busy === 'leave'}>
            {vi ? 'R?i phòng' : 'Leave'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
