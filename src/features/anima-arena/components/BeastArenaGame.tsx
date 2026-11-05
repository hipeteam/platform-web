import { useState, useEffect, useMemo, useRef } from 'react';
import {
  Box,
  Typography,
  Button,
  Grid,
  Chip,
  Tabs,
  Tab,
} from '@mui/material';
import {
  SmartToy as BotIcon,
  Group as PvpIcon,
  Refresh as ResetIcon,
  PlayArrow as AutoIcon,
  FastForward as SpeedIcon,
  VolumeUp as SoundOnIcon,
  VolumeOff as SoundOffIcon,
} from '@mui/icons-material';
import type { PlayerBeast, BeastSkill, BeastElement } from '../types/beast.types';
import { BEAST_CATALOG, GROUP_CONFIG, ROLE_CONFIG } from '../services/beastCatalog';
import { calculateDamage, createCombatantState, getElementMultiplier } from '../services/combatDamageEngine';
import { Arena3v3Stage, type CombatBeastUnit, type TurnOrderItem } from './Arena3v3Stage';
import { MythicBeastVisual } from './MythicBeastVisual';
import { beastInventoryService, SPIRIT_RUNE_CONFIG, type UserResources } from '../services/beastInventoryService';

// Zero-dependency Web Audio Synthesizer for 3D Combat Sound Effects (SFX)
let sharedAudioCtx: AudioContext | null = null;
function playCombatSfx(type: 'attack' | 'hit' | 'ult' | 'buff' | 'victory', enabled: boolean) {
  if (!enabled || typeof window === 'undefined') return;
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    if (!sharedAudioCtx) sharedAudioCtx = new AudioCtx();
    if (sharedAudioCtx.state === 'suspended') sharedAudioCtx.resume();

    const now = sharedAudioCtx.currentTime;
    const osc = sharedAudioCtx.createOscillator();
    const gain = sharedAudioCtx.createGain();
    osc.connect(gain);
    gain.connect(sharedAudioCtx.destination);

    if (type === 'attack') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(340, now);
      osc.frequency.exponentialRampToValueAtTime(110, now + 0.14);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      osc.start(now);
      osc.stop(now + 0.15);
    } else if (type === 'hit') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(180, now);
      osc.frequency.exponentialRampToValueAtTime(55, now + 0.18);
      gain.gain.setValueAtTime(0.11, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      osc.start(now);
      osc.stop(now + 0.19);
    } else if (type === 'ult') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(120, now);
      osc.frequency.exponentialRampToValueAtTime(480, now + 0.25);
      osc.frequency.exponentialRampToValueAtTime(65, now + 0.48);
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.48);
      osc.start(now);
      osc.stop(now + 0.5);
    } else if (type === 'buff') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(440, now);
      osc.frequency.exponentialRampToValueAtTime(880, now + 0.22);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      osc.start(now);
      osc.stop(now + 0.23);
    } else if (type === 'victory') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(523.25, now);
      osc.frequency.setValueAtTime(659.25, now + 0.12);
      osc.frequency.setValueAtTime(783.99, now + 0.24);
      osc.frequency.setValueAtTime(1046.5, now + 0.36);
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.65);
      osc.start(now);
      osc.stop(now + 0.66);
    }
  } catch {
    // ignore audio policy restrictions
  }
}

export interface BeastArenaGameProps {
  playerBeast: PlayerBeast;
  team: PlayerBeast[];
  onSwitchActiveBeast: (beast: PlayerBeast) => void;
  resources: UserResources;
  onResourcesUpdated: () => void;
  onOpenGacha: () => void;
}

// Smoothly balanced 8-stage PvE Campaign Map (Lv.1 -> Lv.50) spanning the 5 Groups
const CAMPAIGN_STAGES = [
  {
    id: 0,
    shortLabel: '🐾 Ải 1 (Lv.1)',
    title: 'Ải 1: Thung Lũng Khởi Nguyên (🐾 Beast)',
    theme: 'forest' as const,
    rewardGold: 350,
    rewardGems: 50,
    team: [
      { speciesId: 'rabbit_moon', name: 'Tiểu Ngọc Thố', level: 1, stage: 1, rarity: 'Common' as const },
      { speciesId: 'ember_lizard', name: 'Tiểu Hỏa Tích', level: 1, stage: 1, rarity: 'Common' as const },
      { speciesId: 'aqua_turtle', name: 'Tiểu Thủy Quy', level: 1, stage: 1, rarity: 'Common' as const },
    ],
  },
  {
    id: 1,
    shortLabel: '✨ Ải 2 (Lv.3)',
    title: 'Ải 2: Đầm Lầy Sóng Ngầm (🐾 Beast & ✨ Arcane)',
    theme: 'ocean' as const,
    rewardGold: 450,
    rewardGems: 60,
    team: [
      { speciesId: 'slime_hydro', name: 'Lam Thạch Slime', level: 3, stage: 1, rarity: 'Common' as const },
      { speciesId: 'fox_spirit', name: 'Tiểu Linh Hồ', level: 3, stage: 1, rarity: 'Common' as const },
      { speciesId: 'seed_sprout', name: 'Mầm Xanh Thảo Mộc', level: 3, stage: 1, rarity: 'Common' as const },
    ],
  },
  {
    id: 2,
    shortLabel: '🦖 Ải 3 (Lv.6)',
    title: 'Ải 3: Thung Lũng Kỷ Jura (🦖 Ancient)',
    theme: 'volcano' as const,
    rewardGold: 600,
    rewardGems: 75,
    team: [
      { speciesId: 'raptor_ancient', name: 'Tật Phong Raptor', level: 6, stage: 1, rarity: 'Rare' as const },
      { speciesId: 'rabbit_battle', name: 'Chiến Thố Hộ Vệ', level: 5, stage: 2, rarity: 'Rare' as const },
      { speciesId: 'flame_raptor', name: 'Hỏa Khủng Long', level: 5, stage: 2, rarity: 'Rare' as const },
    ],
  },
  {
    id: 3,
    shortLabel: '✨ Ải 4 (Lv.10)',
    title: 'Ải 4: Đền Thờ Ma Thuật (✨ Arcane)',
    theme: 'ocean' as const,
    rewardGold: 800,
    rewardGems: 90,
    team: [
      { speciesId: 'golem_rune', name: 'Phù Văn Nham Ma', level: 10, stage: 2, rarity: 'Epic' as const },
      { speciesId: 'slime_crystal', name: 'Băng Tinh Ma Slime', level: 9, stage: 2, rarity: 'Epic' as const },
      { speciesId: 'tidal_tortoise', name: 'Hải Ba Linh Quy', level: 9, stage: 2, rarity: 'Rare' as const },
    ],
  },
  {
    id: 4,
    shortLabel: '🦖 Ải 5 (Lv.16)',
    title: 'Ải 5: Rừng Cổ Thụ Ngàn Năm (🐾 Beast & 🦖 Ancient)',
    theme: 'forest' as const,
    rewardGold: 1100,
    rewardGems: 110,
    team: [
      { speciesId: 'fox_flame', name: 'Tam Vĩ Hỏa Hồ', level: 16, stage: 2, rarity: 'Rare' as const },
      { speciesId: 'raptor_frost', name: 'Băng Phong Raptor', level: 15, stage: 2, rarity: 'Epic' as const },
      { speciesId: 'bloom_beast', name: 'Cự Thảo Nụ Hoa', level: 15, stage: 2, rarity: 'Rare' as const },
    ],
  },
  {
    id: 5,
    shortLabel: '🐉 Ải 6 (Lv.24)',
    title: 'Ải 6: Đỉnh Lôi Đình Bão Tố (🐉 Mythic)',
    theme: 'void' as const,
    rewardGold: 1500,
    rewardGems: 130,
    team: [
      { speciesId: 'thunder_monarch', name: 'Lôi Đình Cuồng Thú', level: 24, stage: 2, rarity: 'Legendary' as const },
      { speciesId: 'leviathan_cannon', name: 'Huyền Vũ Thần Pháo', level: 23, stage: 3, rarity: 'Legendary' as const },
      { speciesId: 'aberrant_wolf', name: 'Ám Ảnh Ma Lang', level: 23, stage: 2, rarity: 'Epic' as const },
    ],
  },
  {
    id: 6,
    shortLabel: '🐉 Ải 7 (Lv.35)',
    title: 'Ải 7: Vực Thẳm Tiền Sử & Hỏa Thần (🐉 Mythic & 🦖 Ancient)',
    theme: 'volcano' as const,
    rewardGold: 2200,
    rewardGems: 160,
    team: [
      { speciesId: 'rex_primordial', name: 'Viễn Cổ Bạo Long', level: 35, stage: 3, rarity: 'Mythic' as const },
      { speciesId: 'phoenix_solar', name: 'Chu Tước Bất Tử Điểu', level: 34, stage: 3, rarity: 'Mythic' as const },
      { speciesId: 'fox_kitsune', name: 'Cửu Vĩ Thiên Hồ', level: 34, stage: 3, rarity: 'Legendary' as const },
    ],
  },
  {
    id: 7,
    shortLabel: '🌑 Ải 8 (BOSS Lv.50)',
    title: 'Ải 8: Hư Không Tận Cùng (🌑 Aberrant & 🐉 Mythic BOSS)',
    theme: 'void' as const,
    rewardGold: 3500,
    rewardGems: 250,
    team: [
      { speciesId: 'void_emperor', name: 'Hư Không Siêu Thần (UR)', level: 50, stage: 1, rarity: 'Mythic' as const },
      { speciesId: 'sky_dragon', name: 'Khởi Nguyên Long Thần', level: 46, stage: 3, rarity: 'Legendary' as const },
      { speciesId: 'rabbit_celestial', name: 'Nguyệt Cung Tiên Thố', level: 46, stage: 3, rarity: 'Legendary' as const },
    ],
  },
];

