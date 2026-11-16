import { lazy, Suspense, useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Container,
  Divider,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  InputAdornment,
  InputLabel,
  LinearProgress,
  MenuItem,
  Select,
  Stack,
  TextField,
  Tooltip,
  Typography,
  useTheme,
} from '@mui/material';
import {
  Add as AddIcon,
  ArrowDownward as ArrowDownIcon,
  ArrowLeft as ArrowLeftIcon,
  ArrowRight as ArrowRightIcon,
  ArrowUpward as ArrowUpIcon,
  Check as CheckIcon,
  ContentCopy as ContentCopyIcon,
  CastleOutlined as CastleIcon,
  CoronavirusOutlined as InfectedIcon,
  DarkModeOutlined as BloodmoonIcon,
  AccountCircleOutlined as AccountIcon,
  HomeOutlined as HomeIcon,
  MeetingRoomOutlined as MeetingRoomIcon,
  PaidOutlined as PaidIcon,
  SmartToyOutlined as BotIcon,
  ShoppingBag as ShoppingBagIcon,
  WbSunnyOutlined as DawnIcon,
} from '@mui/icons-material';
import { Link as RouterLink } from 'react-router-dom';

import { useLanguage } from '@/lib/language-context';
import { useAuth } from '@/lib/auth-context';
import { AuthModal } from '@/components/auth/AuthModal';
import { FactionArmoryModal } from './components/FactionArmoryModal';
import { factionArmoryService, ARMORY_CATALOG, type PlayerArmoryProfile } from './services/factionArmoryService';
import { useFactionSurvivalClient } from './hooks/useFactionSurvivalClient';
import { useFactionSurvivalBotMatch } from './hooks/useFactionSurvivalBotMatch';
import {
  BOT_PRACTICE_FLAG_CAPTURE_DURATION_MS,
  DEFAULT_BOT_PRACTICE_CONFIG,
  MAX_BOT_PRACTICE_BOTS,
  type BotPracticeDurationSec,
  type BotPracticeObjectiveCapture,
  type BotPracticeConfig,
} from './services/faction-survival-bot-match';
import type {
  ActiveSkillId,
  ActionType,
  ControlMode,
  Faction,
  FsMatchEvent,
  FsPlayerSnapshot,
  HumanClass,
  PreferredRole,
  MatchMode,
  MapVariantId,
} from './types/protocol';
import './FactionSurvivalPage.css';

const RECONNECT_GRACE_MS = 60_000;
const RETRY_DELAYS_MS = [1_000, 2_000, 4_000, 8_000];
const CONTROL_MODE_STORAGE_KEY = 'faction-survival-control-mode';
const FACTIONS = ['BLUE', 'ZOMBIE', 'RED'] as const;
const LOBBY_FACTIONS = ['BLUE', 'ZOMBIE', 'RED'] as const;
type ClassSkill = {
  actionType: ActionType;
  skillId?: ActiveSkillId;
  vi: string;
  en: string;
  descriptionVi: string;
  descriptionEn: string;
  requiresTarget: boolean;
  cooldownMs: number;
};

interface SkillActivation {
  id: number;
  actionType: ActionType;
  skillId?: ActiveSkillId;
  targetEntityId?: string;
}

interface SkillCooldown {
  until: number;
  duration: number;
}

const CLASS_SKILLS: Record<HumanClass | 'ZOMBIE_DEFAULT', readonly ClassSkill[]> = {
  WARRIOR: [
    {
      actionType: 'USE_SKILL', skillId: 'HEAVY_STRIKE', vi: 'Trọng kích', en: 'Heavy Strike',
      descriptionVi: 'Chém một mục tiêu trong tầm gần, sát thương lớn.',
      descriptionEn: 'Deal heavy single-target damage at close range.',
      requiresTarget: true,
      cooldownMs: 5_000,
    },
    {
      actionType: 'USE_SKILL', skillId: 'WHIRLWIND', vi: 'Cơn lốc', en: 'Whirlwind',
      descriptionVi: 'Xoay kiếm gây sát thương lên mọi địch thủ ở gần.',
      descriptionEn: 'Spin to damage every nearby enemy.',
      requiresTarget: false,
      cooldownMs: 8_000,
    },
  ],
  RANGER: [
    {
      actionType: 'USE_SKILL', skillId: 'MULTI_SHOT', vi: 'Loạt tên', en: 'Multi Shot',
      descriptionVi: 'Bắn loạt tên tầm xa vào mục tiêu đã chọn.',
      descriptionEn: 'Fire a ranged volley at the selected target.',
      requiresTarget: true,
      cooldownMs: 6_000,
    },
    {
      actionType: 'USE_SKILL', skillId: 'EXPLOSIVE_ARROW', vi: 'Tên nổ', en: 'Explosive Arrow',
      descriptionVi: 'Phát nổ tại mục tiêu, gây sát thương lan.',
      descriptionEn: 'Explode at the target and damage nearby enemies.',
      requiresTarget: true,
      cooldownMs: 9_000,
    },
  ],
  TANK: [
    {
      actionType: 'USE_SKILL', skillId: 'SHIELD_WALL', vi: 'Khiên thành', en: 'Shield Wall',
      descriptionVi: 'Tạo 250 điểm khiên để hấp thụ sát thương.',
      descriptionEn: 'Gain 250 shield points to absorb incoming damage.',
      requiresTarget: false,
      cooldownMs: 12_000,
    },
    {
      actionType: 'USE_SKILL', skillId: 'FORTIFY', vi: 'Gia cố', en: 'Fortify',
      descriptionVi: 'Hồi 300 máu cho công trình phe mình.',
      descriptionEn: 'Restore 300 health to a friendly structure.',
      requiresTarget: false,
      cooldownMs: 15_000,
    },
  ],
  ZOMBIE_DEFAULT: [
    {
      actionType: 'ZOMBIE_POUNCE', vi: 'Vồ mồi', en: 'Pounce',
      descriptionVi: 'Lao tới mục tiêu gần và gây sát thương lớn.',
      descriptionEn: 'Lunge at a nearby target for heavy damage.',
      requiresTarget: true,
      cooldownMs: 5_000,
    },
    {
      actionType: 'SCENT_PULSE', vi: 'Đánh hơi', en: 'Scent Pulse',
      descriptionVi: 'Quét và đánh dấu kẻ địch ở gần.',
      descriptionEn: 'Reveal and mark nearby enemies.',
      requiresTarget: false,
      cooldownMs: 12_000,
    },
  ],
};
const FactionSurvivalCanvas = lazy(() =>
  import('./game/FactionSurvivalCanvas').then((module) => ({ default: module.FactionSurvivalCanvas }))
);

const directionKeys: Record<string, { dx: number; dy: number; facing: 'LEFT' | 'RIGHT' }> = {
  ArrowUp: { dx: 0, dy: -1, facing: 'RIGHT' },
  KeyW: { dx: 0, dy: -1, facing: 'RIGHT' },
  ArrowDown: { dx: 0, dy: 1, facing: 'RIGHT' },
  KeyS: { dx: 0, dy: 1, facing: 'RIGHT' },
  ArrowLeft: { dx: -1, dy: 0, facing: 'LEFT' },
  KeyA: { dx: -1, dy: 0, facing: 'LEFT' },
  ArrowRight: { dx: 1, dy: 0, facing: 'RIGHT' },
  KeyD: { dx: 1, dy: 0, facing: 'RIGHT' },
};

function getStoredControlMode(): ControlMode {
  try {
    return window.localStorage.getItem(CONTROL_MODE_STORAGE_KEY) === 'keyboard-aim'
      ? 'keyboard-aim'
      : 'mouse-aim';
  } catch {
    return 'mouse-aim';
  }
}

const factionColors: Record<Faction, string> = {
  BLUE: '#2879d0',
  RED: '#d5455d',
  ZOMBIE: '#638f32',
};

function factionLabel(faction: Faction, t: (vi: string, en: string) => string): string {
  if (faction === 'BLUE') return t('Liên Minh Bình Minh', 'Dawn Alliance');
  if (faction === 'RED') return t('Giáo Đoàn Huyết Nguyệt', 'Bloodmoon Order');
  return t('Đạo Quân Xác Sống', 'Undead Horde');
}

function factionShortLabel(faction: Faction, t: (vi: string, en: string) => string): string {
  if (faction === 'BLUE') return t('Bình Minh', 'Dawn');
  if (faction === 'RED') return t('Huyết Nguyệt', 'Bloodmoon');
  return t('Xác Sống', 'Undead');
}

function factionIcon(faction: Faction) {
  if (faction === 'BLUE') return <DawnIcon aria-hidden="true" />;
  if (faction === 'RED') return <BloodmoonIcon aria-hidden="true" />;
  return <InfectedIcon aria-hidden="true" />;
}

function formatTime(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;
  return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
}

function getSkillKey(skill: ClassSkill): string {
  return skill.skillId ?? skill.actionType;
}

function isSuccessfulSkillEvent(
  skill: ClassSkill,
  event: FsMatchEvent | null,
  playerId: string
): boolean {
  if (!event || event.actorPlayerId !== playerId) return false;
  if (/miss|out_of_range|reject|fail|cooldown|unavailable/i.test(event.eventType)) return false;

  const eventSkillId = event.payload.skillId;
  const eventActionType = event.payload.actionType;
  return (skill.skillId !== undefined && eventSkillId === skill.skillId)
    || eventActionType === skill.actionType;
}

interface PlayerCardProps {
  player: FsPlayerSnapshot;
  isCurrentPlayer: boolean;
  t: (vi: string, en: string) => string;
}

function PlayerCard({ player, isCurrentPlayer, t }: PlayerCardProps) {
  return (
    <Box
      component="li"
      className={`fs-player-card${isCurrentPlayer ? ' fs-player-card--current' : ''}`}
      sx={{
        listStyle: 'none',
        p: 1.25,
        border: '1px solid',
        borderColor: isCurrentPlayer ? 'primary.main' : 'divider',
        borderRadius: 1,
        minWidth: 0,
      }}
    >
      <Stack direction="row" justifyContent="space-between" spacing={1} alignItems="center">
        <Typography variant="body2" sx={{ fontWeight: 700, overflowWrap: 'anywhere' }}>
          {player.playerId}{isCurrentPlayer ? ` (${t('bạn', 'you')})` : ''}
        </Typography>
        <Chip
          size="small"
          label={factionLabel(player.faction, t)}
          sx={{ bgcolor: factionColors[player.faction], color: '#05070b', fontWeight: 800 }}
        />
      </Stack>
      <Typography variant="caption" color="text.secondary">
        {player.characterClass} · {player.hp}/{player.maxHp} HP
        {player.isDowned ? ` · ${t('Đang bị hạ', 'Downed')}` : ''}
      </Typography>
      <LinearProgress
        aria-label={t(`Máu ${player.playerId}`, `${player.playerId} health`)}
        variant="determinate"
        value={Math.max(0, Math.min(100, (player.hp / player.maxHp) * 100))}
        sx={{ mt: 0.75, height: 7, borderRadius: 4 }}
      />
      <Typography variant="caption" color="text.secondary">
        {t('Nhiễm bệnh', 'Infection')}: {player.infectionMeter}%
      </Typography>
    </Box>
  );
}

