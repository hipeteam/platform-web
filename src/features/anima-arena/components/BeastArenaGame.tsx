import { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Button,
  Grid,
  Chip,
  Tabs,
  Tab,
  Dialog,
  DialogContent,
} from '@mui/material';
import {
  SportsKabaddi as FightIcon,
  AutoAwesome as SparkleIcon,
  Refresh as ResetIcon,
  SmartToy as BotIcon,
  Group as PvpIcon,
  SwapHoriz as SwitchPetIcon,
  Bolt as SpdIcon,
} from '@mui/icons-material';
import type { PlayerBeast, BeastSkill, BeastElement } from '../types/beast.types';
import { BEAST_CATALOG } from '../services/beastCatalog';
import {
  createCombatantState,
  calculateDamage,
  type CombatantState,
} from '../services/combatDamageEngine';
import { BeastCombatStage } from './BeastCombatStage';
import { beastInventoryService, type UserResources } from '../services/beastInventoryService';

export interface BeastArenaGameProps {
  playerBeast: PlayerBeast;
  team: PlayerBeast[];
  onSwitchActiveBeast: (beast: PlayerBeast) => void;
  resources: UserResources;
  onResourcesUpdated: () => void;
  onOpenGacha: () => void;
}

// Bot Presets with full 3-beast teams for higher floors
const TRIAL_STAGES = [
  {
    floor: 1,
    title: 'Tầng 1: Đầm Lầy Tro',
    team: [{ level: 5, speciesId: 'ember_lizard', name: 'Tiểu Hỏa Vệ Binh' }],
  },
  {
    floor: 5,
    title: 'Tầng 5: Khe Nứt Nham Thạch',
    team: [
      { level: 15, speciesId: 'flame_raptor', name: 'Hỏa Khủng Long' },
      { level: 12, speciesId: 'aqua_turtle', name: 'Thủy Giáp Quy' },
    ],
  },
  {
    floor: 15,
    title: 'Tầng 15: Vực Biển Sâu',
    team: [
      { level: 28, speciesId: 'leviathan_cannon', name: 'Thần Pháo Biển Sâu' },
      { level: 25, speciesId: 'spark_rodent', name: 'Lôi Điện Thử' },
    ],
  },
  {
    floor: 30,
    title: 'Tầng 30: Đỉnh Bão Tố',
    team: [
      { level: 42, speciesId: 'thunder_monarch', name: 'Thiên Phạt Lôi Thú' },
      { level: 40, speciesId: 'gaia_titan', name: 'Vạn Cổ Thụ Thần' },
      { level: 38, speciesId: 'inferno_dragon', name: 'Hắc Hỏa Long' },
    ],
  },
  {
    floor: 50,
    title: 'Tầng 50: Hư Không Tận Cùng (BOSS THẦN THOẠI)',
    team: [
      { level: 60, speciesId: 'void_emperor', name: 'Hư Không Siêu Thần (UR)' },
      { level: 55, speciesId: 'sky_dragon', name: 'Khởi Nguyên Long Thần' },
      { level: 55, speciesId: 'inferno_dragon', name: 'Hắc Hỏa Thần Long' },
    ],
  },
];