// Ranked PvP Challenger Ladder Rivals
const PVP_RIVALS = [
  {
    id: 0,
    shortLabel: '🥉 Tân Binh Khải [1180]',
    title: 'Đấu Trường Elo: Tân Binh Khải [Elo 1180 • Hạng Đồng]',
    elo: 1180,
    theme: 'forest' as const,
    rewardGold: 500,
    rewardGems: 70,
    team: [
      { speciesId: 'fox_spirit', name: 'Linh Hồ [Khải]', level: 3, stage: 1, rarity: 'Rare' as const },
      { speciesId: 'rabbit_moon', name: 'Ngọc Thố [Khải]', level: 3, stage: 1, rarity: 'Rare' as const },
      { speciesId: 'aqua_turtle', name: 'Thủy Quy [Khải]', level: 3, stage: 1, rarity: 'Common' as const },
    ],
  },
  {
    id: 1,
    shortLabel: '🥈 Chiến Tướng Sơn [1320]',
    title: 'Đấu Trường Elo: Chiến Tướng Sơn [Elo 1320 • Hạng Bạc]',
    elo: 1320,
    theme: 'volcano' as const,
    rewardGold: 750,
    rewardGems: 95,
    team: [
      { speciesId: 'raptor_ancient', name: 'Tật Phong Raptor [Sơn]', level: 8, stage: 2, rarity: 'Epic' as const },
      { speciesId: 'flame_raptor', name: 'Hỏa Long [Sơn]', level: 8, stage: 2, rarity: 'Rare' as const },
      { speciesId: 'golem_rune', name: 'Phù Văn Golem [Sơn]', level: 8, stage: 2, rarity: 'Epic' as const },
    ],
  },
  {
    id: 2,
    shortLabel: '🥇 Huyền Nữ Băng Tâm [1480]',
    title: 'Đấu Trường Elo: Huyền Nữ Băng Tâm [Elo 1480 • Hạng Vàng]',
    elo: 1480,
    theme: 'ocean' as const,
    rewardGold: 1100,
    rewardGems: 130,
    team: [
      { speciesId: 'raptor_frost', name: 'Băng Phong Raptor [Băng Tâm]', level: 16, stage: 2, rarity: 'Epic' as const },
      { speciesId: 'slime_crystal', name: 'Băng Tinh Slime [Băng Tâm]', level: 15, stage: 2, rarity: 'Epic' as const },
      { speciesId: 'leviathan_cannon', name: 'Huyền Vũ Thần Pháo [Băng Tâm]', level: 16, stage: 3, rarity: 'Legendary' as const },
    ],
  },
  {
    id: 3,
    shortLabel: '💎 Long Vương Kiệt [1650]',
    title: 'Đấu Trường Elo: Long Vương Kiệt [Elo 1650 • Kim Cương]',
    elo: 1650,
    theme: 'volcano' as const,
    rewardGold: 1800,
    rewardGems: 180,
    team: [
      { speciesId: 'sky_dragon', name: 'Khởi Nguyên Long Thần [Kiệt]', level: 26, stage: 3, rarity: 'Legendary' as const },
      { speciesId: 'phoenix_solar', name: 'Chu Tước Điểu [Kiệt]', level: 25, stage: 3, rarity: 'Mythic' as const },
      { speciesId: 'fox_kitsune', name: 'Cửu Vĩ Thiên Hồ [Kiệt]', level: 25, stage: 3, rarity: 'Legendary' as const },
    ],
  },
  {
    id: 4,
    shortLabel: '👑 Hư Không Ma Đế [1880]',
    title: 'Đấu Trường Elo: Hư Không Ma Đế [Elo 1880 • Cao Thủ Thần Thoại]',
    elo: 1880,
    theme: 'void' as const,
    rewardGold: 3000,
    rewardGems: 260,
    team: [
      { speciesId: 'void_emperor', name: 'Hư Không Siêu Thần [Ma Đế]', level: 40, stage: 3, rarity: 'Mythic' as const },
      { speciesId: 'rex_primordial', name: 'Viễn Cổ Bạo Long [Ma Đế]', level: 38, stage: 3, rarity: 'Mythic' as const },
      { speciesId: 'aberrant_wolf', name: 'Ám Ảnh Ma Lang [Ma Đế]', level: 38, stage: 3, rarity: 'Epic' as const },
    ],
  },
];

const PVP_ELO_STORAGE_KEY = 'anima_beast_pvp_elo_v1';

function getPvpRankBadge(elo: number): { label: string; color: string } {
  if (elo >= 1700) return { label: `👑 Cao Thủ Thần Thoại (${elo} Elo)`, color: '#f43f5e' };
  if (elo >= 1500) return { label: `💎 Kim Cương (${elo} Elo)`, color: '#38bdf8' };
  if (elo >= 1350) return { label: `🥇 Vàng (${elo} Elo)`, color: '#fde047' };
  if (elo >= 1200) return { label: `🥈 Bạc (${elo} Elo)`, color: '#cbd5e1' };
  return { label: `🥉 Đồng (${elo} Elo)`, color: '#d97706' };
}

function computeStatusIcons(u: CombatBeastUnit): string[] {
  const icons: string[] = [];
  if (u.barrierHp > 0) icons.push('🛡️');
  if (u.atkUpTurnsLeft > 0) icons.push('⚔️');
  if (u.defBreakTurnsLeft > 0) icons.push('💔');
  if (u.burnTurnsLeft > 0) icons.push('🔥');
  if (u.freezeTurnsLeft > 0) icons.push('❄️');
  if (u.isStunned) icons.push('⚡');
  return icons;
}

