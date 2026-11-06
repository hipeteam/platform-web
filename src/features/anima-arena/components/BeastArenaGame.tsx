import { useState, useEffect, useMemo, useRef } from 'react';
import {
  Box,
  Typography,
  Button,
  Chip,
  Tabs,
  Tab,
} from '@mui/material';
import {
  SmartToy as BotIcon,
  Refresh as ResetIcon,
  PlayArrow as AutoIcon,
  FastForward as SpeedIcon,
  VolumeUp as SoundOnIcon,
  VolumeOff as SoundOffIcon,
} from '@mui/icons-material';
import type { PlayerBeast, BeastSkill, BeastElement } from '../types/beast.types';
import { BEAST_CATALOG } from '../services/beastCatalog';
import { calculateDamage, createCombatantState } from '../services/combatDamageEngine';
import { Arena3v3Stage, type CombatBeastUnit, type TurnOrderItem } from './Arena3v3Stage';
import { MythicBeastVisual } from './MythicBeastVisual';
import { beastInventoryService, type UserResources } from '../services/beastInventoryService';
import { suggestDefeatFix } from '../services/rolePlaybook';
import { resolveBattlePayout } from '../services/beastEconomy';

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
  initialStageIdx?: number;
  onBackToCampaign?: () => void;
  onContinueToStage?: (stageIdx: number) => void;
  initialMode?: 'pve' | 'ai';
}

// Smoothly balanced 8-stage PvE Campaign Map (Lv.1 -> Lv.50) spanning the 5 Groups
import { CAMPAIGN_FINAL_BOSS_IDX, CAMPAIGN_STAGES } from '../data/campaignStages';
export { CAMPAIGN_STAGES } from '../data/campaignStages';

