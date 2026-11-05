import { useState, useEffect, useRef } from 'react';
import {
  Box,
  Typography,
  Button,
  Grid,
  Chip,
  Tabs,
  Tab,
  IconButton,
  Tooltip,
} from '@mui/material';
import {
  SmartToy as BotIcon,
  Group as PvpIcon,
  Refresh as ResetIcon,
  PlayArrow as AutoIcon,
  FastForward as SpeedIcon,
  FlashOn as EnergyIcon,
  AutoAwesome as SparkleIcon,
} from '@mui/icons-material';
import type { PlayerBeast, BeastSkill, BeastElement } from '../types/beast.types';
import { BEAST_CATALOG } from '../services/beastCatalog';
import { calculateDamage, createCombatantState, type CombatantState } from '../services/combatDamageEngine';
import { Arena3v3Stage, type CombatBeastUnit } from './Arena3v3Stage';
import { beastInventoryService, type UserResources } from '../services/beastInventoryService';

export interface BeastArenaGameProps {
  playerBeast: PlayerBeast;
  team: PlayerBeast[];
  onSwitchActiveBeast: (beast: PlayerBeast) => void;
  resources: UserResources;
  onResourcesUpdated: () => void;
  onOpenGacha: () => void;
}

// 3v3 Campaign Stages (Full 3 enemy beasts each)
const TRIAL_3V3_STAGES = [
  {
    floor: 1,
    title: 'Tầng 1: Đầm Lầy Tro (Đội Hình Tân Binh)',
    team: [
      { speciesId: 'aqua_turtle', name: 'Thủy Giáp Quy (Tanker)', level: 5, stage: 1, rarity: 'R' as const },
      { speciesId: 'ember_lizard', name: 'Tiểu Hỏa Tích (Sát Thương)', level: 5, stage: 1, rarity: 'R' as const },
      { speciesId: 'seed_sprout', name: 'Mầm Xanh (Hỗ Trợ)', level: 4, stage: 1, rarity: 'R' as const },
    ],
  },
  {
    floor: 10,
    title: 'Tầng 10: Rừng Linh Thụ (Đội Hình Tiến Hóa)',
    team: [
      { speciesId: 'tidal_tortoise', name: 'Hải Ba Linh Quy', level: 18, stage: 2, rarity: 'SR' as const },
      { speciesId: 'flame_raptor', name: 'Hỏa Khủng Long', level: 18, stage: 2, rarity: 'SR' as const },
      { speciesId: 'bloom_beast', name: 'Cự Thảo Nụ Hoa', level: 16, stage: 2, rarity: 'SR' as const },
    ],
  },
  {
    floor: 25,
    title: 'Tầng 25: Lôi Đình Bão Tố (Đội Hình Huyền Thoại)',
    team: [
      { speciesId: 'leviathan_cannon', name: 'Thần Pháo Biển Sâu', level: 35, stage: 3, rarity: 'SSR' as const },
      { speciesId: 'thunder_monarch', name: 'Lôi Đình Cuồng Thú', level: 36, stage: 2, rarity: 'SSR' as const },
      { speciesId: 'inferno_dragon', name: 'Hắc Hỏa Thần Long', level: 35, stage: 3, rarity: 'SSR' as const },
    ],
  },
  {
    floor: 50,
    title: 'Tầng 50: Hư Không Tận Cùng (BOSS THẦN THOẠI)',
    team: [
      { speciesId: 'void_emperor', name: 'Hư Không Siêu Thần (UR)', level: 60, stage: 1, rarity: 'UR' as const },
      { speciesId: 'sky_dragon', name: 'Khởi Nguyên Long Thần', level: 55, stage: 3, rarity: 'SSR' as const },
      { speciesId: 'gaia_titan', name: 'Vạn Cổ Thụ Thần', level: 55, stage: 3, rarity: 'SSR' as const },
    ],
  },
];

