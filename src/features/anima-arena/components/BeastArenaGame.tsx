import { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import {
  Box,
  Typography,
  Button,
  Tabs,
  Tab,
  IconButton,
} from '@mui/material';
import {
  SmartToy as BotIcon,
  Refresh as ResetIcon,
  VolumeUp as SoundOnIcon,
  VolumeOff as SoundOffIcon,
} from '@mui/icons-material';
import type { PlayerBeast, BeastSkill, BeastElement, CreatureGroup } from '../types/beast.types';
import { BEAST_CATALOG } from '../services/beastCatalog';
import { resolveTeamSynergy } from '../services/factionTraits';
import {
  applyCleansableStatuses,
  counterReflectDamage,
  createCombatantState,
  calculateDamage,
  acceptEnemyTargetClick,
  pickTauntedLivingIndex,
  resolveSingleEnemyTarget,
  resolveBarrierFraction,
  resolveEffectiveHeal,
  bindCombatantRuntime,
  isBossRageStage,
  shouldEnterBossRage,
  applyBossRageStats,
} from '../services/combatDamageEngine';
import {
  absorbBarrierDamage,
  grantBarrier,
  resolveLifestealForHpDamage,
  tickBarrier,
} from '../services/combatBarrier';
import {
  chooseUsefulCombatSkill,
  isCombatSkillUseful,
  resolveAiOpponentStars,
  resolveCombatTempoMultiplier,
} from '../services/combatActionAI';
import {
  applyBattleStartPassives,
  applyTurnStartPassives,
  handlePostAttackPassives,
  checkFatalRevivePassive,
  handleKillPassive,
} from '../services/passiveTraitEngine';
import { Arena3v3Stage, type CombatBeastUnit, type TurnOrderItem } from './Arena3v3Stage';
import { StageVictoryRewardModal } from './StageVictoryRewardModal';
import { BeastThumbnail } from './BeastThumbnail';
import { beastInventoryService, type UserResources } from '../services/beastInventoryService';
import { suggestDefeatFix } from '../services/rolePlaybook';
import { MAX_STAMINA, resolveBattlePayout, resolveStaminaCost } from '../services/beastEconomy';
import { recordTeamPick, recordTeamWin } from '../services/beastTelemetry';
import { combatAudio } from '../services/combatAudio';
import { fasterSide, livingSideOrder, nextRoundNumber, type SideActor } from '../services/sideTurn';

const MAX_BATTLE_DURATION_MS = 9 * 60 * 1000;

// Procedural Web Audio Engine Dispatcher for 3D Combat Sound Effects & Elements
function playCombatSfx(type: 'attack' | 'hit' | 'ult' | 'buff' | 'victory' | 'defeat' | 'revive' | 'shield', enabled: boolean, element?: BeastElement) {
  if (!enabled) return;
  if (element && (type === 'attack' || type === 'ult')) {
    combatAudio.playElementSkill(element, type === 'ult' ? 'special' : 'physical', type === 'ult');
    return;
  }
  if (type === 'attack') combatAudio.playElementSkill('fire', 'physical', false);
  else if (type === 'hit') combatAudio.playImpact(false);
  else if (type === 'ult') combatAudio.playElementSkill('fire', 'special', true);
  else if (type === 'buff') combatAudio.playBuff();
  else if (type === 'shield') combatAudio.playShield();
  else if (type === 'revive') combatAudio.playRevive();
  else if (type === 'victory') combatAudio.playVictory();
  else if (type === 'defeat') combatAudio.playDefeat();
}

export interface BeastArenaGameProps {
  playerBeast: PlayerBeast;
  team: PlayerBeast[];
  onSwitchActiveBeast: (beast: PlayerBeast) => void;
  resources: UserResources;
  onResourcesUpdated: () => void;
  onOpenGacha: () => void;
  initialStageIdx?: number;
  initialAiChallengeIdx?: number;
  onBackToCampaign?: () => void;
  onContinueToStage?: (stageIdx: number, mode?: 'pve' | 'ai') => void;
  onCombatRouteChange?: (next: { mode: 'pve' | 'ai'; stageIdx: number; aiChallengeIdx: number }) => void;
  initialMode?: 'pve' | 'ai';
}

// Smoothly balanced 8-stage PvE Campaign Map (Lv.1 -> Lv.50) spanning the 5 Groups
import { CAMPAIGN_STAGES, stageEncounter } from '../data/campaignStages';
import { resolveBeastModelUrl } from '../services/beastModelCatalog';
export { CAMPAIGN_STAGES } from '../data/campaignStages';

type CombatVfxTargetGroup = {
  side: 'player' | 'opp';
  indices: number[];
  kind: 'attack' | 'heal' | 'support';
};

// Scripted opponents for the separate AI challenge mode. These are not PvP players.
export const AI_CHALLENGES = [
  {
    id: 0,
    shortLabel: 'ðŸ¥‰ TÃ¢n Binh Kháº£i Â· AI (2 TrÆ°á»›c - 2 Sau)',
    title: 'Thá»­ thÃ¡ch AI 4v4: TÃ¢n Binh Kháº£i',
    theme: 'forest' as const,
    rewardGold: 500,
    rewardGems: 0,
    team: [
      { speciesId: 'aqua_turtle', name: 'Thá»§y Quy', level: 3, stage: 1, rarity: 'Common' as const, formationSlot: 1 },
      { speciesId: 'ember_lizard', name: 'Há»a TÃ­ch', level: 3, stage: 1, rarity: 'Common' as const, formationSlot: 2 },
      { speciesId: 'fox_spirit', name: 'Linh Há»“', level: 3, stage: 1, rarity: 'Common' as const, formationSlot: 4 },
      { speciesId: 'rabbit_moon', name: 'Ngá»c Thá»‘', level: 3, stage: 1, rarity: 'Common' as const, formationSlot: 7 },
    ],
  },
  {
    id: 1,
    shortLabel: 'ðŸ¥ˆ Chiáº¿n TÆ°á»›ng SÆ¡n Â· AI (3 TrÆ°á»›c - 1 Sau)',
    title: 'Thá»­ thÃ¡ch AI 4v4: Chiáº¿n TÆ°á»›ng SÆ¡n',
    theme: 'volcano' as const,
    rewardGold: 750,
    rewardGems: 0,
    team: [
      { speciesId: 'raptor_ancient', name: 'Táº­t Phong Raptor', level: 8, stage: 1, rarity: 'Rare' as const, formationSlot: 0 },
      { speciesId: 'golem_rune', name: 'PhÃ¹ VÄƒn Golem', level: 8, stage: 2, rarity: 'Rare' as const, formationSlot: 1 },
      { speciesId: 'flame_raptor', name: 'Há»a Long', level: 8, stage: 1, rarity: 'Rare' as const, formationSlot: 2 },
      { speciesId: 'gale_falcon', name: 'Æ¯ng GiÃ³', level: 8, stage: 1, rarity: 'Common' as const, formationSlot: 4 },
    ],
  },
  {
    id: 2,
    shortLabel: 'ðŸ¥‡ Huyá»n Ná»¯ BÄƒng TÃ¢m Â· AI (1 TrÆ°á»›c - 3 Sau)',
    title: 'Thá»­ thÃ¡ch AI 4v4: Huyá»n Ná»¯ BÄƒng TÃ¢m',
    theme: 'ocean' as const,
    rewardGold: 1100,
    rewardGems: 0,
    team: [
      { speciesId: 'tidal_tortoise', name: 'Háº£i Quy', level: 16, stage: 2, rarity: 'Rare' as const, formationSlot: 1 },
      { speciesId: 'raptor_frost', name: 'BÄƒng Phong Raptor', level: 16, stage: 2, rarity: 'Rare' as const, formationSlot: 4 },
      { speciesId: 'slime_crystal', name: 'BÄƒng Tinh Slime', level: 15, stage: 2, rarity: 'Rare' as const, formationSlot: 5 },
      { speciesId: 'leviathan_cannon', name: 'Huyá»n VÅ© Tháº§n PhÃ¡o', level: 16, stage: 3, rarity: 'Epic' as const, formationSlot: 6 },
    ],
  },
  {
    id: 3,
    shortLabel: 'ðŸ’Ž Long VÆ°Æ¡ng Kiá»‡t Â· AI (2 TrÆ°á»›c - 2 Sau)',
    title: 'Thá»­ thÃ¡ch AI 4v4: Long VÆ°Æ¡ng Kiá»‡t',
    theme: 'volcano' as const,
    rewardGold: 1800,
    rewardGems: 0,
    team: [
      { speciesId: 'sky_dragon', name: 'Khá»Ÿi NguyÃªn Long Tháº§n', level: 26, stage: 3, rarity: 'Epic' as const, formationSlot: 1 },
      { speciesId: 'obsidian_lynx', name: 'Báº¡ch Há»•', level: 25, stage: 2, rarity: 'Legendary' as const, formationSlot: 2 },
      { speciesId: 'phoenix_solar', name: 'Chu TÆ°á»›c Äiá»ƒu', level: 25, stage: 2, rarity: 'Legendary' as const, formationSlot: 4 },
      { speciesId: 'aurora_elk', name: 'Lá»™c Cá»±c Quang', level: 25, stage: 1, rarity: 'Rare' as const, formationSlot: 7 },
    ],
  },
  {
    id: 4,
    shortLabel: 'ðŸ‘‘ HÆ° KhÃ´ng Ma Äáº¿ Â· AI (2 TrÆ°á»›c - 2 Sau)',
    title: 'Thá»­ thÃ¡ch AI 4v4: HÆ° KhÃ´ng Ma Äáº¿',
    theme: 'void' as const,
    rewardGold: 3000,
    rewardGems: 0,
    team: [
      { speciesId: 'void_emperor', name: 'HÆ° KhÃ´ng SiÃªu Tháº§n', level: 40, stage: 1, rarity: 'Mythic' as const, formationSlot: 1 },
      { speciesId: 'rex_primordial', name: 'Viá»…n Cá»• Báº¡o Long', level: 38, stage: 2, rarity: 'Legendary' as const, formationSlot: 2 },
      { speciesId: 'aberrant_wolf', name: 'Ãm áº¢nh Ma Lang', level: 38, stage: 1, rarity: 'Rare' as const, formationSlot: 4 },
      { speciesId: 'rabbit_battle', name: 'Chiáº¿n Thá»‘ Há»™ Vá»‡', level: 38, stage: 2, rarity: 'Rare' as const, formationSlot: 7 },
    ],
  },
];

function getSquadSynergyMultiplier(units: Array<{ group?: CreatureGroup; element: string }>): number {
  return resolveTeamSynergy(units).atkMult;
}

function isLivingAt(units: CombatBeastUnit[], index: number): boolean {
  const unit = units[index];
  return !!unit && !unit.isFainted && unit.currentHp > 0;
}

function resolveHealTargetIndices(
  skill: BeastSkill,
  units: CombatBeastUnit[],
  actorIndex: number,
): number[] {
  const living = units
    .map((unit, index) => ({ unit, index }))
    .filter(({ unit }) => !unit.isFainted && unit.currentHp > 0);
  if (!skill.healPercent) return [];
  if (skill.healTarget === 'self') {
    return living.some(({ index }) => index === actorIndex) ? [actorIndex] : [];
  }
  if (skill.healTarget === 'lowest_hp_ally') {
    const missing = living.filter(({ unit }) => unit.currentHp < unit.maxHp);
    const lowest = missing.sort((a, b) => a.unit.currentHp / a.unit.maxHp - b.unit.currentHp / b.unit.maxHp)[0];
    return lowest ? [lowest.index] : [];
  }
  return living.map(({ index }) => index);
}

function resolveSupportTargetIndices(
  skill: BeastSkill,
  units: CombatBeastUnit[],
  actorIndex: number,
): number[] {
  const livingIndices = units.flatMap((unit, index) => !unit.isFainted && unit.currentHp > 0 ? [index] : []);
  const targets = new Set<number>();
  if (skill.effectType === 'barrier' || skill.effectType === 'atk_up' || skill.effectType === 'cleanse') {
    livingIndices.forEach((index) => targets.add(index));
  }
  if (skill.effectType === 'taunt' || skill.effectType === 'counter') targets.add(actorIndex);
  resolveHealTargetIndices(skill, units, actorIndex).forEach((index) => targets.add(index));
  if (targets.size === 0 && isLivingAt(units, actorIndex)) targets.add(actorIndex);
  return [...targets];
}

function markActiveActor(
  players: CombatBeastUnit[],
  opps: CombatBeastUnit[],
  actor: SideActor | null,
) {
  players.forEach((unit, index) => {
    unit.atb = actor?.side === 'player' && actor.index === index ? 100 : 0;
  });
  opps.forEach((unit, index) => {
    unit.atb = actor?.side === 'opp' && actor.index === index ? 100 : 0;
  });
}

function computeStatusIcons(u: CombatBeastUnit): string[] {
  const icons: string[] = [];
  if (u.barrierHp > 0) icons.push('ðŸ›¡ï¸');
  if (u.atkUpTurnsLeft > 0) icons.push('âš”ï¸');
  if (u.defBreakTurnsLeft > 0) icons.push('ðŸ’”');
  if (u.burnTurnsLeft > 0) icons.push('ðŸ”¥');
  if (u.freezeTurnsLeft > 0) icons.push('â„ï¸');
  if (u.isStunned) icons.push('âš¡');
  if (u.tauntTurnsLeft > 0) icons.push('ðŸª§');
  if (u.markTurnsLeft > 0) icons.push('ðŸŽ¯');
  if (u.counterTurnsLeft > 0) icons.push('â†©ï¸');
  return icons;
}

export const BeastArenaGame: React.FC<BeastArenaGameProps> = ({
  team,
  onResourcesUpdated,
  initialStageIdx = 0,
  initialAiChallengeIdx = 0,
  onBackToCampaign,
  onContinueToStage,
  onCombatRouteChange,
  initialMode = 'pve',
}) => {
  const [mode, setMode] = useState<'pve' | 'ai'>(initialMode);
  const [stageIdx, setStageIdx] = useState(initialStageIdx);
  const [unlockedStageIdx, setUnlockedStageIdx] = useState<number>(() =>
    beastInventoryService.getUnlockedStageIdx()
  );
  const [matchPhase, setMatchPhase] = useState<'ready' | 'fighting' | 'finished'>('ready');
  const [aiChallengeIdx, setAiChallengeIdx] = useState(() =>
    Math.max(0, Math.min(initialAiChallengeIdx, AI_CHALLENGES.length - 1))
  );
  const [isAuto, setIsAuto] = useState<boolean>(() => {
    try {
      return localStorage.getItem('anima_arena_auto_combat') !== 'false';
    } catch {
      return true;
    }
  });

  const handleToggleAuto = () => {
    setIsAuto((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('anima_arena_auto_combat', String(next));
      } catch {
        // ignore
      }
      return next;
    });
  };
  const [speedMultiplier, setSpeedMultiplier] = useState<1 | 2>(1);
  const [sfxEnabled, setSfxEnabled] = useState(() => !combatAudio.getMuted());
  const [turnNumber, setTurnNumber] = useState(1);
  const [turnStep, setTurnStep] = useState(0); // Increments every turn transition to drive continuous Auto

  const [playerUnits, setPlayerUnits] = useState<CombatBeastUnit[]>([]);
  const [oppUnits, setOppUnits] = useState<CombatBeastUnit[]>([]);
  const [activeUnit, setActiveUnit] = useState<{ side: 'player' | 'opp'; index: number }>({ side: 'player', index: 0 });
  const [selectedTargetIdx, setSelectedTargetIdx] = useState<number>(0);

  const [roundSide, setRoundSide] = useState<'player' | 'opp'>('player');
  const [pendingActors, setPendingActors] = useState<SideActor[]>([]);
  const roundSideRef = useRef<'player' | 'opp'>('player');
  const openingSideRef = useRef<'player' | 'opp'>('player');
  const pendingRef = useRef<SideActor[]>([]);
  const handleExecuteSkillRef = useRef<((skill: BeastSkill) => void) | null>(null);
  const runBotTurnRef = useRef<((botIdx: number) => void) | null>(null);
  const rememberQueue = (side: 'player' | 'opp', pending: SideActor[]) => {
    roundSideRef.current = side;
    pendingRef.current = pending;
    setRoundSide(side);
    setPendingActors(pending);
  };

  const actingPlayer = activeUnit.side === 'player'
    ? playerUnits[activeUnit.index]
    : playerUnits
      .filter((unit) => !unit.isFainted && unit.currentHp > 0)
      .sort((a, b) => b.spd - a.spd)[0];

  const chooseEnemyTarget = (idx: number) => {
    if (!acceptEnemyTargetClick(actingPlayer?.role || 'fighter', idx, oppUnits)) return;
    setSelectedTargetIdx(idx);
  };

  useEffect(() => {
    if (activeUnit.side !== 'player') return;
    const actor = playerUnits[activeUnit.index];
    if (!actor) return;
    const locked = resolveSingleEnemyTarget(actor.role, selectedTargetIdx, oppUnits);
    if (locked !== -1 && locked !== selectedTargetIdx) setSelectedTargetIdx(locked);
  }, [activeUnit.side, activeUnit.index, playerUnits, oppUnits, selectedTargetIdx]);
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
    targetGroups?: CombatVfxTargetGroup[];
    durationMs?: number;
    id: number;
  } | null>(null);

  const [combatLogs, setCombatLogs] = useState<string[]>([]);
  const [showEventLog, setShowEventLog] = useState(false);
  const [isTurnLocked, setIsTurnLocked] = useState(false);
  const [battleOutcome, setBattleOutcome] = useState<'ongoing' | 'victory' | 'defeat' | 'timeout'>('ongoing');
  const terminalOutcomeRef = useRef(false);
  const [lastBattleReward, setLastBattleReward] = useState<{
    gold: number;
    gems: number;
    firstClear: boolean;
    exp?: number;
    dailyGems?: number;
    dailyGemLimitReached?: boolean;
  } | null>(null);
  const [staminaMessage, setStaminaMessage] = useState('');
  const [currentStamina, setCurrentStamina] = useState(() => beastInventoryService.getResources().stamina ?? MAX_STAMINA);
  const [bossPhase, setBossPhase] = useState<1 | 2>(1);
  const [bossAoeCharging, setBossAoeCharging] = useState(false);


  useEffect(() => {
    setStageIdx(initialStageIdx);
  }, [initialStageIdx]);

  useEffect(() => {
    setMode(initialMode);
  }, [initialMode]);

  useEffect(() => {
    setAiChallengeIdx(Math.max(0, Math.min(initialAiChallengeIdx, AI_CHALLENGES.length - 1)));
  }, [initialAiChallengeIdx]);

  useEffect(() => {
    if (matchPhase !== 'fighting' || battleOutcome !== 'ongoing') return undefined;
    const timeout = window.setTimeout(() => {
      if (terminalOutcomeRef.current) return;
      terminalOutcomeRef.current = true;
      combatAudio.stopBattleBgm();
      setMatchPhase('finished');
      setBossAoeCharging(false);
      setBattleOutcome('timeout');
      setIsTurnLocked(false);
      setCombatLogs((prev) => ['â±ï¸ Háº¿t thá»i gian: tráº­n Ä‘áº¥u khÃ´ng Ä‘Æ°á»£c tÃ­nh lÃ  vÆ°á»£t áº£i.', ...prev]);
    }, MAX_BATTLE_DURATION_MS);
    return () => window.clearTimeout(timeout);
  }, [matchPhase, battleOutcome]);

  const syncCombatRoute = (next: { mode: 'pve' | 'ai'; stageIdx: number; aiChallengeIdx: number }) => {
    if (onCombatRouteChange) {
      onCombatRouteChange(next);
      return;
    }
    setMode(next.mode);
    setStageIdx(next.stageIdx);
    setAiChallengeIdx(Math.max(0, Math.min(next.aiChallengeIdx, AI_CHALLENGES.length - 1)));
  };

  // Team Synergy Bonus Calculation (Group + Element)
  const teamSynergy = useMemo(() => {
    return resolveTeamSynergy(
      team.map((beast) => {
        const species = BEAST_CATALOG[beast.speciesId];
        return { group: species?.group, element: species?.element || 'fire' };
      }),
    );
  }, [team]);

  // Helper to strictly ensure 3 player beasts in all scenarios
  const resolveActiveTeam = (): PlayerBeast[] => {
    const preferred = team.length > 0 ? team : beastInventoryService.getActiveTeam();
    return beastInventoryService.fillTeamForBattle(preferred);
  };

  const initMatch = useCallback((targetStageIdx = stageIdx, targetAiChallengeIdx = aiChallengeIdx, autoStart = false) => {
    terminalOutcomeRef.current = false;
    setStaminaMessage('');
    setCurrentStamina(beastInventoryService.getResources().stamina ?? MAX_STAMINA);
    const stageDef =
      mode === 'ai'
        ? AI_CHALLENGES[Math.min(targetAiChallengeIdx, AI_CHALLENGES.length - 1)]
        : CAMPAIGN_STAGES[Math.min(targetStageIdx, CAMPAIGN_STAGES.length - 1)];
    const oppTeamTemplate = ('kind' in stageDef ? stageEncounter(stageDef) : stageDef.team.map((unit, index) => ({ ...unit, formationSlot: 'formationSlot' in unit && typeof unit.formationSlot === 'number' ? unit.formationSlot : index, visualScale: 1 }))).filter((unit) => Boolean(resolveBeastModelUrl(unit.speciesId)));

    const activeSlots = beastInventoryService.getActiveTeamSlots();
    const activeTeam = activeSlots.filter((beast): beast is PlayerBeast => Boolean(beast));
    const aiOpponentAverageLevel = oppTeamTemplate.reduce((sum, unit) => sum + unit.level, 0) / Math.max(1, oppTeamTemplate.length);
    const aiPlayerAverageLevel = activeTeam.reduce((sum, unit) => sum + unit.level, 0) / Math.max(1, activeTeam.length);
    const aiNormalizedLevel = Math.max(1, Math.round((aiOpponentAverageLevel + aiPlayerAverageLevel) / 2));
    const newPUnits: CombatBeastUnit[] = activeSlots.flatMap((beast, formationSlot) => {
      if (!beast) return [];
      const b = beast;
      const idx = formationSlot;
      const battleBeast = mode === 'ai' ? { ...b, level: aiNormalizedLevel } : b;
      const s = BEAST_CATALOG[battleBeast.speciesId] || BEAST_CATALOG.ember_lizard;
      const baseState = createCombatantState(battleBeast);
      const boostedHp = Math.round(baseState.maxHp * teamSynergy.hpMult);
      const startBarrier = Math.round(boostedHp * ((s.role === 'tank' ? 0.15 : 0) + teamSynergy.startBarrierPercent));
      const initialBarrier = grantBarrier(0, boostedHp, startBarrier, 0);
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
        barrierHp: initialBarrier.barrierHp,
        barrierTurnsLeft: initialBarrier.barrierTurnsLeft,
        energy: Math.min(3, (s.role === 'controller' ? 2 : 1) + teamSynergy.bonusEnergy),
        isShiny: b.isShiny,
        isFainted: false,
        burnTurnsLeft: 0,
        freezeTurnsLeft: 0,
        isStunned: false,
        atkUpTurnsLeft: 0,
        defBreakTurnsLeft: 0,
        tauntTurnsLeft: 0,
        markTurnsLeft: 0,
        counterTurnsLeft: 0,
        statusIcons: startBarrier > 0 ? ['ðŸ›¡ï¸'] : [],
        equippedRune: b.equippedRune,
        bond: b.bond,
        formationSlot: idx,
      };
      return unit;
    });

    // Build 3 opponent units from the stage preview team.
    const stageKind = 'kind' in stageDef ? stageDef.kind : 'normal';
    const isBossOrElite = stageKind === 'boss' || stageKind === 'final' || stageKind === 'elite';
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
        stage: s.stage,
        rarity: s.rarity,
        level: effectiveLv,
        stars: mode === 'ai'
          ? resolveAiOpponentStars(
              activeTeam,
              Math.min(5, Math.floor(effectiveLv / 15) + 1),
            )
          : Math.min(5, Math.floor(effectiveLv / (isBossOrElite ? 12 : 15)) + 1),
        spd,
        atb: 0,
        currentHp: hp,
        maxHp: hp,
        barrierHp: 0,
        barrierTurnsLeft: 0,
        energy: 1,
        isShiny: (idx === 0 && (mode === 'ai' ? targetAiChallengeIdx >= 2 : targetStageIdx >= 5)) || Math.random() < 0.15,
        isFainted: false,
        burnTurnsLeft: 0,
        freezeTurnsLeft: 0,
        isStunned: false,
        atkUpTurnsLeft: 0,
        defBreakTurnsLeft: 0,
        tauntTurnsLeft: 0,
        markTurnsLeft: 0,
        counterTurnsLeft: 0,
        statusIcons: [],
        equippedRune: enemyRune,
        formationSlot: 'formationSlot' in t ? t.formationSlot : idx,
        visualScale: 'visualScale' in t ? t.visualScale : 1,
      };
    });

    if (mode === 'ai') {
      const opponentSynergy = resolveTeamSynergy(newOUnits);
      newOUnits.forEach((unit) => {
        unit.maxHp = Math.round(unit.maxHp * opponentSynergy.hpMult);
        unit.currentHp = unit.maxHp;
        unit.energy = Math.min(3, unit.energy + opponentSynergy.bonusEnergy);
        if (opponentSynergy.startBarrierPercent > 0) {
          Object.assign(
            unit,
            grantBarrier(
              unit.barrierHp,
              unit.maxHp,
              Math.round(unit.maxHp * opponentSynergy.startBarrierPercent),
              unit.barrierTurnsLeft,
            ),
          );
        }
      });
    }

    // Apply Battle Start Passive Traits (Shields, Speed boosts, Team Auras)
    const { updatedPlayers, updatedOpps, logs: passiveStartLogs } = applyBattleStartPassives(newPUnits, newOUnits);

    const firstSide = fasterSide(updatedPlayers, updatedOpps);
    const opening = livingSideOrder(firstSide === 'player' ? updatedPlayers : updatedOpps, firstSide);
    const firstActor = opening[0] ?? { side: 'player' as const, index: 0 };
    openingSideRef.current = firstSide;
    markActiveActor(updatedPlayers, updatedOpps, firstActor);
    rememberQueue(firstSide, opening.slice(1));

    setPlayerUnits(updatedPlayers);
    setOppUnits(updatedOpps);
    setSelectedTargetIdx(0);
    setTurnNumber(1);
    setTurnStep(0);
    setActiveUnit(firstActor);
    setBattleOutcome('ongoing');
    setBossPhase(1);
    setBossAoeCharging(false);
    setMatchPhase(autoStart ? 'fighting' : 'ready');
    setIsTurnLocked(false);
    setCombatLogs([`${stageDef.title}`, ...passiveStartLogs]);
  }, [stageIdx, aiChallengeIdx, mode, teamSynergy]);

  const teamSignature = useMemo(() => team.map((t) => `${t.instanceId}_${t.level}_${t.stars}`).join(','), [team]);

  useEffect(() => {
    initMatch(stageIdx, aiChallengeIdx);
  }, [stageIdx, aiChallengeIdx, mode, teamSignature, initMatch]);

  const turnOrderQueue = useMemo<TurnOrderItem[]>(() => {
    const describe = (actor: SideActor, isCurrent: boolean): TurnOrderItem | null => {
      const unit = (actor.side === 'player' ? playerUnits : oppUnits)[actor.index];
      if (!unit || unit.isFainted || unit.currentHp <= 0) return null;
      return {
        side: actor.side,
        index: actor.index,
        name: unit.name,
        speciesId: unit.speciesId,
        element: unit.element,
        spd: unit.spd,
        isCurrent,
      };
    };
    const current = describe(activeUnit, true);
    const rest = pendingActors
      .filter((actor) => actor.side === roundSide)
      .map((actor) => describe(actor, false))
      .filter((item): item is TurnOrderItem => item !== null);
    const otherSide = roundSide === 'player' ? 'opp' : 'player';
    const otherUnits = otherSide === 'player' ? playerUnits : oppUnits;
    const other = livingSideOrder(otherUnits, otherSide)
      .map((actor) => describe(actor, false))
      .filter((item): item is TurnOrderItem => item !== null);
    return [current, ...rest, ...other].filter((item): item is TurnOrderItem => item !== null);
  }, [playerUnits, oppUnits, activeUnit, pendingActors, roundSide]);

  // Reactive Bot Turn & Continuous Uninterrupted Auto-Battle Driver (Only runs during 'fighting' phase!)
  useEffect(() => {
    if (matchPhase !== 'fighting' || battleOutcome !== 'ongoing' || isTurnLocked) return;

    if (activeUnit.side === 'opp') {
      const delay = speedMultiplier === 2 ? 220 : 450;
      const timer = setTimeout(() => {
        runBotTurnRef.current?.(activeUnit.index);
      }, delay);
      return () => clearTimeout(timer);
    }

    if (activeUnit.side === 'player' && isAuto) {
      const currentP = playerUnitsRef.current;
      const pUnit = currentP[activeUnit.index];
      if (!pUnit || pUnit.isFainted || pUnit.currentHp <= 0) return;

      const s = BEAST_CATALOG[pUnit.speciesId] || BEAST_CATALOG.ember_lizard;
      const affordable = s.skills.filter((sk) => sk.energyCost <= pUnit.energy);
      const chosenSkill =
        chooseUsefulCombatSkill(affordable, currentP, oppUnitsRef.current, activeUnit.index) ||
        s.skills[0];

      const delay = speedMultiplier === 2 ? 220 : 450;
      const timer = setTimeout(() => {
        handleExecuteSkillRef.current?.(chosenSkill);
      }, delay);
      return () => clearTimeout(timer);
    }
  }, [matchPhase, turnStep, activeUnit.side, activeUnit.index, battleOutcome, isTurnLocked, isAuto, speedMultiplier]);

  // Each living beast on one side acts once, fastest first. The other side starts only after that side is done.
  const advanceTurn = (
    nextP: CombatBeastUnit[],
    nextO: CombatBeastUnit[],
    _justActedSide: 'player' | 'opp',
    _justActedIdx: number
  ) => {
    if (terminalOutcomeRef.current) return;
    const allODead = nextO.every((u) => u.isFainted || u.currentHp <= 0);
    if (allODead) {
      terminalOutcomeRef.current = true;
      combatAudio.stopBattleBgm();
      playCombatSfx('victory', sfxEnabled);
      setMatchPhase('finished');
      setBossAoeCharging(false);
      setBattleOutcome('victory');
      setIsTurnLocked(false);
      recordTeamWin(nextP.map((unit) => unit.speciesId));

      const stageDef =
        mode === 'ai'
          ? AI_CHALLENGES[Math.min(aiChallengeIdx, AI_CHALLENGES.length - 1)]
          : CAMPAIGN_STAGES[Math.min(stageIdx, CAMPAIGN_STAGES.length - 1)];

      const rewardIdx = mode === 'ai' ? aiChallengeIdx : stageIdx;
      const firstClear = beastInventoryService.claimFirstClearReward(mode, rewardIdx);
      if (mode === 'pve') beastInventoryService.markStageCleared(stageIdx);
      const stageKind = 'kind' in stageDef ? stageDef.kind : 'normal';
      const dailyGemReward =
        mode === 'pve' && !firstClear
          ? beastInventoryService.claimDailyReplayGemReward(stageKind)
          : null;
      const payout = resolveBattlePayout({
        mode,
        firstClear,
        kind: stageKind,
        listedGold: stageDef.rewardGold,
        listedGems: stageDef.rewardGems,
      });
      payout.gems += dailyGemReward?.gems ?? 0;
      setLastBattleReward({
        gold: payout.gold,
        gems: payout.gems,
        firstClear,
        exp: payout.exp,
        dailyGems: dailyGemReward?.gems,
        dailyGemLimitReached: dailyGemReward?.limitReached,
      });
      beastInventoryService.applyBattlePayout(payout);
      nextP.forEach((u) => {
        beastInventoryService.addExpToBeast(u.instanceId, payout.exp);
      });
      onResourcesUpdated();
      setCurrentStamina(beastInventoryService.getResources().stamina ?? MAX_STAMINA);

      // Unlock only after recording this stage's first clear, preserving its reward claim.
      if (mode === 'pve' && stageIdx >= unlockedStageIdx && stageIdx < CAMPAIGN_STAGES.length - 1) {
        const nextUnlocked = beastInventoryService.unlockStageIdx(stageIdx + 1);
        setUnlockedStageIdx(nextUnlocked);
      }

      setCombatLogs((prev) => [
        `+${payout.exp} EXP${payout.gold ? ` Â· +${payout.gold} vÃ ng` : ''}${payout.gems ? ` Â· +${payout.gems}ðŸ’Ž` : ''}`,
        ...prev,
      ]);
      return;
    }

    const allPDead = nextP.every((u) => u.isFainted || u.currentHp <= 0);
    if (allPDead) {
      terminalOutcomeRef.current = true;
      combatAudio.stopBattleBgm();
      playCombatSfx('defeat', sfxEnabled);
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

    const stageKind = mode === 'pve' ? CAMPAIGN_STAGES[Math.min(stageIdx, CAMPAIGN_STAGES.length - 1)]?.kind : undefined;
    if (mode === 'pve' && isBossRageStage(stageKind)) {
      const leader = nextO.find((unit) => !unit.isFainted && unit.currentHp > 0) || nextO[0];
      const hpRatio = leader && leader.maxHp > 0 ? leader.currentHp / leader.maxHp : 1;
      if (leader && shouldEnterBossRage(hpRatio, bossPhase)) {
        const raging = applyBossRageStats(leader);
        const idx = nextO.findIndex((unit) => unit.instanceId === leader.instanceId);
        if (idx !== -1) nextO[idx] = raging;
        setOppUnits([...nextO]);
        setBossPhase(2);
        setCombatLogs((prev) => [
          `ðŸ’¢ ${leader.name} bÆ°á»›c vÃ o pha 2: tÄƒng tá»‘c, khiÃªn, tá»¥ Ä‘Ã²n diá»‡n rá»™ng.`,
          ...prev,
        ]);
      }
    }

    const unitsOf = (side: 'player' | 'opp') => (side === 'player' ? nextP : nextO);
    const previous = roundSideRef.current;
    let side = previous;
    let queue = pendingRef.current.filter((actor) => isLivingAt(unitsOf(actor.side), actor.index) && actor.side === side);
    let nextActor = queue.shift() ?? null;
    if (!nextActor) {
      side = side === 'player' ? 'opp' : 'player';
      queue = livingSideOrder(unitsOf(side), side);
      nextActor = queue.shift() ?? null;
    }
    if (nextActor) {
      if (side === openingSideRef.current && previous !== openingSideRef.current) {
        [...nextP, ...nextO].forEach((unit) => {
          if (unit.barrierTurnsLeft <= 0) return;
          Object.assign(unit, tickBarrier(unit.barrierHp, unit.barrierTurnsLeft));
          unit.statusIcons = computeStatusIcons(unit);
        });
      }
      setTurnNumber((current) => nextRoundNumber(current, previous, side, openingSideRef.current));
      markActiveActor(nextP, nextO, nextActor);
      rememberQueue(side, queue);
      setActiveUnit(nextActor);
    }

    setPlayerUnits([...nextP]);
    setOppUnits([...nextO]);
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
    if (!isCombatSkillUseful(skill, currentP, currentO, pIdx)) {
      setCombatLogs((prev) => [`[${skill.name}] khÃ´ng cáº§n dÃ¹ng lÃºc nÃ y: chÆ°a cÃ³ Ä‘á»“ng minh cáº§n há»— trá»£.`, ...prev]);
      return;
    }

    setIsTurnLocked(true);

    actor.tauntTurnsLeft = Math.max(0, actor.tauntTurnsLeft - 1);
    actor.counterTurnsLeft = Math.max(0, actor.counterTurnsLeft - 1);
    actor.markTurnsLeft = Math.max(0, actor.markTurnsLeft - 1);
    actor.atkUpTurnsLeft = Math.max(0, actor.atkUpTurnsLeft - 1);
    actor.defBreakTurnsLeft = Math.max(0, actor.defBreakTurnsLeft - 1);

    // Burn tick on Player unit at turn start
    if (actor.burnTurnsLeft > 0) {
      const burnDmg = Math.max(1, Math.round(actor.maxHp * 0.08));
      actor.currentHp = Math.max(0, actor.currentHp - burnDmg);
      actor.burnTurnsLeft -= 1;
      setCombatLogs((prev) => [`ðŸ”¥ ${actor.name} chá»‹u ${burnDmg} sÃ¡t thÆ°Æ¡ng ThiÃªu Ä‘á»‘t!`, ...prev]);
      if (actor.currentHp <= 0) {
        actor.isFainted = true;
        actor.statusIcons = computeStatusIcons(actor);
        currentP[pIdx] = actor;
        setPlayerUnits([...currentP]);
        advanceTurn(currentP, currentO, 'player', pIdx);
        return;
      }
    }
    actor.statusIcons = computeStatusIcons(actor);

    // Turn Start Passive (rain_dish heal, lightning_rod SPD stack)
    const turnPassive = applyTurnStartPassives(actor);
    Object.assign(actor, turnPassive.unit);
    if (turnPassive.log) {
      setCombatLogs((prev) => [turnPassive.log!, ...prev]);
    }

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
        text: 'â„ï¸ Bá»Š ÄÃ“NG BÄ‚NG / CHOÃNG!',
        color: '#38bdf8',
        id: Date.now(),
      });
      setCombatLogs((prev) => [`â„ï¸ ${actor.name} bá»‹ khá»‘ng cháº¿ máº¥t lÆ°á»£t!`, ...prev]);
      setTimeout(() => advanceTurn(currentP, currentO, 'player', pIdx), 450);
      return;
    }

    // Single-target lock. Taunt overrides. Non-piercing roles stay on the living vanguard.
    const tIdx = resolveSingleEnemyTarget(actor.role, selectedTargetIdx, currentO);
    if (tIdx === -1) return;
    if (tIdx !== selectedTargetIdx) setSelectedTargetIdx(tIdx);

    // Update energy
    actor.energy = skill.energyCost === 0 ? Math.min(3, actor.energy + 1) : actor.energy - skill.energyCost;
    currentP[pIdx] = actor;

    // Support Role Passive: Heal lowest-HP living ally for 5% Max HP at start of action with Grievous Wounds check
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
        const ally = currentP[lowestAllyIdx];
        const rawHeal = Math.round(ally.maxHp * 0.05);
        const healAmt = resolveEffectiveHeal(ally.currentHp, ally.maxHp, rawHeal, ally.burnTurnsLeft > 0 || ally.markTurnsLeft > 0);
        currentP[lowestAllyIdx] = {
          ...ally,
          currentHp: Math.min(ally.maxHp, ally.currentHp + healAmt),
        };
        setCombatLogs((prev) => [
          `ðŸ’– Ná»™i táº¡i Há»— Trá»£: [${actor.name}] há»“i phá»¥c +${healAmt} HP cho [${ally.name}]!`,
          ...prev,
        ]);
      }
    }

    const isStatusBuff = skill.power === 0;
    const isAoe = skill.targeting === 'all_enemies';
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

    if (!isStatusBuff) setAttackingUnit({ side: 'player', index: pIdx });
    const healTargetIndices = resolveHealTargetIndices(skill, currentP, pIdx);
    const targetGroups: CombatVfxTargetGroup[] = isStatusBuff
      ? [{ side: 'player', indices: resolveSupportTargetIndices(skill, currentP, pIdx), kind: 'support' }]
      : [
          { side: 'opp', indices: isAoe ? currentO.flatMap((unit, index) => isLivingAt(currentO, index) ? [index] : []) : [tIdx], kind: 'attack' },
          ...(skill.effectType === 'lifesteal' ? [{ side: 'player' as const, indices: [pIdx], kind: 'heal' as const }] : []),
          ...(skill.healPercent && healTargetIndices.length ? [{ side: 'player' as const, indices: healTargetIndices, kind: 'heal' as const }] : []),
        ];
    setActiveVfx({
      type: skill.element,
      fromSide: 'player',
      fromIdx: pIdx,
      toIdx: isStatusBuff ? pIdx : tIdx,
      isAoe,
      isHeal: isStatusBuff,
      skillStyle,
      targetGroups,
      durationMs: speedMultiplier === 2 ? (isAoe ? 380 : 300) : (isAoe ? 720 : 640),
      id: Date.now(),
    });
    setFloatingText({
      targetSide: isStatusBuff ? 'player' : 'opp',
      targetIdx: isStatusBuff ? pIdx : tIdx,
      text: skill.name,
      color: '#fde047',
      isCrit: false,
      id: Date.now(),
    });

    const animDelay = speedMultiplier === 2 ? 420 : 880;

    setTimeout(() => {
      setAttackingUnit(null);

      // CASE A: Non-damaging support skills (power === 0)
      if (isStatusBuff) {
        const livingAllies = currentP.filter((ally) => !ally.isFainted && ally.currentHp > 0);
        if (skill.effectType === 'barrier') {
          const fraction = resolveBarrierFraction(skill) || 0.28;
          livingAllies.forEach((ally) => {
            Object.assign(
              ally,
              grantBarrier(
                ally.barrierHp,
                ally.maxHp,
                Math.round(ally.maxHp * fraction),
                ally.barrierTurnsLeft,
                skill.effectDuration ?? 2,
              ),
            );
          });
        }
        if (skill.effectType === 'atk_up') {
          livingAllies.forEach((ally) => { ally.atkUpTurnsLeft = skill.effectDuration ?? 3; });
        }
        if (skill.effectType === 'cleanse') {
          currentP.forEach((ally, idx) => {
            if (!ally.isFainted && ally.currentHp > 0) {
              currentP[idx] = applyCleansableStatuses(ally);
            }
          });
        }
        if (skill.effectType === 'taunt') {
          actor.tauntTurnsLeft = skill.effectDuration ?? 2;
          currentP[pIdx] = actor;
        }
        if (skill.effectType === 'counter') {
          actor.counterTurnsLeft = skill.effectDuration ?? 2;
          currentP[pIdx] = actor;
        }
        if (skill.healPercent) {
          healTargetIndices.forEach((index) => {
            const ally = currentP[index];
            const raw = Math.round((ally.maxHp * skill.healPercent!) / 100);
            const effective = resolveEffectiveHeal(ally.currentHp, ally.maxHp, raw, ally.burnTurnsLeft > 0 || ally.markTurnsLeft > 0);
            ally.currentHp = Math.min(ally.maxHp, ally.currentHp + effective);
            ally.statusIcons = computeStatusIcons(ally);
          });
        }
        livingAllies.forEach((ally) => { ally.statusIcons = computeStatusIcons(ally); });

        setPlayerUnits([...currentP]);
        setFloatingText({
          targetSide: 'player',
          targetIdx: pIdx,
          text: [
            skill.healPercent ? 'Há»’I MÃU' : '',
            skill.effectType === 'barrier' ? 'KHIÃŠN' : '',
            skill.effectType === 'atk_up' ? 'TÄ‚NG CÃ”NG' : '',
            skill.effectType === 'cleanse' ? 'Gá»˜T Rá»¬A' : '',
            skill.effectType === 'taunt' ? 'KHIÃŠU KHÃCH' : '',
            skill.effectType === 'counter' ? 'PHáº¢N ÄÃ’N' : '',
          ].filter(Boolean).join(' + ') || 'Há»– TRá»¢',
          color: '#38bdf8',
          isCrit: true,
          id: Date.now(),
        });
        setCombatLogs((prev) => [`âœ¨ ${actor.name} thi triá»ƒn [${skill.name}] há»— trá»£ Ä‘á»™i hÃ¬nh 3v3!`, ...prev]);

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
        bond: actor.bond ?? 60,
        currentHp: actor.currentHp,
        energy: actor.energy,
        equippedSkillIds: [],
        equippedRune: actor.equippedRune,
      });
      bindCombatantRuntime(attackerState, actor);
      attackerState.atkMultiplier =
        (actor.atkUpTurnsLeft > 0 ? 1.35 : 1.0) *
        teamSynergy.atkMult *
        resolveCombatTempoMultiplier(turnNumber);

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
        bindCombatantRuntime(defenderState, enemy);
        defenderState.defMultiplier = enemy.defBreakTurnsLeft > 0 ? 0.65 : 1.0;
        defenderState.markTurnsLeft = enemy.markTurnsLeft;
        defenderState.firstHitTaken = enemy.firstHitTaken;
        defenderState.hasLunarAuraAlly = currentO.some((o) => !o.isFainted && (o.passiveId === 'lunar_aura' || o.speciesId.includes('rabbit_battle')));
        attackerState.hasAncientAlly = currentP.some((p) => !p.isFainted && p.group === 'ancient');
        attackerState.hasPressureGodEnemy = currentO.some((o) => !o.isFainted && (o.passiveId === 'pressure_god' || o.speciesId === 'void_emperor'));
        defenderState.tenacityGuardUsed = Boolean(enemy.passiveUsedOnce?.tenacityGuard);

        const dmgRes = calculateDamage(attackerState, defenderState, skill);
        if (dmgRes.oneShotSaved) {
          enemy.passiveUsedOnce = { ...(enemy.passiveUsedOnce || {}), tenacityGuard: true };
        }
        let dmg = dmgRes.finalDamage;
        enemy.firstHitTaken = true;

        // Absorb with enemy barrier first
        const hpBeforeDamage = enemy.currentHp;
        const barrierResult = absorbBarrierDamage(enemy.barrierHp || 0, enemy.barrierTurnsLeft || 0, dmg);
        enemy.barrierHp = barrierResult.barrierHp;
        enemy.barrierTurnsLeft = barrierResult.barrierTurnsLeft;
        dmg = barrierResult.remainingDamage;
        enemy.currentHp = Math.max(0, enemy.currentHp - dmg);
        const hpDamage = hpBeforeDamage - enemy.currentHp;
        totalLifeSteal += resolveLifestealForHpDamage(
          dmgRes.lifestealHealed ?? 0,
          dmgRes.finalDamage,
          hpDamage,
        );

        // Check the lethal revive passive.
        if (enemy.currentHp <= 0) {
          const reviveCheck = checkFatalRevivePassive(enemy);
          if (reviveCheck.survived) {
            enemy.currentHp = reviveCheck.revivedHp;
            enemy.isFainted = false;
            enemy.passiveUsedOnce = reviveCheck.updatedUnit.passiveUsedOnce;
            if (reviveCheck.log) setCombatLogs((prev) => [reviveCheck.log!, ...prev]);
          } else {
            enemy.isFainted = true;
            // Killer trigger (shadow_frenzy)
            const killResult = handleKillPassive(actor);
            actor.energy = killResult.updatedKiller.energy;
            actor.atkUpTurnsLeft = killResult.updatedKiller.atkUpTurnsLeft;
            if (killResult.log) setCombatLogs((prev) => [killResult.log!, ...prev]);
          }
        }

        // Apply debuffs / status effects
        if (dmgRes.statusApplied && !enemy.isFainted) {
          if (dmgRes.statusApplied.type === 'burn') enemy.burnTurnsLeft = 2;
          if (dmgRes.statusApplied.type === 'freeze') enemy.freezeTurnsLeft = 1;
          if (dmgRes.statusApplied.type === 'stun') enemy.isStunned = true;
          if (dmgRes.statusApplied.type === 'def_break') enemy.defBreakTurnsLeft = 2;
          if (dmgRes.statusApplied.type === 'mark') enemy.markTurnsLeft = dmgRes.statusApplied.duration;
        }

        // Post-Attack Passive Reaction (Thorns, Burn on crit, Energy on crit, Stun reaction)
        const postAttack = handlePostAttackPassives({
          attackerSpeciesId: actor.speciesId,
          attackerName: actor.name,
          defenderSpeciesId: enemy.speciesId,
          defenderName: enemy.name,
          damageDealt: dmg,
          isCrit: dmgRes.isCrit,
          isMelee: skill.category === 'physical',
          defenderMaxHp: enemy.maxHp,
          defenderCurrentHp: enemy.currentHp,
        });

        if (postAttack.attackerEnergyGain) {
          actor.energy = Math.min(3, actor.energy + postAttack.attackerEnergyGain);
        }
        if (postAttack.inflictBurnOnDefender && !enemy.isFainted) {
          enemy.burnTurnsLeft = 2;
        }
        if (postAttack.inflictFreezeOnDefender && !enemy.isFainted) {
          enemy.freezeTurnsLeft = 1;
        }
        if (postAttack.inflictStunOnAttacker && !actor.isFainted) {
          actor.isStunned = true;
        }
        if (postAttack.reflectDamageToAttacker > 0 && !actor.isFainted) {
          actor.currentHp = Math.max(0, actor.currentHp - postAttack.reflectDamageToAttacker);
          if (actor.currentHp <= 0) actor.isFainted = true;
        }
        if (postAttack.defenderHeal > 0 && !enemy.isFainted) {
          enemy.currentHp = Math.min(enemy.maxHp, enemy.currentHp + postAttack.defenderHeal);
        }
        if (postAttack.attackerAtkBuff) {
          actor.atkUpTurnsLeft = Math.max(actor.atkUpTurnsLeft, 2);
        }
        if (postAttack.slowAttackerSpeedPercent) {
          actor.spd = Math.max(1, Math.round(actor.spd * (1 - postAttack.slowAttackerSpeedPercent)));
        }
        if (postAttack.logs.length > 0) {
          setCombatLogs((prev) => [...postAttack.logs, ...prev]);
        }

        if (dmg > 0 && enemy.counterTurnsLeft > 0) {
          const reflect = counterReflectDamage(dmg);
          actor.currentHp = Math.max(0, actor.currentHp - reflect);
          if (actor.currentHp <= 0) actor.isFainted = true;
          currentP[pIdx] = actor;
          setCombatLogs((prev) => [`â†©ï¸ ${enemy.name} pháº£n ${reflect} sÃ¡t thÆ°Æ¡ng!`, ...prev]);
        }
        enemy.statusIcons = computeStatusIcons(enemy);
        currentO[enemyIdx] = enemy;

        if (enemyIdx === tIdx || !primaryPopupText) {
          primaryPopupText = isAoe ? `ðŸ’¥ AOE -${dmgRes.finalDamage}` : `-${dmgRes.finalDamage}`;
          primaryCrit = dmgRes.isCrit;
          const elementNotes: string[] = [];
          if (dmgRes.elementRating === 'super_effective') elementNotes.push('ðŸ”¥ KHáº®C Há»† x1.4');
          else if (dmgRes.elementRating === 'resisted') elementNotes.push('ðŸ›¡ï¸ Bá»Š KHÃNG x0.75');
          if (dmgRes.speciesElementBonus > 1) elementNotes.push('ÄÃšNG Há»† x1.15');
          if (elementNotes.length > 0) primarySubText = elementNotes.join(' Â· ');
          else if (dmgRes.statusApplied) primarySubText = `âš¡ +${dmgRes.statusApplied.type.toUpperCase()}`;
        }

        setCombatLogs((prev) => [dmgRes.log, ...prev]);
      });

      // Apply Lifesteal healing to actor
      if (totalLifeSteal > 0 && !actor.isFainted && actor.currentHp > 0) {
        const actualHeal = Math.min(actor.maxHp - actor.currentHp, totalLifeSteal);
        actor.currentHp += actualHeal;
        currentP[pIdx] = actor;
        if (actualHeal > 0) {
          setCombatLogs((prev) => [`ðŸ’š ${actor.name} hÃºt láº¡i ${actualHeal} HP.`, ...prev]);
        }
      }

      if (skill.healPercent) {
        healTargetIndices.forEach((index) => {
          const ally = currentP[index];
          const raw = Math.round((ally.maxHp * skill.healPercent!) / 100);
          const effective = resolveEffectiveHeal(ally.currentHp, ally.maxHp, raw, ally.burnTurnsLeft > 0 || ally.markTurnsLeft > 0);
          ally.currentHp = Math.min(ally.maxHp, ally.currentHp + effective);
          ally.statusIcons = computeStatusIcons(ally);
        });
      }
      if (skill.effectType === 'atk_up') {
        currentP.forEach((ally, index) => {
          if (isLivingAt(currentP, index)) {
            ally.atkUpTurnsLeft = skill.effectDuration ?? 3;
            ally.statusIcons = computeStatusIcons(ally);
          }
        });
      }
      if (skill.healPercent || skill.effectType === 'atk_up') {
        setCombatLogs((prev) => [`âœ¨ [${skill.name}] há»“i mÃ¡u/tÄƒng cÃ´ng cho Ä‘á»“ng minh.`, ...prev]);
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
  handleExecuteSkillRef.current = handleExecuteSkill;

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

    bot.tauntTurnsLeft = Math.max(0, bot.tauntTurnsLeft - 1);
    bot.counterTurnsLeft = Math.max(0, bot.counterTurnsLeft - 1);
    bot.markTurnsLeft = Math.max(0, bot.markTurnsLeft - 1);
    bot.atkUpTurnsLeft = Math.max(0, bot.atkUpTurnsLeft - 1);
    bot.defBreakTurnsLeft = Math.max(0, bot.defBreakTurnsLeft - 1);

    // 1. Burn DoT on Bot
    if (bot.burnTurnsLeft > 0) {
      const burnDmg = Math.round(bot.maxHp * 0.08);
      bot.currentHp = Math.max(0, bot.currentHp - burnDmg);
      bot.burnTurnsLeft -= 1;
      if (bot.currentHp <= 0) {
        bot.isFainted = true;
        currentO[botIdx] = bot;
        setOppUnits(currentO);
        setCombatLogs((prev) => [`ðŸ”¥ ${bot.name} gá»¥c ngÃ£ vÃ¬ ThiÃªu Äá»‘t!`, ...prev]);
        advanceTurn(currentP, currentO, 'opp', botIdx);
        return;
      }
    }
    bot.statusIcons = computeStatusIcons(bot);

    // Turn Start Passive for Bot
    const botTurnPassive = applyTurnStartPassives(bot);
    Object.assign(bot, botTurnPassive.unit);
    if (botTurnPassive.log) {
      setCombatLogs((prev) => [botTurnPassive.log!, ...prev]);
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
        text: 'â„ï¸ Máº¤T LÆ¯á»¢T!',
        color: '#38bdf8',
        id: Date.now(),
      });
      setCombatLogs((prev) => [`â„ï¸ ${bot.name} bá»‹ ÄÃ³ng BÄƒng/ChoÃ¡ng, máº¥t quyá»n hÃ nh Ä‘á»™ng!`, ...prev]);
      setTimeout(() => advanceTurn(currentP, currentO, 'opp', botIdx), 420);
      return;
    }

    const stageKindNow =
      mode === 'pve' ? CAMPAIGN_STAGES[Math.min(stageIdx, CAMPAIGN_STAGES.length - 1)]?.kind : undefined;
    const isRageBoss = mode === 'pve' && isBossRageStage(stageKindNow) && botIdx === 0;
    if (isRageBoss && bossPhase === 2 && !bossAoeCharging) {
      setIsTurnLocked(true);
      setBossAoeCharging(true);
      setFloatingText({
        targetSide: 'opp',
        targetIdx: botIdx,
        text: 'â˜„ï¸ ÄANG Tá»¤ Lá»°C!',
        subText: 'ÄÃ²n diá»‡n rá»™ng á»Ÿ lÆ°á»£t káº¿ tiáº¿p',
        color: '#d8b4fe',
        id: Date.now(),
      });
      setCombatLogs((prev) => ['Boss tá»¥ AOE lÆ°á»£t sau.', ...prev]);
      const chargeDelay = speedMultiplier === 2 ? 180 : 320;
      setTimeout(() => advanceTurn(currentP, currentO, 'opp', botIdx), chargeDelay);
      return;
    }
    const isBossAoe = isRageBoss && bossPhase === 2 && bossAoeCharging;

    // Smart Tactical Target Selection for Enemy AI
    const livingPIndices = currentP
      .map((u, i) => (!u.isFainted && u.currentHp > 0 ? i : -1))
      .filter((i) => i !== -1);
    if (livingPIndices.length === 0) return;

    let targetPIdx = livingPIndices[0]; // default frontline tank
    const tauntedPlayer = pickTauntedLivingIndex(currentP);
    const defBrokenIdx = livingPIndices.find((i) => currentP[i].defBreakTurnsLeft > 0);

    if (bot.role === 'assassin') {
      targetPIdx = livingPIndices.reduce((lowest, i) =>
        currentP[i].currentHp / currentP[i].maxHp < currentP[lowest].currentHp / currentP[lowest].maxHp ? i : lowest,
        livingPIndices[0]
      );
    } else if (bot.role === 'ranged' && defBrokenIdx !== undefined) {
      targetPIdx = defBrokenIdx;
    } else if (bot.role === 'controller') {
      const nonDisabled = livingPIndices.filter((i) => !currentP[i].isStunned && currentP[i].freezeTurnsLeft === 0);
      const pool = nonDisabled.length > 0 ? nonDisabled : livingPIndices;
      targetPIdx = pool.reduce((highest, i) => {
        const spA = BEAST_CATALOG[currentP[i].speciesId]?.baseStats.atk || 0;
        const spB = BEAST_CATALOG[currentP[highest].speciesId]?.baseStats.atk || 0;
        return spA > spB ? i : highest;
      }, pool[0]);
    }
    targetPIdx = resolveSingleEnemyTarget(bot.role, targetPIdx, currentP);
    if (tauntedPlayer !== -1) targetPIdx = tauntedPlayer;

    const s = BEAST_CATALOG[bot.speciesId] || BEAST_CATALOG.ember_lizard;
    const affordable = s.skills.filter((sk) => sk.energyCost <= bot.energy);

    // Tactical Ally Support: check if an ally is below 45% HP and bot has heal or barrier skill
    const livingAllies = currentO.filter((u) => !u.isFainted && u.currentHp > 0);
    const woundedAlly = livingAllies
      .filter((u) => u.currentHp < u.maxHp * 0.55)
      .sort((a, b) => a.currentHp / a.maxHp - b.currentHp / b.maxHp)[0];
    const isUseful = (skill: BeastSkill) =>
      isCombatSkillUseful(skill, currentO, currentP, botIdx);
    const healSkill = affordable.find((sk) => (sk.healPercent || sk.healTarget) && isUseful(sk));
    const barrierSkill = affordable.find(
      (sk) => (sk.barrierPercent || sk.effectType === 'barrier') && isUseful(sk),
    );
    const cleanseSkill = affordable.find((sk) => sk.effectType === 'cleanse' && isUseful(sk));
    const taggedAlly = livingAllies.find((u) =>
      u.isStunned || u.freezeTurnsLeft > 0 || u.burnTurnsLeft > 0 || u.markTurnsLeft > 0 ||
      u.defBreakTurnsLeft > 0,
    );

    let chosenSkill: (typeof s.skills)[0];
    let isAllySupportAction = false;
    if (woundedAlly && healSkill) {
      chosenSkill = healSkill;
      isAllySupportAction = true;
    } else if (woundedAlly && barrierSkill) {
      chosenSkill = barrierSkill;
      isAllySupportAction = true;
    } else if (taggedAlly && cleanseSkill) {
      chosenSkill = cleanseSkill;
      isAllySupportAction = true;
    } else {
      chosenSkill =
        chooseUsefulCombatSkill(affordable, currentO, currentP, botIdx) ||
        s.skills[0];
    }

    // Apply AI support skills to the same targets declared by the skill metadata.
    if (isAllySupportAction && (woundedAlly || taggedAlly)) {
      bot.energy = chosenSkill.energyCost === 0 ? Math.min(3, bot.energy + 1) : bot.energy - chosenSkill.energyCost;
      bot.statusIcons = computeStatusIcons(bot);
      currentO[botIdx] = bot;
      const healTargets = resolveHealTargetIndices(chosenSkill, currentO, botIdx);
      const effectTargets = resolveSupportTargetIndices(chosenSkill, currentO, botIdx);

      healTargets.forEach((index) => {
        const target = currentO[index];
        const raw = Math.round(target.maxHp * ((chosenSkill.healPercent || 0) / 100));
        const amount = resolveEffectiveHeal(target.currentHp, target.maxHp, raw, target.burnTurnsLeft > 0 || target.markTurnsLeft > 0);
        target.currentHp = Math.min(target.maxHp, target.currentHp + amount);
        target.statusIcons = computeStatusIcons(target);
      });
      if (chosenSkill.effectType === 'cleanse') {
        currentO.forEach((ally, index) => {
          if (isLivingAt(currentO, index)) currentO[index] = applyCleansableStatuses(ally);
        });
      }
      if (chosenSkill.effectType === 'barrier') {
        const fraction = resolveBarrierFraction(chosenSkill) || 0.28;
        currentO.forEach((ally, index) => {
          if (isLivingAt(currentO, index)) {
            Object.assign(
              ally,
              grantBarrier(
                ally.barrierHp,
                ally.maxHp,
                Math.round(ally.maxHp * fraction),
                ally.barrierTurnsLeft,
                chosenSkill.effectDuration ?? 2,
              ),
            );
          }
        });
      }
      if (chosenSkill.effectType === 'atk_up') {
        currentO.forEach((ally, index) => {
          if (isLivingAt(currentO, index)) ally.atkUpTurnsLeft = chosenSkill.effectDuration ?? 3;
        });
      }
      if (chosenSkill.effectType === 'taunt') bot.tauntTurnsLeft = chosenSkill.effectDuration ?? 2;
      if (chosenSkill.effectType === 'counter') bot.counterTurnsLeft = chosenSkill.effectDuration ?? 2;
      currentO.forEach((ally, index) => {
        if (isLivingAt(currentO, index)) ally.statusIcons = computeStatusIcons(ally);
      });

      const primaryTarget = healTargets[0] ?? effectTargets[0] ?? botIdx;
      const healedAmount = chosenSkill.healPercent
        ? Math.min(
            currentO[primaryTarget].maxHp - (currentO[primaryTarget].currentHp - Math.round(currentO[primaryTarget].maxHp * chosenSkill.healPercent / 100)),
            Math.round(currentO[primaryTarget].maxHp * chosenSkill.healPercent / 100),
          )
        : 0;
      setFloatingText({
        targetSide: 'opp',
        targetIdx: primaryTarget,
        text: healedAmount > 0 ? `+${healedAmount} HP` : 'H\u1ed6 TR\u1ee2',
        subText: chosenSkill.name,
        color: '#4ade80',
        id: Date.now(),
      });
      setOppUnits([...currentO]);
      setActiveVfx({
        type: chosenSkill.element,
        fromSide: 'opp',
        fromIdx: botIdx,
        toIdx: primaryTarget,
        isHeal: true,
        skillStyle: 'shield_pillar',
        targetGroups: [{ side: 'opp', indices: effectTargets, kind: 'support' }],
        durationMs: speedMultiplier === 2 ? 300 : 640,
        id: Date.now(),
      });
      setCombatLogs((prev) => [`${bot.name} dÃ¹ng [${chosenSkill.name}] há»— trá»£ Ä‘á»™i hÃ¬nh!`, ...prev]);
      playCombatSfx('buff', sfxEnabled);
      const delay = speedMultiplier === 2 ? 420 : 880;
      setTimeout(() => advanceTurn(currentP, currentO, 'opp', botIdx), delay);
      return;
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
      durationMs: speedMultiplier === 2 ? (isBotAoe ? 380 : 300) : (isBotAoe ? 720 : 640),
      id: Date.now(),
    });
    setFloatingText({
      targetSide: 'player',
      targetIdx: targetPIdx,
      text: chosenSkill.name,
      color: '#fb7185',
      isCrit: false,
      id: Date.now(),
    });

    const animDelay = speedMultiplier === 2 ? 420 : 880;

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
        bindCombatantRuntime(bossState, bot);
        if (bot.atkUpTurnsLeft > 0) bossState.atkMultiplier *= 1.35;
        if (mode === 'ai') bossState.atkMultiplier *= getSquadSynergyMultiplier(currentO);
        bossState.atkMultiplier *= resolveCombatTempoMultiplier(turnNumber);

        const updatedPlayers = [...currentP];
        const hitSummaries: string[] = [];
        let totalLifeSteal = 0;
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
            bond: unit.bond ?? 60,
            currentHp: unit.currentHp,
            energy: unit.energy,
            equippedSkillIds: [],
          });
          bindCombatantRuntime(defenderState, unit);
          if (unit.defBreakTurnsLeft > 0) defenderState.defMultiplier = 0.65;
          defenderState.tenacityGuardUsed = Boolean(unit.passiveUsedOnce?.tenacityGuard);

          const damageResult = calculateDamage(bossState, defenderState, chosenSkill);
          if (damageResult.oneShotSaved) {
            unit.passiveUsedOnce = { ...(unit.passiveUsedOnce || {}), tenacityGuard: true };
          }
          let damage = damageResult.finalDamage;
          const hpBeforeDamage = unit.currentHp;
          const barrierResult = absorbBarrierDamage(unit.barrierHp || 0, unit.barrierTurnsLeft || 0, damage);
          unit.barrierHp = barrierResult.barrierHp;
          unit.barrierTurnsLeft = barrierResult.barrierTurnsLeft;
          damage = barrierResult.remainingDamage;
          unit.currentHp = Math.max(0, unit.currentHp - damage);
          totalLifeSteal += resolveLifestealForHpDamage(
            damageResult.lifestealHealed ?? 0,
            damageResult.finalDamage,
            hpBeforeDamage - unit.currentHp,
          );
          if (damageResult.statusApplied && !unit.isFainted) {
            if (damageResult.statusApplied.type === 'burn') unit.burnTurnsLeft = 2;
            if (damageResult.statusApplied.type === 'freeze') unit.freezeTurnsLeft = 1;
            if (damageResult.statusApplied.type === 'stun') unit.isStunned = true;
            if (damageResult.statusApplied.type === 'def_break') unit.defBreakTurnsLeft = 2;
            if (damageResult.statusApplied.type === 'mark') unit.markTurnsLeft = damageResult.statusApplied.duration;
          }
          if (unit.currentHp <= 0) {
            const revive = checkFatalRevivePassive(unit);
            if (revive.survived) {
              unit.currentHp = revive.revivedHp;
              hitSummaries.push(`âœ¨ ${unit.name} há»“i sinh!`);
            } else {
              unit.isFainted = true;
            }
          }
          unit.statusIcons = computeStatusIcons(unit);
          hitSummaries.push(`${unit.name} -${damage}`);
          if (index === targetPIdx) {
            setFloatingText({
              targetSide: 'player',
              targetIdx: index,
              text: damage === 0 ? 'ðŸ›¡ï¸ KHIÃŠN CHáº®N!' : `-${damage}`,
              subText: 'â˜„ï¸ Vá»°C THáº²M TOÃ€N Äá»˜I',
              color: '#d8b4fe',
              id: Date.now(),
            });
            setHurtUnit({ side: 'player', index });
          }
        });
        if (totalLifeSteal > 0 && !bot.isFainted && bot.currentHp > 0) {
          const actualHeal = Math.min(bot.maxHp - bot.currentHp, totalLifeSteal);
          bot.currentHp += actualHeal;
          currentO[botIdx] = bot;
          setCombatLogs((prev) => [`ðŸ’š ${bot.name} hÃºt láº¡i ${actualHeal} HP tá»« Ä‘Ã²n diá»‡n rá»™ng.`, ...prev]);
        }
        setPlayerUnits(updatedPlayers);
        setOppUnits(currentO);
        if (isBossAoe) setBossAoeCharging(false);
        setCombatLogs((prev) => [isBossAoe
          ? `â˜„ï¸ Vá»±c Tháº³m giÃ¡ng xuá»‘ng toÃ n Ä‘á»™i: ${hitSummaries.join(' Â· ')}`
          : `ðŸ’¥ [${chosenSkill.name}] Ä‘Ã¡nh trÃºng toÃ n Ä‘á»™i: ${hitSummaries.join(' Â· ')}`, ...prev]);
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
        equippedRune: bot.equippedRune,
      });
      bindCombatantRuntime(botState, bot);
      if (mode === 'ai') botState.atkMultiplier = getSquadSynergyMultiplier(currentO);
      if (bot.atkUpTurnsLeft > 0) botState.atkMultiplier *= 1.35;
      botState.atkMultiplier *= resolveCombatTempoMultiplier(turnNumber);

      const pState = createCombatantState({
        instanceId: targetPlayer.instanceId,
        speciesId: targetPlayer.speciesId,
        nickname: targetPlayer.name,
        level: targetPlayer.level,
        xp: 0,
        stars: targetPlayer.stars,
        isShiny: targetPlayer.isShiny,
        bond: targetPlayer.bond ?? 60,
        currentHp: targetPlayer.currentHp,
        energy: targetPlayer.energy,
        equippedSkillIds: [],
        equippedRune: targetPlayer.equippedRune,
      });
      bindCombatantRuntime(pState, targetPlayer);
      if (targetPlayer.defBreakTurnsLeft > 0) pState.defMultiplier = 0.65;
      pState.markTurnsLeft = targetPlayer.markTurnsLeft;
      pState.firstHitTaken = targetPlayer.firstHitTaken;
      pState.hasLunarAuraAlly = currentP.some((p) => !p.isFainted && (p.passiveId === 'lunar_aura' || p.speciesId.includes('rabbit_battle')));
      botState.hasAncientAlly = currentO.some((o) => !o.isFainted && o.group === 'ancient');
      botState.hasPressureGodEnemy = currentP.some((p) => !p.isFainted && (p.passiveId === 'pressure_god' || p.speciesId === 'void_emperor'));
      pState.tenacityGuardUsed = Boolean(targetPlayer.passiveUsedOnce?.tenacityGuard);

      const dmgRes = calculateDamage(botState, pState, chosenSkill);
      if (dmgRes.oneShotSaved) {
        targetPlayer.passiveUsedOnce = { ...(targetPlayer.passiveUsedOnce || {}), tenacityGuard: true };
      }
      let dmg = dmgRes.finalDamage;
      targetPlayer.firstHitTaken = true;

      // Absorb with Player Barrier first
      const hpBeforeDamage = targetPlayer.currentHp;
      const barrierResult = absorbBarrierDamage(targetPlayer.barrierHp || 0, targetPlayer.barrierTurnsLeft || 0, dmg);
      targetPlayer.barrierHp = barrierResult.barrierHp;
      targetPlayer.barrierTurnsLeft = barrierResult.barrierTurnsLeft;
      dmg = barrierResult.remainingDamage;
      targetPlayer.currentHp = Math.max(0, targetPlayer.currentHp - dmg);
      const hpDamage = hpBeforeDamage - targetPlayer.currentHp;
      const botLifeSteal = resolveLifestealForHpDamage(
        dmgRes.lifestealHealed ?? 0,
        dmgRes.finalDamage,
        hpDamage,
      );
      if (botLifeSteal > 0) {
        const actualHeal = Math.min(bot.maxHp - bot.currentHp, botLifeSteal);
        bot.currentHp += actualHeal;
        currentO[botIdx] = bot;
        if (actualHeal > 0) {
          setCombatLogs((prev) => [`ðŸ’š ${bot.name} hÃºt láº¡i ${actualHeal} HP.`, ...prev]);
        }
      }

      // Check the lethal revive passive for the player.
      if (targetPlayer.currentHp <= 0) {
        const reviveCheck = checkFatalRevivePassive(targetPlayer);
        if (reviveCheck.survived) {
          targetPlayer.currentHp = reviveCheck.revivedHp;
          targetPlayer.isFainted = false;
          targetPlayer.passiveUsedOnce = reviveCheck.updatedUnit.passiveUsedOnce;
          if (reviveCheck.log) setCombatLogs((prev) => [reviveCheck.log!, ...prev]);
        } else {
          targetPlayer.isFainted = true;
          const killResult = handleKillPassive(bot);
          bot.energy = killResult.updatedKiller.energy;
          bot.atkUpTurnsLeft = killResult.updatedKiller.atkUpTurnsLeft;
          if (killResult.log) setCombatLogs((prev) => [killResult.log!, ...prev]);
        }
      }

      if (dmgRes.statusApplied && !targetPlayer.isFainted) {
        if (dmgRes.statusApplied.type === 'burn') targetPlayer.burnTurnsLeft = 2;
        if (dmgRes.statusApplied.type === 'freeze') targetPlayer.freezeTurnsLeft = 1;
        if (dmgRes.statusApplied.type === 'stun') targetPlayer.isStunned = true;
        if (dmgRes.statusApplied.type === 'def_break') targetPlayer.defBreakTurnsLeft = 2;
        if (dmgRes.statusApplied.type === 'mark') targetPlayer.markTurnsLeft = dmgRes.statusApplied.duration;
      }

      // Post-Attack Passive Reaction (Thorns, Burn on crit, Energy on crit, Stun reaction)
      const postAttack = handlePostAttackPassives({
        attackerSpeciesId: bot.speciesId,
        attackerName: bot.name,
        defenderSpeciesId: targetPlayer.speciesId,
        defenderName: targetPlayer.name,
        damageDealt: dmg,
        isCrit: dmgRes.isCrit,
        isMelee: chosenSkill.category === 'physical',
        defenderMaxHp: targetPlayer.maxHp,
        defenderCurrentHp: targetPlayer.currentHp,
      });

      if (postAttack.attackerEnergyGain) {
        bot.energy = Math.min(3, bot.energy + postAttack.attackerEnergyGain);
      }
      if (postAttack.inflictBurnOnDefender && !targetPlayer.isFainted) {
        targetPlayer.burnTurnsLeft = 2;
      }
      if (postAttack.inflictFreezeOnDefender && !targetPlayer.isFainted) {
        targetPlayer.freezeTurnsLeft = 1;
      }
      if (postAttack.inflictStunOnAttacker && !bot.isFainted) {
        bot.isStunned = true;
      }
      if (postAttack.reflectDamageToAttacker > 0 && !bot.isFainted) {
        bot.currentHp = Math.max(0, bot.currentHp - postAttack.reflectDamageToAttacker);
        if (bot.currentHp <= 0) bot.isFainted = true;
      }
      if (postAttack.defenderHeal > 0 && !targetPlayer.isFainted) {
        targetPlayer.currentHp = Math.min(targetPlayer.maxHp, targetPlayer.currentHp + postAttack.defenderHeal);
      }
      if (postAttack.attackerAtkBuff) {
        bot.atkUpTurnsLeft = Math.max(bot.atkUpTurnsLeft, 2);
      }
      if (postAttack.slowAttackerSpeedPercent) {
        bot.spd = Math.max(1, Math.round(bot.spd * (1 - postAttack.slowAttackerSpeedPercent)));
      }
      if (postAttack.logs.length > 0) {
        setCombatLogs((prev) => [...postAttack.logs, ...prev]);
      }
      if (dmg > 0 && targetPlayer.counterTurnsLeft > 0) {
        const reflect = counterReflectDamage(dmg);
        bot.currentHp = Math.max(0, bot.currentHp - reflect);
        if (bot.currentHp <= 0) bot.isFainted = true;
        currentO[botIdx] = bot;
        setCombatLogs((prev) => [`â†©ï¸ ${targetPlayer.name} pháº£n ${reflect} sÃ¡t thÆ°Æ¡ng!`, ...prev]);
      }
      targetPlayer.statusIcons = computeStatusIcons(targetPlayer);
      currentP[targetPIdx] = targetPlayer;

      setPlayerUnits([...currentP]);
      setOppUnits([...currentO]);
      setHurtUnit({ side: 'player', index: targetPIdx });
      setFloatingText({
        targetSide: 'player',
        targetIdx: targetPIdx,
        text: dmg === 0 ? 'ðŸ›¡ï¸ KHIÃŠN CHáº®N!' : `-${dmg}`,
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
  runBotTurnRef.current = runBotTurn;

  const currentStageDef =
    mode === 'ai'
      ? AI_CHALLENGES[Math.min(aiChallengeIdx, AI_CHALLENGES.length - 1)]
      : CAMPAIGN_STAGES[Math.min(stageIdx, CAMPAIGN_STAGES.length - 1)];
  const battleStaminaCost = resolveStaminaCost(
    mode,
    'kind' in currentStageDef ? currentStageDef.kind : undefined,
    aiChallengeIdx,
  );
  const startBattle = () => {
    const result = beastInventoryService.consumeStamina(battleStaminaCost);
    setCurrentStamina(result.currentStamina);
    if (!result.success) {
      setStaminaMessage(result.message || 'Háº¿t thá»ƒ lá»±c.');
      return;
    }
    setStaminaMessage('');
    setMatchPhase('fighting');
    recordTeamPick(resolveActiveTeam().map((beast) => beast.speciesId));
    onResourcesUpdated();
  };
  const campaignBrief = 'landmark' in currentStageDef ? currentStageDef : null;
  const activePUnit =
    playerUnits[activeUnit.side === 'player' ? activeUnit.index : 0] ||
    playerUnits.find((u) => !u.isFainted) ||
    playerUnits[0];
  const activePSpecies = BEAST_CATALOG[activePUnit?.speciesId || 'ember_lizard'] || BEAST_CATALOG.ember_lizard;
  const fightHud = matchPhase === 'fighting';
  const selectedOppUnit = oppUnits[selectedTargetIdx] || oppUnits.find((u) => !u.isFainted && u.currentHp > 0) || null;
  const isPlayerManualTurn = fightHud && battleOutcome === 'ongoing' && activeUnit.side === 'player' && !isAuto && !isTurnLocked;
  const interactionPrompt = !fightHud && matchPhase === 'ready' && battleOutcome === 'ongoing'
    ? { title: 'Sẵn sàng', detail: staminaMessage || 'Kiểm tra đội hình, thể lực và nhấn Vào trận.', tone: 'info' as const }
    : battleOutcome === 'victory'
    ? { title: 'Chiến thắng', detail: 'Chọn hành động tiếp theo ở bảng kết quả.', tone: 'success' as const }
    : battleOutcome === 'defeat' || battleOutcome === 'timeout'
    ? { title: battleOutcome === 'timeout' ? 'Hết thời gian' : 'Thất bại', detail: 'Xem kết quả: thử lại hoặc về bản đồ.', tone: 'danger' as const }
    : isTurnLocked || (fightHud && activeUnit.side === 'player' && isAuto)
    ? { title: isAuto ? 'Tự động' : 'Đang xử lý', detail: isAuto ? 'Đội bạn đang tự hành động. Tắt Tự đánh để điều khiển.' : 'Đang giải quyết kỹ năng, vui lòng chờ.', tone: 'neutral' as const }
    : fightHud && activeUnit.side === 'opp'
    ? { title: 'Lượt đối thủ', detail: 'Quan sát mục tiêu, HP và hiệu ứng.', tone: 'warning' as const }
    : fightHud && activeUnit.side === 'player'
    ? { title: 'Lượt của bạn', detail: selectedOppUnit ? `Chọn kỹ năng cho ${activePUnit?.name || 'thú'} · Mục tiêu: ${selectedOppUnit.name}` : 'Chọn mục tiêu rồi dùng kỹ năng.', tone: 'success' as const }
    : { title: 'Trận đấu', detail: '', tone: 'neutral' as const };
  const recentCombatEvents = combatLogs.slice(0, 8);

  return (
    <Box sx={{ width: '100%', height: '100%', minHeight: 0, position: 'relative', overflow: 'hidden' }}>
      <Box
        sx={{
          display: 'flex',
          justifyContent: fightHud ? 'flex-end' : 'space-between',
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
        {/* Top-Left Navigation: Mode Tabs (áº¢i / AI) */}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.8 }}>
          {!fightHud && (
            <Tabs
              value={mode}
              onChange={(_, val: 'pve' | 'ai') => {
                syncCombatRoute({ mode: val, stageIdx, aiChallengeIdx });
              }}
              sx={{
                minHeight: 28,
                bgcolor: 'rgba(8,12,20,0.88)',
                borderRadius: 2,
                border: '1px solid rgba(255,255,255,0.22)',
                '& .MuiTab-root': {
                  color: '#e2e8f0',
                  fontWeight: 800,
                  minHeight: 28,
                  minWidth: 36,
                  py: 0,
                  px: 1,
                  textTransform: 'none',
                  fontSize: '0.72rem',
                },
                '& .Mui-selected': { color: '#7dd3fc' },
                '& .MuiTabs-indicator': { bgcolor: '#38bdf8', height: 2 },
              }}
            >
              <Tab label="áº¢i" value="pve" />
              <Tab icon={<BotIcon sx={{ fontSize: 16 }} />} aria-label="AI" value="ai" />
            </Tabs>
          )}
        </Box>

        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: 0.2,
            px: 0.35,
            py: 0.2,
            borderRadius: 999,
            bgcolor: 'rgba(8, 12, 20, 0.88)',
            border: '1px solid rgba(255,255,255,0.22)',
            boxShadow: '0 4px 14px rgba(0,0,0,0.45)',
          }}
        >
          <Button
            size="small"
            aria-pressed={isAuto}
            aria-label={isAuto ? 'Táº¯t tá»± Ä‘Ã¡nh' : 'Tá»± Ä‘Ã¡nh'}
            onClick={handleToggleAuto}
            startIcon={
              <Box
                component="span"
                sx={{
                  display: 'inline-flex',
                  fontSize: '0.8rem',
                  lineHeight: 1,
                  color: isAuto ? '#fde047' : '#94a3b8',
                }}
              >
                âš¡
              </Box>
            }
            sx={{
              minWidth: 0,
              px: 1.1,
              py: 0.35,
              color: isAuto ? '#ffffff' : '#cbd5e1',
              bgcolor: isAuto ? 'rgba(34, 197, 94, 0.28)' : 'transparent',
              border: isAuto ? '1px solid rgba(74, 222, 128, 0.65)' : '1px solid transparent',
              boxShadow: isAuto ? '0 0 10px rgba(74, 222, 128, 0.35)' : 'none',
              fontWeight: 900,
              fontSize: '0.74rem',
              lineHeight: 1.2,
              borderRadius: 999,
              textTransform: 'none',
              transition: 'all 0.2s ease',
              '&:hover': {
                bgcolor: isAuto ? 'rgba(34, 197, 94, 0.45)' : 'rgba(255,255,255,0.08)',
              },
            }}
          >
            {isAuto ? 'Tá»± Ä‘Ã¡nh' : 'Tá»± Ä‘Ã¡nh'}
          </Button>
          <IconButton
            size="small"
            aria-label={`Tá»‘c Ä‘á»™ x${speedMultiplier}`}
            onClick={() => setSpeedMultiplier(speedMultiplier === 1 ? 2 : 1)}
            sx={{ color: '#fde047', fontWeight: 900, fontSize: '0.72rem', borderRadius: 2 }}
          >
            x{speedMultiplier}
          </IconButton>
          {!fightHud && (
            <IconButton
              size="small"
              aria-label={sfxEnabled ? 'Táº¯t Ã¢m' : 'Báº­t Ã¢m'}
              onClick={() => setSfxEnabled(!sfxEnabled)}
              sx={{ color: sfxEnabled ? '#7dd3fc' : '#e2e8f0' }}
            >
              {sfxEnabled ? <SoundOnIcon sx={{ fontSize: 18 }} /> : <SoundOffIcon sx={{ fontSize: 18 }} />}
            </IconButton>
          )}
          {!fightHud && (
            <IconButton
              size="small"
              aria-label="ÄÃ¡nh láº¡i"
              onClick={() => initMatch(stageIdx, aiChallengeIdx)}
              sx={{ color: '#f8fafc' }}
            >
              <ResetIcon sx={{ fontSize: 18 }} />
            </IconButton>
          )}
        </Box>
      </Box>

      {/* PVE CAMPAIGN STAGE BANNER */}
      {mode === 'pve' && !fightHud && (
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: 1,
            position: 'absolute',
            top: 42,
            left: 8,
            zIndex: 40,
            py: 0.45,
            px: 1.1,
            borderRadius: 2,
            bgcolor: 'rgba(8, 12, 22, 0.82)',
            backdropFilter: 'blur(8px)',
            border: '1px solid rgba(255, 255, 255, 0.14)',
            boxShadow: '0 4px 14px rgba(0,0,0,0.4)',
          }}
        >
          <Typography variant="caption" sx={{ fontWeight: 900, fontSize: '0.78rem', color: '#f8fafc' }}>
            âš”ï¸ áº¢i {stageIdx + 1}: {currentStageDef.title}
          </Typography>
          <Box component="span" sx={{ color: 'rgba(255,255,255,0.25)' }}>|</Box>
          <Typography variant="caption" sx={{ fontWeight: 800, fontSize: '0.72rem', color: '#facc15' }}>
            ðŸª™ +{currentStageDef.rewardGold.toLocaleString()} VÃ ng
          </Typography>
          <Box component="span" sx={{ color: 'rgba(255,255,255,0.25)' }}>|</Box>
          <Typography variant="caption" sx={{ fontWeight: 800, fontSize: '0.70rem', color: '#7dd3fc' }}>
            âš¡ {battleStaminaCost} Thá»ƒ lá»±c
          </Typography>
        </Box>
      )}

      {/* AI CHALLENGE BOSS SELECTION DOCK */}
      {mode === 'ai' && !fightHud && (
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: 0.7,
            overflowX: 'auto',
            position: 'absolute',
            top: 42,
            left: 8,
            right: 8,
            zIndex: 40,
            py: 0.35,
            px: 0.4,
            borderRadius: 2.2,
            bgcolor: 'rgba(8, 12, 22, 0.76)',
            backdropFilter: 'blur(8px)',
            border: '1px solid rgba(255, 255, 255, 0.12)',
            scrollbarWidth: 'none',
            '&::-webkit-scrollbar': { display: 'none' },
          }}
        >
          {AI_CHALLENGES.map((riv, idx) => {
            const isSelected = aiChallengeIdx === idx;
            const leadBeast = riv.team[0];
            const medal = riv.shortLabel.split(' ')[0] || 'ðŸ¥‰';
            const shortName = riv.title.replace('Thá»­ thÃ¡ch AI 4v4: ', '');
            const formationStr = riv.shortLabel.match(/\(([^)]+)\)/)?.[1] || '2 TrÆ°á»›c - 2 Sau';

            return (
              <Box
                key={riv.id}
                role="button"
                tabIndex={0}
                onClick={() => syncCombatRoute({ mode: 'ai', stageIdx, aiChallengeIdx: idx })}
                aria-label={`${riv.title} (Ä‘á»‘i thá»§ AI)`}
                aria-pressed={isSelected}
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 0.7,
                  px: { xs: 0.9, sm: 1.1 },
                  py: 0.4,
                  borderRadius: 1.8,
                  cursor: 'pointer',
                  userSelect: 'none',
                  flexShrink: 0,
                  bgcolor: isSelected
                    ? 'linear-gradient(135deg, rgba(245, 158, 11, 0.32) 0%, rgba(180, 83, 9, 0.22) 100%)'
                    : 'rgba(15, 23, 42, 0.78)',
                  border: isSelected ? '1.5px solid #f59e0b' : '1px solid rgba(255, 255, 255, 0.12)',
                  boxShadow: isSelected ? '0 0 14px rgba(245, 158, 11, 0.45)' : 'none',
                  transform: isSelected ? 'scale(1.02)' : 'none',
                  transition: 'all 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
                  '&:hover': {
                    bgcolor: isSelected ? 'rgba(245, 158, 11, 0.38)' : 'rgba(255, 255, 255, 0.12)',
                    borderColor: isSelected ? '#fbbf24' : 'rgba(255, 255, 255, 0.3)',
                  },
                }}
              >
                {/* Boss Avatar + Medal */}
                <Box sx={{ position: 'relative', width: 26, height: 26, flexShrink: 0 }}>
                  <Box
                    sx={{
                      width: 26,
                      height: 26,
                      borderRadius: '50%',
                      overflow: 'hidden',
                      border: `1.5px solid ${isSelected ? '#f59e0b' : 'rgba(255,255,255,0.22)'}`,
                      bgcolor: 'rgba(0,0,0,0.5)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <BeastThumbnail speciesId={leadBeast.speciesId} size={26} alt={leadBeast.name} />
                  </Box>
                  <Box
                    sx={{
                      position: 'absolute',
                      bottom: -4,
                      right: -4,
                      fontSize: '0.62rem',
                      lineHeight: 1,
                      filter: 'drop-shadow(0 1px 2px #000)',
                    }}
                  >
                    {medal}
                  </Box>
                </Box>

                {/* Boss Info */}
                <Box sx={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.4 }}>
                    <Typography
                      variant="caption"
                      sx={{
                        fontWeight: 900,
                        fontSize: '0.72rem',
                        color: isSelected ? '#ffffff' : '#e2e8f0',
                        whiteSpace: 'nowrap',
                        lineHeight: 1.1,
                      }}
                    >
                      {shortName}
                    </Typography>
                    <Box
                      component="span"
                      sx={{
                        fontSize: '0.52rem',
                        fontWeight: 900,
                        color: '#fde047',
                        bgcolor: 'rgba(253, 224, 71, 0.15)',
                        px: 0.3,
                        py: 0.05,
                        borderRadius: 0.5,
                        lineHeight: 1,
                      }}
                    >
                      Lv.{leadBeast.level}
                    </Box>
                  </Box>

                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.45, mt: 0.15 }}>
                    <Typography
                      variant="caption"
                      sx={{
                        fontSize: '0.56rem',
                        fontWeight: 700,
                        color: isSelected ? '#fde68a' : '#94a3b8',
                        whiteSpace: 'nowrap',
                        lineHeight: 1,
                      }}
                    >
                      {formationStr}
                    </Typography>
                    <Typography
                      variant="caption"
                      sx={{
                        fontSize: '0.56rem',
                        fontWeight: 800,
                        color: '#facc15',
                        lineHeight: 1,
                        whiteSpace: 'nowrap',
                      }}
                    >
                      ðŸª™ {riv.rewardGold.toLocaleString()}
                    </Typography>
                  </Box>
                </Box>
              </Box>
            );
          })}
        </Box>
      )}

      {/* Combat interaction prompt & target context (P0 B/C) */}
      {fightHud && battleOutcome === 'ongoing' && (
        <Box
          data-testid="combat-interaction-prompt"
          sx={{
            position: 'absolute',
            top: 44,
            left: 8,
            zIndex: 42,
            maxWidth: { xs: 'calc(100% - 16px)', sm: 360 },
            pointerEvents: 'none',
          }}
        >
          <Box
            sx={{
              pointerEvents: 'auto',
              px: 1,
              py: 0.7,
              borderRadius: 2,
              bgcolor: 'rgba(8, 12, 22, 0.86)',
              border: `1px solid ${interactionPrompt.tone === 'danger' ? 'rgba(248,113,113,0.45)' : interactionPrompt.tone === 'warning' ? 'rgba(251,191,36,0.4)' : interactionPrompt.tone === 'success' ? 'rgba(74,222,128,0.4)' : 'rgba(56,189,248,0.35)'}`,
              backdropFilter: 'blur(8px)',
            }}
          >
            <Typography variant="caption" sx={{ fontWeight: 900, color: '#f8fafc', display: 'block', lineHeight: 1.2 }}>
              {interactionPrompt.title}
            </Typography>
            {interactionPrompt.detail && (
              <Typography variant="caption" sx={{ color: '#cbd5e1', display: 'block', lineHeight: 1.25, mt: 0.2 }}>
                {interactionPrompt.detail}
              </Typography>
            )}
            {selectedOppUnit && (
              <Typography variant="caption" sx={{ color: '#fed7aa', display: 'block', mt: 0.35, fontWeight: 800 }}>
                🎯 Mục tiêu: {selectedOppUnit.name} · HP {selectedOppUnit.currentHp}/{selectedOppUnit.maxHp}
                {selectedOppUnit.barrierHp > 0 ? ` · Khiên ${selectedOppUnit.barrierHp}` : ''}
              </Typography>
            )}
          </Box>
        </Box>
      )}

      {/* Compact PvE event summary (reuse existing combatLogs) */}
      {fightHud && recentCombatEvents.length > 0 && (
        <Box
          data-testid="combat-event-summary"
          sx={{
            position: 'absolute',
            top: 44,
            right: 8,
            zIndex: 41,
            width: { xs: 'min(46vw, 220px)', sm: 260 },
            pointerEvents: 'none',
          }}
        >
          <Box sx={{ pointerEvents: 'auto', bgcolor: 'rgba(8,12,22,0.78)', border: '1px solid rgba(255,255,255,0.12)', borderRadius: 2, overflow: 'hidden' }}>
            <Button
              size="small"
              onClick={() => setShowEventLog((v) => !v)}
              aria-expanded={showEventLog}
              aria-label={showEventLog ? 'Ẩn nhật ký trận' : 'Hiện nhật ký trận'}
              sx={{ width: '100%', justifyContent: 'space-between', color: '#e2e8f0', textTransform: 'none', fontWeight: 800, fontSize: '0.68rem', py: 0.35, px: 0.8, minHeight: 32 }}
            >
              <span>Nhật ký</span>
              <span>{showEventLog ? '▲' : '▼'}</span>
            </Button>
            {showEventLog && (
              <Box sx={{ px: 0.8, pb: 0.6, maxHeight: 140, overflowY: 'auto' }}>
                {recentCombatEvents.map((log, i) => (
                  <Typography key={`${i}-${log.slice(0, 16)}`} variant="caption" sx={{ display: 'block', color: '#cbd5e1', fontSize: '0.62rem', lineHeight: 1.3, py: 0.15, borderTop: i ? '1px solid rgba(255,255,255,0.06)' : 'none' }}>
                    {log}
                  </Typography>
                ))}
              </Box>
            )}
          </Box>
        </Box>
      )}

      {matchPhase === 'ready' && battleOutcome === 'ongoing' && (
        <Box
          data-testid="combat-ready-panel"
          sx={{
            position: 'absolute',
            top: '40.8%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            zIndex: 48,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            pointerEvents: 'none',
          }}
        >
          <Button
            variant="contained"
            onClick={startBattle}
            sx={{
              pointerEvents: 'auto',
              minWidth: { xs: 140, sm: 175 },
              py: { xs: 0.85, sm: 1.05 },
              px: { xs: 3, sm: 3.8 },
              fontSize: { xs: '0.98rem', sm: '1.1rem' },
              fontWeight: 900,
              letterSpacing: '0.04em',
              borderRadius: 999,
              background: 'linear-gradient(135deg, #22c55e 0%, #15803d 100%)',
              color: '#ffffff',
              border: '2px solid rgba(134, 239, 172, 0.85)',
              boxShadow: '0 0 28px rgba(34, 197, 94, 0.55), 0 10px 30px rgba(0, 0, 0, 0.75)',
              textTransform: 'none',
              transition: 'all 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
              '&:hover': {
                background: 'linear-gradient(135deg, #4ade80 0%, #16a34a 100%)',
                transform: 'scale(1.05)',
                boxShadow: '0 0 36px rgba(74, 222, 128, 0.75), 0 14px 32px rgba(0, 0, 0, 0.85)',
                borderColor: '#bbf7d0',
              },
              '&:active': {
                transform: 'scale(0.97)',
              },
            }}
          >
            âš”ï¸ VÃ o tráº­n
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
        onSelectTarget={chooseEnemyTarget}
        attackingUnit={attackingUnit}
        hurtUnit={hurtUnit}
        floatingText={floatingText}
        activeVfx={activeVfx}
        hoveredSkillType={hoveredSkillType}
        showTurnHud={matchPhase === 'fighting'}
      />
      </Box>

      {/* VICTORY REWARD & NEXT STAGE PREVIEW MODAL / DEFEAT MODAL */}
      <StageVictoryRewardModal
        open={battleOutcome !== 'ongoing'}
        outcome={battleOutcome === 'timeout' ? 'timeout' : battleOutcome === 'victory' ? 'victory' : 'defeat'}
        mode={mode}
        stageIdx={stageIdx}
        aiChallengeIdx={aiChallengeIdx}
        lastReward={lastBattleReward}
        playerUnits={playerUnits}
        playerTeam={team}
        currentStamina={currentStamina}
        onNextStage={() => {
          if (mode === 'pve') {
            const nextStageIdx = Math.min(CAMPAIGN_STAGES.length - 1, stageIdx + 1);
            if (onCombatRouteChange) {
              syncCombatRoute({ mode: 'pve', stageIdx: nextStageIdx, aiChallengeIdx });
            } else {
              setStageIdx(nextStageIdx);
              onContinueToStage?.(nextStageIdx, 'pve');
            }
          } else {
            syncCombatRoute({ mode: 'ai', stageIdx, aiChallengeIdx: aiChallengeIdx + 1 });
          }
        }}
        onReplayStage={() => initMatch(stageIdx, aiChallengeIdx)}
        onBackToMap={() => onBackToCampaign?.()}
        defeatTip={
          mode === 'ai'
            ? 'Äá»•i Ä‘á»™i hÃ¬nh hoáº·c sáº¯p xáº¿p láº¡i vá»‹ trÃ­ chiáº¿n thuáº­t rá»“i thá»­ láº¡i.'
            : suggestDefeatFix(
                team,
                (campaignBrief?.team || [])
                  .map((enemy) => BEAST_CATALOG[enemy.speciesId]?.element)
                  .filter((element): element is BeastElement => Boolean(element)),
              )
        }
      />

      {matchPhase === 'fighting' && battleOutcome === 'ongoing' && (
      <Box
        data-testid="combat-action-bar"
        sx={{
          position: 'absolute',
          left: '50%',
          bottom: 8,
          transform: 'translateX(-50%)',
          zIndex: 40,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 0.4,
          px: 1,
          py: 0.5,
          borderRadius: 2,
          bgcolor: 'rgba(9, 14, 23, 0.92)',
          border: '1px solid rgba(56, 189, 248, 0.35)',
          boxShadow: '0 8px 24px rgba(0,0,0,0.65)',
          width: 'min(560px, calc(100% - 16px))',
          maxWidth: 'calc(100% - 16px)',
        }}
      >
        <Box sx={{ width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 0.5, flexWrap: 'wrap' }}>
          <Typography variant="caption" sx={{ color: '#e2e8f0', fontWeight: 800, fontSize: '0.68rem' }}>
            {interactionPrompt.title}{interactionPrompt.detail ? ` — ${interactionPrompt.detail}` : ''}
          </Typography>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.4 }}>
            {activeUnit.side === 'player' && (
              <Box sx={{ display: 'flex', gap: 0.25 }} aria-label={`Năng lượng ${activePUnit?.energy || 0} trên 3`}>
                {[1, 2, 3].map((pip) => (
                  <Box key={pip} sx={{ width: 8, height: 8, borderRadius: 0.6, bgcolor: (activePUnit?.energy || 0) >= pip ? '#facc15' : 'rgba(255,255,255,0.18)', boxShadow: (activePUnit?.energy || 0) >= pip ? '0 0 6px #fde047' : 'none' }} />
                ))}
              </Box>
            )}
            {selectedOppUnit && isPlayerManualTurn && (
              <Typography variant="caption" sx={{ color: '#fed7aa', fontWeight: 800, fontSize: '0.64rem' }}>
                🎯 {selectedOppUnit.name}
              </Typography>
            )}
          </Box>
        </Box>

        {isPlayerManualTurn ? (
          <Box sx={{ display: 'flex', gap: 0.45, flexWrap: 'wrap', justifyContent: 'center', width: '100%' }}>
            {activePSpecies.skills.map((skill) => {
              const affordable = (activePUnit?.energy || 0) >= skill.energyCost;
              const canUse =
                affordable &&
                !isTurnLocked &&
                battleOutcome === 'ongoing' &&
                activeUnit.side === 'player';
              const isAoeSkill = skill.targeting === 'all_enemies';
              const isUlt = skill.energyCost >= 3;
              const isBuff = skill.power === 0;
              const scopeLabel = isAoeSkill ? 'AOE' : isBuff ? 'Hỗ trợ' : (skill.healTarget === 'all_allies' || skill.healTarget === 'lowest_hp_ally') ? 'Đồng minh' : 'Đơn mục tiêu';
              const disabledReason = !canUse
                ? (!affordable ? 'Không đủ năng lượng' : isTurnLocked ? 'Đang xử lý' : 'Không thể dùng')
                : '';
              return (
                <Button
                  key={skill.id}
                  disabled={!canUse}
                  onClick={() => handleExecuteSkill(skill)}
                  onMouseEnter={() => setHoveredSkillType(isAoeSkill ? 'aoe' : isBuff ? 'buff' : 'single')}
                  onMouseLeave={() => setHoveredSkillType(null)}
                  aria-label={`${skill.name}, ${scopeLabel}, ${skill.energyCost === 0 ? 'tăng 1 năng lượng' : `tốn ${skill.energyCost} năng lượng`}${disabledReason ? `, ${disabledReason}` : ''}`}
                  title={`${skill.name} · ${scopeLabel} · ${skill.description}${disabledReason ? ` · ${disabledReason}` : ''}`}
                  sx={{
                    minWidth: { xs: 74, sm: 88 },
                    maxWidth: 120,
                    flex: { xs: '1 1 45%', sm: '0 0 auto' },
                    minHeight: { xs: 44, sm: 40 },
                    px: 0.7,
                    py: 0.25,
                    borderRadius: 1.2,
                    textTransform: 'none',
                    color: '#f8fafc',
                    border: '1px solid',
                    borderColor: canUse ? (isBuff ? '#22c55e' : isUlt ? '#c084fc' : '#38bdf8') : 'rgba(255,255,255,0.12)',
                    bgcolor: canUse
                      ? isUlt
                        ? 'rgba(168,85,247,0.28)'
                        : isBuff
                          ? 'rgba(34,197,94,0.16)'
                          : 'rgba(56,189,248,0.12)'
                      : 'rgba(255,255,255,0.04)',
                    opacity: canUse ? 1 : 0.72,
                  }}
                >
                  <Box sx={{ width: '100%', minWidth: 0, textAlign: 'left' }}>
                    <Typography variant="caption" fontWeight={900} noWrap sx={{ display: 'block', fontSize: '0.62rem', lineHeight: 1.15 }}>
                      {skill.name}
                    </Typography>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 0.4, alignItems: 'center' }}>
                      <Typography variant="caption" sx={{ color: isAoeSkill ? '#f0abfc' : isBuff ? '#86efac' : '#bae6fd', fontWeight: 800, fontSize: '0.52rem' }}>
                        {scopeLabel}
                      </Typography>
                      <Typography variant="caption" sx={{ color: '#fde047', fontWeight: 800, fontSize: '0.54rem' }}>
                        {skill.energyCost === 0 ? '+1⚡' : `${skill.energyCost}⚡`}
                      </Typography>
                    </Box>
                  </Box>
                </Button>
              );
            })}
          </Box>
        ) : (
          <Typography variant="caption" sx={{ color: '#94a3b8', fontWeight: 700, textAlign: 'center' }}>
            {isAuto && activeUnit.side === 'player' ? 'Đang ở chế độ Tự đánh — thao tác tay tạm ẩn.' : activeUnit.side === 'opp' ? 'Đối thủ đang hành động…' : 'Đang chờ xử lý lượt…'}
          </Typography>
        )}
      </Box>
      )}
    </Box>
  );
};