export function FactionSurvivalPage() {
  const { t } = useLanguage();
  const { user, isAuthenticated } = useAuth();
  const theme = useTheme();
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [armoryOpen, setArmoryOpen] = useState(false);
  const [armoryProfile, setArmoryProfile] = useState<PlayerArmoryProfile>(() => factionArmoryService.getProfile());
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState(false);
  const [roomInput, setRoomInput] = useState('');
  const [controlMode, setControlMode] = useState<ControlMode>(getStoredControlMode);
  const [preferredRole, setPreferredRole] = useState<PreferredRole>('AUTO');
  const [matchMode, setMatchMode] = useState<MatchMode>('CTF');
  const [mapVariant, setMapVariant] = useState<MapVariantId>('PLAINS_VALLEY');
  const [targetPlayerId, setTargetPlayerId] = useState('');
  const [setupMode, setSetupMode] = useState<'online' | 'practice'>('online');
  const [controlModeStorageError, setControlModeStorageError] = useState(false);
  const [skillActivation, setSkillActivation] = useState<SkillActivation | null>(null);
  const [skillCooldowns, setSkillCooldowns] = useState<Record<string, SkillCooldown>>({});
  const [readySkillFeedback, setReadySkillFeedback] = useState<Record<string, number>>({});
  const [matchRewardGold, setMatchRewardGold] = useState<number | null>(null);
  const [cooldownNow, setCooldownNow] = useState(() => Date.now());
  const [botPracticeConfig, setBotPracticeConfig] = useState<BotPracticeConfig>(() => ({
    ...DEFAULT_BOT_PRACTICE_CONFIG,
    botCounts: { ...DEFAULT_BOT_PRACTICE_CONFIG.botCounts },
  }));
  const botMatch = useFactionSurvivalBotMatch();
  const {
    isActive: botModeActive,
    snapshot: botSnapshot,
    lastEvent: botLastEvent,
    playerId: botPlayerId,
    start: startBotPractice,
    stop: stopBotPractice,
    sendInput: sendBotPracticeInput,
    sendAction: sendBotPracticeAction,
  } = botMatch;
  const [reconnectRemainingMs, setReconnectRemainingMs] = useState<number | null>(null);
  const [retryExpired, setRetryExpired] = useState(false);
  const reconnectDeadlineRef = useRef<number | null>(null);
  const retryCountRef = useRef(0);
  const heldDirectionRef = useRef<{ dx: number; dy: number; facing: 'LEFT' | 'RIGHT' } | null>(null);
  const movementPointerIdRef = useRef<number | null>(null);
  const pressedKeysRef = useRef<string[]>([]);
  const sendActionRef = useRef<(actionType: ActionType, skillId?: ActiveSkillId) => void>(() => {});
  const skillCooldownsRef = useRef<Record<string, SkillCooldown>>({});
  const pendingSkillActionsRef = useRef(new Map<string, { key: string; duration: number }>());
  const skillActivationIdRef = useRef(0);
  const rewardedMatchIdsRef = useRef(new Set<string>());
  const armoryProfileRef = useRef<PlayerArmoryProfile>(armoryProfile);
  armoryProfileRef.current = armoryProfile;

  const roomId = roomInput.trim();
  const {
    status,
    error,
    playerId: serverPlayerId,
    snapshot: serverSnapshot,
    lastEvent: serverLastEvent,
    lastActionAck,
    lobby,
    connect,
    disconnect,
    leaveMatch,
    sendInput: sendServerInput,
    sendAction: sendServerAction,
    setReady,
    startMatch,
    cancelStartMatch,
  } = useFactionSurvivalClient({ roomId, preferredRole });

  const connected = status === 'CONNECTED';
  const snapshot = botSnapshot ?? serverSnapshot;
  const playerId = botPlayerId ?? serverPlayerId;
  const lastEvent = botModeActive ? botLastEvent : serverLastEvent;
  const isMatchConcluded = snapshot?.status === 'COMPLETED' || lastEvent?.eventType === 'MATCH_CONCLUDED';
  const activeMatch = !isMatchConcluded && (
    botModeActive
      ? botSnapshot?.status === 'ACTIVE'
      : connected && snapshot?.status === 'ACTIVE'
  );
  const currentPlayer = snapshot?.players.find((player) => player.playerId === playerId);
  const currentPlayerRef = useRef(currentPlayer);
  currentPlayerRef.current = currentPlayer;
  const currentLobbyPlayer = lobby?.players.find((player) => player.playerId === playerId);
  const fsCountdownDeadlineMs = lobby?.countdownDeadlineMs ?? null;
  const fsCountdownRemaining = fsCountdownDeadlineMs ? Math.max(0, Math.ceil((fsCountdownDeadlineMs - Date.now()) / 1000)) : 0;
  const fsIsCountingDown = fsCountdownDeadlineMs != null && fsCountdownRemaining > 0;
  const reconnecting = reconnectDeadlineRef.current !== null &&
    reconnectRemainingMs !== null &&
    reconnectRemainingMs > 0 &&
    status !== 'DISCONNECTED' &&
    status !== 'ERROR';

  const startSkillCooldown = useCallback((key: string, duration: number) => {
    const until = Date.now() + duration;
    skillCooldownsRef.current = { ...skillCooldownsRef.current, [key]: { until, duration } };
    setSkillCooldowns(skillCooldownsRef.current);
    setReadySkillFeedback((current) => Object.fromEntries(
      Object.entries(current).filter(([readyKey]) => readyKey !== key)
    ));
  }, []);

  useEffect(() => {
    if (!activeMatch) {
      skillCooldownsRef.current = {};
      pendingSkillActionsRef.current.clear();
      setSkillCooldowns({});
      setReadySkillFeedback({});
      return undefined;
    }

    const timer = window.setInterval(() => {
      const now = Date.now();
      setCooldownNow(now);
      const newlyReady: Record<string, number> = {};
      for (const [key, cooldown] of Object.entries(skillCooldownsRef.current)) {
        if (cooldown.until > 0 && cooldown.until <= now) {
          skillCooldownsRef.current[key] = { ...cooldown, until: 0 };
          newlyReady[key] = now + 1_800;
        }
      }
      if (Object.keys(newlyReady).length > 0) {
        setSkillCooldowns({ ...skillCooldownsRef.current });
        setReadySkillFeedback((current) => ({ ...current, ...newlyReady }));
      }
      setReadySkillFeedback((current) => {
        const remaining = Object.fromEntries(
          Object.entries(current).filter(([, expiresAt]) => expiresAt > now)
        );
        return Object.keys(remaining).length === Object.keys(current).length ? current : remaining;
      });
    }, 200);
    return () => window.clearInterval(timer);
  }, [activeMatch]);

  const sendInput = useCallback((input: { dx: number; dy: number; facing: 'LEFT' | 'RIGHT'; isRunning?: boolean }) => {
    if (!activeMatch) return;
    if (botModeActive) sendBotPracticeInput(input);
    else sendServerInput(input);
  }, [activeMatch, botModeActive, sendBotPracticeInput, sendServerInput]);

  const sendGameAction = useCallback((action: {
    actionType: ActionType;
    skillId?: ActiveSkillId;
    targetEntityId?: string;
    targetX?: number;
    targetY?: number;
  }) => {
    if (!activeMatch) return;
    if (botModeActive) sendBotPracticeAction(action);
    else sendServerAction(action);
  }, [activeMatch, botModeActive, sendBotPracticeAction, sendServerAction]);

  useEffect(() => {
    const handleArmoryUpdate = (event: Event) => {
      const custom = event as CustomEvent<PlayerArmoryProfile>;
      if (custom.detail) {
        setArmoryProfile(custom.detail);
      }
    };
    window.addEventListener('fs:armory-updated', handleArmoryUpdate);
    return () => window.removeEventListener('fs:armory-updated', handleArmoryUpdate);
  }, []);

  useEffect(() => {
    if (lastEvent?.eventType !== 'MATCH_CONCLUDED' || !currentPlayer) return;
    const winner = lastEvent.payload?.winner;
    if (winner !== 'BLUE' && winner !== 'RED' && winner !== 'ZOMBIE') return;

    const matchId = typeof lastEvent.payload.matchId === 'string'
      ? lastEvent.payload.matchId
      : `${lastEvent.roomId}:${lastEvent.sequenceNumber}:${lastEvent.timestamp}`;
    if (rewardedMatchIdsRef.current.has(matchId)) return;
    rewardedMatchIdsRef.current.add(matchId);
    const reward = factionArmoryService.addMatchReward(currentPlayer.faction === winner);
    setMatchRewardGold(reward.goldEarned);
  }, [lastEvent, currentPlayer]);

  useEffect(() => {
    if (!lastActionAck) return;
    const pending = pendingSkillActionsRef.current.get(lastActionAck.actionId);
    if (!pending) return;
    pendingSkillActionsRef.current.delete(lastActionAck.actionId);
    if (lastActionAck.success) startSkillCooldown(pending.key, pending.duration);
  }, [lastActionAck, startSkillCooldown]);

  useEffect(() => {
    if (status === 'CONNECTED') {
      reconnectDeadlineRef.current = null;
      retryCountRef.current = 0;
      setReconnectRemainingMs(null);
      setRetryExpired(false);
      return;
    }

    if (status === 'DISCONNECTED' || status === 'ERROR') return;
    if (status === 'CLOSED') reconnectDeadlineRef.current ??= Date.now() + RECONNECT_GRACE_MS;
    if (reconnectDeadlineRef.current === null) return;
    const deadline = reconnectDeadlineRef.current;
    const updateCountdown = () => {
      const remaining = Math.max(0, deadline - Date.now());
      setReconnectRemainingMs(remaining);
      if (remaining === 0) {
        setRetryExpired(true);
        if (status !== 'CLOSED') disconnect();
      }
      return remaining;
    };
    const remaining = updateCountdown();
    if (remaining === 0) {
      setRetryExpired(true);
      return;
    }

    const countdownTimer = window.setInterval(() => {
      updateCountdown();
    }, 250);
    let retryTimer: number | undefined;
    if (status === 'CLOSED') {
      const delay = Math.min(
        RETRY_DELAYS_MS[Math.min(retryCountRef.current, RETRY_DELAYS_MS.length - 1)],
        remaining
      );
      retryCountRef.current += 1;
      retryTimer = window.setTimeout(() => {
        if (Date.now() < deadline) void connect();
      }, delay);
    }

    return () => {
      if (retryTimer !== undefined) window.clearTimeout(retryTimer);
      window.clearInterval(countdownTimer);
    };
  }, [connect, disconnect, status]);

  const stopMovement = useCallback(() => {
    if (!heldDirectionRef.current) return;
    heldDirectionRef.current = null;
    sendInput({ dx: 0, dy: 0, facing: 'RIGHT' });
  }, [sendInput]);

  useEffect(() => {
    if (!activeMatch) {
      stopMovement();
      return;
    }

    const calculate8Direction = (keys: string[]): { dx: number; dy: number; facing: 'LEFT' | 'RIGHT' } | null => {
      let dx = 0;
      let dy = 0;
      for (const k of keys) {
        const direction = directionKeys[k];
        if (!direction) continue;
        dx += direction.dx;
        dy += direction.dy;
      }
      if (dx === 0 && dy === 0) return null;
      const facing: 'LEFT' | 'RIGHT' = dx < 0 ? 'LEFT' : dx > 0 ? 'RIGHT' : (heldDirectionRef.current?.facing ?? 'RIGHT');
      if (dx !== 0 && dy !== 0) {
        return { dx: Number((dx * 0.7071).toFixed(4)), dy: Number((dy * 0.7071).toFixed(4)), facing };
      }
      return { dx, dy, facing };
    };

    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target instanceof HTMLElement ? event.target : null;
      if (target?.isContentEditable || ['INPUT', 'SELECT', 'TEXTAREA', 'BUTTON'].includes(target?.tagName ?? '')) {
        return;
      }

      const movementKeys = controlMode === 'mouse-aim'
        ? ['KeyW', 'KeyA', 'KeyS', 'KeyD']
        : ['ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight'];
      if (movementKeys.includes(event.code)) {
        event.preventDefault();
        if (!pressedKeysRef.current.includes(event.code)) {
          pressedKeysRef.current.push(event.code);
        }
        heldDirectionRef.current = calculate8Direction(pressedKeysRef.current);
        return;
      }

      // In-Game Action Hotkeys
      if (event.repeat) return;
      if (event.code === 'Space') {
        event.preventDefault();
        const equippedWeaponId = armoryProfileRef.current.equippedWeapon;
        const weaponItem = ARMORY_CATALOG.find((entry) => entry.id === equippedWeaponId);
        sendActionRef.current(weaponItem?.actionType || 'LIGHT_ATTACK');
        return;
      }
      if (controlMode === 'keyboard-aim' && (event.code === 'KeyQ' || event.code === 'KeyE')) {
        event.preventDefault();
        const activePlayer = currentPlayerRef.current;
        const skill = activePlayer
          ? CLASS_SKILLS[activePlayer.characterClass][event.code === 'KeyQ' ? 0 : 1]
          : undefined;
        if (skill) sendActionRef.current(skill.actionType, skill.skillId);
        return;
      }
      if (['KeyF', ...(controlMode === 'mouse-aim' ? ['KeyE'] : [])].includes(event.code)) {
        event.preventDefault();
        sendActionRef.current('INTERACT_FLAG');
        return;
      }

      const triggerSlotAction = (slotIdx: number, fallback: ActionType) => {
        const slotItemId = armoryProfileRef.current.equippedSlots[slotIdx];
        if (slotItemId) {
          const item = ARMORY_CATALOG.find((entry) => entry.id === slotItemId);
          if (item) {
            sendActionRef.current(item.actionType);
            return;
          }
        }
        sendActionRef.current(fallback);
      };

      if (['Digit1', 'Numpad1'].includes(event.code)) {
        event.preventDefault();
        triggerSlotAction(0, 'USE_POTION');
        return;
      }
      if (['Digit2', 'Numpad2'].includes(event.code)) {
        event.preventDefault();
        triggerSlotAction(1, 'USE_ANTIDOTE');
        return;
      }
      if (['Digit3', 'Numpad3'].includes(event.code)) {
        event.preventDefault();
        triggerSlotAction(2, 'REPAIR_STRUCTURE');
        return;
      }
    };
    const onKeyUp = (event: KeyboardEvent) => {
      const movementKeys = controlMode === 'mouse-aim'
        ? ['KeyW', 'KeyA', 'KeyS', 'KeyD']
        : ['ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight'];
      if (!movementKeys.includes(event.code)) return;
      pressedKeysRef.current = pressedKeysRef.current.filter((key) => key !== event.code);
      const direction = calculate8Direction(pressedKeysRef.current);
      if (direction) heldDirectionRef.current = direction;
      else stopMovement();
    };
    const onPointerRelease = (event: PointerEvent) => {
      if (movementPointerIdRef.current !== event.pointerId) return;
      movementPointerIdRef.current = null;
      stopMovement();
    };
    const onWindowBlur = () => {
      pressedKeysRef.current = [];
      movementPointerIdRef.current = null;
      stopMovement();
    };
    const inputTimer = window.setInterval(() => {
      const direction = heldDirectionRef.current;
      if (direction) sendInput(direction);
    }, 34);

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('pointerup', onPointerRelease, true);
    window.addEventListener('pointercancel', onPointerRelease, true);
    window.addEventListener('blur', onWindowBlur);
    return () => {
      window.clearInterval(inputTimer);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('pointerup', onPointerRelease, true);
      window.removeEventListener('pointercancel', onPointerRelease, true);
      window.removeEventListener('blur', onWindowBlur);
      pressedKeysRef.current = [];
      movementPointerIdRef.current = null;
      stopMovement();
    };
  }, [activeMatch, controlMode, sendInput, stopMovement]);

  const generateRandomRoomId = () => {
    // Mã phòng 5 ký tự (chuẩn 4 - 6 ký tự như các game Among Us / Jackbox)
    // Loại trừ các ký tự dễ gây nhầm lẫn: 0, O, 1, I, L
    const chars = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
    let code = '';
    for (let i = 0; i < 5; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return code;
  };

  const handleCopyRoomId = async () => {
    if (!roomId) return;
    try {
      await navigator.clipboard.writeText(roomId);
      setCopied(true);
      setCopyError(false);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopyError(true);
    }
  };

  const beginConnect = (targetRoomId?: string) => {
    const idToUse = (targetRoomId ?? roomId).trim();
    if (!idToUse || idToUse.length > 128) return;
    if (!isAuthenticated) {
      setAuthModalOpen(true);
      return;
    }
    reconnectDeadlineRef.current = null;
    retryCountRef.current = 0;
    setReconnectRemainingMs(null);
    setRetryExpired(false);
    void connect(idToUse);
  };

  const handleCreateRoom = () => {
    const newCode = generateRandomRoomId();
    setRoomInput(newCode);
    beginConnect(newCode);
  };

  const sendCardinalInput = (
    event: ReactPointerEvent<HTMLButtonElement>,
    direction: { dx: number; dy: number; facing: 'LEFT' | 'RIGHT' }
  ) => {
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // Synthetic pointer events in tests may not have an active pointerId.
    }
    movementPointerIdRef.current = event.pointerId;
    heldDirectionRef.current = direction;
  };

  const releaseMovement = () => {
    movementPointerIdRef.current = null;
    stopMovement();
  };

  const targetablePlayers = snapshot?.players.filter(
    (player) => player.playerId !== currentPlayer?.playerId && player.faction !== currentPlayer?.faction
  ) ?? [];
  const selectedTargetPlayerId = targetablePlayers.some((player) => player.playerId === targetPlayerId)
    ? targetPlayerId
    : '';
  const sendAction = (actionType: ActionType, skillId?: ActiveSkillId) => {
    if (!activeMatch || !currentPlayer) return;
    const action = {
      actionType,
      targetEntityId: ['LIGHT_ATTACK', 'USE_SKILL', 'ZOMBIE_POUNCE'].includes(actionType)
        ? selectedTargetPlayerId || undefined
        : undefined,
      skillId,
    };
    const skill = CLASS_SKILLS[currentPlayer.characterClass].find((candidate) =>
      candidate.actionType === actionType && candidate.skillId === skillId
    );

    if (skill) {
      const key = getSkillKey(skill);
      if (skill.requiresTarget && !action.targetEntityId) return;
      if ((skillCooldownsRef.current[key]?.until ?? 0) > Date.now()) return;

      setSkillActivation({
        id: ++skillActivationIdRef.current,
        actionType,
        skillId,
        targetEntityId: action.targetEntityId,
      });

      if (botModeActive) {
        const event = sendBotPracticeAction(action);
        if (isSuccessfulSkillEvent(skill, event, currentPlayer.playerId)) {
          startSkillCooldown(key, skill.cooldownMs);
        }
      } else {
        const actionId = sendServerAction(action);
        if (actionId) {
          pendingSkillActionsRef.current.set(actionId, { key, duration: skill.cooldownMs });
        }
      }
      return;
    }

    if (['LIGHT_ATTACK', 'HEAVY_STRIKE', 'RANGED_SHOT', 'CHARGE', 'ZOMBIE_CLAW'].includes(actionType)) {
      setSkillActivation({
        id: ++skillActivationIdRef.current,
        actionType,
        targetEntityId: action.targetEntityId,
      });
    }
    sendGameAction(action);
  };
  sendActionRef.current = sendAction;

  const startPracticeMatch = () => {
    heldDirectionRef.current = null;
    pressedKeysRef.current = [];
    movementPointerIdRef.current = null;
    skillCooldownsRef.current = {};
    pendingSkillActionsRef.current.clear();
    setSkillCooldowns({});
    setReadySkillFeedback({});
    setCooldownNow(Date.now());
    setSkillActivation(null);
    setTargetPlayerId('');
    setMatchRewardGold(null);
    startBotPractice(botPracticeConfig);
  };
  const returnToPracticeSetup = () => {
    stopBotPractice();
    setSetupMode('practice');
    setTargetPlayerId('');
    setSkillActivation(null);
    setMatchRewardGold(null);
  };

  const rawDeclaredWinner = lastEvent?.eventType === 'MATCH_CONCLUDED'
    ? lastEvent.payload.winner
    : undefined;
  const declaredWinner: Faction | 'DRAW' | undefined =
    rawDeclaredWinner === 'BLUE'
    || rawDeclaredWinner === 'RED'
    || rawDeclaredWinner === 'ZOMBIE'
    || rawDeclaredWinner === 'DRAW'
      ? rawDeclaredWinner
      : undefined;
  const computedWinner: Faction | 'DRAW' | null = snapshot
    ? snapshot.scores.blue === snapshot.scores.red
      ? 'DRAW'
      : snapshot.scores.blue > snapshot.scores.red ? 'BLUE' : 'RED'
    : null;
  const resultWinner = declaredWinner ?? computedWinner;
  const matchResult = isMatchConcluded && snapshot && resultWinner
    ? {
      winner: resultWinner,
      outcome: resultWinner === 'DRAW'
        ? 'DRAW'
        : resultWinner === currentPlayer?.faction ? 'VICTORY' : 'DEFEAT',
      reason: typeof lastEvent?.payload.reason === 'string'
        ? lastEvent.payload.reason
        : 'MATCH_COMPLETE',
      blueScore: snapshot.scores.blue,
      redScore: snapshot.scores.red,
    }
    : null;

  const playersByFaction: Record<Faction, FsPlayerSnapshot[]> = {
    BLUE: snapshot?.players.filter((player) => player.faction === 'BLUE') ?? [],
    RED: snapshot?.players.filter((player) => player.faction === 'RED') ?? [],
    ZOMBIE: snapshot?.players.filter((player) => player.faction === 'ZOMBIE') ?? [],
  };
  const captureFaction = currentPlayer?.faction === 'BLUE' || currentPlayer?.faction === 'RED'
    ? currentPlayer.faction
    : null;
  const currentObjectiveCapture: BotPracticeObjectiveCapture | undefined = botModeActive && captureFaction
    ? botSnapshot?.objectiveCapture[captureFaction]
    : undefined;
  const objectiveProgress = currentObjectiveCapture
    ? Math.round(
      currentObjectiveCapture.captureProgressMs
      / BOT_PRACTICE_FLAG_CAPTURE_DURATION_MS
      * 100
    )
    : 0;
  const flagStatusText = (faction: 'BLUE' | 'RED') => {
    const flag = snapshot?.flags[faction.toLowerCase() as 'blue' | 'red'];
    if (!flag) return '';
    const carrier = flag.carrierPlayerId
      ? ` · ${t('người mang', 'carrier')}: ${flag.carrierPlayerId}`
      : '';
    return `${factionLabel(faction, t)} ${t('cờ', 'flag')}: ${flag.state}${carrier}`;
  };

  const connectionStatusText = {
    DISCONNECTED: t('Kết nối: chưa kết nối', 'Connection: disconnected'),
    CONNECTING: t('Kết nối: đang kết nối', 'Connection: connecting'),
    WAITING_JOIN_ACK: t('Kết nối: xác nhận phòng', 'Connection: confirming room'),
    CONNECTED: t('Kết nối: đã kết nối', 'Connection: connected'),
    ERROR: t('Kết nối: lỗi', 'Connection: error'),
    CLOSED: reconnecting ? t('Kết nối: đang kết nối lại', 'Connection: reconnecting') : t('Kết nối: đã rời phòng', 'Connection: left room'),
  }[status];
  const statusLabel = {
    DISCONNECTED: t('Chưa vào phòng', 'Not in a room'),
    CONNECTING: t('Đang vào phòng', 'Joining room'),
    WAITING_JOIN_ACK: t('Đang xác nhận vào phòng', 'Waiting for room confirmation'),
    CONNECTED: t('Đã vào phòng', 'In room'),
    ERROR: t('Có lỗi kết nối', 'Connection error'),
    CLOSED: reconnecting ? t('Đang kết nối lại', 'Reconnecting') : t('Đã rời phòng', 'Left room'),
  }[status];
  const canStartConnection = !botModeActive &&
    (status === 'DISCONNECTED' || status === 'ERROR' || (status === 'CLOSED' && retryExpired));
  const botCount = Object.values(botPracticeConfig.botCounts).reduce((total, count) => total + count, 0);
  const hasOpponentBots = (['BLUE', 'RED', 'ZOMBIE'] as const).some(
    (faction) => faction !== botPracticeConfig.playerFaction && botPracticeConfig.botCounts[faction] > 0
  );
  const canStartBotPractice = botCount > 0 && botCount <= MAX_BOT_PRACTICE_BOTS && hasOpponentBots;

  const updateBotCount = (faction: Faction, count: number) => {
    setBotPracticeConfig((current) => ({
      ...current,
      botCounts: { ...current.botCounts, [faction]: count },
    }));
  };

  const updateControlMode = (mode: ControlMode) => {
    setControlMode(mode);
    setControlModeStorageError(false);
    try {
      window.localStorage.setItem(CONTROL_MODE_STORAGE_KEY, mode);
    } catch {
      setControlModeStorageError(true);
    }
  };

  const handleDisconnect = () => {
    reconnectDeadlineRef.current = null;
    if (botModeActive) stopBotPractice();
    else if (activeMatch) leaveMatch();
    else disconnect();
  };

  const matchStatusLabel = snapshot
    ? {
      WAITING: t('Đang chờ', 'Waiting'),
      STARTING: t('Đang bắt đầu', 'Starting'),
      ACTIVE: t('Đang giao tranh', 'In progress'),
      COMPLETED: t('Đã kết thúc', 'Completed'),
      CANCELLED: t('Đã hủy', 'Cancelled'),
    }[snapshot.status]
    : '';

  return (
    <Container
      className="fs-page"
      data-connected={connected}
      data-theme={theme.palette.mode}
      maxWidth={false}
      sx={{
        width: '100%',
        maxWidth: 'none',
        py: 0,
        px: 0,
        minHeight: '100dvh',
      }}
    >
      <Stack className="fs-page__content" spacing={2.5}>
        {botModeActive && (
          <Box className="fs-practice-topbar">
            <Button
              component={RouterLink}
              to="/games"
              onClick={stopBotPractice}
              startIcon={<HomeIcon />}
            >
              {t('Rời trận', 'Exit match')}
            </Button>
            <Typography component="h1" variant="h1">
              Faction Survival
            </Typography>
            <Chip
              color="success"
              label={t('Luyện tập ngoại tuyến', 'Offline practice')}
            />
          </Box>
        )}
        {!botModeActive && (
        <Box className={`fs-hero${connected || botModeActive ? ' fs-hero--connected' : ''}`}>
          <Button
            component={RouterLink}
            to="/games"
            startIcon={<HomeIcon />}
            className="fs-home-button"
          >
            {t('Trang chủ', 'Home')}
          </Button>
          <Box className="fs-lobby-toolbar" aria-label={t('Điều hướng và quân nhu', 'Navigation and armory')}>
            <Box
              className="fs-lobby-currency"
              aria-label={t(
                `${armoryProfile.gold.toLocaleString('vi-VN')} vàng`,
                `${armoryProfile.gold.toLocaleString('en-US')} gold`
              )}
            >
              <PaidIcon aria-hidden="true" />
              <Typography component="span" variant="body2">
                {armoryProfile.gold.toLocaleString('vi-VN')}
              </Typography>
            </Box>
            <Button
              className="fs-armory-button"
              onClick={() => setArmoryOpen(true)}
              startIcon={<ShoppingBagIcon />}
            >
              {t('Kho & Cửa hàng', 'Armory & Shop')}
            </Button>
            {isAuthenticated && (
              <Box
                className="fs-user-pill"
                aria-label={t(
                  `Đã đăng nhập: ${user?.displayName || user?.username}`,
                  `Signed in: ${user?.displayName || user?.username}`
                )}
              >
                <AccountIcon aria-hidden="true" />
                <Typography component="span" variant="body2">
                  {user?.displayName || user?.username}
                </Typography>
              </Box>
            )}
          </Box>
          <Box className={`fs-intro-grid${connected ? ' fs-intro-grid--connected' : ''}`}>
          <Box className="fs-intro">
          <Stack className="fs-title-line" direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
            <Typography component="h1" variant="h1" className="fs-page__title" sx={{ fontSize: { xs: '1.65rem', sm: '2rem' }, fontWeight: 800 }}>
              <Box component="span" sx={{ display: 'block', lineHeight: 0.9 }}>Faction Survival</Box>
              <Box component="span" sx={{ display: 'block', lineHeight: 0.9 }}>Warfare</Box>
            </Typography>
            <Chip
              label={botModeActive
                ? t('Luyện tập ngoại tuyến với bot', 'Offline bot practice')
                : t('Chiến trường 2D realtime', 'Realtime 2D battlefield')}
              size="small"
            />
          </Stack>
          <Typography color="text.secondary" sx={{ mt: 0.5 }}>
            {t(
              'Ba phe tranh cờ giữa những thành trì trên mây. Cướp được cờ đối phương là chiến thắng.',
              'Three factions clash among cloud-top keeps. Capture the enemy flag to win.'
            )}
          </Typography>
          {!isAuthenticated && (
            <Stack className="fs-auth-note" direction={{ xs: 'column', sm: 'row' }} spacing={1} alignItems={{ sm: 'center' }} sx={{ mt: 0.75 }} flexWrap="wrap" useFlexGap>
              <Typography variant="body2" color="warning.main" sx={{ fontWeight: 600 }}>
                {t(
                  'Cần đăng nhập tài khoản DevNexus để nhận vé kết nối phòng.',
                  'A DevNexus account sign-in is required to obtain a connection ticket.'
                )}
              </Typography>
              <Button
                size="small"
                variant="outlined"
                color="warning"
                onClick={() => setAuthModalOpen(true)}
                sx={{ textTransform: 'none', py: 0.25, px: 1, minHeight: 0 }}
              >
                {t('Đăng nhập', 'Sign in now')}
              </Button>
            </Stack>
          )}
          <Box
            className="fs-faction-strip"
            role="list"
            aria-label={t('Ba phe trong trận đấu', 'The three match factions')}
          >
            {LOBBY_FACTIONS.map((faction) => (
              <Box
                className={`fs-faction-strip__item fs-faction-strip__item--${faction.toLowerCase()}`}
                key={faction}
                role="listitem"
                aria-label={factionLabel(faction, t)}
              >
                <Box className="fs-faction-strip__icon">{factionIcon(faction)}</Box>
                <Typography component="span" className="fs-faction-strip__name">
                  <Box component="span" className="fs-faction-strip__name-full">
                    {factionLabel(faction, t)}
                  </Box>
                  <Box component="span" className="fs-faction-strip__name-short">
                    {factionShortLabel(faction, t)}
                  </Box>
                </Typography>
              </Box>
            ))}
          </Box>
        </Box>

        <Card className="fs-room-panel" component="section" aria-labelledby="room-connection-title">
        <CardContent>
          <Stack className="fs-room-panel__content" spacing={2}>
            <Box className="fs-room-panel__heading">
              <Stack direction="row" spacing={1.25} alignItems="center">
                <Box className="fs-room-panel__icon"><CastleIcon aria-hidden="true" /></Box>
                <Typography id="room-connection-title" component="h2" variant="h2" sx={{ fontSize: '1.2rem', fontWeight: 800 }}>
                  {setupMode === 'online'
                    ? t('Chơi cùng bạn', 'Play with friends')
                    : t('Luyện tập với bot', 'Practice with bots')}
                </Typography>
              </Stack>
              <Typography variant="body2" color="text.secondary">
                {setupMode === 'online'
                  ? t('Tạo phòng để chờ bạn bè, hoặc nhập mã để tham gia sảnh.', 'Create a room and wait for friends, or enter a code to join their lobby.')
                  : t('Tạo trận luyện tập cục bộ với đội hình bot tùy chỉnh.', 'Start a local practice match with a custom bot lineup.')}
              </Typography>
            </Box>
            {canStartConnection && (
              <Stack
                className="fs-mode-switch"
                direction={{ xs: 'column', sm: 'row' }}
                role="group"
                aria-label={t('Chọn cách chơi', 'Choose how to play')}
              >
                <Button
                  className={`fs-mode-switch__option${setupMode === 'online' ? ' is-selected' : ''}`}
                  aria-pressed={setupMode === 'online'}
                  startIcon={<MeetingRoomIcon />}
                  onClick={() => setSetupMode('online')}
                >
                  {t('Chơi cùng bạn', 'Play with friends')}
                </Button>
                <Button
                  className={`fs-mode-switch__option${setupMode === 'practice' ? ' is-selected' : ''}`}
                  aria-pressed={setupMode === 'practice'}
                  startIcon={<BotIcon />}
                  onClick={() => setSetupMode('practice')}
                >
                  {t('Luyện tập với bot', 'Practice with bots')}
                </Button>
              </Stack>
            )}
            <Stack className="fs-room-fields">
              <FormControl sx={{ minWidth: 0 }}>
                <InputLabel id="control-mode-label">{t('Chế độ điều khiển', 'Control mode')}</InputLabel>
                <Select
                  labelId="control-mode-label"
                  value={controlMode}
                  label={t('Chế độ điều khiển', 'Control mode')}
                  onChange={(event) => updateControlMode(event.target.value as ControlMode)}
                >
                  <MenuItem value="mouse-aim">
                    {t('WASD di chuyển · chuột ngắm và đánh', 'WASD move · mouse aim and attack')}
                  </MenuItem>
                  <MenuItem value="keyboard-aim">
                    {t('Mũi tên di chuyển · chọn mục tiêu · Space đánh · Q/E kỹ năng', 'Arrows move · select target · Space attack · Q/E skills')}
                  </MenuItem>
                </Select>
              </FormControl>
              {setupMode === 'online' && (
                <>
              <TextField
                  label={t('Mã phòng', 'Room code')}
                  placeholder="K9W4B"
                  value={roomInput}
                  onChange={(event) => setRoomInput(event.target.value.slice(0, 128))}
                  disabled={botModeActive || (status !== 'DISCONNECTED' && status !== 'ERROR' && status !== 'CLOSED')}
                  inputProps={{
                    maxLength: 128,
                    'aria-label': t('Mã phòng', 'Room code'),
                    style: {
                      letterSpacing: '0.08em',
                      fontWeight: 700,
                    },
                  }}
                  InputProps={{
                    startAdornment: (
                      <InputAdornment position="start">
                        <MeetingRoomIcon aria-hidden="true" />
                      </InputAdornment>
                    ),
                  }}
                  fullWidth
                />
                <FormControl sx={{ minWidth: 0 }}>
                  <InputLabel id="preferred-role-label">{t('Phe mong muốn', 'Preferred faction')}</InputLabel>
                  <Select
                    labelId="preferred-role-label"
                    value={preferredRole}
                    label={t('Phe mong muốn', 'Preferred faction')}
                    onChange={(event) => setPreferredRole(event.target.value as PreferredRole)}
                    disabled={botModeActive || (status !== 'DISCONNECTED' && status !== 'ERROR' && status !== 'CLOSED')}
                  >
                    <MenuItem value="AUTO">{t('Tự động', 'Auto')}</MenuItem>
                    <MenuItem value="BLUE">{factionLabel('BLUE', t)}</MenuItem>
                    <MenuItem value="VOLUNTEER_ZOMBIE">{t(`Tình nguyện: ${factionLabel('ZOMBIE', t)}`, `Volunteer: ${factionLabel('ZOMBIE', t)}`)}</MenuItem>
                    <MenuItem value="RED">{factionLabel('RED', t)}</MenuItem>
                  </Select>
                </FormControl>
                </>
              )}
                {setupMode === 'online' && canStartConnection ? (
                  <Stack className="fs-room-actions">
                    <Button
                      className="fs-room-primary"
                      variant="contained"
                      color="primary"
                      startIcon={<AddIcon />}
                      onClick={handleCreateRoom}
                      sx={{ minHeight: 56, width: '100%', fontWeight: 800, textTransform: 'none' }}
                    >
                      {t('Tạo phòng & vào sảnh', 'Create room & enter lobby')}
                    </Button>
                    <Button
                      className="fs-room-secondary"
                      variant="outlined"
                      onClick={() => beginConnect()}
                      disabled={!roomId}
                      sx={{ minHeight: 50, width: '100%', fontWeight: 800, textTransform: 'none' }}
                    >
                      {t('Vào phòng', 'Join room')}
                    </Button>
                  </Stack>
                ) : setupMode === 'online' && !canStartConnection ? (
                  <Button
                    variant="outlined"
                    color="error"
                    onClick={handleDisconnect}
                    sx={{ minHeight: 56, minWidth: { xs: '100%', sm: 150 }, fontWeight: 800, textTransform: 'none' }}
                  >
                    {activeMatch ? t('Rời trận', 'Leave match') : t('Ngắt kết nối', 'Disconnect')}
                  </Button>
                ) : null}
              {setupMode === 'practice' && canStartConnection && (
                <Box className="fs-bot-setup" aria-label={t('Cấu hình trận luyện tập', 'Practice match setup')}>
                  <Box>
                    <Typography component="h3" variant="subtitle1" sx={{ fontWeight: 800 }}>
                      {t('Thiết lập trận luyện tập', 'Configure practice match')}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {t(
                        'Trận cục bộ trên thiết bị này, không tạo phòng online. Chọn phe và số bot từng phe; tối đa 10 nhân vật.',
                        'This match runs locally on this device and does not create an online room. Choose your faction and bot count; up to 10 characters.'
                      )}
                      {controlModeStorageError && (
                        <Typography variant="caption" color="warning.main" role="status">
                          {t('Không lưu được cài đặt trên thiết bị; chế độ hiện tại vẫn đang hoạt động.', 'This device could not save the setting; the selected mode is still active.')}
                        </Typography>
                      )}
                    </Typography>
                  </Box>
                  <FormControl fullWidth>
                    <InputLabel id="practice-player-faction-label">
                      {t('Phe của bạn', 'Your faction')}
                    </InputLabel>
                    <Select
                      labelId="practice-player-faction-label"
                      value={botPracticeConfig.playerFaction}
                      label={t('Phe của bạn', 'Your faction')}
                      onChange={(event) => setBotPracticeConfig((current) => ({
                        ...current,
                        playerFaction: event.target.value as Faction,
                        playerClass: event.target.value === 'ZOMBIE'
                          ? 'ZOMBIE_DEFAULT'
                          : current.playerClass === 'ZOMBIE_DEFAULT' ? 'WARRIOR' : current.playerClass,
                      }))}
                    >
                      {(['BLUE', 'RED', 'ZOMBIE'] as const).map((faction) => (
                        <MenuItem key={faction} value={faction}>
                          {factionLabel(faction, t)}
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                  <FormControl fullWidth disabled={botPracticeConfig.playerFaction === 'ZOMBIE'}>
                    <InputLabel id="practice-player-class-label">
                      {t('Nhân vật của bạn', 'Your character')}
                    </InputLabel>
                    <Select
                      labelId="practice-player-class-label"
                      value={botPracticeConfig.playerFaction === 'ZOMBIE'
                        ? 'ZOMBIE_DEFAULT'
                        : botPracticeConfig.playerClass ?? 'WARRIOR'}
                      label={t('Nhân vật của bạn', 'Your character')}
                      onChange={(event) => setBotPracticeConfig((current) => ({
                        ...current,
                        playerClass: event.target.value as HumanClass,
                      }))}
                    >
                      <MenuItem value="WARRIOR">{t('Chiến binh · cận chiến', 'Warrior · melee')}</MenuItem>
                      <MenuItem value="RANGER">{t('Xạ thủ · tầm xa', 'Ranger · ranged')}</MenuItem>
                      <MenuItem value="TANK">{t('Đỡ đòn · phòng thủ', 'Tank · defense')}</MenuItem>
                      {botPracticeConfig.playerFaction === 'ZOMBIE' && (
                        <MenuItem value="ZOMBIE_DEFAULT">{t('Xác sống · áp sát', 'Zombie · pounce')}</MenuItem>
                      )}
                    </Select>
                  </FormControl>
                  <FormControl fullWidth>
                    <InputLabel id="practice-match-duration-label">
                      {t('Thời lượng trận', 'Match duration')}
                    </InputLabel>
                    <Select
                      labelId="practice-match-duration-label"
                      value={botPracticeConfig.matchDurationSec ?? 1200}
                      label={t('Thời lượng trận', 'Match duration')}
                      onChange={(event) => setBotPracticeConfig((current) => ({
                        ...current,
                        matchDurationSec: Number(event.target.value) as BotPracticeDurationSec,
                      }))}
                    >
                      <MenuItem value={30}>{t('30 giây · trận nhanh', '30 seconds · quick match')}</MenuItem>
                      <MenuItem value={60}>{t('1 phút · trận nhanh', '1 minute · quick match')}</MenuItem>
                      <MenuItem value={1200}>{t('20 phút', '20 minutes')}</MenuItem>
                    </Select>
                  </FormControl>
                  <FormControl fullWidth>
                    <InputLabel id="practice-match-mode-label">
                      {t('Chế độ chơi', 'Match Mode')}
                    </InputLabel>
                    <Select
                      labelId="practice-match-mode-label"
                      value={botPracticeConfig.matchMode ?? 'CTF'}
                      label={t('Chế độ chơi', 'Match Mode')}
                      onChange={(event) => setBotPracticeConfig((current) => ({
                        ...current,
                        matchMode: event.target.value as MatchMode,
                      }))}
                    >
                      <MenuItem value="CTF">{t('Cướp cờ (CTF)', 'Capture the Flag (CTF)')}</MenuItem>
                      <MenuItem value="CONTROL">{t('Kiểm soát (Control)', 'Control Point')}</MenuItem>
                    </Select>
                  </FormControl>
                  <FormControl fullWidth>
                    <InputLabel id="practice-map-variant-label">
                      {t('Bản đồ', 'Map Variant')}
                    </InputLabel>
                    <Select
                      labelId="practice-map-variant-label"
                      value={botPracticeConfig.mapVariant ?? 'PLAINS_VALLEY'}
                      label={t('Bản đồ', 'Map Variant')}
                      onChange={(event) => setBotPracticeConfig((current) => ({
                        ...current,
                        mapVariant: event.target.value as MapVariantId,
                      }))}
                    >
                      <MenuItem value="PLAINS_VALLEY">{t('Thung lũng bằng phẳng', 'Plains Valley')}</MenuItem>
                      <MenuItem value="ROCKY_HIGHLANDS">{t('Cao nguyên đá', 'Rocky Highlands')}</MenuItem>
                      <MenuItem value="FOREST_EDGE">{t('Lisi rừng', 'Forest Edge')}</MenuItem>
                      <MenuItem value="GRAVEYARD_FOG">{t('Sương mù nghĩa trang', 'Graveyard Fog')}</MenuItem>
                    </Select>
                  </FormControl>
                  <Box className="fs-bot-setup__teams">
                    {(['BLUE', 'RED', 'ZOMBIE'] as const).map((faction) => {
                      const otherBots = botCount - botPracticeConfig.botCounts[faction];
                      const factionColor = factionColors[faction];
                      return (
                        <FormControl key={faction} fullWidth>
                          <InputLabel id={`practice-bots-${faction.toLowerCase()}-label`}>
                            {t(`${factionShortLabel(faction, t)} — số bot`, `${factionShortLabel(faction, t)} bots`)}
                          </InputLabel>
                          <Select
                            labelId={`practice-bots-${faction.toLowerCase()}-label`}
                            value={botPracticeConfig.botCounts[faction]}
                            label={t(`${factionShortLabel(faction, t)} — số bot`, `${factionShortLabel(faction, t)} bots`)}
                            onChange={(event) => updateBotCount(faction, Number(event.target.value))}
                            sx={{ '& .MuiSelect-select': { color: factionColor, fontWeight: 800 } }}
                          >
                            {Array.from({ length: 6 }, (_, count) => (
                              <MenuItem
                                key={count}
                                value={count}
                                disabled={count + otherBots > MAX_BOT_PRACTICE_BOTS}
                              >
                                {count} {t('bot', 'bots')}
                                {faction === botPracticeConfig.playerFaction && count === 0
                                  ? ` · ${t('không tính bạn', 'you are separate')}`
                                  : ''}
                              </MenuItem>
                            ))}
                          </Select>
                        </FormControl>
                      );
                    })}
                  </Box>
                  <Stack direction="row" justifyContent="space-between" alignItems="center" spacing={1}>
                    <Typography variant="body2" color="text.secondary">
                      {t(`Tổng cộng: ${botCount + 1}/10`, `Total: ${botCount + 1}/10`)}
                    </Typography>
                    <Button
                      variant="contained"
                      startIcon={<BotIcon />}
                      disabled={!canStartBotPractice}
                      onClick={startPracticeMatch}
                    >
                      {t('Bắt đầu trận', 'Start match')}
                    </Button>
                  </Stack>
                  {!hasOpponentBots && (
                    <Typography variant="caption" color="error">
                      {t('Hãy thêm ít nhất một bot ở phe đối địch.', 'Add at least one bot from an opposing faction.')}
                    </Typography>
                  )}
                </Box>
              )}
              {setupMode === 'online' && (status !== 'DISCONNECTED' || botModeActive) && (
                <Stack className="fs-connection-status" direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
                  <Box
                    component="div"
                    className="fs-connection-status__label"
                    role="status"
                    aria-live="polite"
                    sx={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      px: 1.25,
                      py: 0.6,
                      border: '1px solid',
                      borderColor: botModeActive || connected ? 'success.main' : status === 'ERROR' ? 'error.main' : 'divider',
                      borderRadius: 999,
                      bgcolor: botModeActive || connected ? 'rgba(46, 204, 113, 0.12)' : status === 'ERROR' ? 'rgba(239, 68, 68, 0.12)' : 'rgba(148, 163, 184, 0.08)',
                      color: botModeActive || connected ? 'success.light' : status === 'ERROR' ? 'error.light' : 'text.primary',
                    }}
                  >
                    <Typography component="span" variant="body2" sx={{ fontWeight: 800, letterSpacing: '0.01em' }}>
                      {botModeActive
                        ? t('Chế độ: Luyện tập với bot', 'Mode: Bot practice')
                        : `${connectionStatusText} · ${t('Phòng', 'Room')}: ${statusLabel}`}
                    </Typography>
                  </Box>
                  {!botModeActive && roomId && (
                    <Tooltip title={copied ? t('Đã sao chép!', 'Copied!') : t('Sao chép mã phòng gửi bạn bè', 'Copy room code for friends')}>
                      <Button
                        size="small"
                        variant="outlined"
                        aria-label={t(`Sao chép mã phòng ${roomId}`, `Copy room code ${roomId}`)}
                        onClick={handleCopyRoomId}
                        startIcon={copied ? <CheckIcon fontSize="small" /> : <ContentCopyIcon fontSize="small" />}
                        sx={{ fontWeight: 800, letterSpacing: '0.08em' }}
                      >
                        {roomId}
                      </Button>
                    </Tooltip>
                  )}
                  {connected && (
                    <Button
                      variant="outlined"
                      color="error"
                      onClick={handleDisconnect}
                      sx={{ minHeight: 40, textTransform: 'none' }}
                    >
                      {activeMatch ? t('Rời trận', 'Leave match') : t('Ngắt kết nối', 'Disconnect')}
                    </Button>
                  )}
                  {botModeActive && (
                    <Button
                      variant="outlined"
                      color="error"
                      onClick={handleDisconnect}
                      sx={{ minHeight: 40, textTransform: 'none' }}
                    >
                      {t('Dừng luyện tập', 'Stop practice')}
                    </Button>
                  )}
                </Stack>
              )}
              {copyError && (
                <Alert severity="error" role="alert">
                  {t('Không sao chép được mã phòng. Hãy chọn và sao chép mã thủ công.', 'Could not copy the room code. Select and copy it manually.')}
                </Alert>
              )}
              {status === 'CONNECTING' || status === 'WAITING_JOIN_ACK' ? <LinearProgress aria-label={t('Đang kết nối', 'Connecting')} /> : null}
              {error && <Alert severity="error">{error}</Alert>}
              {reconnecting && (
                <Alert severity="warning" role="status">
                  {t('Mất kết nối. Đang thử kết nối lại; thời gian còn', 'Connection lost. Retrying; time remaining')}:{' '}
                  {Math.ceil((reconnectRemainingMs ?? 0) / 1000)}s
                </Alert>
              )}
              {retryExpired && reconnectDeadlineRef.current !== null && (
                <Alert severity="error" role="status">
                  {t('Đã hết thời gian kết nối lại. Trận có thể đã loại người chơi này.', 'Reconnect window expired. The match may have removed this player.')}
                </Alert>
              )}
            </Stack>
          </Stack>
          </CardContent>
        </Card>
          </Box>
        </Box>
        )}

        {connected && !snapshot && (
          <Card className="fs-lobby-panel" component="section" aria-labelledby="lobby-title">
            <CardContent>
              <Stack spacing={1.5}>
                <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" spacing={1}>
                  <Box>
                    <Typography id="lobby-title" component="h2" variant="h2" sx={{ fontSize: '1.2rem', fontWeight: 800 }}>
                      {snapshot ? t('Trạng thái trận', 'Match state') : t('Sảnh chờ', 'Lobby')}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      {t('Chủ phòng', 'Host')}: {lobby?.hostPlayerId ?? '—'} · {t('Người chơi', 'Players')}:{' '}
                      {lobby?.players.length ?? 0}/10
                    </Typography>
                  </Box>
                  <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                    {!snapshot && (
                      <>
                    <Button
                      variant={currentLobbyPlayer?.isReady ? 'outlined' : 'contained'}
                      onClick={() => setReady(!currentLobbyPlayer?.isReady)}
                      disabled={!currentLobbyPlayer || fsIsCountingDown}
                      sx={{ minHeight: 48, fontWeight: 800 }}
                    >
                      {currentLobbyPlayer?.isReady ? t('Hủy sẵn sàng', 'Not ready') : t('Sẵn sàng', 'Ready')}
                    </Button>
                    {lobby?.hostPlayerId === playerId && (
                      <>
                        {fsIsCountingDown ? (
                          <Stack direction="row" spacing={1} alignItems="center">
                            <Chip size="small" label={t(`Đếm ngược: ${fsCountdownRemaining}s`, `Countdown: ${fsCountdownRemaining}s`)} color="warning" />
                            <Button variant="outlined" color="error" onClick={() => void cancelStartMatch()} disabled={false}>
                              {t('Hủy đếm ngược', 'Cancel countdown')}
                            </Button>
                          </Stack>
                        ) : (
                          <>
                            <Button
                              variant="contained"
                              onClick={() => startMatch(matchMode, mapVariant)}
                              disabled={!lobby.canStart}
                              sx={{ minHeight: 48, fontWeight: 800 }}
                            >
                              {t('Bắt đầu trận', 'Start match')}
                            </Button>
                            {!lobby.canStart && (
                              <Typography variant="caption" color="warning" sx={{ ml: 0.5, whiteSpace: 'nowrap' }}>
                                {t(
                                  `Chờ sẵn sàng: ${(lobby?.players ?? []).filter((p) => !p.isReady).map((p) => p.playerId).join(', ')}`,
                                  `Waiting on ready: ${(lobby?.players ?? []).filter((p) => !p.isReady).map((p) => p.playerId).join(', ')}`,
                                )}
                              </Typography>
                            )}
                          </>
                        )}
                      </>
                    )}
                      </>
                    )}
                  </Stack>
                </Stack>

                {!snapshot && (
                  <>
                  <Stack direction="row" spacing={2} flexWrap="wrap" sx={{ mt: 1 }}>
                    <FormControl size="small" sx={{ minWidth: 180 }}>
                      <InputLabel id="match-mode-label">{t('Chế độ chơi', 'Match Mode')}</InputLabel>
                      <Select
                        labelId="match-mode-label"
                        value={matchMode}
                        label={t('Chế độ chơi', 'Match Mode')}
                        onChange={(e) => setMatchMode(e.target.value as MatchMode)}
                        sx={{ minWidth: 180 }}
                      >
                        <MenuItem value="CTF">{t('Cướp cờ (CTF)', 'Capture the Flag (CTF)')}</MenuItem>
                        <MenuItem value="CONTROL">{t('Kiểm soát (Control)', 'Control Point')}</MenuItem>
                      </Select>
                    </FormControl>
                    <FormControl size="small" sx={{ minWidth: 180 }}>
                      <InputLabel id="map-variant-label">{t('Bản đồ', 'Map Variant')}</InputLabel>
                      <Select
                        labelId="map-variant-label"
                        value={mapVariant}
                        label={t('Bản đồ', 'Map Variant')}
                        onChange={(e) => setMapVariant(e.target.value as MapVariantId)}
                        sx={{ minWidth: 180 }}
                      >
                        <MenuItem value="PLAINS_VALLEY">{t('Thung lũng bằng phẳng', 'Plains Valley')}</MenuItem>
                        <MenuItem value="ROCKY_HIGHLANDS">{t('Cao nguyên đá', 'Rocky Highlands')}</MenuItem>
                        <MenuItem value="FOREST_EDGE">{t('Lisi rừng', 'Forest Edge')}</MenuItem>
                        <MenuItem value="GRAVEYARD_FOG">{t('Sương mù nghĩa trang', 'Graveyard Fog')}</MenuItem>
                      </Select>
                    </FormControl>
                  </Stack>
                  <Box className="fs-lobby-invite">
                    <Box>
                      <Typography variant="caption" color="text.secondary">
                        {t('Mã mời bạn bè', 'Invite code')}
                      </Typography>
                      <Typography component="div" className="fs-lobby-invite__code">
                        {roomId || '—'}
                      </Typography>
                    </Box>
                    <Button
                      variant="outlined"
                      startIcon={copied ? <CheckIcon /> : <ContentCopyIcon />}
                      aria-label={t(`Sao chép mã phòng ${roomId}`, `Copy room code ${roomId}`)}
                      onClick={handleCopyRoomId}
                    >
                      {copied ? t('Đã sao chép', 'Copied') : t('Sao chép mã', 'Copy code')}
                    </Button>
                  </Box>
                  <Alert severity="info" icon={false}>
                    {preferredRole === 'AUTO'
                      ? t('Phe được máy chủ phân khi trận bắt đầu. Bạn chưa chọn ưu tiên phe.', 'The server assigns your faction when the match starts. No faction preference was selected.')
                      : t(
                        `Ưu tiên đã gửi: ${preferredRole === 'VOLUNTEER_ZOMBIE' ? factionLabel('ZOMBIE', t) : factionLabel(preferredRole, t)}. Máy chủ quyết định phe thực tế.`,
                        `Preference sent: ${preferredRole === 'VOLUNTEER_ZOMBIE' ? factionLabel('ZOMBIE', t) : factionLabel(preferredRole, t)}. The server decides your actual faction.`
                      )}
                  </Alert>
                  <Stack className="fs-lobby-roster" component="ul" spacing={1} sx={{ p: 0, m: 0 }}>
                    {(lobby?.players ?? []).map((player) => (
                      <Box className="fs-lobby-roster__player" component="li" key={player.playerId} sx={{ listStyle: 'none', display: 'flex', justifyContent: 'space-between', p: 1, border: '1px solid', borderColor: 'divider', borderRadius: 1 }}>
                        <Typography variant="body2" sx={{ overflowWrap: 'anywhere' }}>{player.playerId}{player.playerId === playerId ? ` (${t('bạn', 'you')})` : ''}</Typography>
                        <Chip size="small" label={player.isReady ? t('Sẵn sàng', 'Ready') : t('Đang chờ', 'Not ready')} color={player.isReady ? 'success' : 'default'} />
                      </Box>
                    ))}
                    {!lobby?.players.length && (
                      <Alert severity="info" role="status">
                        {t('Đã vào phòng, đang tải danh sách người chơi…', 'Connected to the room. Loading the player list…')}
                      </Alert>
                    )}
                    <Typography variant="caption" color="text.secondary">
                      {t('Phòng chơi từ 2 đến 10 người. Cần tối thiểu 2 người và tất cả phải sẵn sàng mới bắt đầu được.', 'Room capacity 2 to 10 players. At least 2 players required and all must be ready to start.')}
                    </Typography>
                  </Stack>
                  </>
                )}
              </Stack>
            </CardContent>
          </Card>
        )}

        {snapshot && (
          <Stack className={`fs-match${botModeActive ? ' fs-match--practice' : ''}`} spacing={2}>
            {playerId && !currentPlayer && (
              <Alert className="fs-match__notice" severity="warning">
                {t('Tài khoản này không có trong trạng thái trận hiện tại.', 'This account is not present in the current match snapshot.')}
              </Alert>
            )}
            <Stack
              className="fs-match__header"
              direction={{ xs: 'column', sm: 'row' }}
              justifyContent="space-between"
              spacing={1.5}
              alignItems={{ sm: 'center' }}
            >
              <Box>
                <Typography component="h2" variant="h2" sx={{ fontSize: { xs: '1.3rem', sm: '1.6rem' }, fontWeight: 800 }}>
                  {t('Trận đấu', 'Match in progress')}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {botModeActive
                    ? t('Đang chơi ngoại tuyến với bot; trận đấu được mô phỏng ngay trên thiết bị.', 'Playing offline against bots; the match is simulated on this device.')
                    : t('Trạng thái được đồng bộ trực tiếp từ máy chủ.', 'Match state is synchronized from the server.')}
                </Typography>
              </Box>
              <Chip
                label={matchStatusLabel}
                color={snapshot.status === 'ACTIVE' ? 'success' : snapshot.status === 'CANCELLED' ? 'error' : 'default'}
                variant="outlined"
              />
            </Stack>

            <Box className="fs-scoreboard" aria-label={t('Tỷ số trận đấu', 'Match scoreboard')}>
              <Box className="fs-scoreboard__team fs-scoreboard__team--blue">
                <Typography component="span">{factionLabel('BLUE', t)} · {t('hạ gục', 'KOs')}</Typography>
                <Typography component="strong">{snapshot.scores.blue}</Typography>
              </Box>
              <Box className="fs-scoreboard__clock">
                <Typography component="span">{t('Thời gian', 'Time')}</Typography>
                <Typography component="strong">{formatTime(Math.floor(snapshot.matchTimeRemainingSec))}</Typography>
                {snapshot.isOvertime && <Chip size="small" color="warning" label={t('Hiệp phụ', 'Overtime')} />}
              </Box>
              <Box className="fs-scoreboard__team fs-scoreboard__team--red">
                <Typography component="span">{factionLabel('RED', t)} · {t('hạ gục', 'KOs')}</Typography>
                <Typography component="strong">{snapshot.scores.red}</Typography>
              </Box>
              <Typography className="fs-scoreboard__conversions" variant="caption">
                {t('Zombie hóa', 'Zombie conversions')}: {snapshot.scores.zombieConversions}
              </Typography>
            </Box>

            <Card className="fs-match__map" component="section" aria-labelledby="position-map-title">
              <CardContent>
                <Typography id="position-map-title" component="h3" variant="h3" sx={{ fontSize: '1rem', fontWeight: 800, mb: 0.5 }}>
                  {t('Chiến trường 2D', '2D battlefield')}
                </Typography>
                    <Typography variant="caption" color="text.secondary">
                      <span id="fs-game-world-description">
                        {botModeActive
                          ? t(
                            controlMode === 'mouse-aim'
                              ? 'WASD di chuyển; chuột ngắm và nhấn trái để đánh. Bot tự truy đuổi.'
                              : 'Mũi tên di chuyển; Space đánh, Q/E dùng kỹ năng. Bot tự truy đuổi.',
                            controlMode === 'mouse-aim'
                              ? 'WASD moves; mouse aims and left-click attacks. Bots pursue automatically.'
                              : 'Arrows move; Space attacks, Q/E use skills. Bots pursue automatically.'
                          )
                          : t(
                            controlMode === 'mouse-aim'
                              ? 'WASD di chuyển; chuột ngắm và nhấn trái để đánh. Vị trí được đồng bộ từ máy chủ.'
                              : 'Mũi tên di chuyển; Space đánh, Q/E dùng kỹ năng. Vị trí được đồng bộ từ máy chủ.',
                            controlMode === 'mouse-aim'
                              ? 'WASD moves; mouse aims and left-click attacks. Positions sync from the server.'
                              : 'Arrows move; Space attacks, Q/E use skills. Positions sync from the server.'
                          )}
                      </span>
                    </Typography>
                <Suspense
                  fallback={(
                    <Box
                      className="fs-game-frame fs-game-frame--loading"
                      role="status"
                      aria-label={t('Đang tải chiến trường', 'Loading battlefield')}
                    >
                      <LinearProgress />
                    </Box>
                  )}
                >
                  <FactionSurvivalCanvas
                    key={botModeActive ? botSnapshot?.matchId : snapshot.roomId}
                    snapshot={snapshot}
                    practiceObjectiveCapture={botModeActive ? botSnapshot?.objectiveCapture : null}
                    playerId={playerId}
                    lastEvent={lastEvent}
                    skillActivation={skillActivation}
                    selectedTargetPlayerId={selectedTargetPlayerId}
                    controlMode={controlMode}
                    onSelectTarget={(id) => setTargetPlayerId(id)}
                    onSendAction={sendGameAction}
                    onSendInput={sendInput}
                  />
                </Suspense>
                {botModeActive && currentPlayer && (
                  <Alert
                    className="fs-objective-status"
                    severity={currentObjectiveCapture?.isContested ? 'warning' : 'info'}
                    icon={false}
                    role="status"
                    sx={{ mt: 1 }}
                  >
                    <Stack spacing={0.5}>
                      <Typography variant="body2" fontWeight={800}>
                        {t(
                          'Mục tiêu: lấy cờ đối phương, mang về căn cứ của bạn; cờ phe bạn phải ở căn cứ. Giữ vùng 4 giây để ghi điểm. Đối thủ trong vùng sẽ tranh chấp.',
                          'Objective: take the opposing flag to your base while your flag is home. Hold the zone for 4 seconds to score; opponents inside contest it.'
                        )}
                      </Typography>
                      <Typography variant="caption">
                        {t('Nhấn F/E gần cờ để lấy hoặc trả cờ rơi.', 'Press F/E near a flag to take it or return a dropped home flag.')}
                        {currentPlayer.carriedFlag
                          ? ` · ${t('Bạn đang mang cờ', 'You carry the flag')}: ${factionLabel(currentPlayer.carriedFlag, t)}`
                          : ''}
                      </Typography>
                      <Typography variant="caption">
                        {flagStatusText('BLUE')} · {flagStatusText('RED')}
                      </Typography>
                      {currentObjectiveCapture?.isCapturing && (
                        <Box>
                          <Typography
                            variant="caption"
                            fontWeight={800}
                            color={currentObjectiveCapture.isContested ? 'warning.dark' : 'primary.dark'}
                          >
                            {currentObjectiveCapture.isContested
                              ? t('CONTESTED · ', 'CONTESTED · ')
                              : t('CAPTURING · ', 'CAPTURING · ')}
                            {objectiveProgress}%
                          </Typography>
                          <LinearProgress
                            variant="determinate"
                            value={objectiveProgress}
                            color={currentObjectiveCapture.isContested ? 'secondary' : 'primary'}
                            aria-label={t('Tiến độ chiếm cờ', 'Flag capture progress')}
                            sx={{ mt: 0.5, height: 6, borderRadius: 3 }}
                          />
                        </Box>
                      )}
                    </Stack>
                  </Alert>
                )}
                <Box
                  className="fs-position-list"
                  component="ul"
                  aria-label={t('Tọa độ người chơi', 'Player coordinates')}
                  sx={{
                    position: 'absolute',
                    width: 1,
                    height: 1,
                    p: 0,
                    m: -1,
                    overflow: 'hidden',
                    clip: 'rect(0, 0, 0, 0)',
                    whiteSpace: 'nowrap',
                    border: 0,
                  }}
                >
                  {snapshot.players.map((player) => (
                    <Box className="fs-position-list__item" component="li" key={player.playerId}>
                      <Box className={`fs-position-list__marker fs-position-list__marker--${player.faction.toLowerCase()}`} aria-hidden="true" />
                      <Typography component="span" className="fs-position-list__name">
                        {player.playerId}
                      </Typography>
                      <Typography component="span">{factionLabel(player.faction, t)}</Typography>
                      <Typography component="span" className="fs-position-list__coordinates">
                        x {Math.round(player.x)} · y {Math.round(player.y)}
                      </Typography>
                    </Box>
                  ))}
                </Box>
              </CardContent>
            </Card>

            {activeMatch && (
              <Card className="fs-match__movement" component="section" aria-labelledby="movement-title">
                <CardContent>
                  <Stack direction={{ xs: 'column', md: 'row' }} justifyContent="space-between" spacing={2} alignItems={{ md: 'center' }}>
                    <Box>
                      <Typography id="movement-title" component="h3" variant="h3" sx={{ fontSize: '1rem', fontWeight: 800 }}>
                        {t('Di chuyển', 'Movement')}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        {controlMode === 'mouse-aim'
                          ? t('WASD để di chuyển; chuột để ngắm và nhấn trái để đánh. Space đánh mục tiêu đã chọn.', 'Use WASD to move; aim and left-click to attack. Space attacks the selected target.')
                          : t('Phím mũi tên để di chuyển; bấm vào đối thủ để chọn, Space đánh, Q/E dùng kỹ năng, F tương tác cờ.', 'Use arrow keys to move; click an opponent to target, Space attacks, Q/E use skills, F interacts with flags.')}
                      </Typography>
                    </Box>
                    <Stack spacing={0.75} alignItems="center" aria-label={t('Điều khiển di chuyển', 'Movement controls')}>
                      <Button
                        aria-label={t('Di chuyển lên', 'Move up')}
                        onPointerDown={(event) => sendCardinalInput(event, { dx: 0, dy: -1, facing: 'RIGHT' })}
                        onPointerUp={releaseMovement}
                        onPointerCancel={releaseMovement}
                        sx={{ minWidth: 56, minHeight: 52, touchAction: 'none' }}
                      ><ArrowUpIcon /></Button>
                      <Stack direction="row" spacing={0.75}>
                        <Button aria-label={t('Di chuyển trái', 'Move left')} onPointerDown={(event) => sendCardinalInput(event, { dx: -1, dy: 0, facing: 'LEFT' })} onPointerUp={releaseMovement} onPointerCancel={releaseMovement} sx={{ minWidth: 56, minHeight: 52, touchAction: 'none' }}><ArrowLeftIcon /></Button>
                        <Button aria-label={t('Di chuyển xuống', 'Move down')} onPointerDown={(event) => sendCardinalInput(event, { dx: 0, dy: 1, facing: 'RIGHT' })} onPointerUp={releaseMovement} onPointerCancel={releaseMovement} sx={{ minWidth: 56, minHeight: 52, touchAction: 'none' }}><ArrowDownIcon /></Button>
                        <Button aria-label={t('Di chuyển phải', 'Move right')} onPointerDown={(event) => sendCardinalInput(event, { dx: 1, dy: 0, facing: 'RIGHT' })} onPointerUp={releaseMovement} onPointerCancel={releaseMovement} sx={{ minWidth: 56, minHeight: 52, touchAction: 'none' }}><ArrowRightIcon /></Button>
                      </Stack>
                    </Stack>
                  </Stack>
                </CardContent>
              </Card>
            )}

            <Box className="fs-match__teams">
              {FACTIONS.map((faction) => (
                <Card
                  className={`fs-faction-team fs-faction-team--${faction.toLowerCase()}`}
                  key={faction}
                  component="section"
                  aria-label={`${factionLabel(faction, t)} ${t('người chơi', 'players')}`}
                >
                  <CardContent>
                    <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1 }}>
                      <Typography component="h3" variant="h3" sx={{ fontSize: '1rem', fontWeight: 800 }}>
                        {factionLabel(faction, t)}
                      </Typography>
                      <Chip size="small" label={playersByFaction[faction].length} />
                    </Stack>
                    <Stack component="ul" spacing={1} sx={{ p: 0, m: 0 }}>
                      {playersByFaction[faction].length > 0 ? playersByFaction[faction].map((player) => (
                        <PlayerCard key={player.playerId} player={player} isCurrentPlayer={player.playerId === playerId} t={t} />
                      )) : (
                        <Box component="li" sx={{ listStyle: 'none' }}>
                          <Typography variant="body2" color="text.secondary">{t('Chưa có người chơi', 'No players')}</Typography>
                        </Box>
                      )}
                    </Stack>
                    {faction !== 'ZOMBIE' && (
                      <>
                        <Divider sx={{ my: 1.5 }} />
                        <Stack spacing={1}>
                          {snapshot.structures.filter((structure) => structure.ownerFaction === faction).map((structure) => (
                            <Stack key={structure.structureId} direction="row" justifyContent="space-between" spacing={1}>
                              <Typography variant="caption" sx={{ overflowWrap: 'anywhere' }}>{structure.structureId}</Typography>
                              <Typography variant="caption" color="text.secondary">
                                {structure.currentHp}/{structure.maxHp} HP · {structure.isBreached ? t('Bị phá', 'Breached') : t('Còn nguyên', 'Standing')}
                              </Typography>
                            </Stack>
                          ))}
                          <Typography variant="caption" color="text.secondary">
                            {t('Cờ', 'Flag')}: {snapshot.flags[faction.toLowerCase() as 'blue' | 'red'].state}
                            {snapshot.flags[faction.toLowerCase() as 'blue' | 'red'].carrierPlayerId
                              ? ` · ${snapshot.flags[faction.toLowerCase() as 'blue' | 'red'].carrierPlayerId}`
                              : ''}
                          </Typography>
                        </Stack>
                      </>
                    )}
                  </CardContent>
                </Card>
              ))}
            </Box>

            {activeMatch && currentPlayer && (
              <Card className="fs-match__actions" component="section" aria-labelledby="actions-title">
                <CardContent>
                  <Typography id="actions-title" component="h3" variant="h3" sx={{ fontSize: '1rem', fontWeight: 800, mb: 1 }}>
                    {t('Gửi hành động', 'Submit an action')}
                  </Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
                    {botModeActive
                      ? t('Các hành động được mô phỏng ngay trong trận luyện tập ngoại tuyến.', 'Actions are simulated locally in this offline practice match.')
                      : t('Hành động không cập nhật HUD lạc quan; chỉ snapshot/sự kiện máy chủ mới thay đổi trạng thái.', 'Actions do not optimistically change the HUD; only server snapshots/events update match state.')}
                  </Typography>
                  <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                    <FormControl sx={{ minWidth: { xs: '100%', sm: 220 } }}>
                      <InputLabel id="target-player-label">{t('Mục tiêu', 'Target')}</InputLabel>
                      <Select
                        labelId="target-player-label"
                        value={selectedTargetPlayerId}
                        label={t('Mục tiêu', 'Target')}
                        onChange={(event) => setTargetPlayerId(event.target.value)}
                        disabled={targetablePlayers.length === 0}
                      >
                        {targetablePlayers.map((player) => (
                          <MenuItem key={player.playerId} value={player.playerId}>
                            {player.playerId} · {factionLabel(player.faction, t)}
                          </MenuItem>
                        ))}
                      </Select>
                    </FormControl>
                    <Button disabled={!selectedTargetPlayerId} onClick={() => sendAction('LIGHT_ATTACK')} sx={{ minHeight: 48 }}>
                      {t('Tấn công mục tiêu đối địch', 'Attack opposing target')}
                    </Button>
                    <Button onClick={() => sendAction('INTERACT_FLAG')} sx={{ minHeight: 48 }}>
                      {t('Tương tác cờ', 'Interact with flag')}
                    </Button>
                    {currentPlayer.faction !== 'ZOMBIE' && (
                      <>
                        <Button onClick={() => sendAction('USE_POTION')} sx={{ minHeight: 48 }}>{t('Dùng bình máu', 'Use potion')}</Button>
                        <Button onClick={() => sendAction('USE_ANTIDOTE')} sx={{ minHeight: 48 }}>{t('Dùng thuốc giải', 'Use antidote')}</Button>
                        <Button onClick={() => sendAction('REPAIR_STRUCTURE')} sx={{ minHeight: 48 }}>{t('Sửa công trình', 'Repair structure')}</Button>
                      </>
                    )}
                  </Stack>
                  <Box sx={{ mt: 2 }}>
                      <Typography component="h4" variant="subtitle2" sx={{ fontWeight: 800, mb: 1 }}>
                        {t('Kỹ năng lớp', 'Class skills')}
                      </Typography>
                      <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                        {CLASS_SKILLS[currentPlayer.characterClass].map((skill) => {
                          const key = getSkillKey(skill);
                          const cooldown = skillCooldowns[key];
                          const remainingMs = Math.max(0, (cooldown?.until ?? 0) - cooldownNow);
                          const isCoolingDown = remainingMs > 0;
                          const needsTarget = skill.requiresTarget && !selectedTargetPlayerId;
                          const isReadyAgain = (readySkillFeedback[key] ?? 0) > cooldownNow;
                          const skillName = t(skill.vi, skill.en);
                          const skillState = needsTarget
                            ? t('CHỌN MỤC TIÊU', 'SELECT TARGET')
                            : isCoolingDown
                              ? `${Math.ceil(remainingMs / 1000)}s`
                              : isReadyAgain
                                ? t('SẴN SÀNG!', 'READY!')
                                : t('SẴN SÀNG', 'READY');

                          return (
                            <Button
                              key={key}
                              className={`fs-skill-button${isCoolingDown ? ' fs-skill-button--cooldown' : ''}${isReadyAgain ? ' fs-skill-button--ready' : ''}`}
                              variant="outlined"
                              disabled={needsTarget || isCoolingDown}
                              onClick={() => sendAction(skill.actionType, skill.skillId)}
                              title={`${t(skill.descriptionVi, skill.descriptionEn)} · ${t('Hồi chiêu', 'Cooldown')}: ${skill.cooldownMs / 1000}s`}
                              aria-label={`${skillName}: ${t(skill.descriptionVi, skill.descriptionEn)}. ${skillState}`}
                              sx={{ minHeight: 56, minWidth: { xs: '100%', sm: 168 } }}
                            >
                              <Stack spacing={0.45} sx={{ width: '100%', textAlign: 'left' }}>
                                <Stack direction="row" justifyContent="space-between" spacing={1} alignItems="center">
                                  <span>{skillName}</span>
                                  <span className="fs-skill-button__state">{skillState}</span>
                                </Stack>
                                {isCoolingDown && (
                                  <LinearProgress
                                    className="fs-skill-button__progress"
                                    variant="determinate"
                                    value={Math.min(100, (((cooldown?.duration ?? skill.cooldownMs) - remainingMs) / (cooldown?.duration ?? skill.cooldownMs)) * 100)}
                                    aria-label={`${skillName} ${t('hồi chiêu', 'cooldown')}`}
                                  />
                                )}
                              </Stack>
                            </Button>
                          );
                        })}
                      </Stack>
                  </Box>
                  {!botModeActive && lastActionAck && (
                    <Alert severity={lastActionAck.success ? 'success' : 'info'} sx={{ mt: 1.5 }}>
                      {lastActionAck.success
                        ? t('Máy chủ đã nhận hành động.', 'The server accepted the action.')
                        : lastActionAck.reason ?? t('Hành động bị từ chối.', 'Action was rejected.')}
                    </Alert>
                  )}
                </CardContent>
              </Card>
            )}

            {lastEvent && (
              <Alert className="fs-match__event" severity={lastEvent.eventType === 'MATCH_CONCLUDED' ? 'success' : 'info'} role="status">
                {lastEvent.eventType === 'MATCH_CONCLUDED'
                  ? `${t('Trận kết thúc', 'Match concluded')}: ${String(lastEvent.payload.winner ?? '—')} · ${String(lastEvent.payload.reason ?? '—')}`
                  : `${botModeActive
                    ? t('Sự kiện luyện tập', 'Practice event')
                    : t('Sự kiện máy chủ', 'Server event')}: ${lastEvent.eventType}${lastEvent.actorPlayerId ? ` · ${lastEvent.actorPlayerId}` : ''}`}
              </Alert>
            )}
          </Stack>
        )}
      </Stack>
      {authModalOpen && (
        <AuthModal
          open={authModalOpen}
          onClose={() => setAuthModalOpen(false)}
        />
      )}
      <FactionArmoryModal
        open={armoryOpen}
        onClose={() => setArmoryOpen(false)}
        onProfileChange={setArmoryProfile}
      />
      <Dialog
        open={Boolean(matchResult)}
        fullWidth
        maxWidth="sm"
        disableEscapeKeyDown
        aria-labelledby="fs-match-result-title"
        PaperProps={{
          sx: {
            border: '1px solid',
            borderColor: matchResult?.outcome === 'VICTORY'
              ? 'success.main'
              : matchResult?.outcome === 'DEFEAT' ? 'error.main' : 'warning.main',
            borderRadius: 3,
            backgroundImage: 'none',
            backgroundColor: 'rgba(8, 15, 29, 0.98)',
            boxShadow: '0 24px 80px rgba(0, 0, 0, 0.56)',
          },
        }}
      >
        {matchResult && (
          <>
            <DialogTitle id="fs-match-result-title" sx={{ textAlign: 'center', pt: 4, pb: 1 }}>
              <Typography
                component="span"
                sx={{
                  display: 'block',
                  color: matchResult.outcome === 'VICTORY'
                    ? 'success.light'
                    : matchResult.outcome === 'DEFEAT' ? 'error.light' : 'warning.light',
                  fontSize: { xs: '2.2rem', sm: '3rem' },
                  fontWeight: 950,
                  letterSpacing: '0.08em',
                  lineHeight: 1.1,
                }}
              >
                {matchResult.outcome === 'VICTORY'
                  ? t('CHIẾN THẮNG', 'VICTORY')
                  : matchResult.outcome === 'DEFEAT'
                    ? t('THẤT BẠI', 'DEFEAT')
                    : t('HÒA', 'DRAW')}
              </Typography>
              <Typography component="span" sx={{ display: 'block', mt: 1, color: 'text.secondary', fontWeight: 800 }}>
                {matchResult.winner === 'DRAW'
                  ? t('Hai phe hòa điểm', 'The factions are tied')
                  : `${factionLabel(matchResult.winner, t)} · ${t('chiến thắng', 'wins')}`}
              </Typography>
            </DialogTitle>
            <DialogContent sx={{ px: { xs: 2, sm: 4 }, textAlign: 'center' }}>
              <Stack
                direction="row"
                justifyContent="center"
                alignItems="center"
                spacing={{ xs: 2, sm: 4 }}
                sx={{
                  my: 2,
                  px: { xs: 1.5, sm: 3 },
                  py: 2,
                  border: '1px solid',
                  borderColor: 'divider',
                  borderRadius: 2,
                  backgroundColor: 'rgba(148, 163, 184, 0.06)',
                }}
                aria-label={t(
                  `Tỷ số: Liên Minh Bình Minh ${matchResult.blueScore}, Giáo Đoàn Huyết Nguyệt ${matchResult.redScore}`,
                  `Final score: Blue ${matchResult.blueScore}, Red ${matchResult.redScore}`
                )}
              >
                <Stack alignItems="center" spacing={0.5} sx={{ minWidth: 0, color: 'info.light' }}>
                  <Typography variant="caption" sx={{ fontWeight: 800, letterSpacing: '0.05em' }}>
                    {factionShortLabel('BLUE', t)}
                  </Typography>
                  <Typography component="strong" sx={{ fontSize: { xs: '2.5rem', sm: '3.5rem' }, lineHeight: 1, fontVariantNumeric: 'tabular-nums' }}>
                    {matchResult.blueScore}
                  </Typography>
                </Stack>
                <Typography component="span" sx={{ color: 'text.secondary', fontSize: '1.5rem', fontWeight: 800 }}>
                  —
                </Typography>
                <Stack alignItems="center" spacing={0.5} sx={{ minWidth: 0, color: 'error.light' }}>
                  <Typography variant="caption" sx={{ fontWeight: 800, letterSpacing: '0.05em' }}>
                    {factionShortLabel('RED', t)}
                  </Typography>
                  <Typography component="strong" sx={{ fontSize: { xs: '2.5rem', sm: '3.5rem' }, lineHeight: 1, fontVariantNumeric: 'tabular-nums' }}>
                    {matchResult.redScore}
                  </Typography>
                </Stack>
              </Stack>
              <Typography color="text.secondary">
                {matchResult.reason === 'TIME_LIMIT'
                  ? t('Thời gian trận đấu đã hết.', 'The match time limit was reached.')
                  : t('Trận đấu đã kết thúc.', 'The match has concluded.')}
              </Typography>
              {matchRewardGold !== null && (
                <Typography sx={{ mt: 1, color: 'warning.light', fontWeight: 800 }}>
                  {t(`Thưởng trận: +${matchRewardGold} vàng`, `Match reward: +${matchRewardGold} gold`)}
                </Typography>
              )}
            </DialogContent>
            <DialogActions sx={{ px: { xs: 2, sm: 4 }, pb: 3 }}>
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.25} sx={{ width: '100%' }}>
                {botModeActive && (
                  <>
                    <Button variant="contained" onClick={startPracticeMatch} sx={{ minHeight: 48, flex: 1, fontWeight: 850 }}>
                      {t('CHƠI LẠI', 'PLAY AGAIN')}
                    </Button>
                    <Button variant="outlined" onClick={returnToPracticeSetup} sx={{ minHeight: 48, flex: 1, fontWeight: 800 }}>
                      {t('CẤU HÌNH TRẬN MỚI', 'PRACTICE SETUP')}
                    </Button>
                  </>
                )}
                <Button
                  component={RouterLink}
                  to="/games"
                  onClick={botModeActive ? stopBotPractice : undefined}
                  variant={botModeActive ? 'text' : 'contained'}
                  sx={{ minHeight: 48, flex: 1, fontWeight: 800 }}
                >
                  {t('THOÁT VỀ GAME', 'EXIT TO GAMES')}
                </Button>
              </Stack>
            </DialogActions>
          </>
        )}
      </Dialog>
    </Container>
  );
}
