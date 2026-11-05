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
} from '@mui/icons-material';
import type { PlayerBeast, BeastSkill, BeastElement } from '../types/beast.types';
import { BEAST_CATALOG, GROUP_CONFIG, ROLE_CONFIG } from '../services/beastCatalog';
import { calculateDamage, createCombatantState } from '../services/combatDamageEngine';
import { Arena3v3Stage, type CombatBeastUnit, type TurnOrderItem } from './Arena3v3Stage';
import { MythicBeastVisual } from './MythicBeastVisual';
import { beastInventoryService, type UserResources } from '../services/beastInventoryService';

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
  const [isAuto, setIsAuto] = useState(false);
  const [speedMultiplier, setSpeedMultiplier] = useState<1 | 2>(1);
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

  // Initialize Match
  const initMatch = (targetStageIdx = stageIdx) => {
    const stageDef = CAMPAIGN_STAGES[Math.min(targetStageIdx, CAMPAIGN_STAGES.length - 1)];

    // Build 3 Player Units (Always exactly 3 units fielded)
    const activeTeam = resolveActiveTeam();
    const newPUnits: CombatBeastUnit[] = activeTeam.map((b, idx) => {
      const s = BEAST_CATALOG[b.speciesId] || BEAST_CATALOG.ember_lizard;
      const baseState = createCombatantState(b);
      const boostedHp = Math.round(baseState.maxHp * teamSynergy.mult);
      const startBarrier = idx === 0 ? Math.round(boostedHp * 0.15) : 0; // Frontline Tank gets 15% vanguard shield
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
        spd: s.baseStats.spd + b.level * 2,
        currentHp: boostedHp,
        maxHp: boostedHp,
        barrierHp: startBarrier,
        energy: 1,
        isShiny: b.isShiny,
        isFainted: false,
        burnTurnsLeft: 0,
        freezeTurnsLeft: 0,
        isStunned: false,
        atkUpTurnsLeft: 0,
        defBreakTurnsLeft: 0,
        statusIcons: startBarrier > 0 ? ['🛡️'] : [],
      };
      return unit;
    });

    // Build 3 Opponent Units
    const avgPlayerLv = Math.max(1, Math.round(newPUnits.reduce((acc, u) => acc + u.level, 0) / newPUnits.length));
    const newOUnits: CombatBeastUnit[] = stageDef.team.map((t, idx) => {
      const s = BEAST_CATALOG[t.speciesId] || BEAST_CATALOG.ember_lizard;
      const effectiveLv = mode === 'pvp' ? Math.max(1, avgPlayerLv + (idx === 0 ? 1 : 0)) : t.level;
      // Scale enemy HP smoothly so early stages are fun and winnable
      const enemyScale = mode === 'pvp' ? 0.95 : targetStageIdx <= 1 ? 0.72 : 0.88;
      const hp = Math.round(s.baseStats.hp * (1 + (effectiveLv - 1) * 0.04) * enemyScale);
      return {
        instanceId: `opp_${targetStageIdx}_${idx}`,
        speciesId: t.speciesId,
        name: mode === 'pvp' ? `${s.name} [Elo ${1250 + targetStageIdx * 100}]` : t.name,
        group: s.group,
        element: s.element,
        role: s.role,
        stage: t.stage as 1 | 2 | 3,
        rarity: t.rarity,
        level: effectiveLv,
        stars: Math.min(5, Math.floor(effectiveLv / 10) + 1),
        spd: s.baseStats.spd + effectiveLv,
        currentHp: hp,
        maxHp: hp,
        barrierHp: 0,
        energy: 1,
        isShiny: idx === 0 && targetStageIdx >= 5,
        isFainted: false,
        burnTurnsLeft: 0,
        freezeTurnsLeft: 0,
        isStunned: false,
        atkUpTurnsLeft: 0,
        defBreakTurnsLeft: 0,
        statusIcons: [],
      };
    });

    setPlayerUnits(newPUnits);
    setOppUnits(newOUnits);
    setSelectedTargetIdx(0);
    setTurnNumber(1);
    setTurnStep(0);
    setActiveUnit({ side: 'player', index: 0 });
    setBattleOutcome('ongoing');
    setIsTurnLocked(false);
    setCombatLogs([
      `🏟️ KHỞI TRANH 3V3: ${stageDef.title} — Kích hoạt [${teamSynergy.name}]!`,
      `🛡️ Tiền Tuyến [${newPUnits[0]?.name}] nhận Khiên Tiên Phong bảo hộ đầu trận!`,
    ]);
  };

  useEffect(() => {
    initMatch(stageIdx);
  }, [stageIdx, mode, team.map((t) => `${t.instanceId}_${t.level}_${t.stars}`).join(',')]);

  // Build SPD-sorted Turn Order Queue for the Top Bar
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
          isCurrent: activeUnit.side === 'opp' && activeUnit.index === idx,
        });
      }
    });
    // Put current active unit at the front, sort remaining by SPD descending
    return items.sort((a, b) => {
      if (a.isCurrent) return -1;
      if (b.isCurrent) return 1;
      return b.spd - a.spd;
    });
  }, [playerUnits, oppUnits, activeUnit]);

  // Reactive Bot Turn & Continuous Uninterrupted Auto-Battle Driver
  useEffect(() => {
    if (battleOutcome !== 'ongoing' || isTurnLocked) return;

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
      // Smart Auto AI: pick Ultimate if energy >= 3, else Special if energy >= 1, else Basic
      const affordable = s.skills.filter((sk) => sk.energyCost <= pUnit.energy);
      const chosenSkill = affordable[affordable.length - 1] || s.skills[0];

      const delay = speedMultiplier === 2 ? 220 : 450;
      const timer = setTimeout(() => {
        handleExecuteSkill(chosenSkill);
      }, delay);
      return () => clearTimeout(timer);
    }
  }, [turnStep, activeUnit.side, activeUnit.index, battleOutcome, isTurnLocked, isAuto, speedMultiplier]);

  // Advance to the next living unit in alternating team rotation
  const advanceTurn = (
    nextP: CombatBeastUnit[],
    nextO: CombatBeastUnit[],
    justActedSide: 'player' | 'opp',
    justActedIdx: number
  ) => {
    const allODead = nextO.every((u) => u.isFainted || u.currentHp <= 0);
    if (allODead) {
      setBattleOutcome('victory');
      setIsTurnLocked(false);

      // Grant Rewards & Level-Up EXP to Player Team!
      const stageDef = CAMPAIGN_STAGES[Math.min(stageIdx, CAMPAIGN_STAGES.length - 1)];
      const res = beastInventoryService.getResources();
      res.gold += stageDef.rewardGold;
      res.gems += stageDef.rewardGems;
      res.foodBait += 3;
      res.shards += 8;
      beastInventoryService.saveResources(res);

      // Level up all participating team members by +1 Level from combat EXP!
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
        `🏆 CHIẾN THẮNG! Cả đội hình nhận EXP Thực Chiến (+1 Cấp Độ), +${stageDef.rewardGold} 🪙 Vàng, +${stageDef.rewardGems} 💎 Kim Cương, +8 Mảnh Tinh Hồn!`,
        ...prev,
      ]);
      return;
    }

    const allPDead = nextP.every((u) => u.isFainted || u.currentHp <= 0);
    if (allPDead) {
      setBattleOutcome('defeat');
      setIsTurnLocked(false);
      setCombatLogs((prev) => [`💀 Đội hình đã kiệt sức! Hãy chọn Ải thấp hơn để cày cấp hoặc Đột Phá Sao trong Chuồng Sinh Thái.`, ...prev]);
      return;
    }

    setTurnNumber((t) => t + 1);

    if (justActedSide === 'player') {
      // Find next living opponent rotating through indices 0 -> 1 -> 2
      let candidate = justActedIdx % nextO.length;
      for (let step = 0; step < nextO.length; step++) {
        const checkIdx = (justActedIdx + step) % nextO.length;
        if (!nextO[checkIdx].isFainted && nextO[checkIdx].currentHp > 0) {
          candidate = checkIdx;
          break;
        }
      }
      setActiveUnit({ side: 'opp', index: candidate });
      setIsTurnLocked(false);
      setTurnStep((s) => s + 1);
    } else {
      // Find next living player beast rotating through 0 -> 1 -> 2
      let candidate = (justActedIdx + 1) % nextP.length;
      for (let step = 0; step < nextP.length; step++) {
        const checkIdx = (justActedIdx + 1 + step) % nextP.length;
        if (!nextP[checkIdx].isFainted && nextP[checkIdx].currentHp > 0) {
          candidate = checkIdx;
          break;
        }
      }
      setActiveUnit({ side: 'player', index: candidate });
      setIsTurnLocked(false);
      setTurnStep((s) => s + 1);
    }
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

    const isStatusBuff = skill.power === 0;
    const isAoe = skill.energyCost >= 3;

    setAttackingUnit({ side: 'player', index: pIdx });
    setActiveVfx({
      type: skill.element,
      fromSide: 'player',
      fromIdx: pIdx,
      toIdx: isStatusBuff ? pIdx : tIdx,
      isAoe,
      isHeal: isStatusBuff || skill.effectType === 'lifesteal',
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

    setAttackingUnit({ side: 'opp', index: botIdx });
    setActiveVfx({
      type: chosenSkill.element,
      fromSide: 'opp',
      fromIdx: botIdx,
      toIdx: targetPIdx,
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

  const currentStageDef = CAMPAIGN_STAGES[Math.min(stageIdx, CAMPAIGN_STAGES.length - 1)];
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
          <Button
            variant={isAuto ? 'contained' : 'outlined'}
            size="small"
            startIcon={<AutoIcon />}
            onClick={() => setIsAuto(!isAuto)}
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
            startIcon={<ResetIcon />}
            onClick={() => initMatch(stageIdx)}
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

      {/* CAMPAIGN STAGE SELECTOR (Thanh Chọn Ải từ Lv.1 -> Lv.50 bao quát 5 Tộc Hệ) */}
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
          🗺️ CHỌN ẢI:
        </Typography>
        {CAMPAIGN_STAGES.map((st, idx) => (
          <Chip
            key={st.id}
            label={st.shortLabel}
            onClick={() => setStageIdx(idx)}
            sx={{
              cursor: 'pointer',
              fontWeight: 900,
              fontSize: '0.72rem',
              height: 28,
              bgcolor: stageIdx === idx ? '#38bdf8' : 'rgba(15, 23, 42, 0.85)',
              color: stageIdx === idx ? '#000' : '#cbd5e1',
              border: `1px solid ${stageIdx === idx ? '#38bdf8' : 'rgba(255,255,255,0.12)'}`,
              transition: 'all 0.2s ease',
              '&:hover': { bgcolor: stageIdx === idx ? '#38bdf8' : 'rgba(56, 189, 248, 0.18)' },
            }}
          />
        ))}
      </Box>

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
                        minHeight: 88,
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
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', width: '100%', mb: 0.3 }}>
                        <Typography variant="body2" fontWeight={900}>
                          {skill.name}
                        </Typography>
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
                          ? '💥 TUYỆT KỸ AOE (TOÀN ĐỘI ĐỊCH)'
                          : isBuff
                          ? '🛡️ KHIÊN / BUFF TOÀN ĐỘI TA'
                          : `⚔️ ĐÁNH ĐƠN (UY LỰC ${skill.power})`}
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