export const BeastArenaGame: React.FC<BeastArenaGameProps> = ({
  playerBeast,
  team,
  onSwitchActiveBeast,
  resources,
  onResourcesUpdated,
  onOpenGacha,
}) => {
  const [mode, setMode] = useState<'pve' | 'pvp'>('pve');
  const [stageIndex, setStageIndex] = useState(0);

  // 3v3 Switch Pet Dialog
  const [openSwitchModal, setOpenSwitchModal] = useState(false);

  // Combat States
  const [playerState, setPlayerState] = useState<CombatantState>(() => createCombatantState(playerBeast));
  const [oppState, setOppState] = useState<CombatantState>(() => {
    const oppPreset = TRIAL_STAGES[0].team[0];
    const dummyOpp: PlayerBeast = {
      instanceId: 'bot_0',
      speciesId: oppPreset.speciesId,
      nickname: oppPreset.name,
      level: oppPreset.level,
      xp: 0,
      stars: 1,
      isShiny: false,
      bond: 40,
      currentHp: 400,
      energy: 1,
      equippedSkillIds: BEAST_CATALOG[oppPreset.speciesId]?.skills.map((s) => s.id) || [],
    };
    return createCombatantState(dummyOpp);
  });

  const [combatLogs, setCombatLogs] = useState<string[]>([]);
  const [isTurnLocked, setIsTurnLocked] = useState(false);
  const [battleOutcome, setBattleOutcome] = useState<'ongoing' | 'victory' | 'defeat'>('ongoing');

  // Animation Triggers
  const [playerAnim, setPlayerAnim] = useState<'idle' | 'attacking' | 'hurt' | 'fainted'>('idle');
  const [oppAnim, setOppAnim] = useState<'idle' | 'attacking' | 'hurt' | 'fainted'>('idle');
  const [floatingText, setFloatingText] = useState<{
    target: 'player' | 'opp';
    text: string;
    isCrit?: boolean;
    elementRating?: 'super_effective' | 'resisted' | 'neutral';
    id: number;
  } | null>(null);
  const [activeVfx, setActiveVfx] = useState<{ type: BeastElement; from: 'player' | 'opp'; id: number } | null>(null);

  // Initialize Match
  const initMatch = (newStageIdx = stageIndex) => {
    const stage = TRIAL_STAGES[Math.min(newStageIdx, TRIAL_STAGES.length - 1)];
    const oppPreset = stage.team[0];

    const dummyOpp: PlayerBeast = {
      instanceId: `bot_${newStageIdx}`,
      speciesId: oppPreset.speciesId,
      nickname: mode === 'pvp' ? `Chiến Thần Elo: ${1200 + newStageIdx * 110}` : oppPreset.name,
      level: mode === 'pvp' ? Math.max(1, playerBeast.level + (newStageIdx % 3) - 1) : oppPreset.level,
      xp: 0,
      stars: mode === 'pvp' ? 3 : Math.min(5, Math.floor(newStageIdx / 1) + 1),
      isShiny: newStageIdx >= 3,
      bond: 60,
      currentHp: 500,
      energy: 1,
      equippedSkillIds: BEAST_CATALOG[oppPreset.speciesId]?.skills.map((s) => s.id) || [],
    };

    const newPState = createCombatantState(playerBeast);
    const newOState = createCombatantState(dummyOpp);

    setPlayerState(newPState);
    setOppState(newOState);
    setBattleOutcome('ongoing');
    setIsTurnLocked(false);

    // Speed (SPD) Check for Turn Priority!
    const playerFirst = newPState.species.baseStats.spd >= newOState.species.baseStats.spd;
    const spdText = playerFirst
      ? `${playerBeast.nickname} có Tốc độ (${newPState.species.baseStats.spd} SPD) nhanh hơn ➔ Đánh trước!`
      : `${dummyOpp.nickname} có Tốc độ (${newOState.species.baseStats.spd} SPD) vượt trội ➔ Cướp quyền đánh trước!`;

    setCombatLogs([
      `⚔️ BẮT ĐẦU TRẬN ĐẤU: ${playerBeast.nickname} vs ${dummyOpp.nickname}!`,
      `⚡ ${spdText}`,
    ]);

    // If opponent has higher SPD, bot strikes first after 600ms
    if (!playerFirst) {
      setIsTurnLocked(true);
      setTimeout(() => {
        executeBotTurnWithStates(newOState, newPState);
      }, 700);
    }
  };

  useEffect(() => {
    initMatch(stageIndex);
  }, [playerBeast.instanceId, stageIndex, mode]);

  // Turn Upkeep: Decrement status durations, apply DoT (Burn)
  const applyTurnUpkeep = (state: CombatantState, setState: React.Dispatch<React.SetStateAction<CombatantState>>, isPlayer: boolean): boolean => {
    let nextHp = state.currentHp;
    let isFrozenOrStunned = false;

    // Burn Damage (8% maxHp)
    if (state.burnTurnsLeft > 0) {
      const burnDmg = Math.round(state.maxHp * 0.08);
      nextHp = Math.max(0, nextHp - burnDmg);
      setCombatLogs((prev) => [`🔥 ${state.beast.nickname} chịu ${burnDmg} sát thương Thiêu Đốt!`, ...prev]);
    }

    if (state.freezeTurnsLeft > 0 || state.isStunned) {
      isFrozenOrStunned = true;
      setCombatLogs((prev) => [`❄️ ${state.beast.nickname} bị khống chế mất lượt hành động!`, ...prev]);
    }

    setState((prev) => ({
      ...prev,
      currentHp: nextHp,
      burnTurnsLeft: Math.max(0, prev.burnTurnsLeft - 1),
      freezeTurnsLeft: Math.max(0, prev.freezeTurnsLeft - 1),
      isStunned: false, // Stun lasts 1 action
      defBreakTurnsLeft: Math.max(0, prev.defBreakTurnsLeft - 1),
      defMultiplier: prev.defBreakTurnsLeft - 1 <= 0 ? 1.0 : prev.defMultiplier,
      atkUpTurnsLeft: Math.max(0, prev.atkUpTurnsLeft - 1),
      atkMultiplier: prev.atkUpTurnsLeft - 1 <= 0 ? 1.0 : prev.atkMultiplier,
    }));

    return isFrozenOrStunned;
  };

  // Player Turn Execution
  const handlePlayerAttack = (skill: BeastSkill) => {
    if (isTurnLocked || battleOutcome !== 'ongoing') return;
    if (playerState.energy < skill.energyCost) {
      alert(`Cần ${skill.energyCost} Năng Lượng để dùng kỹ năng này!`);
      return;
    }

    setIsTurnLocked(true);

    // Turn Upkeep on Player
    const playerLostTurn = applyTurnUpkeep(playerState, setPlayerState, true);
    if (playerLostTurn) {
      setTimeout(() => {
        executeBotTurnWithStates(oppState, playerState);
      }, 700);
      return;
    }

    // Energy management
    const nextEnergy = skill.energyCost === 0 ? Math.min(3, playerState.energy + 1) : playerState.energy - skill.energyCost;
    setPlayerState((prev) => ({ ...prev, energy: nextEnergy }));
    setPlayerAnim('attacking');

    if (skill.power > 0) {
      setActiveVfx({ type: skill.element, from: 'player', id: Date.now() });
    }

    const result = calculateDamage(playerState, oppState, skill);

    setTimeout(() => {
      setPlayerAnim('idle');

      // Pure Status / Buff Skill
      if (result.isStatusOnly) {
        if (result.barrierGranted) {
          setPlayerState((prev) => ({ ...prev, barrierHp: prev.barrierHp + (result.barrierGranted || 0) }));
        }
        if (result.statusApplied?.type === 'atk_up') {
          setPlayerState((prev) => ({ ...prev, atkMultiplier: 1.35, atkUpTurnsLeft: 3 }));
        }
        setCombatLogs((prev) => [result.log, ...prev]);

        // Proceed to bot turn after 600ms
        setTimeout(() => {
          executeBotTurnWithStates(oppState, playerState);
        }, 650);
        return;
      }

      // Offensive Attack
      setOppAnim('hurt');
      setFloatingText({
        target: 'opp',
        text: `-${result.finalDamage}`,
        isCrit: result.isCrit,
        elementRating: result.elementRating,
        id: Date.now(),
      });

      // Shield Absorption logic
      let remainingDmg = result.finalDamage;
      let newOppBarrier = oppState.barrierHp;
      if (newOppBarrier > 0) {
        if (newOppBarrier >= remainingDmg) {
          newOppBarrier -= remainingDmg;
          remainingDmg = 0;
        } else {
          remainingDmg -= newOppBarrier;
          newOppBarrier = 0;
        }
      }

      const nextOppHp = Math.max(0, oppState.currentHp - remainingDmg);

      // Apply Debuff / Status on Opponent if triggered
      let burnLeft = oppState.burnTurnsLeft;
      let freezeLeft = oppState.freezeTurnsLeft;
      let isStun = oppState.isStunned;
      let defMult = oppState.defMultiplier;
      let defBreakLeft = oppState.defBreakTurnsLeft;

      if (result.statusApplied) {
        if (result.statusApplied.type === 'burn') burnLeft = 2;
        if (result.statusApplied.type === 'freeze') freezeLeft = 1;
        if (result.statusApplied.type === 'stun') isStun = true;
        if (result.statusApplied.type === 'def_break') {
          defMult = 0.65;
          defBreakLeft = 2;
        }
      }

      const updatedOppState: CombatantState = {
        ...oppState,
        currentHp: nextOppHp,
        barrierHp: newOppBarrier,
        burnTurnsLeft: burnLeft,
        freezeTurnsLeft: freezeLeft,
        isStunned: isStun,
        defMultiplier: defMult,
        defBreakTurnsLeft: defBreakLeft,
      };
      setOppState(updatedOppState);

      // Lifesteal healing on player
      let updatedPState = { ...playerState, energy: nextEnergy };
      if (result.lifestealHealed && result.lifestealHealed > 0) {
        updatedPState.currentHp = Math.min(playerState.maxHp, playerState.currentHp + result.lifestealHealed);
        setPlayerState(updatedPState);
      }

      setCombatLogs((prev) => [result.log, ...prev]);

      setTimeout(() => {
        setOppAnim('idle');

        // Check Victory
        if (nextOppHp <= 0) {
          setOppAnim('fainted');
          setBattleOutcome('victory');
          setCombatLogs((prev) => [`🏆 CHIẾN THẮNG! ${oppState.beast.nickname} đã gục ngã!`, ...prev]);

          const res = beastInventoryService.getResources();
          res.gold += 400 + stageIndex * 150;
          res.gems += 60;
          res.foodBait += 2;
          beastInventoryService.saveResources(res);
          onResourcesUpdated();
          setIsTurnLocked(false);
          return;
        }

        // Bot Counter-Attack
        setTimeout(() => {
          executeBotTurnWithStates(updatedOppState, updatedPState);
        }, 650);
      }, 450);
    }, 400);
  };

  // Bot Turn with Fresh States
  const executeBotTurnWithStates = (currentOppState: CombatantState, currentPState: CombatantState) => {
    // Upkeep on Bot
    const botLostTurn = applyTurnUpkeep(currentOppState, setOppState, false);
    if (botLostTurn) {
      setIsTurnLocked(false);
      return;
    }

    const oppSkills = currentOppState.species.skills;
    const affordableSkills = oppSkills.filter((s) => s.energyCost <= currentOppState.energy);
    const chosenSkill = affordableSkills.length > 0
      ? affordableSkills[affordableSkills.length - 1]
      : oppSkills[0];

    const nextEnergy = chosenSkill.energyCost === 0
      ? Math.min(3, currentOppState.energy + 1)
      : currentOppState.energy - chosenSkill.energyCost;

    setOppState((prev) => ({ ...prev, energy: nextEnergy }));
    setOppAnim('attacking');

    if (chosenSkill.power > 0) {
      setActiveVfx({ type: chosenSkill.element, from: 'opp', id: Date.now() });
    }

    const botResult = calculateDamage(currentOppState, currentPState, chosenSkill);

    setTimeout(() => {
      setOppAnim('idle');

      if (botResult.isStatusOnly) {
        if (botResult.barrierGranted) {
          setOppState((prev) => ({ ...prev, barrierHp: prev.barrierHp + (botResult.barrierGranted || 0) }));
        }
        if (botResult.statusApplied?.type === 'atk_up') {
          setOppState((prev) => ({ ...prev, atkMultiplier: 1.35, atkUpTurnsLeft: 3 }));
        }
        setCombatLogs((prev) => [botResult.log, ...prev]);
        setIsTurnLocked(false);
        return;
      }

      setPlayerAnim('hurt');
      setFloatingText({
        target: 'player',
        text: `-${botResult.finalDamage}`,
        isCrit: botResult.isCrit,
        elementRating: botResult.elementRating,
        id: Date.now(),
      });

      // Shield damage on player
      let remainingDmg = botResult.finalDamage;
      let newPBarrier = currentPState.barrierHp;
      if (newPBarrier > 0) {
        if (newPBarrier >= remainingDmg) {
          newPBarrier -= remainingDmg;
          remainingDmg = 0;
        } else {
          remainingDmg -= newPBarrier;
          newPBarrier = 0;
        }
      }

      const nextPlayerHp = Math.max(0, currentPState.currentHp - remainingDmg);
      setPlayerState((prev) => ({
        ...prev,
        currentHp: nextPlayerHp,
        barrierHp: newPBarrier,
      }));

      setCombatLogs((prev) => [botResult.log, ...prev]);

      setTimeout(() => {
        setPlayerAnim('idle');
        if (nextPlayerHp <= 0) {
          setPlayerAnim('fainted');
          setBattleOutcome('defeat');
          setCombatLogs((prev) => [`💀 THẤT BẠI! ${currentPState.beast.nickname} đã kiệt sức.`, ...prev]);
        }
        setIsTurnLocked(false);
      }, 450);
    }, 400);
  };

  // Status Icons for UI
  const getStatusIcons = (s: CombatantState): string[] => {
    const list: string[] = [];
    if (s.barrierHp > 0) list.push('🛡️');
    if (s.burnTurnsLeft > 0) list.push('🔥');
    if (s.freezeTurnsLeft > 0) list.push('❄️');
    if (s.isStunned) list.push('⚡');
    if (s.defBreakTurnsLeft > 0) list.push('💔');
    if (s.atkUpTurnsLeft > 0) list.push('⚔️');
    return list;
  };

  const skills = playerState.species.skills;

  return (
    <Box sx={{ width: '100%' }}>
      {/* Top Bar: Mode Switcher, 3v3 Switch Pet Button, Gacha */}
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
          <Tab icon={<BotIcon sx={{ fontSize: 18 }} />} iconPosition="start" label="Tháp Thử Thách (PvE)" value="pve" />
          <Tab icon={<PvpIcon sx={{ fontSize: 18 }} />} iconPosition="start" label="Đấu Trường Xếp Hạng (PvP Elo)" value="pvp" />
        </Tabs>

        <Box sx={{ display: 'flex', gap: 1 }}>
          {/* Switch Pet Button during 3v3 Match */}
          <Button
            variant="outlined"
            size="small"
            startIcon={<SwitchPetIcon />}
            onClick={() => setOpenSwitchModal(true)}
            disabled={isTurnLocked || battleOutcome !== 'ongoing'}
            sx={{ borderColor: '#38bdf8', color: '#38bdf8', fontWeight: 800 }}
          >
            Đổi Thú (Đội 3v3)
          </Button>

          <Button
            variant="outlined"
            size="small"
            startIcon={<ResetIcon />}
            onClick={() => initMatch(stageIndex)}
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

      {/* Main 3D/2D Animated Combat Stage */}
      <BeastCombatStage
        playerSpeciesId={playerState.species.pokedexId}
        playerName={playerState.beast.nickname}
        playerElement={playerState.species.element}
        playerLevel={playerState.beast.level}
        playerCurrentHp={playerState.currentHp}
        playerMaxHp={playerState.maxHp}
        playerEnergy={playerState.energy}
        playerBarrierHp={playerState.barrierHp}
        playerIsShiny={playerState.beast.isShiny}
        playerStatusIcons={getStatusIcons(playerState)}

        oppSpeciesId={oppState.species.pokedexId}
        oppName={oppState.beast.nickname}
        oppElement={oppState.species.element}
        oppLevel={oppState.beast.level}
        oppCurrentHp={oppState.currentHp}
        oppMaxHp={oppState.maxHp}
        oppEnergy={oppState.energy}
        oppBarrierHp={oppState.barrierHp}
        oppIsShiny={oppState.beast.isShiny}
        oppStatusIcons={getStatusIcons(oppState)}

        playerState={playerAnim}
        oppState={oppAnim}
        floatingText={floatingText}
        activeVfx={activeVfx}
      />

      {/* Outcome Banner */}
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
            {battleOutcome === 'victory' ? '🎉 CHIẾN THẮNG HUY HOÀNG!' : '💀 THẤT BẠI! HÃY NÂNG CẤP VÀ TIẾN HÓA THẦN THÚ.'}
          </Typography>
          <Typography variant="body2" sx={{ color: '#cbd5e1', mt: 0.5 }}>
            {battleOutcome === 'victory'
              ? 'Phần thưởng đã nhận: +60 Kim Cương 💎, +550 Vàng 🪙, +2 Thức Ăn 🍖'
              : 'Hãy vào khu Chuồng Sinh Thái cho ăn, đột phá sao hoặc đổi thú khắc hệ.'}
          </Typography>
          <Button
            variant="contained"
            onClick={() => {
              if (battleOutcome === 'victory') {
                setStageIndex((prev) => (prev + 1) % TRIAL_STAGES.length);
              } else {
                initMatch(stageIndex);
              }
            }}
            sx={{ mt: 1.5, bgcolor: '#38bdf8', color: '#000', fontWeight: 900 }}
          >
            {battleOutcome === 'victory' ? 'TIẾP TỤC TẦNG TIẾP THEO ➔' : 'TÁI ĐẤU LẠI ↺'}
          </Button>
        </Box>
      )}

      {/* Passive Trait Notice & Skills Panel */}
      <Grid container spacing={2} sx={{ mt: 1.5 }}>
        {/* Left: 3 Beast Skills with Trait Info */}
        <Grid item xs={12} md={7}>
          <Box sx={{ p: 2, borderRadius: 2.5, bgcolor: 'rgba(15, 23, 42, 0.85)', border: '1px solid rgba(255,255,255,0.08)' }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
              <Typography variant="subtitle2" fontWeight={800} sx={{ color: '#94a3b8' }}>
                KỸ NĂNG XUẤT CHIÊU (CHỌN 1 TRONG 3):
              </Typography>
              <Chip
                icon={<SpdIcon sx={{ fontSize: '14px !important' }} />}
                label={`Nội Tại: ${playerState.species.passiveTrait.name}`}
                size="small"
                sx={{ bgcolor: 'rgba(234, 179, 8, 0.15)', color: '#fde047', fontWeight: 800, fontSize: '0.68rem' }}
              />
            </Box>

            <Grid container spacing={1.5}>
              {skills.map((skill) => {
                const canUse = playerState.energy >= skill.energyCost && !isTurnLocked && battleOutcome === 'ongoing';
                return (
                  <Grid item xs={12} sm={4} key={skill.id}>
                    <Button
                      fullWidth
                      variant="outlined"
                      disabled={!canUse}
                      onClick={() => handlePlayerAttack(skill)}
                      sx={{
                        p: 1.2,
                        height: '100%',
                        flexDirection: 'column',
                        alignItems: 'flex-start',
                        textAlign: 'left',
                        borderRadius: 2,
                        bgcolor: canUse ? 'rgba(56, 189, 248, 0.05)' : 'rgba(255,255,255,0.02)',
                        borderColor: canUse ? 'rgba(56, 189, 248, 0.4)' : 'rgba(255,255,255,0.06)',
                        '&:hover': { bgcolor: 'rgba(56, 189, 248, 0.15)', borderColor: '#38bdf8' },
                      }}
                    >
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', width: '100%', mb: 0.4 }}>
                        <Typography variant="body2" fontWeight={900} sx={{ color: canUse ? '#f8fafc' : '#64748b' }}>
                          {skill.name}
                        </Typography>
                        <Chip
                          label={skill.energyCost === 0 ? '+1 Năng Lượng' : `Hao ${skill.energyCost} ⚡`}
                          size="small"
                          sx={{
                            fontSize: '0.65rem',
                            height: 18,
                            bgcolor: skill.energyCost === 0 ? 'rgba(34, 197, 94, 0.2)' : 'rgba(56, 189, 248, 0.2)',
                            color: skill.energyCost === 0 ? '#4ade80' : '#38bdf8',
                            fontWeight: 800,
                          }}
                        />
                      </Box>
                      <Typography variant="caption" sx={{ color: '#cbd5e1', fontSize: '0.72rem', display: 'block', mb: 0.4 }}>
                        {skill.power === 0 ? 'Kỹ năng Hỗ Trợ / Khiên' : `Sát thương: ${skill.power}`}
                      </Typography>
                      <Typography variant="caption" sx={{ color: '#64748b', fontSize: '0.68rem', lineHeight: 1.2 }}>
                        {skill.description}
                      </Typography>
                    </Button>
                  </Grid>
                );
              })}
            </Grid>
          </Box>
        </Grid>

        {/* Right: Live Combat Breakdown Log */}
        <Grid item xs={12} md={5}>
          <Box
            sx={{
              p: 2,
              borderRadius: 2.5,
              bgcolor: 'rgba(15, 23, 42, 0.85)',
              border: '1px solid rgba(255,255,255,0.08)',
              height: '100%',
            }}
          >
            <Typography variant="subtitle2" fontWeight={800} sx={{ color: '#94a3b8', mb: 1 }}>
              NHẬT KÝ CHIẾN ĐẤU (COMBAT BREAKDOWN):
            </Typography>

            <Box sx={{ maxHeight: 125, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 0.6 }}>
              {combatLogs.map((log, index) => (
                <Typography
                  key={index}
                  variant="caption"
                  sx={{
                    color: log.includes('CHIẾN THẮNG')
                      ? '#4ade80'
                      : log.includes('THẤT BẠI')
                      ? '#f87171'
                      : log.includes('BẠO KÍCH') || log.includes('KHẮC HỆ')
                      ? '#fde047'
                      : '#cbd5e1',
                    fontSize: '0.75rem',
                    lineHeight: 1.3,
                  }}
                >
                  {log}
                </Typography>
              ))}
            </Box>
          </Box>
        </Grid>
      </Grid>

      {/* 3v3 Switch Beast Modal */}
      <Dialog
        open={openSwitchModal}
        onClose={() => setOpenSwitchModal(false)}
        maxWidth="xs"
        fullWidth
        PaperProps={{ sx: { bgcolor: '#090e17', border: '1px solid #38bdf8', borderRadius: 3, color: '#f8fafc' } }}
      >
        <DialogContent sx={{ p: 2.5 }}>
          <Typography variant="h6" fontWeight={900} sx={{ mb: 1.5, color: '#38bdf8' }}>
            XOAY TUA ĐỔI THÚ (ĐỘI HÌNH 3V3)
          </Typography>
          <Typography variant="caption" sx={{ color: '#94a3b8', display: 'block', mb: 2 }}>
            Đổi sang thần thú khắc hệ để xoay chuyển cục diện trận đấu!
          </Typography>

          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
            {team.map((b) => {
              const bSpecies = BEAST_CATALOG[b.speciesId];
              const isCurrent = b.instanceId === playerBeast.instanceId;
              return (
                <Box
                  key={b.instanceId}
                  onClick={() => {
                    if (isCurrent) return;
                    onSwitchActiveBeast(b);
                    setOpenSwitchModal(false);
                    setCombatLogs((prev) => [`🔄 Đổi thú: Triệu hồi [${b.nickname}] ra sân chiến đấu!`, ...prev]);
                  }}
                  sx={{
                    p: 1.5,
                    borderRadius: 2,
                    bgcolor: isCurrent ? 'rgba(56, 189, 248, 0.2)' : 'rgba(255,255,255,0.05)',
                    border: `1px solid ${isCurrent ? '#38bdf8' : 'rgba(255,255,255,0.1)'}`,
                    cursor: isCurrent ? 'default' : 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    '&:hover': { bgcolor: isCurrent ? undefined : 'rgba(56, 189, 248, 0.1)' },
                  }}
                >
                  <Box>
                    <Typography variant="subtitle2" fontWeight={800}>
                      {b.nickname} {isCurrent && '(Đang Chiến Đấu)'}
                    </Typography>
                    <Typography variant="caption" sx={{ color: '#94a3b8' }}>
                      Cấp {b.level} • Hệ {bSpecies.element.toUpperCase()} • {b.stars}⭐
                    </Typography>
                  </Box>
                  <Chip
                    label={isCurrent ? 'XUẤT TRẬN' : 'CHỌN'}
                    size="small"
                    sx={{ bgcolor: isCurrent ? '#38bdf8' : 'rgba(255,255,255,0.1)', color: isCurrent ? '#000' : '#fff', fontWeight: 800 }}
                  />
                </Box>
              );
            })}
          </Box>
        </DialogContent>
      </Dialog>
    </Box>
  );
};