export const BeastArenaGame: React.FC<BeastArenaGameProps> = ({
  team,
  resources,
  onResourcesUpdated,
  onOpenGacha,
}) => {
  const [mode, setMode] = useState<'pve' | 'pvp'>('pve');
  const [stageIdx, setStageIdx] = useState(0);

  // Auto Battle & Speed Toggle
  const [isAuto, setIsAuto] = useState(false);
  const [speedMultiplier, setSpeedMultiplier] = useState<1 | 2>(1);

  // Turn Order State: whose turn is it? (side + index)
  const [currentTurnUnit, setCurrentTurnUnit] = useState<{ side: 'player' | 'opp'; index: number }>({ side: 'player', index: 0 });
  const [selectedTargetIdx, setSelectedTargetIdx] = useState<number>(0);

  // Animation states
  const [attackingUnit, setAttackingUnit] = useState<{ side: 'player' | 'opp'; index: number } | null>(null);
  const [hurtUnit, setHurtUnit] = useState<{ side: 'player' | 'opp'; index: number } | null>(null);
  const [floatingText, setFloatingText] = useState<{
    targetSide: 'player' | 'opp';
    targetIdx: number;
    text: string;
    isCrit?: boolean;
    rating?: string;
    id: number;
  } | null>(null);
  const [activeVfx, setActiveVfx] = useState<{
    type: BeastElement;
    fromSide: 'player' | 'opp';
    fromIdx: number;
    toIdx: number;
    isAoe?: boolean;
    id: number;
  } | null>(null);

  const [combatLogs, setCombatLogs] = useState<string[]>([]);
  const [isTurnLocked, setIsTurnLocked] = useState(false);
  const [battleOutcome, setBattleOutcome] = useState<'ongoing' | 'victory' | 'defeat'>('ongoing');

  // Player Units State
  const [playerUnits, setPlayerUnits] = useState<CombatBeastUnit[]>(() => {
    return team.slice(0, 3).map((b) => {
      const s = BEAST_CATALOG[b.speciesId] || BEAST_CATALOG.ember_lizard;
      const state = createCombatantState(b);
      return {
        instanceId: b.instanceId,
        speciesId: b.speciesId,
        name: b.nickname,
        element: s.element,
        stage: s.stage,
        rarity: s.rarity,
        level: b.level,
        currentHp: state.maxHp,
        maxHp: state.maxHp,
        barrierHp: 0,
        energy: 1,
        isShiny: b.isShiny,
        isFainted: false,
        statusIcons: [],
      };
    });
  });

  // Opponent Units State
  const [oppUnits, setOppUnits] = useState<CombatBeastUnit[]>(() => {
    const stage = TRIAL_3V3_STAGES[0];
    return stage.team.map((t, idx) => {
      const s = BEAST_CATALOG[t.speciesId] || BEAST_CATALOG.ember_lizard;
      const hp = Math.round(s.baseStats.hp * (1 + (t.level - 1) * 0.04));
      return {
        instanceId: `opp_${idx}`,
        speciesId: t.speciesId,
        name: t.name,
        element: s.element,
        stage: t.stage as 1 | 2 | 3,
        rarity: t.rarity,
        level: t.level,
        currentHp: hp,
        maxHp: hp,
        barrierHp: 0,
        energy: 1,
        isShiny: idx === 0 && stageIdx >= 2,
        isFainted: false,
        statusIcons: [],
      };
    });
  });

  // Initialize or Reset Match
  const initMatch = (newStageIdx = stageIdx) => {
    const stage = TRIAL_3V3_STAGES[Math.min(newStageIdx, TRIAL_3V3_STAGES.length - 1)];

    // Reset Player Team
    const newPUnits: CombatBeastUnit[] = team.slice(0, 3).map((b) => {
      const s = BEAST_CATALOG[b.speciesId] || BEAST_CATALOG.ember_lizard;
      const state = createCombatantState(b);
      return {
        instanceId: b.instanceId,
        speciesId: b.speciesId,
        name: b.nickname,
        element: s.element,
        stage: s.stage,
        rarity: s.rarity,
        level: b.level,
        currentHp: state.maxHp,
        maxHp: state.maxHp,
        barrierHp: 0,
        energy: 1,
        isShiny: b.isShiny,
        isFainted: false,
        statusIcons: [],
      };
    });

    // Reset Opponent Team
    const newOUnits: CombatBeastUnit[] = stage.team.map((t, idx) => {
      const s = BEAST_CATALOG[t.speciesId] || BEAST_CATALOG.ember_lizard;
      const hp = Math.round(s.baseStats.hp * (1 + (t.level - 1) * 0.04));
      return {
        instanceId: `opp_${newStageIdx}_${idx}`,
        speciesId: t.speciesId,
        name: mode === 'pvp' ? `Chiến Thú ${idx + 1} (Elo ${1300 + newStageIdx * 90})` : t.name,
        element: s.element,
        stage: t.stage as 1 | 2 | 3,
        rarity: t.rarity,
        level: mode === 'pvp' ? Math.max(1, newPUnits[0]?.level || 10) : t.level,
        currentHp: hp,
        maxHp: hp,
        barrierHp: 0,
        energy: 1,
        isShiny: idx === 0 && newStageIdx >= 2,
        isFainted: false,
        statusIcons: [],
      };
    });

    setPlayerUnits(newPUnits);
    setOppUnits(newOUnits);
    setSelectedTargetIdx(0);
    setCurrentTurnUnit({ side: 'player', index: 0 });
    setBattleOutcome('ongoing');
    setIsTurnLocked(false);
    setCombatLogs([
      `⚔️ BẮT ĐẦU ĐẠI CHIẾN 3V3: ${stage.title}!`,
      `🎯 Hãy click vào thú đối phương bên phải để chọn mục tiêu tấn công!`,
    ]);
  };

  useEffect(() => {
    initMatch(stageIdx);
  }, [team.length, stageIdx, mode]);

  // Turn Progression: find next living unit
  const advanceTurn = (currentP: CombatBeastUnit[], currentO: CombatBeastUnit[], lastSide: 'player' | 'opp', lastIdx: number) => {
    // Check Victory/Defeat first
    const allODead = currentO.every((u) => u.isFainted || u.currentHp <= 0);
    if (allODead) {
      setBattleOutcome('victory');
      setCombatLogs((prev) => [`🏆 CHIẾN THẮNG HUY HOÀNG! Toàn bộ 3 thú đối phương đã bị tiêu diệt!`, ...prev]);
      const res = beastInventoryService.getResources();
      res.gold += 600 + stageIdx * 200;
      res.gems += 80;
      res.foodBait += 3;
      beastInventoryService.saveResources(res);
      onResourcesUpdated();
      setIsTurnLocked(false);
      return;
    }

    const allPDead = currentP.every((u) => u.isFainted || u.currentHp <= 0);
    if (allPDead) {
      setBattleOutcome('defeat');
      setCombatLogs((prev) => [`💀 THẤT BẠI! Toàn bộ đội hình 3 thú của bạn đã gục ngã.`, ...prev]);
      setIsTurnLocked(false);
      return;
    }

    // Switch sides
    if (lastSide === 'player') {
      // Find living opponent
      const nextOppIdx = currentO.findIndex((u, i) => !u.isFainted && u.currentHp > 0);
      setCurrentTurnUnit({ side: 'opp', index: nextOppIdx >= 0 ? nextOppIdx : 0 });

      // Trigger Bot Action after delay
      const delay = speedMultiplier === 2 ? 300 : 600;
      setTimeout(() => {
        executeBotTurn(currentP, currentO, nextOppIdx >= 0 ? nextOppIdx : 0);
      }, delay);
    } else {
      // Find living player beast
      let nextPIdx = (lastIdx + 1) % currentP.length;
      while (currentP[nextPIdx].isFainted || currentP[nextPIdx].currentHp <= 0) {
        nextPIdx = (nextPIdx + 1) % currentP.length;
      }
      setCurrentTurnUnit({ side: 'player', index: nextPIdx });
      setIsTurnLocked(false);

      // If Auto is enabled, execute player turn automatically
      if (isAuto) {
        const pUnit = currentP[nextPIdx];
        const pSpecies = BEAST_CATALOG[pUnit.speciesId];
        const skill = pSpecies.skills[0]; // use basic or first skill
        setTimeout(() => {
          handleExecuteSkill(skill, nextPIdx);
        }, 400);
      }
    }
  };

  // Player Executes a Skill
  const handleExecuteSkill = (skill: BeastSkill, activeIdx = currentTurnUnit.index) => {
    if (isTurnLocked || battleOutcome !== 'ongoing' || currentTurnUnit.side !== 'player') return;

    const pUnit = playerUnits[activeIdx];
    if (pUnit.energy < skill.energyCost) {
      alert(`Cần ${skill.energyCost} Năng lượng!`);
      return;
    }

    setIsTurnLocked(true);

    // Make sure target is alive
    let targetIdx = selectedTargetIdx;
    if (oppUnits[targetIdx].isFainted || oppUnits[targetIdx].currentHp <= 0) {
      targetIdx = oppUnits.findIndex((u) => !u.isFainted && u.currentHp > 0);
      if (targetIdx === -1) return;
      setSelectedTargetIdx(targetIdx);
    }

    const nextEnergy = skill.energyCost === 0 ? Math.min(3, pUnit.energy + 1) : pUnit.energy - skill.energyCost;

    // Trigger Attacking Animation
    setAttackingUnit({ side: 'player', index: activeIdx });
    setActiveVfx({
      type: skill.element,
      fromSide: 'player',
      fromIdx: activeIdx,
      toIdx: targetIdx,
      isAoe: skill.energyCost >= 3, // Ultimates are AoE!
      id: Date.now(),
    });

    const isAoe = skill.energyCost >= 3;
    const animDelay = speedMultiplier === 2 ? 220 : 420;

    setTimeout(() => {
      setAttackingUnit(null);

      // Create dummy combatant states for damage calculation
      const dummyPState = createCombatantState({
        instanceId: pUnit.instanceId,
        speciesId: pUnit.speciesId,
        nickname: pUnit.name,
        level: pUnit.level,
        xp: 0,
        stars: 2,
        isShiny: pUnit.isShiny,
        bond: 50,
        currentHp: pUnit.currentHp,
        energy: pUnit.energy,
        equippedSkillIds: [],
      });

      const updatedOppUnits = [...oppUnits];

      if (isAoe) {
        // Damage ALL living opponents!
        updatedOppUnits.forEach((oUnit, oIdx) => {
          if (!oUnit.isFainted && oUnit.currentHp > 0) {
            const dummyOState = createCombatantState({
              instanceId: oUnit.instanceId,
              speciesId: oUnit.speciesId,
              nickname: oUnit.name,
              level: oUnit.level,
              xp: 0,
              stars: 1,
              isShiny: false,
              bond: 40,
              currentHp: oUnit.currentHp,
              energy: oUnit.energy,
              equippedSkillIds: [],
            });

            const result = calculateDamage(dummyPState, dummyOState, skill);
            const nextHp = Math.max(0, oUnit.currentHp - result.finalDamage);
            oUnit.currentHp = nextHp;
            if (nextHp <= 0) oUnit.isFainted = true;
          }
        });
        setHurtUnit({ side: 'opp', index: targetIdx });
        setFloatingText({ targetSide: 'opp', targetIdx, text: `AOE QUÉT SẠCH!`, isCrit: true, id: Date.now() });
        setCombatLogs((prev) => [`💥 ${pUnit.name} phóng Tuyệt Kỹ [${skill.name}] quét sạch đội hình đối phương!`, ...prev]);
      } else {
        // Single Target Attack
        const targetOpp = updatedOppUnits[targetIdx];
        const dummyOState = createCombatantState({
          instanceId: targetOpp.instanceId,
          speciesId: targetOpp.speciesId,
          nickname: targetOpp.name,
          level: targetOpp.level,
          xp: 0,
          stars: 1,
          isShiny: false,
          bond: 40,
          currentHp: targetOpp.currentHp,
          energy: targetOpp.energy,
          equippedSkillIds: [],
        });

        const result = calculateDamage(dummyPState, dummyOState, skill);
        const nextHp = Math.max(0, targetOpp.currentHp - result.finalDamage);
        targetOpp.currentHp = nextHp;
        if (nextHp <= 0) targetOpp.isFainted = true;

        setHurtUnit({ side: 'opp', index: targetIdx });
        setFloatingText({ targetSide: 'opp', targetIdx, text: `-${result.finalDamage}`, isCrit: result.isCrit, id: Date.now() });
        setCombatLogs((prev) => [result.log, ...prev]);
      }

      setOppUnits(updatedOppUnits);

      // Update Player Energy
      const updatedPlayerUnits = [...playerUnits];
      updatedPlayerUnits[activeIdx].energy = nextEnergy;
      setPlayerUnits(updatedPlayerUnits);

      setTimeout(() => {
        setHurtUnit(null);
        advanceTurn(updatedPlayerUnits, updatedOppUnits, 'player', activeIdx);
      }, animDelay);
    }, animDelay);
  };

  // Bot Turn Execution
  const executeBotTurn = (currentP: CombatBeastUnit[], currentO: CombatBeastUnit[], botIdx: number) => {
    const oUnit = currentO[botIdx];
    if (!oUnit || oUnit.isFainted || oUnit.currentHp <= 0) {
      advanceTurn(currentP, currentO, 'opp', botIdx);
      return;
    }

    // Find living player target (focus on lowest HP)
    const livingTargets = currentP.filter((p) => !p.isFainted && p.currentHp > 0);
    if (livingTargets.length === 0) return;

    const targetP = livingTargets.reduce((prev, curr) => (curr.currentHp < prev.currentHp ? curr : prev));
    const targetPIdx = currentP.findIndex((p) => p.instanceId === targetP.instanceId);

    const s = BEAST_CATALOG[oUnit.speciesId];
    const skill = s.skills[0]; // bot basic skill

    setAttackingUnit({ side: 'opp', index: botIdx });
    setActiveVfx({
      type: skill.element,
      fromSide: 'opp',
      fromIdx: botIdx,
      toIdx: targetPIdx,
      id: Date.now(),
    });

    const animDelay = speedMultiplier === 2 ? 220 : 420;

    setTimeout(() => {
      setAttackingUnit(null);

      const dummyOState = createCombatantState({
        instanceId: oUnit.instanceId,
        speciesId: oUnit.speciesId,
        nickname: oUnit.name,
        level: oUnit.level,
        xp: 0,
        stars: 1,
        isShiny: false,
        bond: 40,
        currentHp: oUnit.currentHp,
        energy: oUnit.energy,
        equippedSkillIds: [],
      });

      const dummyPState = createCombatantState({
        instanceId: targetP.instanceId,
        speciesId: targetP.speciesId,
        nickname: targetP.name,
        level: targetP.level,
        xp: 0,
        stars: 2,
        isShiny: targetP.isShiny,
        bond: 50,
        currentHp: targetP.currentHp,
        energy: targetP.energy,
        equippedSkillIds: [],
      });

      const result = calculateDamage(dummyOState, dummyPState, skill);
      const nextHp = Math.max(0, targetP.currentHp - result.finalDamage);

      const updatedPUnits = [...currentP];
      updatedPUnits[targetPIdx].currentHp = nextHp;
      if (nextHp <= 0) updatedPUnits[targetPIdx].isFainted = true;

      setPlayerUnits(updatedPUnits);
      setHurtUnit({ side: 'player', index: targetPIdx });
      setFloatingText({ targetSide: 'player', targetIdx: targetPIdx, text: `-${result.finalDamage}`, isCrit: result.isCrit, id: Date.now() });
      setCombatLogs((prev) => [result.log, ...prev]);

      setTimeout(() => {
        setHurtUnit(null);
        advanceTurn(updatedPUnits, currentO, 'opp', botIdx);
      }, animDelay);
    }, animDelay);
  };

  const activePUnit = playerUnits[currentTurnUnit.index] || playerUnits[0];
  const activePSpecies = BEAST_CATALOG[activePUnit.speciesId] || BEAST_CATALOG.ember_lizard;
  const skills = activePSpecies.skills;

  return (
    <Box sx={{ width: '100%' }}>
      {/* Top Header: Mode & Match Controls (AUTO, 2X, RESET, GACHA) */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2, flexWrap: 'wrap', gap: 1 }}>
        <Tabs
          value={mode}
          onChange={(_, val) => setMode(val)}
          sx={{
            '& .MuiTab-root': { color: '#94a3b8', fontWeight: 800, minHeight: 40 },
            '& .Mui-selected': { color: '#38bdf8' },
            '& .MuiTabs-indicator': { bgcolor: '#38bdf8' },
          }}
        >
          <Tab icon={<BotIcon sx={{ fontSize: 18 }} />} iconPosition="start" label="Tháp 3v3 (PvE)" value="pve" />
          <Tab icon={<PvpIcon sx={{ fontSize: 18 }} />} iconPosition="start" label="Đấu Trường 3v3 (PvP Elo)" value="pvp" />
        </Tabs>

        {/* Tactical HUD Controls: AUTO & SPEED */}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <Button
            variant={isAuto ? 'contained' : 'outlined'}
            size="small"
            startIcon={<AutoIcon />}
            onClick={() => setIsAuto(!isAuto)}
            sx={{
              bgcolor: isAuto ? '#22c55e' : 'transparent',
              color: isAuto ? '#000' : '#4ade80',
              borderColor: '#22c55e',
              fontWeight: 900,
            }}
          >
            {isAuto ? 'AUTO: BẬT' : 'TỰ ĐỘNG (AUTO)'}
          </Button>

          <Button
            variant="outlined"
            size="small"
            startIcon={<SpeedIcon />}
            onClick={() => setSpeedMultiplier(speedMultiplier === 1 ? 2 : 1)}
            sx={{ borderColor: '#facc15', color: '#facc15', fontWeight: 900 }}
          >
            TỐC ĐỘ: x{speedMultiplier}
          </Button>

          <Button
            variant="outlined"
            size="small"
            startIcon={<ResetIcon />}
            onClick={() => initMatch(stageIdx)}
            sx={{ borderColor: 'rgba(255,255,255,0.2)', color: '#cbd5e1' }}
          >
            Làm Mới
          </Button>

          <Button
            variant="contained"
            size="small"
            startIcon={<SparkleIcon />}
            onClick={onOpenGacha}
            sx={{
              background: 'linear-gradient(135deg, #eab308 0%, #ca8a04 100%)',
              color: '#000',
              fontWeight: 900,
            }}
          >
            Gacha
          </Button>
        </Box>
      </Box>

      {/* 3V3 STAGE ARENA */}
      <Arena3v3Stage
        playerTeam={playerUnits}
        oppTeam={oppUnits}
        activePlayerIdx={currentTurnUnit.side === 'player' ? currentTurnUnit.index : -1}
        selectedTargetIdx={selectedTargetIdx}
        onSelectTarget={(idx) => setSelectedTargetIdx(idx)}
        attackingUnit={attackingUnit}
        hurtUnit={hurtUnit}
        floatingText={floatingText}
        activeVfx={activeVfx}
      />

      {/* Battle Outcome Banner */}
      {battleOutcome !== 'ongoing' && (
        <Box
          sx={{
            mt: 2,
            p: 2,
            borderRadius: 2,
            textAlign: 'center',
            bgcolor: battleOutcome === 'victory' ? 'rgba(34, 197, 94, 0.15)' : 'rgba(239, 68, 68, 0.15)',
            border: `1px solid ${battleOutcome === 'victory' ? '#22c55e' : '#ef4444'}`,
          }}
        >
          <Typography variant="h6" fontWeight={900} sx={{ color: battleOutcome === 'victory' ? '#4ade80' : '#f87171' }}>
            {battleOutcome === 'victory' ? '🎉 CHIẾN THẮNG HUY HOÀNG 3V3!' : '💀 THẤT BẠI! HÃY NÂNG CẤP VÀ ĐỘT PHÁ SAO THẦN THÚ.'}
          </Typography>
          <Button
            variant="contained"
            onClick={() => {
              if (battleOutcome === 'victory') {
                setStageIdx((prev) => (prev + 1) % TRIAL_3V3_STAGES.length);
              } else {
                initMatch(stageIdx);
              }
            }}
            sx={{ mt: 1.5, bgcolor: '#38bdf8', color: '#000', fontWeight: 900 }}
          >
            {battleOutcome === 'victory' ? 'TIẾP TỤC TẦNG TIẾP THEO ➔' : 'TÁI ĐẤU LẠI ↺'}
          </Button>
        </Box>
      )}

      {/* Action Skills Panel & Combat Logs */}
      <Grid container spacing={2} sx={{ mt: 1.5 }}>
        {/* Left: Skills for Current Active Beast */}
        <Grid item xs={12} md={7}>
          <Box sx={{ p: 2, borderRadius: 2.5, bgcolor: 'rgba(15, 23, 42, 0.85)', border: '1px solid rgba(255,255,255,0.08)' }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1.2 }}>
              <Typography variant="subtitle2" fontWeight={800} sx={{ color: '#38bdf8' }}>
                LƯỢT ĐÁNH CỦA: [{activePUnit.name}] (Năng Lượng: {activePUnit.energy}/3 ⚡)
              </Typography>
              <Chip
                label={`Mục Tiêu Đang Chọn: ${oppUnits[selectedTargetIdx]?.name || 'Chưa chọn'}`}
                size="small"
                sx={{ bgcolor: 'rgba(249, 115, 22, 0.2)', color: '#f97316', fontWeight: 800 }}
              />
            </Box>

            <Grid container spacing={1.5}>
              {skills.map((skill) => {
                const canUse =
                  activePUnit.energy >= skill.energyCost &&
                  !isTurnLocked &&
                  battleOutcome === 'ongoing' &&
                  currentTurnUnit.side === 'player';
                const isUltimate = skill.energyCost >= 3;

                return (
                  <Grid item xs={12} sm={4} key={skill.id}>
                    <Button
                      fullWidth
                      variant={isUltimate ? 'contained' : 'outlined'}
                      disabled={!canUse}
                      onClick={() => handleExecuteSkill(skill)}
                      sx={{
                        p: 1.2,
                        height: '100%',
                        flexDirection: 'column',
                        alignItems: 'flex-start',
                        textAlign: 'left',
                        borderRadius: 2,
                        background: isUltimate
                          ? canUse
                            ? 'linear-gradient(135deg, #a855f7 0%, #7e22ce 100%)'
                            : 'rgba(255,255,255,0.05)'
                          : canUse
                          ? 'rgba(56, 189, 248, 0.05)'
                          : 'rgba(255,255,255,0.02)',
                        borderColor: canUse ? '#38bdf8' : 'rgba(255,255,255,0.08)',
                        color: '#f8fafc',
                      }}
                    >
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', width: '100%', mb: 0.4 }}>
                        <Typography variant="body2" fontWeight={900}>
                          {skill.name}
                        </Typography>
                        <Chip
                          label={skill.energyCost === 0 ? '+1 Năng Lượng' : `Hao ${skill.energyCost} ⚡`}
                          size="small"
                          sx={{ fontSize: '0.65rem', height: 18, bgcolor: 'rgba(0,0,0,0.3)', color: '#fff' }}
                        />
                      </Box>
                      <Typography variant="caption" sx={{ color: '#cbd5e1', fontSize: '0.72rem', display: 'block', mb: 0.3 }}>
                        {isUltimate ? '💥 TUYỆT KỸ AOE (TOÀN ĐỘI)' : `Sát thương: ${skill.power}`}
                      </Typography>
                      <Typography variant="caption" sx={{ color: '#94a3b8', fontSize: '0.68rem', lineHeight: 1.2 }}>
                        {skill.description}
                      </Typography>
                    </Button>
                  </Grid>
                );
              })}
            </Grid>
          </Box>
        </Grid>

        {/* Right: Live Combat Logs */}
        <Grid item xs={12} md={5}>
          <Box sx={{ p: 2, borderRadius: 2.5, bgcolor: 'rgba(15, 23, 42, 0.85)', border: '1px solid rgba(255,255,255,0.08)', height: '100%' }}>
            <Typography variant="subtitle2" fontWeight={800} sx={{ color: '#94a3b8', mb: 1 }}>
              NHẬT KÝ CHIẾN ĐẤU (3V3 BREAKDOWN):
            </Typography>
            <Box sx={{ maxHeight: 130, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 0.6 }}>
              {combatLogs.map((log, i) => (
                <Typography
                  key={i}
                  variant="caption"
                  sx={{
                    color: log.includes('CHIẾN THẮNG')
                      ? '#4ade80'
                      : log.includes('THẤT BẠI')
                      ? '#f87171'
                      : log.includes('BẠO KÍCH') || log.includes('AOE')
                      ? '#fde047'
                      : '#cbd5e1',
                    fontSize: '0.75rem',
                  }}
                >
                  {log}
                </Typography>
              ))}
            </Box>
          </Box>
        </Grid>
      </Grid>
    </Box>
  );
};