// Scripted opponents for the separate AI challenge mode. These are not PvP players.
const AI_CHALLENGES = [
  {
    id: 0,
    shortLabel: '🥉 Tân Binh Khải · AI',
    title: 'Thử thách AI: Tân Binh Khải',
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
    shortLabel: '🥈 Chiến Tướng Sơn · AI',
    title: 'Thử thách AI: Chiến Tướng Sơn',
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
    shortLabel: '🥇 Huyền Nữ Băng Tâm · AI',
    title: 'Thử thách AI: Huyền Nữ Băng Tâm',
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
    shortLabel: '💎 Long Vương Kiệt · AI',
    title: 'Thử thách AI: Long Vương Kiệt',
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
    shortLabel: '👑 Hư Không Ma Đế · AI',
    title: 'Thử thách AI: Hư Không Ma Đế',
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

function getSquadSynergyMultiplier(units: Array<{ group?: string; element: string }>): number {
  const elements = new Set(units.map((unit) => unit.element));
  const groups = new Set(units.map((unit) => unit.group));
  if (elements.size >= 3 && groups.size >= 3) return 1.2;
  if (groups.size === 1 && units.length >= 2) return 1.25;
  if (elements.size >= 3) return 1.18;
  if (units.length >= 2 && elements.size === 1) return 1.22;
  return 1.12;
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
  initialStageIdx = 0,
  onBackToCampaign,
  onContinueToStage,
  initialMode = 'pve',
}) => {
  const [mode, setMode] = useState<'pve' | 'ai'>(initialMode);
  const [stageIdx, setStageIdx] = useState(initialStageIdx);
  const [unlockedStageIdx, setUnlockedStageIdx] = useState<number>(() =>
    beastInventoryService.getUnlockedStageIdx()
  );
  const [matchPhase, setMatchPhase] = useState<'ready' | 'fighting' | 'finished'>('ready');
  const [aiChallengeIdx, setAiChallengeIdx] = useState(0);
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
  const [lastBattleReward, setLastBattleReward] = useState<{ gold: number; gems: number; firstClear: boolean } | null>(null);
  const [staminaMessage, setStaminaMessage] = useState('');
  const [currentStamina, setCurrentStamina] = useState(() => beastInventoryService.getResources().stamina ?? 100);
  const [bossPhase, setBossPhase] = useState<1 | 2>(1);
  const [bossAoeCharging, setBossAoeCharging] = useState(false);


  useEffect(() => {
    setStageIdx(initialStageIdx);
  }, [initialStageIdx]);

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
    const shuffled = [...pool];
    for (let index = shuffled.length - 1; index > 0; index -= 1) {
      const swapIndex = Math.floor(Math.random() * (index + 1));
      [shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]];
    }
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

  // Initialize Match (Supports campaign stages and scripted AI challenges)
  const initMatch = (targetStageIdx = stageIdx, targetAiChallengeIdx = aiChallengeIdx, autoStart = false) => {
    // Always stop Auto when resetting or preparing a new match
    setIsAuto(false);
    setStaminaMessage('');
    setCurrentStamina(beastInventoryService.getResources().stamina ?? 100);
    const stageDef =
      mode === 'ai'
        ? AI_CHALLENGES[Math.min(targetAiChallengeIdx, AI_CHALLENGES.length - 1)]
        : CAMPAIGN_STAGES[Math.min(targetStageIdx, CAMPAIGN_STAGES.length - 1)];
    const oppTeamTemplate = mode === 'ai' ? stageDef.team : generateRandomStageTeam(targetStageIdx);

    // Build 3 Player Units (Always exactly 3 units fielded)
    const activeTeam = resolveActiveTeam();
    const aiOpponentAverageLevel = oppTeamTemplate.reduce((sum, unit) => sum + unit.level, 0) / Math.max(1, oppTeamTemplate.length);
    const aiPlayerAverageLevel = activeTeam.reduce((sum, unit) => sum + unit.level, 0) / Math.max(1, activeTeam.length);
    const aiNormalizedLevel = Math.max(1, Math.round((aiOpponentAverageLevel + aiPlayerAverageLevel) / 2));
    const newPUnits: CombatBeastUnit[] = activeTeam.map((b, idx) => {
      const battleBeast = mode === 'ai' ? { ...b, level: aiNormalizedLevel } : b;
      const s = BEAST_CATALOG[battleBeast.speciesId] || BEAST_CATALOG.ember_lizard;
      const baseState = createCombatantState(battleBeast);
      const boostedHp = Math.round(baseState.maxHp * teamSynergy.mult);
      const startBarrier = idx === 0 || s.role === 'tank' ? Math.round(boostedHp * 0.15) : 0; // Frontline or Tank gets 15% vanguard shield
      const spd = s.baseStats.spd + battleBeast.level * 2 + (battleBeast.equippedRune === 'swift' ? 22 : 0);
      const unit: CombatBeastUnit = {
        instanceId: b.instanceId,
        speciesId: b.speciesId,
        name: b.nickname,
        group: s.group,
        element: s.element,
        role: s.role,
        stage: s.stage,
        rarity: s.rarity,
        level: battleBeast.level,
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
    const isBossOrElite = currentStageDef?.kind === 'boss' || currentStageDef?.kind === 'final' || currentStageDef?.kind === 'elite';
    const newOUnits: CombatBeastUnit[] = oppTeamTemplate.map((t, idx) => {
      const s = BEAST_CATALOG[t.speciesId] || BEAST_CATALOG.ember_lizard;
      const effectiveLv = mode === 'ai' ? aiNormalizedLevel : t.level;
      const enemyScale = mode === 'ai' ? 1 : targetStageIdx <= 1 ? 0.72 : 0.88;

      // Thematic Rune for Bosses / Elites to create strategic identity
      let enemyRune: 'fury' | 'swift' | 'vitality' | 'vampire' | undefined = undefined;
      if (isBossOrElite) {
        if (s.role === 'tank') enemyRune = 'vitality';
        else if (s.role === 'assassin' || s.role === 'fighter') enemyRune = 'fury';
        else if (s.role === 'controller' || s.role === 'support') enemyRune = 'swift';
      }

      const hpMult = enemyRune === 'vitality' ? 1.20 : 1;
      const hp = Math.round(s.baseStats.hp * (1 + (effectiveLv - 1) * 0.04) * enemyScale * hpMult);
      const spdBonus = enemyRune === 'swift' ? 18 : 0;
      const spd = s.baseStats.spd + effectiveLv * (mode === 'ai' ? 2 : 1) + spdBonus;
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
        stars: Math.min(5, Math.floor(effectiveLv / (isBossOrElite ? 12 : 15)) + 1),
        spd,
        atb: 0,
        currentHp: hp,
        maxHp: hp,
        barrierHp: 0,
        energy: 1,
        isShiny: (idx === 0 && (mode === 'ai' ? targetAiChallengeIdx >= 2 : targetStageIdx >= 5)) || Math.random() < 0.15,
        isFainted: false,
        burnTurnsLeft: 0,
        freezeTurnsLeft: 0,
        isStunned: false,
        atkUpTurnsLeft: 0,
        defBreakTurnsLeft: 0,
        statusIcons: [],
        equippedRune: enemyRune,
      };
    });

    if (mode === 'ai') {
      const opponentSynergy = getSquadSynergyMultiplier(newOUnits);
      newOUnits.forEach((unit) => {
        unit.maxHp = Math.round(unit.maxHp * opponentSynergy);
        unit.currentHp = unit.maxHp;
      });
    }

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
    setBossPhase(1);
    setBossAoeCharging(false);
    setMatchPhase(autoStart ? 'fighting' : 'ready');
    setIsTurnLocked(false);
    setCombatLogs([`${stageDef.title}`]);
  };

  useEffect(() => {
    initMatch(stageIdx, aiChallengeIdx);
  }, [stageIdx, aiChallengeIdx, mode, team.map((t) => `${t.instanceId}_${t.level}_${t.stars}`).join(',')]);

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
      setBossAoeCharging(false);
      setBattleOutcome('victory');
      setIsTurnLocked(false);

      const stageDef =
        mode === 'ai'
          ? AI_CHALLENGES[Math.min(aiChallengeIdx, AI_CHALLENGES.length - 1)]
          : CAMPAIGN_STAGES[Math.min(stageIdx, CAMPAIGN_STAGES.length - 1)];

      const rewardIdx = mode === 'ai' ? aiChallengeIdx : stageIdx;
      const firstClear = beastInventoryService.claimFirstClearReward(mode, rewardIdx);
      if (mode === 'pve') beastInventoryService.markStageCleared(stageIdx);
      const payout = resolveBattlePayout({
        mode,
        firstClear,
        kind: 'kind' in stageDef ? stageDef.kind : 'normal',
        listedGold: stageDef.rewardGold,
        listedGems: stageDef.rewardGems,
      });
      setLastBattleReward({ gold: payout.gold, gems: payout.gems, firstClear });
      beastInventoryService.applyBattlePayout(payout);
      nextP.forEach((u) => {
        beastInventoryService.addExpToBeast(u.instanceId, payout.exp);
      });
      onResourcesUpdated();
      setCurrentStamina(beastInventoryService.getResources().stamina ?? 100);

      // Unlock only after recording this stage's first clear, preserving its reward claim.
      if (mode === 'pve' && stageIdx >= unlockedStageIdx && stageIdx < CAMPAIGN_STAGES.length - 1) {
        const nextUnlocked = beastInventoryService.unlockStageIdx(stageIdx + 1);
        setUnlockedStageIdx(nextUnlocked);
      }

      setCombatLogs((prev) => [
        firstClear
          ? `+${payout.exp} EXP · +${payout.gold} vàng${payout.gems ? ` · +${payout.gems}💎` : ''}`
          : `+${payout.exp} EXP`,
        ...prev,
      ]);
      return;
    }

    const allPDead = nextP.every((u) => u.isFainted || u.currentHp <= 0);
    if (allPDead) {
      // Automatically STOP Auto when 1 match ends!
      setIsAuto(false);
      setMatchPhase('finished');
      setBossAoeCharging(false);
      setBattleOutcome('defeat');
      setIsTurnLocked(false);

      setCombatLogs((prev) => [
        'Thua.',
        ...prev,
      ]);
      return;
    }

    if (mode === 'pve' && stageIdx === CAMPAIGN_FINAL_BOSS_IDX) {
      const finalBoss = nextO.find((unit) => unit.speciesId === 'void_emperor' && !unit.isFainted);
      if (finalBoss && finalBoss.currentHp / finalBoss.maxHp <= 0.5 && bossPhase === 1) {
        setBossPhase(2);
        setCombatLogs((prev) => [
          '🌑 Hư Không Siêu Thần bước vào PHA 2: Tụ lực Vực Thẳm. Đòn diện rộng sẽ được báo trước một lượt.',
          ...prev,
        ]);
      }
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
    const isAoe = skill.targeting ? skill.targeting === 'all_enemies' : skill.energyCost >= 3;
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

    if (matchPhase === 'ready') return;
    playCombatSfx(isStatusBuff ? 'buff' : isAoe ? 'ult' : 'attack', sfxEnabled);

    setAttackingUnit({ side: 'player', index: pIdx });
    setActiveVfx({
      type: skill.element,
      fromSide: 'player',
      fromIdx: pIdx,
      toIdx: isStatusBuff ? pIdx : tIdx,
      isAoe,
      isHeal: isStatusBuff || skill.effectType === 'lifesteal' || !!skill.healPercent,
      skillStyle,
      id: Date.now(),
    });

    const animDelay = speedMultiplier === 2 ? 190 : 360;

    setTimeout(() => {
      setAttackingUnit(null);

      // CASE A: Non-damaging support skills (power === 0)
      if (isStatusBuff) {
        const livingAllies = currentP.filter((ally) => !ally.isFainted && ally.currentHp > 0);
        if (skill.effectType === 'barrier') {
          livingAllies.forEach((ally) => {
            ally.barrierHp += Math.round(ally.maxHp * (skill.barrierPercent ?? 0.28));
          });
        }
        if (skill.effectType === 'atk_up') {
          livingAllies.forEach((ally) => { ally.atkUpTurnsLeft = skill.effectDuration ?? 3; });
        }
        if (skill.healPercent) {
          const missingHp = livingAllies.filter((ally) => ally.currentHp < ally.maxHp);
          const healTargets = skill.healTarget === 'self'
            ? livingAllies.filter((ally) => ally.instanceId === actor.instanceId)
            : skill.healTarget === 'lowest_hp_ally'
              ? [missingHp.sort((a, b) => a.currentHp / a.maxHp - b.currentHp / b.maxHp)[0]]
              : livingAllies;
          healTargets.filter((ally) => Boolean(ally)).forEach((ally) => {
            if (!ally) return;
            ally.currentHp = Math.min(ally.maxHp, ally.currentHp + Math.round(ally.maxHp * skill.healPercent! / 100));
          });
        }
        livingAllies.forEach((ally) => { ally.statusIcons = computeStatusIcons(ally); });

        setPlayerUnits([...currentP]);
        setFloatingText({
          targetSide: 'player',
          targetIdx: pIdx,
          text: [skill.healPercent ? 'HỒI MÁU' : '', skill.effectType === 'barrier' ? 'KHIÊN' : '', skill.effectType === 'atk_up' ? 'TĂNG CÔNG' : ''].filter(Boolean).join(' + ') || 'HỖ TRỢ',
          color: '#38bdf8',
          isCrit: true,
          id: Date.now(),
        });
        setCombatLogs((prev) => [`✨ ${actor.name} thi triển [${skill.name}] hỗ trợ đội hình 3v3!`, ...prev]);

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

      const livingAllies = currentP.filter((ally) => !ally.isFainted && ally.currentHp > 0);
      if (skill.healPercent) {
        const missingHp = livingAllies.filter((ally) => ally.currentHp < ally.maxHp);
        const healTargets = skill.healTarget === 'self'
          ? livingAllies.filter((ally) => ally.instanceId === actor.instanceId)
          : skill.healTarget === 'lowest_hp_ally'
            ? [missingHp.sort((a, b) => a.currentHp / a.maxHp - b.currentHp / b.maxHp)[0]]
            : livingAllies;
        healTargets.filter((ally) => Boolean(ally)).forEach((ally) => {
          if (!ally) return;
          ally.currentHp = Math.min(ally.maxHp, ally.currentHp + Math.round(ally.maxHp * skill.healPercent! / 100));
          ally.statusIcons = computeStatusIcons(ally);
        });
      }
      if (skill.effectType === 'atk_up') {
        livingAllies.forEach((ally) => {
          ally.atkUpTurnsLeft = skill.effectDuration ?? 3;
          ally.statusIcons = computeStatusIcons(ally);
        });
      }
      if (skill.healPercent || skill.effectType === 'atk_up') {
        setCombatLogs((prev) => [`✨ [${skill.name}] hồi máu/tăng công cho đồng minh.`, ...prev]);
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

    const isFinalBoss = mode === 'pve' && stageIdx === CAMPAIGN_FINAL_BOSS_IDX && bot.speciesId === 'void_emperor';
    if (isFinalBoss && bossPhase === 2 && !bossAoeCharging) {
      setIsTurnLocked(true);
      setBossAoeCharging(true);
      setFloatingText({
        targetSide: 'opp',
        targetIdx: botIdx,
        text: '☄️ ĐANG TỤ LỰC!',
        subText: 'Đòn diện rộng ở lượt kế tiếp',
        color: '#d8b4fe',
        id: Date.now(),
      });
      setCombatLogs((prev) => ['Boss tụ AOE lượt sau.', ...prev]);
      const chargeDelay = speedMultiplier === 2 ? 180 : 320;
      setTimeout(() => advanceTurn(currentP, currentO, 'opp', botIdx), chargeDelay);
      return;
    }
    const isBossAoe = isFinalBoss && bossPhase === 2 && bossAoeCharging;

    // Smart Tactical Target Selection for Enemy AI
    const livingPIndices = currentP
      .map((u, i) => (!u.isFainted && u.currentHp > 0 ? i : -1))
      .filter((i) => i !== -1);
    if (livingPIndices.length === 0) return;

    let targetPIdx = livingPIndices[0]; // default frontline tank
    const defBrokenIdx = livingPIndices.find((i) => currentP[i].defBreakTurnsLeft > 0);

    if (bot.role === 'assassin') {
      // Assassin targets player unit with lowest HP ratio to execute
      targetPIdx = livingPIndices.reduce((lowest, i) =>
        currentP[i].currentHp / currentP[i].maxHp < currentP[lowest].currentHp / currentP[lowest].maxHp ? i : lowest,
        livingPIndices[0]
      );
    } else if (bot.role === 'controller') {
      // Controller targets non-stunned unit with highest ATK to shut them down
      const nonDisabled = livingPIndices.filter((i) => !currentP[i].isStunned && currentP[i].freezeTurnsLeft === 0);
      if (nonDisabled.length > 0) {
        targetPIdx = nonDisabled.reduce((highest, i) => {
          const spA = BEAST_CATALOG[currentP[i].speciesId]?.baseStats.atk || 0;
          const spB = BEAST_CATALOG[currentP[highest].speciesId]?.baseStats.atk || 0;
          return spA > spB ? i : highest;
        }, nonDisabled[0]);
      }
    } else if (defBrokenIdx !== undefined) {
      // Focus fire defense-broken target
      targetPIdx = defBrokenIdx;
    }

    const s = BEAST_CATALOG[bot.speciesId] || BEAST_CATALOG.ember_lizard;
    const affordable = s.skills.filter((sk) => sk.energyCost <= bot.energy);

    // Tactical Ally Support: check if an ally is below 45% HP and bot has heal or barrier skill
    const livingAllies = currentO.filter((u) => !u.isFainted && u.currentHp > 0);
    const woundedAlly = livingAllies.find((u) => u.currentHp < u.maxHp * 0.45);
    const healSkill = affordable.find((sk) => sk.healPercent || sk.healTarget);
    const barrierSkill = affordable.find((sk) => sk.barrierPercent || sk.effectType === 'barrier');

    let chosenSkill: (typeof s.skills)[0];
    let isAllySupportAction = false;
    if (woundedAlly && healSkill) {
      chosenSkill = healSkill;
      isAllySupportAction = true;
    } else if (woundedAlly && barrierSkill) {
      chosenSkill = barrierSkill;
      isAllySupportAction = true;
    } else {
      const offensiveSkills = affordable.filter((sk) => sk.power > 0);
      chosenSkill = offensiveSkills[offensiveSkills.length - 1] || s.skills[0];
    }

    // Handle Enemy Ally Support Skill Execution
    if (isAllySupportAction && woundedAlly) {
      bot.energy = chosenSkill.energyCost === 0 ? Math.min(3, bot.energy + 1) : bot.energy - chosenSkill.energyCost;
      bot.statusIcons = computeStatusIcons(bot);
      currentO[botIdx] = bot;

      const allyIdx = currentO.findIndex((u) => u.instanceId === woundedAlly.instanceId);
      if (allyIdx !== -1) {
        const targetAlly = currentO[allyIdx];
        if (chosenSkill.healPercent) {
          const healAmt = Math.round(targetAlly.maxHp * (chosenSkill.healPercent / 100));
          targetAlly.currentHp = Math.min(targetAlly.maxHp, targetAlly.currentHp + healAmt);
          setFloatingText({
            targetSide: 'opp',
            targetIdx: allyIdx,
            text: `+${healAmt} HP`,
            subText: chosenSkill.name,
            color: '#4ade80',
            id: Date.now(),
          });
        }
        if (chosenSkill.barrierPercent) {
          const barrierAmt = Math.round(targetAlly.maxHp * (chosenSkill.barrierPercent / 100));
          targetAlly.barrierHp = Math.max(targetAlly.barrierHp, barrierAmt);
          setFloatingText({
            targetSide: 'opp',
            targetIdx: allyIdx,
            text: `+${barrierAmt} KHIÊN`,
            subText: chosenSkill.name,
            color: '#38bdf8',
            id: Date.now(),
          });
        }
        targetAlly.statusIcons = computeStatusIcons(targetAlly);
        currentO[allyIdx] = targetAlly;
        setOppUnits([...currentO]);
        setCombatLogs((prev) => [`💚 ${bot.name} dùng [${chosenSkill.name}] bảo hộ ${targetAlly.name}!`, ...prev]);
        playCombatSfx('buff', sfxEnabled);
        const delay = speedMultiplier === 2 ? 200 : 380;
        setTimeout(() => advanceTurn(currentP, currentO, 'opp', botIdx), delay);
        return;
      }
    }

    bot.energy = chosenSkill.energyCost === 0 ? Math.min(3, bot.energy + 1) : bot.energy - chosenSkill.energyCost;
    bot.statusIcons = computeStatusIcons(bot);
    currentO[botIdx] = bot;

    const isBotAoe = isBossAoe || chosenSkill.targeting === 'all_enemies';
    const botSkillStyle: 'melee_dash' | 'beam_stream' | 'meteor_aoe' | 'shield_pillar' | 'control_prison' =
      isBotAoe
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
      isAoe: isBotAoe,
      skillStyle: isBotAoe ? 'meteor_aoe' : botSkillStyle,
      id: Date.now(),
    });

    const animDelay = speedMultiplier === 2 ? 190 : 360;

    setTimeout(() => {
      setAttackingUnit(null);

      if (isBotAoe) {
        const bossState = createCombatantState({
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
        const updatedPlayers = [...currentP];
        const hitSummaries: string[] = [];
        updatedPlayers.forEach((unit, index) => {
          if (unit.isFainted || unit.currentHp <= 0) return;
          const defenderState = createCombatantState({
            instanceId: unit.instanceId,
            speciesId: unit.speciesId,
            nickname: unit.name,
            level: unit.level,
            xp: 0,
            stars: unit.stars,
            isShiny: unit.isShiny,
            bond: 60,
            currentHp: unit.currentHp,
            energy: unit.energy,
            equippedSkillIds: [],
          });
          const damageResult = calculateDamage(bossState, defenderState, chosenSkill);
          let damage = damageResult.finalDamage;
          if (unit.barrierHp > 0) {
            const absorbed = Math.min(unit.barrierHp, damage);
            unit.barrierHp -= absorbed;
            damage -= absorbed;
          }
          unit.currentHp = Math.max(0, unit.currentHp - damage);
          if (damageResult.statusApplied && !unit.isFainted) {
            if (damageResult.statusApplied.type === 'burn') unit.burnTurnsLeft = 2;
            if (damageResult.statusApplied.type === 'freeze') unit.freezeTurnsLeft = 1;
            if (damageResult.statusApplied.type === 'stun') unit.isStunned = true;
            if (damageResult.statusApplied.type === 'def_break') unit.defBreakTurnsLeft = 2;
          }
          if (unit.currentHp <= 0) unit.isFainted = true;
          unit.statusIcons = computeStatusIcons(unit);
          hitSummaries.push(`${unit.name} -${damage}`);
          if (index === targetPIdx) {
            setFloatingText({
              targetSide: 'player',
              targetIdx: index,
              text: damage === 0 ? '🛡️ KHIÊN CHẮN!' : `-${damage}`,
              subText: '☄️ VỰC THẲM TOÀN ĐỘI',
              color: '#d8b4fe',
              id: Date.now(),
            });
            setHurtUnit({ side: 'player', index });
          }
        });
        setPlayerUnits(updatedPlayers);
        setOppUnits(currentO);
        if (isBossAoe) setBossAoeCharging(false);
        setCombatLogs((prev) => [isBossAoe
          ? `☄️ Vực Thẳm giáng xuống toàn đội: ${hitSummaries.join(' · ')}`
          : `💥 [${chosenSkill.name}] đánh trúng toàn đội: ${hitSummaries.join(' · ')}`, ...prev]);
        const impactDelay = speedMultiplier === 2 ? 190 : 360;
        setTimeout(() => {
          setHurtUnit(null);
          advanceTurn(updatedPlayers, currentO, 'opp', botIdx);
        }, impactDelay);
        return;
      }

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
      if (mode === 'ai') botState.atkMultiplier = getSquadSynergyMultiplier(currentO);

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
    mode === 'ai'
      ? AI_CHALLENGES[Math.min(aiChallengeIdx, AI_CHALLENGES.length - 1)]
      : CAMPAIGN_STAGES[Math.min(stageIdx, CAMPAIGN_STAGES.length - 1)];
  const battleStaminaCost = mode === 'pve'
    ? currentStageDef.kind === 'boss' || currentStageDef.kind === 'final' ? 15 : 10
    : aiChallengeIdx >= 3 ? 15 : 10;
  const hasFirstClearReward = !beastInventoryService.hasClaimedFirstClearReward(mode, mode === 'ai' ? aiChallengeIdx : stageIdx);
  const estimatedBattleReward = resolveBattlePayout({
    mode,
    firstClear: hasFirstClearReward,
    kind: 'kind' in currentStageDef ? currentStageDef.kind : 'normal',
    listedGold: currentStageDef.rewardGold,
    listedGems: currentStageDef.rewardGems,
  });
  const startBattle = () => {
    const result = beastInventoryService.consumeStamina(battleStaminaCost);
    setCurrentStamina(result.currentStamina);
    if (!result.success) {
      setStaminaMessage(result.message || 'Hết thể lực.');
      return;
    }
    setStaminaMessage('');
    setMatchPhase('fighting');
    onResourcesUpdated();
  };
  const campaignBrief = 'landmark' in currentStageDef ? currentStageDef : null;
  const selectedAiChallenge = AI_CHALLENGES[Math.min(aiChallengeIdx, AI_CHALLENGES.length - 1)];
  const activePUnit =
    playerUnits[activeUnit.side === 'player' ? activeUnit.index : 0] ||
    playerUnits.find((u) => !u.isFainted) ||
    playerUnits[0];
  const activePSpecies = BEAST_CATALOG[activePUnit?.speciesId || 'ember_lizard'] || BEAST_CATALOG.ember_lizard;

  return (
    <Box sx={{ width: '100%', height: '100%', minHeight: 0, position: 'relative', overflow: 'hidden' }}>
      <Box
        sx={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 0.5,
          position: 'absolute',
          top: 8,
          left: 8,
          right: 8,
          zIndex: 40,
        }}
      >
        <Tabs
          value={mode}
          onChange={(_, val: 'pve' | 'ai') => {
            setMode(val);
            setIsAuto(false);
          }}
          sx={{
            minHeight: 30,
            bgcolor: 'rgba(9,14,23,0.72)',
            borderRadius: 2,
            px: 0.4,
            '& .MuiTab-root': {
              color: '#94a3b8',
              fontWeight: 800,
              minHeight: 30,
              py: 0.2,
              minWidth: 0,
              textTransform: 'none',
              fontSize: '0.75rem',
            },
            '& .Mui-selected': { color: '#38bdf8' },
            '& .MuiTabs-indicator': { bgcolor: '#38bdf8', height: 3, borderRadius: 1.5 },
          }}
        >
          <Tab icon={<BotIcon sx={{ fontSize: 18 }} />} iconPosition="start" label="Ải" value="pve" />
          <Tab icon={<BotIcon sx={{ fontSize: 18 }} />} iconPosition="start" label="AI" value="ai" />
        </Tabs>

        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
          {mode === 'pve' && onBackToCampaign && (
            <Button
              variant="outlined"
              size="small"
              onClick={onBackToCampaign}
              sx={{ borderColor: 'rgba(255,255,255,.2)', color: '#d7e0d3', textTransform: 'none', fontWeight: 800 }}
            >
              Bản đồ
            </Button>
          )}
          <Button
            variant={isAuto ? 'contained' : 'outlined'}
            size="small"
            startIcon={<AutoIcon />}
            disabled={mode === 'ai'}
            onClick={() => {
              const nextAuto = !isAuto;
              setIsAuto(nextAuto);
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
            {mode === 'ai' ? 'Tay' : isAuto ? 'Auto' : 'Auto tắt'}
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
            x{speedMultiplier}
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
            {sfxEnabled ? 'Âm' : 'Tắt âm'}
          </Button>

          <Button
            variant="outlined"
            size="small"
            startIcon={<ResetIcon />}
            onClick={() => initMatch(stageIdx, aiChallengeIdx)}
            sx={{
              borderColor: 'rgba(255, 255, 255, 0.16)',
              color: '#cbd5e1',
              fontSize: '0.78rem',
              textTransform: 'none',
              borderRadius: 2,
              '&:hover': { borderColor: 'rgba(255, 255, 255, 0.35)', bgcolor: 'rgba(255, 255, 255, 0.04)' },
            }}
          >
            Lại
          </Button>
        </Box>
      </Box>

      {mode === 'ai' && (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.8, overflowX: 'auto', position: 'absolute', top: 44, left: 8, right: 8, zIndex: 40 }}>
          <Typography variant="caption" fontWeight={900} sx={{ color: '#94a3b8', whiteSpace: 'nowrap', mr: 0.5 }}>
            AI:
          </Typography>
          {AI_CHALLENGES.map((riv, idx) => (
            <Chip
              key={riv.id}
              label={riv.shortLabel}
              onClick={() => setAiChallengeIdx(idx)}
              disabled={matchPhase === 'fighting'}
              aria-label={`${riv.shortLabel} (đối thủ AI)`}
              sx={{
                cursor: 'pointer',
                fontWeight: 900,
                fontSize: '0.72rem',
                height: 28,
                bgcolor: aiChallengeIdx === idx ? '#f59e0b' : 'rgba(15, 23, 42, 0.85)',
                color: aiChallengeIdx === idx ? '#000' : '#fde047',
                border: `1px solid ${aiChallengeIdx === idx ? '#fde047' : 'rgba(250, 204, 21, 0.25)'}`,
                '&:hover': { bgcolor: aiChallengeIdx === idx ? '#f59e0b' : 'rgba(250, 204, 21, 0.15)' },
              }}
            />
          ))}
        </Box>
      )}

      {/* PRE-MATCH READY BAR (Streamlined, Minimal Height, Single-Screen Friendly) */}
      {matchPhase === 'ready' && battleOutcome === 'ongoing' && (
        <Box
          sx={{
            position: 'absolute',
            top: 44,
            left: 8,
            right: 8,
            zIndex: 41,
            p: 0.7,
            px: 1.2,
            borderRadius: 2,
            background: 'linear-gradient(90deg, rgba(15, 23, 42, 0.95) 0%, rgba(30, 58, 138, 0.75) 100%)',
            border: '1.5px solid #38bdf8',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'nowrap',
            gap: 1,
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, minWidth: 0, flex: 1 }}>
            <Typography variant="subtitle2" fontWeight={900} noWrap sx={{ color: '#fde047' }}>
              {currentStageDef.title.split(':')[1]?.trim() || currentStageDef.title}
            </Typography>
            <Chip
              label={
                hasFirstClearReward
                  ? `+${estimatedBattleReward.gold}${estimatedBattleReward.gems ? ` · ${estimatedBattleReward.gems}💎` : ''}`
                  : 'Đánh lại'
              }
              size="small"
              sx={{ height: 20, fontSize: '0.65rem', fontWeight: 900, bgcolor: 'rgba(234, 179, 8, 0.2)', color: '#fde047', flexShrink: 0 }}
            />
          </Box>
          <Typography variant="caption" sx={{ color: '#bae6fd', whiteSpace: 'nowrap' }}>
            ⚡ {currentStamina} · −{battleStaminaCost}
          </Typography>
          {staminaMessage && (
            <Typography role="alert" variant="caption" sx={{ color: '#fecaca', flexBasis: '100%' }}>
              {staminaMessage}
            </Typography>
          )}
          {mode === 'pve' && (
            <Button
              size="small"
              variant="outlined"
              onClick={() => initMatch(stageIdx, aiChallengeIdx, false)}
              sx={{
                py: 0.3,
                px: 1,
                fontSize: '0.74rem',
                borderColor: 'rgba(255, 255, 255, 0.2)',
                color: '#cbd5e1',
                fontWeight: 800,
                textTransform: 'none',
                flexShrink: 0,
              }}
            >
              Đổi địch
            </Button>
          )}
        </Box>
      )}

      {mode === 'pve' && stageIdx === CAMPAIGN_FINAL_BOSS_IDX && (
        <Box
          role="status"
          aria-live="polite"
          sx={{
            position: 'absolute',
            top: 48,
            left: 8,
            zIndex: 41,
            px: 1,
            py: 0.5,
            borderRadius: 2,
            border: `1px solid ${bossAoeCharging ? '#c084fc' : 'rgba(192,132,252,0.42)'}`,
            bgcolor: bossAoeCharging ? 'rgba(126,34,206,0.24)' : 'rgba(76,29,149,0.13)',
          }}
        >
          <Typography variant="subtitle2" fontWeight={900} sx={{ color: '#e9d5ff' }}>
            Boss · Pha {bossPhase}/2
          </Typography>
          <Typography variant="caption" sx={{ color: bossAoeCharging ? '#f3e8ff' : '#c4b5fd' }}>
            {bossAoeCharging ? 'AOE lượt sau' : 'Pha 2 ở 50% HP'}
          </Typography>
        </Box>
      )}

      {matchPhase === 'ready' && battleOutcome === 'ongoing' && (
        <Box
          sx={{
            position: 'absolute',
            left: '50%',
            top: '46%',
            transform: 'translate(-50%, -50%)',
            zIndex: 48,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 0.8,
            pointerEvents: 'none',
          }}
        >
          <Button
            variant="contained"
            onClick={startBattle}
            sx={{
              pointerEvents: 'auto',
              minWidth: 168,
              py: 1.15,
              px: 3.2,
              fontSize: '1.05rem',
              fontWeight: 900,
              borderRadius: 999,
              background: 'linear-gradient(135deg, #22c55e 0%, #16a34a 100%)',
              color: '#04120a',
              boxShadow: '0 0 28px rgba(34, 197, 94, 0.55)',
              textTransform: 'none',
            }}
          >
            Bắt đầu · {battleStaminaCost} ⚡
          </Button>
        </Box>
      )}

      {/* MAIN 3V3 STADIUM STAGE */}
      <Box sx={{ position: 'absolute', inset: 0, display: 'flex' }}>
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
        showTurnHud={matchPhase === 'fighting'}
      />
      </Box>

      {/* VICTORY / DEFEAT BANNER */}
      {battleOutcome !== 'ongoing' && (
        <Box
          sx={{
            position: 'absolute',
            left: '50%',
            top: '42%',
            transform: 'translate(-50%, -50%)',
            zIndex: 50,
            p: 1.2,
            minWidth: 280,
            borderRadius: 2.5,
            textAlign: 'center',
            bgcolor: battleOutcome === 'victory' ? 'rgba(34, 197, 94, 0.16)' : 'rgba(239, 68, 68, 0.16)',
            border: `1.5px solid ${battleOutcome === 'victory' ? '#22c55e' : '#ef4444'}`,
          }}
        >
          <Typography variant="h6" fontWeight={900} sx={{ color: battleOutcome === 'victory' ? '#4ade80' : '#f87171' }}>
            {battleOutcome === 'victory'
              ? lastBattleReward?.firstClear
                ? `Thắng · +${lastBattleReward.gold}`
                : 'Thắng'
              : 'Thua'}
          </Typography>
          {battleOutcome === 'defeat' && (
            <Typography variant="body2" sx={{ color: '#fecaca', mt: 0.6, maxWidth: 320, mx: 'auto' }}>
              {mode === 'ai'
                ? 'Đổi đội rồi thử lại.'
                : suggestDefeatFix(
                    team,
                    (campaignBrief?.team || [])
                      .map((enemy) => BEAST_CATALOG[enemy.speciesId]?.element)
                      .filter((element): element is BeastElement => Boolean(element)),
                  )}
            </Typography>
          )}
          <Box sx={{ display: 'flex', justifyContent: 'center', gap: 1.5, mt: 1.2 }}>
            <Button
              variant="outlined"
              onClick={() => initMatch(stageIdx)}
              sx={{ borderColor: '#38bdf8', color: '#38bdf8', fontWeight: 900 }}
            >
              Đánh lại
            </Button>
            {battleOutcome === 'victory' && stageIdx < CAMPAIGN_STAGES.length - 1 && (
              <Button
                variant="contained"
                onClick={() => {
                  const nextStageIdx = Math.min(CAMPAIGN_STAGES.length - 1, stageIdx + 1);
                  setStageIdx(nextStageIdx);
                  onContinueToStage?.(nextStageIdx);
                }}
                sx={{ bgcolor: '#22c55e', color: '#000', fontWeight: 900 }}
              >
                Ải tiếp
              </Button>
            )}
          </Box>
        </Box>
      )}

      {matchPhase === 'fighting' && battleOutcome === 'ongoing' && (
      <Box
        sx={{
          position: 'absolute',
          left: '50%',
          bottom: 10,
          transform: 'translateX(-50%)',
          zIndex: 40,
          display: 'flex',
          alignItems: 'center',
          gap: 0.6,
          px: 0.7,
          py: 0.45,
          borderRadius: 999,
          bgcolor: 'rgba(9, 14, 23, 0.78)',
          border: '1px solid rgba(255,255,255,0.12)',
          maxWidth: 'min(420px, 94vw)',
        }}
      >
        {activePUnit && (
          <MythicBeastVisual
            speciesId={activePUnit.speciesId}
            element={activePUnit.element}
            stage={activePUnit.stage}
            size={28}
            facingDirection="right"
          />
        )}
        <Box sx={{ display: 'flex', gap: 0.22, mr: 0.2 }}>
          {[1, 2, 3].map((pip) => (
            <Box
              key={pip}
              sx={{
                width: 7,
                height: 7,
                borderRadius: 0.4,
                bgcolor: (activePUnit?.energy || 0) >= pip ? '#eab308' : 'rgba(255,255,255,0.16)',
              }}
            />
          ))}
        </Box>
        <Box sx={{ display: 'flex', gap: 0.45 }}>
          {activePSpecies.skills.map((skill) => {
            const canUse =
              (activePUnit?.energy || 0) >= skill.energyCost &&
              !isTurnLocked &&
              battleOutcome === 'ongoing' &&
              activeUnit.side === 'player';
            const isAoeSkill = skill.targeting === 'all_enemies' || (!skill.targeting && skill.energyCost >= 3);
            const isUlt = skill.energyCost >= 3;
            const isBuff = skill.power === 0;
            return (
              <Button
                key={skill.id}
                disabled={!canUse}
                onClick={() => handleExecuteSkill(skill)}
                onMouseEnter={() => setHoveredSkillType(isAoeSkill ? 'aoe' : isBuff ? 'buff' : 'single')}
                onMouseLeave={() => setHoveredSkillType(null)}
                title={skill.description}
                sx={{
                  minWidth: 72,
                  maxWidth: 92,
                  minHeight: 32,
                  px: 0.7,
                  py: 0.15,
                  borderRadius: 1.2,
                  textTransform: 'none',
                  color: '#f8fafc',
                  border: '1px solid',
                  borderColor: canUse ? (isBuff ? '#22c55e' : isUlt ? '#c084fc' : '#38bdf8') : 'rgba(255,255,255,0.1)',
                  bgcolor: canUse
                    ? isUlt
                      ? 'rgba(168,85,247,0.28)'
                      : isBuff
                        ? 'rgba(34,197,94,0.16)'
                        : 'rgba(56,189,248,0.12)'
                    : 'rgba(255,255,255,0.04)',
                }}
              >
                <Box sx={{ width: '100%', minWidth: 0 }}>
                  <Typography variant="caption" fontWeight={900} noWrap sx={{ display: 'block', fontSize: '0.62rem', lineHeight: 1.15 }}>
                    {skill.name}
                  </Typography>
                  <Typography variant="caption" sx={{ color: '#fde047', fontWeight: 800, fontSize: '0.55rem' }}>
                    {skill.energyCost === 0 ? '+1⚡' : `${skill.energyCost}⚡`}
                  </Typography>
                </Box>
              </Button>
            );
          })}
        </Box>
      </Box>
      )}
    </Box>
  );
};