export const BeastArenaGame: React.FC<BeastArenaGameProps> = ({
  team,
  onResourcesUpdated,
}) => {
  const [mode, setMode] = useState<'pve' | 'pvp'>('pve');
  const [stageIdx, setStageIdx] = useState(0);
  const [unlockedStageIdx, setUnlockedStageIdx] = useState<number>(() =>
    beastInventoryService.getUnlockedStageIdx()
  );
  const [matchPhase, setMatchPhase] = useState<'ready' | 'fighting' | 'finished'>('ready');
  const [pvpRivalIdx, setPvpRivalIdx] = useState(0);
  const [pvpElo, setPvpElo] = useState<number>(() => {
    try {
      const saved = localStorage.getItem(PVP_ELO_STORAGE_KEY);
      return saved ? Math.max(800, parseInt(saved, 10) || 1200) : 1200;
    } catch {
      return 1200;
    }
  });
  const [isAuto, setIsAuto] = useState(false);
  const [speedMultiplier, setSpeedMultiplier] = useState<1 | 2>(1);
  const [sfxEnabled, setSfxEnabled] = useState(true);
  const [turnNumber, setTurnNumber] = useState(1);
  const [turnStep, setTurnStep] = useState(0); // Increments every turn transition to drive continuous Auto

  const [playerUnits, setPlayerUnits] = useState<CombatBeastUnit[]>([]);
  const [oppUnits, setOppUnits] = useState<CombatBeastUnit[]>([]);
  const [activeUnit, setActiveUnit] = useState<{ side: 'player' | 'opp'; index: number }>({ side: 'player', index: 0 });
  const [selectedTargetIdx, setSelectedTargetIdx] = useState<number>(0);
  const [hoveredSkillType, setHoveredSkillType] = useState<'single' | 'aoe' | 'buff' | null>(null);

  // Keep references to prevent stale closures in asynchronous Bot/Auto combat turns
  const playerUnitsRef = useRef<CombatBeastUnit[]>([]);
  const oppUnitsRef = useRef<CombatBeastUnit[]>([]);
  useEffect(() => {
    playerUnitsRef.current = playerUnits;
  }, [playerUnits]);
  useEffect(() => {
    oppUnitsRef.current = oppUnits;
  }, [oppUnits]);

  // Animations & Popups
  const [attackingUnit, setAttackingUnit] = useState<{ side: 'player' | 'opp'; index: number } | null>(null);
  const [hurtUnit, setHurtUnit] = useState<{ side: 'player' | 'opp'; index: number } | null>(null);
  const [floatingText, setFloatingText] = useState<{
    targetSide: 'player' | 'opp';
    targetIdx: number;
    text: string;
    subText?: string;
    color?: string;
    isCrit?: boolean;
    id: number;
  } | null>(null);
  const [activeVfx, setActiveVfx] = useState<{
    type: BeastElement;
    fromSide: 'player' | 'opp';
    fromIdx: number;
    toIdx: number;
    isAoe?: boolean;
    isHeal?: boolean;
    skillStyle?: 'melee_dash' | 'beam_stream' | 'meteor_aoe' | 'shield_pillar' | 'control_prison';
    id: number;
  } | null>(null);

  const [combatLogs, setCombatLogs] = useState<string[]>([]);
  const [isTurnLocked, setIsTurnLocked] = useState(false);
  const [battleOutcome, setBattleOutcome] = useState<'ongoing' | 'victory' | 'defeat'>('ongoing');

  // Team Synergy Bonus Calculation (Group + Element)
  const teamSynergy = useMemo(() => {
    const elements = new Set(team.map((b) => BEAST_CATALOG[b.speciesId]?.element));
    const groups = new Set(team.map((b) => BEAST_CATALOG[b.speciesId]?.group));

    if (elements.size >= 3 && groups.size >= 3) {
      return { name: 'Vạn Tượng Tam Tài (+20% Máu & Công)', mult: 1.20 };
    }
    if (groups.size === 1 && team.length >= 2) {
      return { name: 'Đồng Tộc Huyết Mạch (+25% Công)', mult: 1.25 };
    }
    if (elements.size >= 3) {
      return { name: 'Tam Tài Nguyên Tố (+18% Máu & Công)', mult: 1.18 };
    }
    if (team.length >= 2 && elements.size === 1) {
      return { name: 'Đồng Hệ Cộng Hưởng (+22% Công)', mult: 1.22 };
    }
    return { name: 'Hiệp Lực Tiên Phong (+12% Chỉ số)', mult: 1.12 };
  }, [team]);

  // Helper to strictly ensure 3 player beasts in all scenarios
  const resolveActiveTeam = (): PlayerBeast[] => {
    let resolved = team.length > 0 ? [...team] : beastInventoryService.getActiveTeam();
    if (resolved.length < 3) {
      const allBeasts = beastInventoryService.getBeasts();
      for (const b of allBeasts) {
        if (!resolved.some((t) => t.instanceId === b.instanceId)) {
          resolved.push(b);
          if (resolved.length >= 3) break;
        }
      }
    }
    return resolved.slice(0, 3);
  };

  // Procedural Randomized Enemy Generator per Stage (Thú trong ải sinh ngẫu nhiên thay vì cố định)
  const generateRandomStageTeam = (targetStageIdx: number) => {
    const baseStage = CAMPAIGN_STAGES[Math.min(targetStageIdx, CAMPAIGN_STAGES.length - 1)];
    const allSpecies = Object.values(BEAST_CATALOG);
    const prefixes = ['Thủ Lĩnh', 'Cuồng Nộ', 'Tinh Anh', 'Biến Dị', 'Hộ Vệ', 'Hoang Dã'];
    const targetStageTier: 1 | 2 | 3 = targetStageIdx >= 5 ? 3 : targetStageIdx >= 2 ? 2 : 1;

    // Filter pool suitable for the stage tier, fallback to all species
    let pool = allSpecies.filter((s) =>
      targetStageTier === 1 ? s.stage <= 2 : targetStageTier === 2 ? s.stage >= 1 && s.stage <= 3 : s.stage >= 2
    );
    if (pool.length < 3) pool = allSpecies;

    // Shuffle pool to pick 3 distinct random species every match
    const shuffled = [...pool].sort(() => Math.random() - 0.5);
    return [0, 1, 2].map((slotIdx) => {
      // Keep Final Boss in Slot 0 of Stage 8, randomize everything else
      const chosen =
        targetStageIdx === 7 && slotIdx === 0
          ? BEAST_CATALOG.void_emperor || shuffled[0]
          : shuffled[slotIdx % shuffled.length];
      const baseLv = baseStage.team[slotIdx]?.level || Math.max(1, targetStageIdx * 5);
      const lvVariance = targetStageIdx === 0 ? 0 : Math.floor(Math.random() * 3) - 1;
      const finalLv = Math.max(1, baseLv + lvVariance);
      const prefix = slotIdx === 0 ? 'Thủ Lĩnh' : prefixes[Math.floor(Math.random() * prefixes.length)];
      return {
        speciesId: chosen.id,
        name: `${prefix} ${chosen.name}`,
        level: finalLv,
        stage: chosen.stage,
        rarity: chosen.rarity,
      };
    });
  };

  // Initialize Match (Supports both PvE Campaign Stages with Randomized Enemies & Ranked PvP Rivals)
  const initMatch = (targetStageIdx = stageIdx, targetRivalIdx = pvpRivalIdx, autoStart = false) => {
    // Always stop Auto when resetting or preparing a new match
    setIsAuto(false);
    const stageDef =
      mode === 'pvp'
        ? PVP_RIVALS[Math.min(targetRivalIdx, PVP_RIVALS.length - 1)]
        : CAMPAIGN_STAGES[Math.min(targetStageIdx, CAMPAIGN_STAGES.length - 1)];
    const oppTeamTemplate = mode === 'pvp' ? stageDef.team : generateRandomStageTeam(targetStageIdx);

    // Build 3 Player Units (Always exactly 3 units fielded)
    const activeTeam = resolveActiveTeam();
    const newPUnits: CombatBeastUnit[] = activeTeam.map((b, idx) => {
      const s = BEAST_CATALOG[b.speciesId] || BEAST_CATALOG.ember_lizard;
      const baseState = createCombatantState(b);
      const boostedHp = Math.round(baseState.maxHp * teamSynergy.mult);
      const startBarrier = idx === 0 || s.role === 'tank' ? Math.round(boostedHp * 0.15) : 0; // Frontline or Tank gets 15% vanguard shield
      const spd = s.baseStats.spd + b.level * 2 + (b.equippedRune === 'swift' ? 22 : 0);
      const unit: CombatBeastUnit = {
        instanceId: b.instanceId,
        speciesId: b.speciesId,
        name: b.nickname,
        group: s.group,
        element: s.element,
        role: s.role,
        stage: s.stage,
        rarity: s.rarity,
        level: b.level,
        stars: b.stars,
        spd,
        atb: 0,
        currentHp: boostedHp,
        maxHp: boostedHp,
        barrierHp: startBarrier,
        energy: s.role === 'controller' ? 2 : 1, // Controller Role starts with 2 Energy
        isShiny: b.isShiny,
        isFainted: false,
        burnTurnsLeft: 0,
        freezeTurnsLeft: 0,
        isStunned: false,
        atkUpTurnsLeft: 0,
        defBreakTurnsLeft: 0,
        statusIcons: startBarrier > 0 ? ['🛡️'] : [],
        equippedRune: b.equippedRune,
      };
      return unit;
    });

    // Build 3 Opponent Units (Randomized in PvE)
    const newOUnits: CombatBeastUnit[] = oppTeamTemplate.map((t, idx) => {
      const s = BEAST_CATALOG[t.speciesId] || BEAST_CATALOG.ember_lizard;
      const effectiveLv = t.level;
      const enemyScale = mode === 'pvp' ? 0.92 : targetStageIdx <= 1 ? 0.72 : 0.88;
      const hp = Math.round(s.baseStats.hp * (1 + (effectiveLv - 1) * 0.04) * enemyScale);
      const spd = s.baseStats.spd + effectiveLv;
      return {
        instanceId: `opp_${mode}_${targetStageIdx}_${idx}_${Date.now()}`,
        speciesId: t.speciesId,
        name: t.name,
        group: s.group,
        element: s.element,
        role: s.role,
        stage: t.stage as 1 | 2 | 3,
        rarity: t.rarity,
        level: effectiveLv,
        stars: Math.min(5, Math.floor(effectiveLv / 10) + 1),
        spd,
        atb: 0,
        currentHp: hp,
        maxHp: hp,
        barrierHp: 0,
        energy: 1,
        isShiny: (idx === 0 && (mode === 'pvp' ? targetRivalIdx >= 2 : targetStageIdx >= 5)) || Math.random() < 0.15,
        isFainted: false,
        burnTurnsLeft: 0,
        freezeTurnsLeft: 0,
        isStunned: false,
        atkUpTurnsLeft: 0,
        defBreakTurnsLeft: 0,
        statusIcons: [],
      };
    });

    // Seed initial ATB gauges by SPD (fastest player unit starts at 100% ATB)
    const maxSpd = Math.max(
      1,
      ...newPUnits.map((u) => u.spd),
      ...newOUnits.map((u) => u.spd)
    );
    let fastestPIdx = 0;
    newPUnits.forEach((u, idx) => {
      u.atb = Math.round((u.spd / maxSpd) * 88);
      if (u.spd > newPUnits[fastestPIdx].spd) fastestPIdx = idx;
    });
    newPUnits[fastestPIdx].atb = 100;
    newOUnits.forEach((u) => {
      u.atb = Math.round((u.spd / maxSpd) * 82);
    });

    setPlayerUnits(newPUnits);
    setOppUnits(newOUnits);
    setSelectedTargetIdx(0);
    setTurnNumber(1);
    setTurnStep(0);
    setActiveUnit({ side: 'player', index: fastestPIdx });
    setBattleOutcome('ongoing');
    setMatchPhase(autoStart ? 'fighting' : 'ready');
    setIsTurnLocked(false);
    setCombatLogs([
      `🏟️ SẴN SÀNG 3V3: ${stageDef.title} — Đội địch xuất hiện: ${newOUnits.map((u) => u.name).join(', ')}!`,
      `⚡ Bấm [⚔️ BẮT ĐẦU CHIẾN ĐẤU] hoặc bật [TỰ ĐỘNG] để khai chiến!`,
    ]);
  };

  useEffect(() => {
    initMatch(stageIdx, pvpRivalIdx);
  }, [stageIdx, pvpRivalIdx, mode, team.map((t) => `${t.instanceId}_${t.level}_${t.stars}`).join(',')]);

  // Build ATB/SPD-sorted Turn Order Queue for the Top Bar
  const turnOrderQueue = useMemo<TurnOrderItem[]>(() => {
    const items: TurnOrderItem[] = [];
    playerUnits.forEach((u, idx) => {
      if (!u.isFainted && u.currentHp > 0) {
        items.push({
          side: 'player',
          index: idx,
          name: u.name,
          speciesId: u.speciesId,
          element: u.element,
          spd: u.spd,
          atb: u.atb,
          isCurrent: activeUnit.side === 'player' && activeUnit.index === idx,
        });
      }
    });
    oppUnits.forEach((u, idx) => {
      if (!u.isFainted && u.currentHp > 0) {
        items.push({
          side: 'opp',
          index: idx,
          name: u.name,
          speciesId: u.speciesId,
          element: u.element,
          spd: u.spd,
          atb: u.atb,
          isCurrent: activeUnit.side === 'opp' && activeUnit.index === idx,
        });
      }
    });
    return items.sort((a, b) => {
      if (a.isCurrent) return -1;
      if (b.isCurrent) return 1;
      return (b.atb ?? 0) - (a.atb ?? 0) || b.spd - a.spd;
    });
  }, [playerUnits, oppUnits, activeUnit]);

  // Reactive Bot Turn & Continuous Uninterrupted Auto-Battle Driver (Only runs during 'fighting' phase!)
  useEffect(() => {
    if (matchPhase !== 'fighting' || battleOutcome !== 'ongoing' || isTurnLocked) return;

    if (activeUnit.side === 'opp') {
      const delay = speedMultiplier === 2 ? 220 : 450;
      const timer = setTimeout(() => {
        runBotTurn(activeUnit.index);
      }, delay);
      return () => clearTimeout(timer);
    }

    if (activeUnit.side === 'player' && isAuto) {
      const currentP = playerUnitsRef.current;
      const pUnit = currentP[activeUnit.index];
      if (!pUnit || pUnit.isFainted || pUnit.currentHp <= 0) return;

      const s = BEAST_CATALOG[pUnit.speciesId] || BEAST_CATALOG.ember_lizard;
      const affordable = s.skills.filter((sk) => sk.energyCost <= pUnit.energy);
      const chosenSkill = affordable[affordable.length - 1] || s.skills[0];

      const delay = speedMultiplier === 2 ? 220 : 450;
      const timer = setTimeout(() => {
        handleExecuteSkill(chosenSkill);
      }, delay);
      return () => clearTimeout(timer);
    }
  }, [matchPhase, turnStep, activeUnit.side, activeUnit.index, battleOutcome, isTurnLocked, isAuto, speedMultiplier]);

  // True Speed Action Gauge (ATB 0% -> 100%) Turn Advancement Engine
  const advanceTurn = (
    nextP: CombatBeastUnit[],
    nextO: CombatBeastUnit[],
    justActedSide: 'player' | 'opp',
    justActedIdx: number
  ) => {
    const allODead = nextO.every((u) => u.isFainted || u.currentHp <= 0);
    if (allODead) {
      playCombatSfx('victory', sfxEnabled);
      // Automatically STOP Auto when 1 match ends!
      setIsAuto(false);
      setMatchPhase('finished');
      setBattleOutcome('victory');
      setIsTurnLocked(false);

      // Unlock the next sequential Campaign Stage if player beat their highest unlocked stage
      if (mode === 'pve' && stageIdx >= unlockedStageIdx && stageIdx < CAMPAIGN_STAGES.length - 1) {
        const nextUnlocked = beastInventoryService.unlockStageIdx(stageIdx + 1);
        setUnlockedStageIdx(nextUnlocked);
      }

      const stageDef =
        mode === 'pvp'
          ? PVP_RIVALS[Math.min(pvpRivalIdx, PVP_RIVALS.length - 1)]
          : CAMPAIGN_STAGES[Math.min(stageIdx, CAMPAIGN_STAGES.length - 1)];

      const res = beastInventoryService.getResources();
      res.gold += stageDef.rewardGold;
      res.gems += stageDef.rewardGems;
      res.foodBait += 3;
      res.shards += mode === 'pvp' ? 12 : 8;
      beastInventoryService.saveResources(res);

      // Update Ranked PvP Elo on Victory
      let eloMsg = '';
      if (mode === 'pvp') {
        const eloGain = 28;
        const nextElo = pvpElo + eloGain;
        setPvpElo(nextElo);
        try {
          localStorage.setItem(PVP_ELO_STORAGE_KEY, String(nextElo));
        } catch {
          // ignore storage quota errors
        }
        eloMsg = ` • Thăng Hạng PvP: +${eloGain} Elo (Tổng: ${nextElo} Elo)!`;
      }

      // Level up all participating team members by +1 Level from combat EXP
      const allBeasts = beastInventoryService.getBeasts();
      const teamIds = new Set(nextP.map((u) => u.instanceId));
      allBeasts.forEach((b) => {
        if (teamIds.has(b.instanceId)) {
          b.level += 1;
          b.bond = Math.min(100, b.bond + 3);
        }
      });
      beastInventoryService.saveBeasts(allBeasts);
      onResourcesUpdated();

      setCombatLogs((prev) => [
        `🏆 CHIẾN THẮNG! Auto đã tự động dừng. Cả đội nhận EXP (+1 Cấp), +${stageDef.rewardGold} 🪙 Vàng, +${stageDef.rewardGems} 💎 Kim Cương${eloMsg}`,
        ...prev,
      ]);
      return;
    }

    const allPDead = nextP.every((u) => u.isFainted || u.currentHp <= 0);
    if (allPDead) {
      // Automatically STOP Auto when 1 match ends!
      setIsAuto(false);
      setMatchPhase('finished');
      setBattleOutcome('defeat');
      setIsTurnLocked(false);

      if (mode === 'pvp') {
        const nextElo = Math.max(800, pvpElo - 10);
        setPvpElo(nextElo);
        try {
          localStorage.setItem(PVP_ELO_STORAGE_KEY, String(nextElo));
        } catch {
          // ignore
        }
      }

      setCombatLogs((prev) => [
        `💀 Đội hình đã kiệt sức! Hãy chọn Ải thấp hơn để cày cấp hoặc Đột Phá Sao trong Chuồng Sinh Thái.`,
        ...prev,
      ]);
      return;
    }

    setTurnNumber((t) => t + 1);

    // 1. Reset ATB of the unit that just acted (Assassins retain +18% ATB passive!)
    const actedArr = justActedSide === 'player' ? nextP : nextO;
    if (actedArr[justActedIdx]) {
      actedArr[justActedIdx] = {
        ...actedArr[justActedIdx],
        atb: actedArr[justActedIdx].role === 'assassin' ? 18 : 0,
      };
    }

    // 2. Calculate minimum time ticks until the next living unit reaches 100% ATB
    let minTicks = Infinity;
    const allLiving: { side: 'player' | 'opp'; idx: number; unit: CombatBeastUnit }[] = [];

    nextP.forEach((u, idx) => {
      if (!u.isFainted && u.currentHp > 0) {
        const curAtb = u.atb ?? 0;
        const ticks = Math.max(0, (100 - curAtb) / Math.max(10, u.spd));
        if (ticks < minTicks) minTicks = ticks;
        allLiving.push({ side: 'player', idx, unit: u });
      }
    });
    nextO.forEach((u, idx) => {
      if (!u.isFainted && u.currentHp > 0) {
        const curAtb = u.atb ?? 0;
        const ticks = Math.max(0, (100 - curAtb) / Math.max(10, u.spd));
        if (ticks < minTicks) minTicks = ticks;
        allLiving.push({ side: 'opp', idx, unit: u });
      }
    });

    if (!isFinite(minTicks)) minTicks = 0;

    // 3. Advance all living units' ATB gauges proportionally by their SPD
    let bestCandidate: { side: 'player' | 'opp'; index: number; atb: number; spd: number } | null = null;

    allLiving.forEach(({ side, idx, unit }) => {
      const updatedAtb = Math.min(100, (unit.atb ?? 0) + minTicks * Math.max(10, unit.spd));
      unit.atb = Math.round(updatedAtb);
      if (
        !bestCandidate ||
        updatedAtb > bestCandidate.atb + 0.01 ||
        (Math.abs(updatedAtb - bestCandidate.atb) <= 0.01 && unit.spd > bestCandidate.spd)
      ) {
        bestCandidate = { side, index: idx, atb: updatedAtb, spd: unit.spd };
      }
    });

    setPlayerUnits([...nextP]);
    setOppUnits([...nextO]);

    if (bestCandidate) {
      setActiveUnit({ side: (bestCandidate as { side: 'player' | 'opp'; index: number }).side, index: (bestCandidate as { side: 'player' | 'opp'; index: number }).index });
    }
    setIsTurnLocked(false);
    setTurnStep((s) => s + 1);
  };

  // Player Executes a Skill
  const handleExecuteSkill = (skill: BeastSkill) => {
    if (isTurnLocked || battleOutcome !== 'ongoing' || activeUnit.side !== 'player') return;

    const pIdx = activeUnit.index;
    const currentP = [...playerUnitsRef.current];
    const currentO = [...oppUnitsRef.current];
    const actor = { ...currentP[pIdx] };

    if (!actor || actor.isFainted || actor.currentHp <= 0) return;
    if (actor.energy < skill.energyCost) return;

    setIsTurnLocked(true);

    // 1. Check Freeze / Stun on Actor
    if (actor.freezeTurnsLeft > 0 || actor.isStunned) {
      actor.freezeTurnsLeft = Math.max(0, actor.freezeTurnsLeft - 1);
      actor.isStunned = false;
      actor.statusIcons = computeStatusIcons(actor);
      currentP[pIdx] = actor;
      setPlayerUnits(currentP);
      setFloatingText({
        targetSide: 'player',
        targetIdx: pIdx,
        text: '❄️ BỊ ĐÓNG BĂNG / CHOÁNG!',
        color: '#38bdf8',
        id: Date.now(),
      });
      setCombatLogs((prev) => [`❄️ ${actor.name} bị khống chế mất lượt!`, ...prev]);
      setTimeout(() => advanceTurn(currentP, currentO, 'player', pIdx), 450);
      return;
    }

    // 2. Ensure valid living enemy target
    let tIdx = selectedTargetIdx;
    if (!currentO[tIdx] || currentO[tIdx].isFainted || currentO[tIdx].currentHp <= 0) {
      tIdx = currentO.findIndex((u) => !u.isFainted && u.currentHp > 0);
      if (tIdx === -1) return;
      setSelectedTargetIdx(tIdx);
    }

    // Update energy
    actor.energy = skill.energyCost === 0 ? Math.min(3, actor.energy + 1) : actor.energy - skill.energyCost;
    currentP[pIdx] = actor;

    // Support Role Passive: Heal lowest-HP living ally for 8% Max HP at start of action
    if (actor.role === 'support') {
      let lowestAllyIdx = -1;
      let lowestRatio = 2;
      currentP.forEach((ally, idx) => {
        if (!ally.isFainted && ally.currentHp > 0 && ally.currentHp < ally.maxHp) {
          const ratio = ally.currentHp / ally.maxHp;
          if (ratio < lowestRatio) {
            lowestRatio = ratio;
            lowestAllyIdx = idx;
          }
        }
      });
      if (lowestAllyIdx !== -1) {
        const healAmt = Math.round(currentP[lowestAllyIdx].maxHp * 0.08);
        currentP[lowestAllyIdx] = {
          ...currentP[lowestAllyIdx],
          currentHp: Math.min(currentP[lowestAllyIdx].maxHp, currentP[lowestAllyIdx].currentHp + healAmt),
        };
        setCombatLogs((prev) => [
          `💖 Nội tại Hỗ Trợ: [${actor.name}] hồi phục +${healAmt} HP cho [${currentP[lowestAllyIdx].name}]!`,
          ...prev,
        ]);
      }
    }

    const isStatusBuff = skill.power === 0;
    const isAoe = skill.energyCost >= 3;
    const skillStyle: 'melee_dash' | 'beam_stream' | 'meteor_aoe' | 'shield_pillar' | 'control_prison' =
      isStatusBuff
        ? 'shield_pillar'
        : isAoe
        ? 'meteor_aoe'
        : skill.effectType === 'freeze' || skill.effectType === 'stun'
        ? 'control_prison'
        : skill.category === 'physical' || skill.energyCost === 0
        ? 'melee_dash'
        : 'beam_stream';

    if (matchPhase === 'ready') {
      setMatchPhase('fighting');
    }
    playCombatSfx(isStatusBuff ? 'buff' : isAoe ? 'ult' : 'attack', sfxEnabled);

    setAttackingUnit({ side: 'player', index: pIdx });
    setActiveVfx({
      type: skill.element,
      fromSide: 'player',
      fromIdx: pIdx,
      toIdx: isStatusBuff ? pIdx : tIdx,
      isAoe,
      isHeal: isStatusBuff || skill.effectType === 'lifesteal',
      skillStyle,
      id: Date.now(),
    });

    const animDelay = speedMultiplier === 2 ? 190 : 360;

    setTimeout(() => {
      setAttackingUnit(null);

      // CASE A: Team Barrier or Team ATK Buff Skill (power === 0)
      if (isStatusBuff) {
        currentP.forEach((ally) => {
          if (!ally.isFainted) {
            if (skill.effectType === 'barrier') {
              const shieldGain = Math.round(ally.maxHp * 0.28);
              ally.barrierHp += shieldGain;
            }
            if (skill.effectType === 'atk_up') {
              ally.atkUpTurnsLeft = 3;
            }
            ally.statusIcons = computeStatusIcons(ally);
          }
        });

        setPlayerUnits([...currentP]);
        setFloatingText({
          targetSide: 'player',
          targetIdx: pIdx,
          text: skill.effectType === 'barrier' ? '+28% KHIÊN TOÀN ĐỘI 🛡️' : '+35% TẤN CÔNG TOÀN ĐỘI ⚔️',
          color: '#38bdf8',
          isCrit: true,
          id: Date.now(),
        });
        setCombatLogs((prev) => [`🛡️ ${actor.name} thi triển [${skill.name}] cường hóa toàn bộ đội hình 3v3!`, ...prev]);

        setTimeout(() => advanceTurn(currentP, currentO, 'player', pIdx), animDelay);
        return;
      }

      // CASE B: Offensive Attack (Single or AoE)
      playCombatSfx('hit', sfxEnabled);
      const attackerState = createCombatantState({
        instanceId: actor.instanceId,
        speciesId: actor.speciesId,
        nickname: actor.name,
        level: actor.level,
        xp: 0,
        stars: actor.stars,
        isShiny: actor.isShiny,
        bond: 60,
        currentHp: actor.currentHp,
        energy: actor.energy,
        equippedSkillIds: [],
        equippedRune: actor.equippedRune,
      });
      attackerState.atkMultiplier = (actor.atkUpTurnsLeft > 0 ? 1.35 : 1.0) * teamSynergy.mult;

      const targetsToHit = isAoe
        ? currentO.map((_, i) => i).filter((i) => !currentO[i].isFainted && currentO[i].currentHp > 0)
        : [tIdx];

      let totalLifeSteal = 0;
      let primaryPopupText = '';
      let primarySubText = '';
      let primaryCrit = false;

      targetsToHit.forEach((enemyIdx) => {
        const enemy = { ...currentO[enemyIdx] };
        const defenderState = createCombatantState({
          instanceId: enemy.instanceId,
          speciesId: enemy.speciesId,
          nickname: enemy.name,
          level: enemy.level,
          xp: 0,
          stars: enemy.stars,
          isShiny: enemy.isShiny,
          bond: 40,
          currentHp: enemy.currentHp,
          energy: enemy.energy,
          equippedSkillIds: [],
        });
        defenderState.defMultiplier = enemy.defBreakTurnsLeft > 0 ? 0.65 : 1.0;

        const dmgRes = calculateDamage(attackerState, defenderState, skill);
        let dmg = dmgRes.finalDamage;

        // Absorb with enemy barrier first
        if (enemy.barrierHp > 0) {
          if (enemy.barrierHp >= dmg) {
            enemy.barrierHp -= dmg;
            dmg = 0;
          } else {
            dmg -= enemy.barrierHp;
            enemy.barrierHp = 0;
          }
        }

        enemy.currentHp = Math.max(0, enemy.currentHp - dmg);
        if (enemy.currentHp <= 0) enemy.isFainted = true;

        // Apply debuffs / status effects
        if (dmgRes.statusApplied && !enemy.isFainted) {
          if (dmgRes.statusApplied.type === 'burn') enemy.burnTurnsLeft = 2;
          if (dmgRes.statusApplied.type === 'freeze') enemy.freezeTurnsLeft = 1;
          if (dmgRes.statusApplied.type === 'stun') enemy.isStunned = true;
          if (dmgRes.statusApplied.type === 'def_break') enemy.defBreakTurnsLeft = 2;
        }
        enemy.statusIcons = computeStatusIcons(enemy);
        currentO[enemyIdx] = enemy;

        if (dmgRes.lifestealHealed) {
          totalLifeSteal += dmgRes.lifestealHealed;
        }

        if (enemyIdx === tIdx || !primaryPopupText) {
          primaryPopupText = isAoe ? `💥 AOE -${dmgRes.finalDamage}` : `-${dmgRes.finalDamage}`;
          primaryCrit = dmgRes.isCrit;
          if (dmgRes.elementRating === 'super_effective') primarySubText = '🔥 KHẮC HỆ x1.4';
          else if (dmgRes.statusApplied) primarySubText = `⚡ +${dmgRes.statusApplied.type.toUpperCase()}`;
        }

        setCombatLogs((prev) => [dmgRes.log, ...prev]);
      });

      // Apply Lifesteal healing to actor
      if (totalLifeSteal > 0) {
        actor.currentHp = Math.min(actor.maxHp, actor.currentHp + totalLifeSteal);
        currentP[pIdx] = actor;
      }

      setPlayerUnits([...currentP]);
      setOppUnits([...currentO]);
      setHurtUnit({ side: 'opp', index: tIdx });
      setFloatingText({
        targetSide: 'opp',
        targetIdx: tIdx,
        text: primaryPopupText,
        subText: primarySubText,
        isCrit: primaryCrit,
        id: Date.now(),
      });

      setTimeout(() => {
        setHurtUnit(null);
        advanceTurn(currentP, currentO, 'player', pIdx);
      }, animDelay);
    }, animDelay);
  };

  // Bot Executes Turn
  const runBotTurn = (botIdx: number) => {
    const currentP = [...playerUnitsRef.current];
    const currentO = [...oppUnitsRef.current];
    const bot = { ...currentO[botIdx] };

    if (!bot || bot.isFainted || bot.currentHp <= 0) {
      advanceTurn(currentP, currentO, 'opp', botIdx);
      return;
    }

    setIsTurnLocked(true);

    // 1. Burn DoT on Bot
    if (bot.burnTurnsLeft > 0) {
      const burnDmg = Math.round(bot.maxHp * 0.08);
      bot.currentHp = Math.max(0, bot.currentHp - burnDmg);
      bot.burnTurnsLeft -= 1;
      if (bot.currentHp <= 0) {
        bot.isFainted = true;
        currentO[botIdx] = bot;
        setOppUnits(currentO);
        setCombatLogs((prev) => [`🔥 ${bot.name} gục ngã vì Thiêu Đốt!`, ...prev]);
        advanceTurn(currentP, currentO, 'opp', botIdx);
        return;
      }
    }

    // 2. Check Freeze / Stun on Bot
    if (bot.freezeTurnsLeft > 0 || bot.isStunned) {
      bot.freezeTurnsLeft = Math.max(0, bot.freezeTurnsLeft - 1);
      bot.isStunned = false;
      bot.statusIcons = computeStatusIcons(bot);
      currentO[botIdx] = bot;
      setOppUnits(currentO);
      setFloatingText({
        targetSide: 'opp',
        targetIdx: botIdx,
        text: '❄️ MẤT LƯỢT!',
        color: '#38bdf8',
        id: Date.now(),
      });
      setCombatLogs((prev) => [`❄️ ${bot.name} bị Đóng Băng/Choáng, mất quyền hành động!`, ...prev]);
      setTimeout(() => advanceTurn(currentP, currentO, 'opp', botIdx), 420);
      return;
    }

    // Target Frontline Player Tank first (index 0) if alive
    let targetPIdx = currentP.findIndex((u) => !u.isFainted && u.currentHp > 0);
    if (targetPIdx === -1) return;

    const s = BEAST_CATALOG[bot.speciesId] || BEAST_CATALOG.ember_lizard;
    const offensiveSkills = s.skills.filter((sk) => sk.power > 0 && sk.energyCost <= bot.energy);
    const chosenSkill = offensiveSkills[offensiveSkills.length - 1] || s.skills[0];

    bot.energy = chosenSkill.energyCost === 0 ? Math.min(3, bot.energy + 1) : bot.energy - chosenSkill.energyCost;
    bot.statusIcons = computeStatusIcons(bot);
    currentO[botIdx] = bot;

    const botSkillStyle: 'melee_dash' | 'beam_stream' | 'meteor_aoe' | 'shield_pillar' | 'control_prison' =
      chosenSkill.energyCost >= 3
        ? 'meteor_aoe'
        : chosenSkill.effectType === 'freeze' || chosenSkill.effectType === 'stun'
        ? 'control_prison'
        : chosenSkill.category === 'physical' || chosenSkill.energyCost === 0
        ? 'melee_dash'
        : 'beam_stream';

    playCombatSfx('attack', sfxEnabled);
    setAttackingUnit({ side: 'opp', index: botIdx });
    setActiveVfx({
      type: chosenSkill.element,
      fromSide: 'opp',
      fromIdx: botIdx,
      toIdx: targetPIdx,
      skillStyle: botSkillStyle,
      id: Date.now(),
    });

    const animDelay = speedMultiplier === 2 ? 190 : 360;

    setTimeout(() => {
      setAttackingUnit(null);

      const targetPlayer = { ...currentP[targetPIdx] };
      const botState = createCombatantState({
        instanceId: bot.instanceId,
        speciesId: bot.speciesId,
        nickname: bot.name,
        level: bot.level,
        xp: 0,
        stars: bot.stars,
        isShiny: bot.isShiny,
        bond: 40,
        currentHp: bot.currentHp,
        energy: bot.energy,
        equippedSkillIds: [],
      });

      const pState = createCombatantState({
        instanceId: targetPlayer.instanceId,
        speciesId: targetPlayer.speciesId,
        nickname: targetPlayer.name,
        level: targetPlayer.level,
        xp: 0,
        stars: targetPlayer.stars,
        isShiny: targetPlayer.isShiny,
        bond: 60,
        currentHp: targetPlayer.currentHp,
        energy: targetPlayer.energy,
        equippedSkillIds: [],
      });

      const dmgRes = calculateDamage(botState, pState, chosenSkill);
      let dmg = dmgRes.finalDamage;

      // Absorb with Player Barrier first
      if (targetPlayer.barrierHp > 0) {
        if (targetPlayer.barrierHp >= dmg) {
          targetPlayer.barrierHp -= dmg;
          dmg = 0;
        } else {
          dmg -= targetPlayer.barrierHp;
          targetPlayer.barrierHp = 0;
        }
      }

      targetPlayer.currentHp = Math.max(0, targetPlayer.currentHp - dmg);
      if (targetPlayer.currentHp <= 0) targetPlayer.isFainted = true;
      targetPlayer.statusIcons = computeStatusIcons(targetPlayer);
      currentP[targetPIdx] = targetPlayer;

      setPlayerUnits([...currentP]);
      setOppUnits([...currentO]);
      setHurtUnit({ side: 'player', index: targetPIdx });
      setFloatingText({
        targetSide: 'player',
        targetIdx: targetPIdx,
        text: dmg === 0 ? '🛡️ KHIÊN CHẮN!' : `-${dmg}`,
        isCrit: dmgRes.isCrit,
        id: Date.now(),
      });
      setCombatLogs((prev) => [dmgRes.log, ...prev]);

      setTimeout(() => {
        setHurtUnit(null);
        advanceTurn(currentP, currentO, 'opp', botIdx);
      }, animDelay);
    }, animDelay);
  };

  const currentStageDef =
    mode === 'pvp'
      ? PVP_RIVALS[Math.min(pvpRivalIdx, PVP_RIVALS.length - 1)]
      : CAMPAIGN_STAGES[Math.min(stageIdx, CAMPAIGN_STAGES.length - 1)];
  const pvpRankInfo = getPvpRankBadge(pvpElo);
  const activePUnit =
    playerUnits[activeUnit.side === 'player' ? activeUnit.index : 0] ||
    playerUnits.find((u) => !u.isFainted) ||
    playerUnits[0];
  const activePSpecies = BEAST_CATALOG[activePUnit?.speciesId || 'ember_lizard'] || BEAST_CATALOG.ember_lizard;

  return (
    <Box sx={{ width: '100%' }}>
      {/* TOP CONTROLS BAR: Mode Tabs + Auto & Speed Controls */}
      <Box
        sx={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          mb: 1.5,
          flexWrap: 'wrap',
          gap: 1,
        }}
      >
        <Tabs
          value={mode}
          onChange={(_, val) => setMode(val)}
          sx={{
            minHeight: 38,
            '& .MuiTab-root': {
              color: '#94a3b8',
              fontWeight: 800,
              minHeight: 38,
              py: 0.5,
              textTransform: 'none',
              fontSize: '0.85rem',
            },
            '& .Mui-selected': { color: '#38bdf8' },
            '& .MuiTabs-indicator': { bgcolor: '#38bdf8', height: 3, borderRadius: 1.5 },
          }}
        >
          <Tab icon={<BotIcon sx={{ fontSize: 18 }} />} iconPosition="start" label="Chiến Dịch 3v3 (PvE)" value="pve" />
          <Tab icon={<PvpIcon sx={{ fontSize: 18 }} />} iconPosition="start" label="Đấu Trường 3v3 (PvP Elo)" value="pvp" />
        </Tabs>

        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
          {mode === 'pvp' && (
            <Chip
              label={pvpRankInfo.label}
              size="small"
              sx={{
                bgcolor: 'rgba(15, 23, 42, 0.9)',
                color: pvpRankInfo.color,
                border: `1.5px solid ${pvpRankInfo.color}`,
                fontWeight: 900,
                fontSize: '0.74rem',
              }}
            />
          )}

          <Button
            variant={isAuto ? 'contained' : 'outlined'}
            size="small"
            startIcon={<AutoIcon />}
            onClick={() => {
              const nextAuto = !isAuto;
              setIsAuto(nextAuto);
              if (nextAuto && matchPhase === 'ready') {
                setMatchPhase('fighting');
              }
            }}
            sx={{
              bgcolor: isAuto ? 'rgba(34, 197, 94, 0.2)' : 'rgba(15, 23, 42, 0.75)',
              color: isAuto ? '#4ade80' : '#94a3b8',
              borderColor: isAuto ? '#22c55e' : 'rgba(255, 255, 255, 0.15)',
              boxShadow: isAuto ? '0 0 14px rgba(34, 197, 94, 0.35)' : 'none',
              fontWeight: 900,
              fontSize: '0.78rem',
              textTransform: 'none',
              borderRadius: 2,
              px: 1.5,
              '&:hover': {
                bgcolor: isAuto ? 'rgba(34, 197, 94, 0.3)' : 'rgba(255, 255, 255, 0.05)',
                borderColor: isAuto ? '#4ade80' : 'rgba(255, 255, 255, 0.3)',
              },
            }}
          >
            {isAuto ? '⚡ TỰ ĐỘNG: ĐANG BẬT' : '▷ TỰ ĐỘNG (AUTO)'}
          </Button>

          <Button
            variant="outlined"
            size="small"
            startIcon={<SpeedIcon />}
            onClick={() => setSpeedMultiplier(speedMultiplier === 1 ? 2 : 1)}
            sx={{
              borderColor: '#facc15',
              color: '#facc15',
              fontWeight: 900,
              fontSize: '0.78rem',
              textTransform: 'none',
              borderRadius: 2,
              bgcolor: 'rgba(250, 204, 21, 0.08)',
              '&:hover': { bgcolor: 'rgba(250, 204, 21, 0.16)', borderColor: '#fde047' },
            }}
          >
            TỐC ĐỘ x{speedMultiplier}
          </Button>

          <Button
            variant="outlined"
            size="small"
            startIcon={sfxEnabled ? <SoundOnIcon /> : <SoundOffIcon />}
            onClick={() => setSfxEnabled(!sfxEnabled)}
            sx={{
              borderColor: sfxEnabled ? '#38bdf8' : 'rgba(255, 255, 255, 0.16)',
              color: sfxEnabled ? '#38bdf8' : '#94a3b8',
              fontWeight: 900,
              fontSize: '0.76rem',
              textTransform: 'none',
              borderRadius: 2,
              bgcolor: sfxEnabled ? 'rgba(56, 189, 248, 0.08)' : 'transparent',
            }}
          >
            {sfxEnabled ? 'Âm thanh: Bật' : 'Âm thanh: Tắt'}
          </Button>

          <Button
            variant="outlined"
            size="small"
            startIcon={<ResetIcon />}
            onClick={() => initMatch(stageIdx, pvpRivalIdx)}
            sx={{
              borderColor: 'rgba(255, 255, 255, 0.16)',
              color: '#cbd5e1',
              fontSize: '0.78rem',
              textTransform: 'none',
              borderRadius: 2,
              '&:hover': { borderColor: 'rgba(255, 255, 255, 0.35)', bgcolor: 'rgba(255, 255, 255, 0.04)' },
            }}
          >
            Đánh Lại
          </Button>
        </Box>
      </Box>

      {/* STAGE OR RANKED PVP RIVAL SELECTOR BAR */}
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: 0.8,
          mb: 1.5,
          overflowX: 'auto',
          pb: 0.5,
        }}
      >
        <Typography variant="caption" fontWeight={900} sx={{ color: '#94a3b8', whiteSpace: 'nowrap', mr: 0.5 }}>
          {mode === 'pvp' ? '🏆 THÁCH ĐẤU ĐỐI THỦ ELO:' : '🗺️ CHỌN ẢI:'}
        </Typography>
        {mode === 'pvp'
          ? PVP_RIVALS.map((riv, idx) => (
              <Chip
                key={riv.id}
                label={riv.shortLabel}
                onClick={() => setPvpRivalIdx(idx)}
                sx={{
                  cursor: 'pointer',
                  fontWeight: 900,
                  fontSize: '0.72rem',
                  height: 28,
                  bgcolor: pvpRivalIdx === idx ? '#f59e0b' : 'rgba(15, 23, 42, 0.85)',
                  color: pvpRivalIdx === idx ? '#000' : '#fde047',
                  border: `1px solid ${pvpRivalIdx === idx ? '#fde047' : 'rgba(250, 204, 21, 0.25)'}`,
                  transition: 'all 0.2s ease',
                  '&:hover': { bgcolor: pvpRivalIdx === idx ? '#f59e0b' : 'rgba(250, 204, 21, 0.15)' },
                }}
              />
            ))
          : CAMPAIGN_STAGES.map((st, idx) => {
              const isUnlocked = idx <= unlockedStageIdx;
              return (
                <Chip
                  key={st.id}
                  label={isUnlocked ? st.shortLabel : `🔒 ${st.shortLabel} (Khóa)`}
                  onClick={() => {
                    if (isUnlocked) {
                      setStageIdx(idx);
                    }
                  }}
                  sx={{
                    cursor: isUnlocked ? 'pointer' : 'not-allowed',
                    opacity: isUnlocked ? 1 : 0.48,
                    fontWeight: 900,
                    fontSize: '0.72rem',
                    height: 28,
                    bgcolor: stageIdx === idx ? '#38bdf8' : 'rgba(15, 23, 42, 0.85)',
                    color: stageIdx === idx ? '#000' : isUnlocked ? '#cbd5e1' : '#64748b',
                    border: `1px solid ${stageIdx === idx ? '#38bdf8' : 'rgba(255,255,255,0.12)'}`,
                    transition: 'all 0.2s ease',
                    '&:hover': {
                      bgcolor: isUnlocked ? (stageIdx === idx ? '#38bdf8' : 'rgba(56, 189, 248, 0.18)') : 'rgba(15, 23, 42, 0.85)',
                    },
                  }}
                />
              );
            })}
      </Box>

      {/* PRE-MATCH READY BANNER (Chuẩn bị vào trận & Sinh quái ngẫu nhiên) */}
      {matchPhase === 'ready' && battleOutcome === 'ongoing' && (
        <Box
          sx={{
            mb: 1.5,
            p: 1.5,
            borderRadius: 2.5,
            background: 'linear-gradient(90deg, rgba(15, 23, 42, 0.95) 0%, rgba(30, 58, 138, 0.75) 50%, rgba(15, 23, 42, 0.95) 100%)',
            border: '1.5px solid #38bdf8',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 1.5,
          }}
        >
          <Box>
            <Typography variant="subtitle2" fontWeight={900} sx={{ color: '#fde047' }}>
              ⚔️ CHUẨN BỊ GIAO CHIẾN 3V3 — {currentStageDef.title}
            </Typography>
            <Typography variant="caption" sx={{ color: '#cbd5e1', display: 'block' }}>
              Đội hình địch xuất hiện ngẫu nhiên: {oppUnits.map((u) => `${u.name} (Lv.${u.level})`).join(' • ')}
            </Typography>
          </Box>
          <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
            {mode === 'pve' && (
              <Button
                size="small"
                variant="outlined"
                onClick={() => initMatch(stageIdx, pvpRivalIdx, false)}
                sx={{
                  borderColor: '#fde047',
                  color: '#fde047',
                  fontWeight: 900,
                  borderRadius: 2,
                  textTransform: 'none',
                }}
              >
                🎲 Đổi Quái Ngẫu Nhiên Khác
              </Button>
            )}
            <Button
              size="small"
              variant="contained"
              onClick={() => setMatchPhase('fighting')}
              sx={{
                background: 'linear-gradient(135deg, #22c55e 0%, #16a34a 100%)',
                color: '#000',
                fontWeight: 900,
                px: 2.5,
                borderRadius: 2,
                boxShadow: '0 0 18px rgba(34, 197, 94, 0.5)',
              }}
            >
              ⚔️ BẮT ĐẦU CHIẾN ĐẤU (START)
            </Button>
          </Box>
        </Box>
      )}

      {/* MAIN 3V3 STADIUM STAGE */}
      <Arena3v3Stage
        stageTheme={currentStageDef.theme}
        stageTitle={currentStageDef.title}
        turnNumber={turnNumber}
        turnOrderQueue={turnOrderQueue}
        playerTeam={playerUnits}
        oppTeam={oppUnits}
        activeUnit={activeUnit}
        selectedTargetIdx={selectedTargetIdx}
        onSelectTarget={(idx) => setSelectedTargetIdx(idx)}
        attackingUnit={attackingUnit}
        hurtUnit={hurtUnit}
        floatingText={floatingText}
        activeVfx={activeVfx}
        hoveredSkillType={hoveredSkillType}
      />

      {/* VICTORY / DEFEAT BANNER */}
      {battleOutcome !== 'ongoing' && (
        <Box
          sx={{
            mt: 1.5,
            p: 2,
            borderRadius: 2.5,
            textAlign: 'center',
            bgcolor: battleOutcome === 'victory' ? 'rgba(34, 197, 94, 0.16)' : 'rgba(239, 68, 68, 0.16)',
            border: `1.5px solid ${battleOutcome === 'victory' ? '#22c55e' : '#ef4444'}`,
          }}
        >
          <Typography variant="h6" fontWeight={900} sx={{ color: battleOutcome === 'victory' ? '#4ade80' : '#f87171' }}>
            {battleOutcome === 'victory'
              ? `🎉 VƯỢT ẢI THÀNH CÔNG! CẢ ĐỘI TĂNG +1 CẤP ĐỘ & NHẬN +${currentStageDef.rewardGold} VÀNG!`
              : '💀 ĐỘI HÌNH KIỆT SỨC! HÃY CÀY ẢI THẤP HƠN HOẶC VÀO CHUỒNG THÚ NÂNG CẤP.'}
          </Typography>
          <Box sx={{ display: 'flex', justifyContent: 'center', gap: 1.5, mt: 1.2 }}>
            <Button
              variant="outlined"
              onClick={() => initMatch(stageIdx)}
              sx={{ borderColor: '#38bdf8', color: '#38bdf8', fontWeight: 900 }}
            >
              🔄 CÀY LẠI ẢI NÀY
            </Button>
            {battleOutcome === 'victory' && stageIdx < CAMPAIGN_STAGES.length - 1 && (
              <Button
                variant="contained"
                onClick={() => setStageIdx((prev) => Math.min(CAMPAIGN_STAGES.length - 1, prev + 1))}
                sx={{ bgcolor: '#22c55e', color: '#000', fontWeight: 900 }}
              >
                TIẾN LÊN ẢI TIẾP THEO ➔
              </Button>
            )}
          </Box>
        </Box>
      )}

      {/* INTEGRATED TACTICAL COMMAND DOCK: Linked Directly to Active Beast */}
      <Grid container spacing={1.5} sx={{ mt: 1 }}>
        {/* Left Side: Active Hero Portrait & Energy Crystals */}
        <Grid item xs={12} md={4}>
          <Box
            sx={{
              p: 1.5,
              borderRadius: 2.5,
              bgcolor: 'rgba(15, 23, 42, 0.95)',
              border: '1.5px solid rgba(56, 189, 248, 0.35)',
              boxShadow: '0 8px 24px rgba(0,0,0,0.45)',
              height: '100%',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
            }}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.2 }}>
              {/* Mini Avatar of Acting Beast */}
              <Box
                sx={{
                  width: 58,
                  height: 58,
                  borderRadius: 2,
                  bgcolor: 'rgba(0,0,0,0.5)',
                  border: '1.5px solid #38bdf8',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  overflow: 'hidden',
                  flexShrink: 0,
                }}
              >
                {activePUnit && (
                  <MythicBeastVisual
                    speciesId={activePUnit.speciesId}
                    element={activePUnit.element}
                    stage={activePUnit.stage}
                    size={52}
                    facingDirection="right"
                  />
                )}
              </Box>

              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.6 }}>
                  <Typography variant="body2" fontWeight={900} sx={{ color: '#f8fafc', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {activePUnit?.name}
                  </Typography>
                  <Typography variant="caption" sx={{ color: '#fde047', fontWeight: 900 }}>
                    Lv.{activePUnit?.level}
                  </Typography>
                </Box>

                <Box sx={{ display: 'flex', gap: 0.5, mt: 0.3, flexWrap: 'wrap' }}>
                  {activePUnit?.group && (
                    <Chip
                      label={`${GROUP_CONFIG[activePUnit.group]?.icon} ${GROUP_CONFIG[activePUnit.group]?.label}`}
                      size="small"
                      sx={{ height: 18, fontSize: '0.62rem', bgcolor: 'rgba(255,255,255,0.08)', color: '#cbd5e1', fontWeight: 800 }}
                    />
                  )}
                  {activePUnit?.role && (
                    <Chip
                      label={`${ROLE_CONFIG[activePUnit.role]?.icon} ${ROLE_CONFIG[activePUnit.role]?.label}`}
                      size="small"
                      sx={{ height: 18, fontSize: '0.62rem', bgcolor: 'rgba(56, 189, 248, 0.15)', color: '#38bdf8', fontWeight: 800 }}
                    />
                  )}
                  {activePUnit?.equippedRune && (
                    <Chip
                      label={`${SPIRIT_RUNE_CONFIG[activePUnit.equippedRune].icon} ${SPIRIT_RUNE_CONFIG[activePUnit.equippedRune].label}`}
                      size="small"
                      sx={{
                        height: 18,
                        fontSize: '0.6rem',
                        bgcolor: `${SPIRIT_RUNE_CONFIG[activePUnit.equippedRune].color}25`,
                        color: SPIRIT_RUNE_CONFIG[activePUnit.equippedRune].color,
                        fontWeight: 900,
                      }}
                    />
                  )}
                </Box>
              </Box>
            </Box>

            {/* Energy Crystals Bar */}
            <Box sx={{ mt: 1.2, p: 1, borderRadius: 1.5, bgcolor: 'rgba(0,0,0,0.4)', border: '1px solid rgba(255,255,255,0.06)' }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 0.5 }}>
                <Typography variant="caption" fontWeight={900} sx={{ color: '#94a3b8', fontSize: '0.68rem' }}>
                  ⚡ NĂNG LƯỢNG KỸ NĂNG:
                </Typography>
                <Typography variant="caption" fontWeight={900} sx={{ color: '#fde047', fontSize: '0.72rem' }}>
                  {activePUnit?.energy || 0} / 3
                </Typography>
              </Box>
              <Box sx={{ display: 'flex', gap: 0.8 }}>
                {[1, 2, 3].map((pip) => {
                  const isCharged = (activePUnit?.energy || 0) >= pip;
                  return (
                    <Box
                      key={pip}
                      sx={{
                        flex: 1,
                        height: 12,
                        borderRadius: 1,
                        bgcolor: isCharged ? '#eab308' : 'rgba(255,255,255,0.1)',
                        boxShadow: isCharged ? '0 0 10px #fde047' : 'none',
                        transition: 'all 0.3s ease',
                      }}
                    />
                  );
                })}
              </Box>
            </Box>

            {/* Synergy Note */}
            <Typography variant="caption" sx={{ color: '#fde047', fontSize: '0.65rem', fontWeight: 800, mt: 0.8 }}>
              ✨ {teamSynergy.name}
            </Typography>
          </Box>
        </Grid>

        {/* Center: 3 Integrated Skill Action Cards with Arena Hover Interactivity */}
        <Grid item xs={12} md={8}>
          <Box
            sx={{
              p: 1.5,
              borderRadius: 2.5,
              bgcolor: 'rgba(15, 23, 42, 0.95)',
              border: '1.5px solid rgba(255,255,255,0.1)',
              boxShadow: '0 8px 24px rgba(0,0,0,0.45)',
              height: '100%',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
            }}
          >
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
              <Typography variant="subtitle2" fontWeight={900} sx={{ color: '#38bdf8' }}>
                ⚔️ THI TRIỂN KỸ NĂNG:
              </Typography>
              <Typography variant="caption" sx={{ color: '#94a3b8', fontSize: '0.68rem' }}>
                (Di chuột để xem trước mục tiêu trên sân đấu)
              </Typography>
            </Box>

            <Grid container spacing={1}>
              {activePSpecies.skills.map((skill) => {
                const canUse =
                  (activePUnit?.energy || 0) >= skill.energyCost &&
                  !isTurnLocked &&
                  battleOutcome === 'ongoing' &&
                  activeUnit.side === 'player';
                const isUlt = skill.energyCost >= 3;
                const isBuff = skill.power === 0;
                const lockedEnemy = oppUnits[selectedTargetIdx] || oppUnits.find((u) => !u.isFainted);
                const elemCheck =
                  !isBuff && lockedEnemy
                    ? getElementMultiplier(skill.element, lockedEnemy.element)
                    : { multiplier: 1.0, rating: 'neutral' as const };

                return (
                  <Grid item xs={12} sm={4} key={skill.id}>
                    <Button
                      fullWidth
                      variant={isUlt ? 'contained' : 'outlined'}
                      disabled={!canUse}
                      onClick={() => handleExecuteSkill(skill)}
                      onMouseEnter={() => setHoveredSkillType(isUlt ? 'aoe' : isBuff ? 'buff' : 'single')}
                      onMouseLeave={() => setHoveredSkillType(null)}
                      sx={{
                        p: 1.2,
                        minHeight: 92,
                        flexDirection: 'column',
                        alignItems: 'flex-start',
                        textAlign: 'left',
                        borderRadius: 2,
                        transition: 'all 0.2s ease',
                        background: isUlt
                          ? canUse
                            ? 'linear-gradient(135deg, #a855f7 0%, #6b21a8 100%)'
                            : 'rgba(255,255,255,0.04)'
                          : isBuff
                          ? canUse
                            ? 'rgba(34, 197, 94, 0.12)'
                            : 'rgba(255,255,255,0.02)'
                          : canUse
                          ? 'rgba(56, 189, 248, 0.08)'
                          : 'rgba(255,255,255,0.02)',
                        borderColor: canUse ? (isBuff ? '#22c55e' : isUlt ? '#c084fc' : '#38bdf8') : 'rgba(255,255,255,0.08)',
                        color: '#f8fafc',
                        boxShadow: canUse && isUlt ? '0 0 16px rgba(168, 85, 247, 0.45)' : 'none',
                        '&:hover': {
                          borderColor: canUse ? '#fde047' : 'rgba(255,255,255,0.08)',
                          transform: canUse ? 'translateY(-2px)' : 'none',
                        },
                      }}
                    >
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', width: '100%', mb: 0.3, gap: 0.4 }}>
                        <Typography variant="body2" fontWeight={900}>
                          {skill.name}
                        </Typography>
                        <Box sx={{ display: 'flex', gap: 0.4 }}>
                          {!isBuff && elemCheck.rating !== 'neutral' && (
                            <Chip
                              label={elemCheck.rating === 'super_effective' ? '🔥 Khắc x1.4' : '🛡️ Kháng x0.75'}
                              size="small"
                              sx={{
                                fontSize: '0.58rem',
                                height: 18,
                                bgcolor:
                                  elemCheck.rating === 'super_effective'
                                    ? 'rgba(249, 115, 22, 0.3)'
                                    : 'rgba(148, 163, 184, 0.25)',
                                color: elemCheck.rating === 'super_effective' ? '#fde047' : '#cbd5e1',
                                fontWeight: 900,
                              }}
                            />
                          )}
                          <Chip
                            label={skill.energyCost === 0 ? '+1⚡' : `${skill.energyCost}⚡`}
                            size="small"
                            sx={{
                              fontSize: '0.65rem',
                              height: 18,
                              bgcolor: skill.energyCost === 0 ? 'rgba(34, 197, 94, 0.25)' : 'rgba(0,0,0,0.5)',
                              color: skill.energyCost === 0 ? '#4ade80' : '#fde047',
                              fontWeight: 900,
                            }}
                          />
                        </Box>
                      </Box>
                      <Typography
                        variant="caption"
                        sx={{
                          color: isUlt ? '#fde047' : isBuff ? '#4ade80' : '#38bdf8',
                          fontWeight: 800,
                          fontSize: '0.66rem',
                          mb: 0.3,
                        }}
                      >
                        {isUlt
                          ? '☄️ MƯA THIÊN THẠCH AOE (TOÀN ĐỘI ĐỊCH)'
                          : isBuff
                          ? '🛡️ CỘT SÁNG HỘ THỂ (TOÀN ĐỘI TA)'
                          : skill.energyCost === 0
                          ? `🗡️ LAO TỚI CẬN CHIẾN (UY LỰC ${skill.power})`
                          : `⚡ TIA NĂNG LƯỢNG (UY LỰC ${skill.power})`}
                      </Typography>
                      <Typography variant="caption" sx={{ color: '#94a3b8', fontSize: '0.65rem', lineHeight: 1.25 }}>
                        {skill.description}
                      </Typography>
                    </Button>
                  </Grid>
                );
              })}
            </Grid>

            {/* Collapsible Live Combat Log */}
            <Box sx={{ mt: 1.2, p: 0.8, borderRadius: 1.5, bgcolor: 'rgba(0,0,0,0.3)', border: '1px solid rgba(255,255,255,0.05)' }}>
              <Typography variant="caption" fontWeight={900} sx={{ color: '#64748b', fontSize: '0.64rem', display: 'block', mb: 0.2 }}>
                📜 NHẬT KÝ CHIẾN ĐẤU:
              </Typography>
              <Box sx={{ maxHeight: 60, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 0.3 }}>
                {combatLogs.slice(0, 4).map((log, i) => (
                  <Typography
                    key={i}
                    variant="caption"
                    sx={{
                      color: log.includes('CHIẾN THẮNG')
                        ? '#4ade80'
                        : log.includes('THẤT BẠI') || log.includes('kiệt sức')
                        ? '#f87171'
                        : log.includes('BẠO KÍCH') || log.includes('KHẮC HỆ')
                        ? '#fde047'
                        : '#cbd5e1',
                      fontSize: '0.68rem',
                      lineHeight: 1.2,
                    }}
                  >
                    {log}
                  </Typography>
                ))}
              </Box>
            </Box>
          </Box>
        </Grid>
      </Grid>
    </Box>
  );
};
