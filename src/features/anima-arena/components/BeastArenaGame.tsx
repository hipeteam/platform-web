import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Box } from '@mui/material';
import type { BeastElement, BeastSkill, PlayerBeast } from '../types/beast.types';
import { BEAST_CATALOG } from '../services/beastCatalog';
import { resolveTeamSynergy } from '../services/factionTraits';
import {
  acceptEnemyTargetClick,
  applyBossRageStats,
  applyCleansableStatuses,
  createCombatantState,
  isBossRageStage,
  resolveBarrierFraction,
  resolveEffectiveHeal,
  resolveSingleEnemyTarget,
  shouldEnterBossRage,
} from '../services/combatDamageEngine';
import { grantBarrier, tickBarrier } from '../services/combatBarrier';
import {
  chooseUsefulCombatSkill,
  isCombatSkillUseful,
  resolveAiOpponentStars,
  resolveCombatTempoMultiplier,
} from '../services/combatActionAI';
import { applyBattleStartPassives, applyTurnStartPassives } from '../services/passiveTraitEngine';
import { Arena3v3Stage, type CombatBeastUnit, type TurnOrderItem } from './Arena3v3Stage';
import { StageVictoryRewardModal } from './StageVictoryRewardModal';
import { beastInventoryService, type UserResources } from '../services/beastInventoryService';
import { suggestDefeatFix } from '../services/rolePlaybook';
import { MAX_STAMINA, resolveBattlePayout, resolveStaminaCost } from '../services/beastEconomy';
import { recordTeamPick, recordTeamWin } from '../services/beastTelemetry';
import { combatAudio } from '../services/combatAudio';
import { fasterSide, livingSideOrder, nextRoundNumber, type SideActor } from '../services/sideTurn';
import { CAMPAIGN_STAGES, stageEncounter } from '../data/campaignStages';
import { resolveBeastModelUrl } from '../services/beastModelCatalog';
import { AI_CHALLENGES, BEAST_ARENA_COLORS } from './beast-arena/beastArenaPalette';
import {
  MAX_BATTLE_DURATION_MS,
  type BattleRewardSummary,
  type CombatActiveVfx,
  type CombatFloatingText,
  type CombatVfxTargetGroup,
  buildInteractionPrompt,
  computeStatusIcons,
  getSquadSynergyMultiplier,
  isLivingAt,
  markActiveActor,
  playCombatSfx,
  resolveBotTargetIndex,
  resolveHealTargetIndices,
  resolveOffensiveHitOnTarget,
  resolveSkillStyle,
  resolveSupportTargetIndices,
} from './beast-arena/beastArenaUtils';
import { BeastArenaHud } from './beast-arena/BeastArenaHud';

export { CAMPAIGN_STAGES } from '../data/campaignStages';
export { AI_CHALLENGES } from './beast-arena/beastArenaPalette';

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
  const [unlockedStageIdx, setUnlockedStageIdx] = useState<number>(() => beastInventoryService.getUnlockedStageIdx());
  const [matchPhase, setMatchPhase] = useState<'ready' | 'fighting' | 'finished'>('ready');
  const [aiChallengeIdx, setAiChallengeIdx] = useState(() => Math.max(0, Math.min(initialAiChallengeIdx, AI_CHALLENGES.length - 1)));
  const [isAuto, setIsAuto] = useState<boolean>(() => {
    try { return localStorage.getItem('anima_arena_auto_combat') !== 'false'; } catch { return true; }
  });
  const [speedMultiplier, setSpeedMultiplier] = useState<1 | 2>(1);
  const [sfxEnabled, setSfxEnabled] = useState(() => !combatAudio.getMuted());
  const [turnNumber, setTurnNumber] = useState(1);
  const [turnStep, setTurnStep] = useState(0);
  const [playerUnits, setPlayerUnits] = useState<CombatBeastUnit[]>([]);
  const [oppUnits, setOppUnits] = useState<CombatBeastUnit[]>([]);
  const [activeUnit, setActiveUnit] = useState<{ side: 'player' | 'opp'; index: number }>({ side: 'player', index: 0 });
  const [selectedTargetIdx, setSelectedTargetIdx] = useState<number>(0);
  const [roundSide, setRoundSide] = useState<'player' | 'opp'>('player');
  const [pendingActors, setPendingActors] = useState<SideActor[]>([]);
  const [hoveredSkillType, setHoveredSkillType] = useState<'single' | 'aoe' | 'buff' | null>(null);
  const [attackingUnit, setAttackingUnit] = useState<{ side: 'player' | 'opp'; index: number } | null>(null);
  const [hurtUnit, setHurtUnit] = useState<{ side: 'player' | 'opp'; index: number } | null>(null);
  const [floatingText, setFloatingText] = useState<CombatFloatingText | null>(null);
  const [activeVfx, setActiveVfx] = useState<CombatActiveVfx | null>(null);
  const [combatLogs, setCombatLogs] = useState<string[]>([]);
  const [showEventLog, setShowEventLog] = useState(false);
  const [isTurnLocked, setIsTurnLocked] = useState(false);
  const [battleOutcome, setBattleOutcome] = useState<'ongoing' | 'victory' | 'defeat' | 'timeout'>('ongoing');
  const [lastBattleReward, setLastBattleReward] = useState<BattleRewardSummary | null>(null);
  const [staminaMessage, setStaminaMessage] = useState('');
  const [currentStamina, setCurrentStamina] = useState(() => beastInventoryService.getResources().stamina ?? MAX_STAMINA);
  const [bossPhase, setBossPhase] = useState<1 | 2>(1);
  const [bossAoeCharging, setBossAoeCharging] = useState(false);

  const roundSideRef = useRef<'player' | 'opp'>('player');
  const openingSideRef = useRef<'player' | 'opp'>('player');
  const pendingRef = useRef<SideActor[]>([]);
  const handleExecuteSkillRef = useRef<((skill: BeastSkill) => void) | null>(null);
  const runBotTurnRef = useRef<((botIdx: number) => void) | null>(null);
  const playerUnitsRef = useRef<CombatBeastUnit[]>([]);
  const oppUnitsRef = useRef<CombatBeastUnit[]>([]);
  const terminalOutcomeRef = useRef(false);

  useEffect(() => { playerUnitsRef.current = playerUnits; }, [playerUnits]);
  useEffect(() => { oppUnitsRef.current = oppUnits; }, [oppUnits]);
  useEffect(() => { setStageIdx(initialStageIdx); }, [initialStageIdx]);
  useEffect(() => { setMode(initialMode); }, [initialMode]);
  useEffect(() => { setAiChallengeIdx(Math.max(0, Math.min(initialAiChallengeIdx, AI_CHALLENGES.length - 1))); }, [initialAiChallengeIdx]);

  const rememberQueue = (side: 'player' | 'opp', pending: SideActor[]) => {
    roundSideRef.current = side;
    pendingRef.current = pending;
    setRoundSide(side);
    setPendingActors(pending);
  };

  const handleToggleAuto = () => {
    setIsAuto((prev) => {
      const next = !prev;
      try { localStorage.setItem('anima_arena_auto_combat', String(next)); } catch { /* ignore */ }
      return next;
    });
  };

  const actingPlayer =
    activeUnit.side === 'player'
      ? playerUnits[activeUnit.index]
      : playerUnits.filter((unit) => !unit.isFainted && unit.currentHp > 0).sort((a, b) => b.spd - a.spd)[0];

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
      setCombatLogs((prev) => ['⏱️ Hết thời gian: trận đấu không được tính là vượt ải.', ...prev]);
    }, MAX_BATTLE_DURATION_MS);
    return () => window.clearTimeout(timeout);
  }, [matchPhase, battleOutcome]);

  const syncCombatRoute = (next: { mode: 'pve' | 'ai'; stageIdx: number; aiChallengeIdx: number }) => {
    if (onCombatRouteChange) { onCombatRouteChange(next); return; }
    setMode(next.mode);
    setStageIdx(next.stageIdx);
    setAiChallengeIdx(Math.max(0, Math.min(next.aiChallengeIdx, AI_CHALLENGES.length - 1)));
  };

  const teamSynergy = useMemo(
    () => resolveTeamSynergy(team.map((b) => ({ group: BEAST_CATALOG[b.speciesId]?.group, element: BEAST_CATALOG[b.speciesId]?.element || 'fire' }))),
    [team],
  );

  const resolveActiveTeam = (): PlayerBeast[] => {
    const preferred = team.length > 0 ? team : beastInventoryService.getActiveTeam();
    return beastInventoryService.fillTeamForBattle(preferred);
  };

  const initMatch = useCallback((targetStageIdx = stageIdx, targetAiChallengeIdx = aiChallengeIdx, autoStart = false) => {
    terminalOutcomeRef.current = false;
    setStaminaMessage('');
    setCurrentStamina(beastInventoryService.getResources().stamina ?? MAX_STAMINA);
    const stageDef = mode === 'ai'
      ? AI_CHALLENGES[Math.min(targetAiChallengeIdx, AI_CHALLENGES.length - 1)]
      : CAMPAIGN_STAGES[Math.min(targetStageIdx, CAMPAIGN_STAGES.length - 1)];
    const oppTeamTemplate = (
      'kind' in stageDef
        ? stageEncounter(stageDef)
        : stageDef.team.map((unit, index) => ({ ...unit, formationSlot: typeof unit.formationSlot === 'number' ? unit.formationSlot : index, visualScale: 1 }))
    ).filter((unit) => Boolean(resolveBeastModelUrl(unit.speciesId)));

    const activeSlots = beastInventoryService.getActiveTeamSlots();
    const activeTeam = activeSlots.filter((beast): beast is PlayerBeast => Boolean(beast));
    const aiOppAvg = oppTeamTemplate.reduce((sum, u) => sum + u.level, 0) / Math.max(1, oppTeamTemplate.length);
    const aiPlayerAvg = activeTeam.reduce((sum, u) => sum + u.level, 0) / Math.max(1, activeTeam.length);
    const aiNormLv = Math.max(1, Math.round((aiOppAvg + aiPlayerAvg) / 2));

    const newPUnits: CombatBeastUnit[] = activeSlots.flatMap((b, formationSlot) => {
      if (!b) return [];
      const battleBeast = mode === 'ai' ? { ...b, level: aiNormLv } : b;
      const s = BEAST_CATALOG[battleBeast.speciesId] || BEAST_CATALOG.ember_lizard;
      const boostedHp = Math.round(createCombatantState(battleBeast).maxHp * teamSynergy.hpMult);
      const startBarrier = Math.round(boostedHp * ((s.role === 'tank' ? 0.15 : 0) + teamSynergy.startBarrierPercent));
      const initialBarrier = grantBarrier(0, boostedHp, startBarrier, 0);
      const spd = s.baseStats.spd + battleBeast.level * 2 + (battleBeast.equippedRune === 'swift' ? 22 : 0);
      return [{
        instanceId: b.instanceId, speciesId: b.speciesId, name: b.nickname, group: s.group, element: s.element,
        role: s.role, stage: s.stage, rarity: s.rarity, level: battleBeast.level, stars: b.stars, spd, atb: 0,
        currentHp: boostedHp, maxHp: boostedHp, barrierHp: initialBarrier.barrierHp, barrierTurnsLeft: initialBarrier.barrierTurnsLeft,
        energy: Math.min(3, (s.role === 'controller' ? 2 : 1) + teamSynergy.bonusEnergy), isShiny: b.isShiny, isFainted: false,
        burnTurnsLeft: 0, freezeTurnsLeft: 0, isStunned: false, atkUpTurnsLeft: 0, defBreakTurnsLeft: 0,
        tauntTurnsLeft: 0, markTurnsLeft: 0, counterTurnsLeft: 0, statusIcons: startBarrier > 0 ? ['🛡️'] : [],
        equippedRune: b.equippedRune, bond: b.bond, formationSlot,
      }];
    });

    const stageKind = 'kind' in stageDef ? stageDef.kind : 'normal';
    const isBossOrElite = stageKind === 'boss' || stageKind === 'final' || stageKind === 'elite';
    const newOUnits: CombatBeastUnit[] = oppTeamTemplate.map((t, idx) => {
      const s = BEAST_CATALOG[t.speciesId] || BEAST_CATALOG.ember_lizard;
      const effectiveLv = mode === 'ai' ? aiNormLv : t.level;
      const enemyScale = mode === 'ai' ? 1 : targetStageIdx <= 1 ? 0.72 : 0.88;
      let enemyRune: 'fury' | 'swift' | 'vitality' | 'vampire' | undefined;
      if (isBossOrElite) {
        if (s.role === 'tank') enemyRune = 'vitality';
        else if (s.role === 'assassin' || s.role === 'fighter') enemyRune = 'fury';
        else if (s.role === 'controller' || s.role === 'support') enemyRune = 'swift';
      }
      const hp = Math.round(s.baseStats.hp * (1 + (effectiveLv - 1) * 0.04) * enemyScale * (enemyRune === 'vitality' ? 1.2 : 1));
      const spd = s.baseStats.spd + effectiveLv * (mode === 'ai' ? 2 : 1) + (enemyRune === 'swift' ? 18 : 0);
      return {
        instanceId: `opp_${mode}_${targetStageIdx}_${idx}_${Date.now()}`, speciesId: t.speciesId, name: t.name,
        group: s.group, element: s.element, role: s.role, stage: s.stage, rarity: s.rarity, level: effectiveLv,
        stars: mode === 'ai' ? resolveAiOpponentStars(activeTeam, Math.min(5, Math.floor(effectiveLv / 15) + 1)) : Math.min(5, Math.floor(effectiveLv / (isBossOrElite ? 12 : 15)) + 1),
        spd, atb: 0, currentHp: hp, maxHp: hp, barrierHp: 0, barrierTurnsLeft: 0, energy: 1,
        isShiny: (idx === 0 && (mode === 'ai' ? targetAiChallengeIdx >= 2 : targetStageIdx >= 5)) || Math.random() < 0.15,
        isFainted: false, burnTurnsLeft: 0, freezeTurnsLeft: 0, isStunned: false, atkUpTurnsLeft: 0,
        defBreakTurnsLeft: 0, tauntTurnsLeft: 0, markTurnsLeft: 0, counterTurnsLeft: 0, statusIcons: [],
        equippedRune: enemyRune, formationSlot: 'formationSlot' in t ? t.formationSlot : idx, visualScale: 'visualScale' in t ? t.visualScale : 1,
      };
    });

    if (mode === 'ai') {
      const oppSyn = resolveTeamSynergy(newOUnits);
      newOUnits.forEach((u) => {
        u.maxHp = Math.round(u.maxHp * oppSyn.hpMult);
        u.currentHp = u.maxHp;
        u.energy = Math.min(3, u.energy + oppSyn.bonusEnergy);
        if (oppSyn.startBarrierPercent > 0) {
          Object.assign(u, grantBarrier(u.barrierHp, u.maxHp, Math.round(u.maxHp * oppSyn.startBarrierPercent), u.barrierTurnsLeft));
        }
      });
    }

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
  useEffect(() => { initMatch(stageIdx, aiChallengeIdx); }, [stageIdx, aiChallengeIdx, mode, teamSignature, initMatch]);

  const turnOrderQueue = useMemo<TurnOrderItem[]>(() => {
    const describe = (actor: SideActor, isCurrent: boolean): TurnOrderItem | null => {
      const unit = (actor.side === 'player' ? playerUnits : oppUnits)[actor.index];
      if (!unit || unit.isFainted || unit.currentHp <= 0) return null;
      return { side: actor.side, index: actor.index, name: unit.name, speciesId: unit.speciesId, element: unit.element, spd: unit.spd, isCurrent };
    };
    const otherSide = roundSide === 'player' ? 'opp' : 'player';
    return [
      describe(activeUnit, true),
      ...pendingActors.filter((a) => a.side === roundSide).map((a) => describe(a, false)),
      ...livingSideOrder(otherSide === 'player' ? playerUnits : oppUnits, otherSide).map((a) => describe(a, false)),
    ].filter((item): item is TurnOrderItem => item !== null);
  }, [playerUnits, oppUnits, activeUnit, pendingActors, roundSide]);

  useEffect(() => {
    if (matchPhase !== 'fighting' || battleOutcome !== 'ongoing' || isTurnLocked) return;
    const delay = speedMultiplier === 2 ? 220 : 450;
    if (activeUnit.side === 'opp') {
      const timer = setTimeout(() => runBotTurnRef.current?.(activeUnit.index), delay);
      return () => clearTimeout(timer);
    }
    if (activeUnit.side === 'player' && isAuto) {
      const currentP = playerUnitsRef.current;
      const pUnit = currentP[activeUnit.index];
      if (!pUnit || pUnit.isFainted || pUnit.currentHp <= 0) return;
      const s = BEAST_CATALOG[pUnit.speciesId] || BEAST_CATALOG.ember_lizard;
      const chosenSkill = chooseUsefulCombatSkill(s.skills.filter((sk) => sk.energyCost <= pUnit.energy), currentP, oppUnitsRef.current, activeUnit.index) || s.skills[0];
      const timer = setTimeout(() => handleExecuteSkillRef.current?.(chosenSkill), delay);
      return () => clearTimeout(timer);
    }
  }, [matchPhase, turnStep, activeUnit.side, activeUnit.index, battleOutcome, isTurnLocked, isAuto, speedMultiplier]);

  const advanceTurn = (nextP: CombatBeastUnit[], nextO: CombatBeastUnit[]) => {
    if (terminalOutcomeRef.current) return;
    if (nextO.every((u) => u.isFainted || u.currentHp <= 0)) {
      terminalOutcomeRef.current = true;
      combatAudio.stopBattleBgm();
      playCombatSfx('victory', sfxEnabled);
      setMatchPhase('finished');
      setBossAoeCharging(false);
      setBattleOutcome('victory');
      setIsTurnLocked(false);
      recordTeamWin(nextP.map((u) => u.speciesId));

      const stageDef = mode === 'ai' ? AI_CHALLENGES[Math.min(aiChallengeIdx, AI_CHALLENGES.length - 1)] : CAMPAIGN_STAGES[Math.min(stageIdx, CAMPAIGN_STAGES.length - 1)];
      const firstClear = beastInventoryService.claimFirstClearReward(mode, mode === 'ai' ? aiChallengeIdx : stageIdx);
      if (mode === 'pve') beastInventoryService.markStageCleared(stageIdx);
      const stageKind = 'kind' in stageDef ? stageDef.kind : 'normal';
      const dailyGemReward = mode === 'pve' && !firstClear ? beastInventoryService.claimDailyReplayGemReward(stageKind) : null;
      const payout = resolveBattlePayout({ mode, firstClear, kind: stageKind, listedGold: stageDef.rewardGold, listedGems: stageDef.rewardGems });
      payout.gems += dailyGemReward?.gems ?? 0;
      setLastBattleReward({ gold: payout.gold, gems: payout.gems, firstClear, exp: payout.exp, dailyGems: dailyGemReward?.gems, dailyGemLimitReached: dailyGemReward?.limitReached });
      beastInventoryService.applyBattlePayout(payout);
      nextP.forEach((u) => beastInventoryService.addExpToBeast(u.instanceId, payout.exp));
      onResourcesUpdated();
      setCurrentStamina(beastInventoryService.getResources().stamina ?? MAX_STAMINA);
      if (mode === 'pve' && stageIdx >= unlockedStageIdx && stageIdx < CAMPAIGN_STAGES.length - 1) {
        setUnlockedStageIdx(beastInventoryService.unlockStageIdx(stageIdx + 1));
      }
      setCombatLogs((prev) => [`+${payout.exp} EXP${payout.gold ? ` · +${payout.gold} vàng` : ''}${payout.gems ? ` · +${payout.gems}💎` : ''}`, ...prev]);
      return;
    }

    if (nextP.every((u) => u.isFainted || u.currentHp <= 0)) {
      terminalOutcomeRef.current = true;
      combatAudio.stopBattleBgm();
      playCombatSfx('defeat', sfxEnabled);
      setMatchPhase('finished');
      setBossAoeCharging(false);
      setBattleOutcome('defeat');
      setIsTurnLocked(false);
      setCombatLogs((prev) => ['Thua.', ...prev]);
      return;
    }

    const stageKind = mode === 'pve' ? CAMPAIGN_STAGES[Math.min(stageIdx, CAMPAIGN_STAGES.length - 1)]?.kind : undefined;
    if (mode === 'pve' && isBossRageStage(stageKind)) {
      const leader = nextO.find((u) => !u.isFainted && u.currentHp > 0) || nextO[0];
      if (leader && shouldEnterBossRage(leader.maxHp > 0 ? leader.currentHp / leader.maxHp : 1, bossPhase)) {
        const idx = nextO.findIndex((u) => u.instanceId === leader.instanceId);
        if (idx !== -1) nextO[idx] = applyBossRageStats(leader);
        setOppUnits([...nextO]);
        setBossPhase(2);
        setCombatLogs((prev) => [`💢 ${leader.name} bước vào pha 2: tăng tốc, khiên, tụ đòn diện rộng.`, ...prev]);
      }
    }

    const unitsOf = (side: 'player' | 'opp') => (side === 'player' ? nextP : nextO);
    const previous = roundSideRef.current;
    let side = previous;
    let queue = pendingRef.current.filter((a) => isLivingAt(unitsOf(a.side), a.index) && a.side === side);
    let nextActor = queue.shift() ?? null;
    if (!nextActor) {
      side = side === 'player' ? 'opp' : 'player';
      queue = livingSideOrder(unitsOf(side), side);
      nextActor = queue.shift() ?? null;
    }
    if (nextActor) {
      if (side === openingSideRef.current && previous !== openingSideRef.current) {
        [...nextP, ...nextO].forEach((u) => {
          if (u.barrierTurnsLeft <= 0) return;
          Object.assign(u, tickBarrier(u.barrierHp, u.barrierTurnsLeft));
          u.statusIcons = computeStatusIcons(u);
        });
      }
      setTurnNumber((cur) => nextRoundNumber(cur, previous, side, openingSideRef.current));
      markActiveActor(nextP, nextO, nextActor);
      rememberQueue(side, queue);
      setActiveUnit(nextActor);
    }
    setPlayerUnits([...nextP]);
    setOppUnits([...nextO]);
    setIsTurnLocked(false);
    setTurnStep((s) => s + 1);
  };

  const applySupportEffects = (skill: BeastSkill, allies: CombatBeastUnit[], actorIdx: number) => {
    const actor = allies[actorIdx];
    const healTargets = resolveHealTargetIndices(skill, allies, actorIdx);
    const livingAllies = allies.filter((a) => !a.isFainted && a.currentHp > 0);
    if (skill.effectType === 'barrier') {
      const frac = resolveBarrierFraction(skill) || 0.28;
      livingAllies.forEach((a) => Object.assign(a, grantBarrier(a.barrierHp, a.maxHp, Math.round(a.maxHp * frac), a.barrierTurnsLeft, skill.effectDuration ?? 2)));
    }
    if (skill.effectType === 'atk_up') livingAllies.forEach((a) => { a.atkUpTurnsLeft = skill.effectDuration ?? 3; });
    if (skill.effectType === 'cleanse') allies.forEach((a, i) => { if (isLivingAt(allies, i)) allies[i] = applyCleansableStatuses(a); });
    if (skill.effectType === 'taunt') actor.tauntTurnsLeft = skill.effectDuration ?? 2;
    if (skill.effectType === 'counter') actor.counterTurnsLeft = skill.effectDuration ?? 2;
    if (skill.healPercent) {
      healTargets.forEach((index) => {
        const a = allies[index];
        const eff = resolveEffectiveHeal(a.currentHp, a.maxHp, Math.round((a.maxHp * skill.healPercent!) / 100), a.burnTurnsLeft > 0 || a.markTurnsLeft > 0);
        a.currentHp = Math.min(a.maxHp, a.currentHp + eff);
      });
    }
    allies.forEach((a, i) => { if (isLivingAt(allies, i)) a.statusIcons = computeStatusIcons(a); });
    return healTargets;
  };

  const handleExecuteSkill = (skill: BeastSkill) => {
    if (isTurnLocked || battleOutcome !== 'ongoing' || activeUnit.side !== 'player') return;
    const pIdx = activeUnit.index;
    const currentP = [...playerUnitsRef.current];
    const currentO = [...oppUnitsRef.current];
    const actor = { ...currentP[pIdx] };
    if (!actor || actor.isFainted || actor.currentHp <= 0 || actor.energy < skill.energyCost) return;
    if (!isCombatSkillUseful(skill, currentP, currentO, pIdx)) {
      setCombatLogs((prev) => [`[${skill.name}] không cần dùng lúc này: chưa có đồng minh cần hỗ trợ.`, ...prev]);
      return;
    }
    setIsTurnLocked(true);
    actor.tauntTurnsLeft = Math.max(0, actor.tauntTurnsLeft - 1);
    actor.counterTurnsLeft = Math.max(0, actor.counterTurnsLeft - 1);
    actor.markTurnsLeft = Math.max(0, actor.markTurnsLeft - 1);
    actor.atkUpTurnsLeft = Math.max(0, actor.atkUpTurnsLeft - 1);
    actor.defBreakTurnsLeft = Math.max(0, actor.defBreakTurnsLeft - 1);

    if (actor.burnTurnsLeft > 0) {
      const burnDmg = Math.max(1, Math.round(actor.maxHp * 0.08));
      actor.currentHp = Math.max(0, actor.currentHp - burnDmg);
      actor.burnTurnsLeft -= 1;
      setCombatLogs((prev) => [`🔥 ${actor.name} chịu ${burnDmg} sát thương Thiêu đốt!`, ...prev]);
      if (actor.currentHp <= 0) {
        actor.isFainted = true;
        actor.statusIcons = computeStatusIcons(actor);
        currentP[pIdx] = actor;
        setPlayerUnits([...currentP]);
        advanceTurn(currentP, currentO);
        return;
      }
    }
    actor.statusIcons = computeStatusIcons(actor);
    const turnPassive = applyTurnStartPassives(actor);
    Object.assign(actor, turnPassive.unit);
    if (turnPassive.log) setCombatLogs((prev) => [turnPassive.log!, ...prev]);

    if (actor.freezeTurnsLeft > 0 || actor.isStunned) {
      actor.freezeTurnsLeft = Math.max(0, actor.freezeTurnsLeft - 1);
      actor.isStunned = false;
      actor.statusIcons = computeStatusIcons(actor);
      currentP[pIdx] = actor;
      setPlayerUnits(currentP);
      setFloatingText({ targetSide: 'player', targetIdx: pIdx, text: '❄️ BỊ ĐÓNG BĂNG / CHOÁNG!', color: BEAST_ARENA_COLORS.cyan, id: Date.now() });
      setCombatLogs((prev) => [`❄️ ${actor.name} bị khống chế mất lượt!`, ...prev]);
      setTimeout(() => advanceTurn(currentP, currentO), 450);
      return;
    }

    const tIdx = resolveSingleEnemyTarget(actor.role, selectedTargetIdx, currentO);
    if (tIdx === -1) return;
    if (tIdx !== selectedTargetIdx) setSelectedTargetIdx(tIdx);
    actor.energy = skill.energyCost === 0 ? Math.min(3, actor.energy + 1) : actor.energy - skill.energyCost;
    currentP[pIdx] = actor;

    if (actor.role === 'support') {
      const lowestIdx = currentP.reduce((best, ally, idx) => {
        if (ally.isFainted || ally.currentHp <= 0 || ally.currentHp >= ally.maxHp) return best;
        return best === -1 || ally.currentHp / ally.maxHp < currentP[best].currentHp / currentP[best].maxHp ? idx : best;
      }, -1);
      if (lowestIdx !== -1) {
        const ally = currentP[lowestIdx];
        const healAmt = resolveEffectiveHeal(ally.currentHp, ally.maxHp, Math.round(ally.maxHp * 0.05), ally.burnTurnsLeft > 0 || ally.markTurnsLeft > 0);
        currentP[lowestIdx] = { ...ally, currentHp: Math.min(ally.maxHp, ally.currentHp + healAmt) };
        setCombatLogs((prev) => [`💖 Nội tại Hỗ Trợ: [${actor.name}] hồi phục +${healAmt} HP cho [${ally.name}]!`, ...prev]);
      }
    }

    const isStatusBuff = skill.power === 0;
    const isAoe = skill.targeting === 'all_enemies';
    if (matchPhase === 'ready') return;
    playCombatSfx(isStatusBuff ? 'buff' : isAoe ? 'ult' : 'attack', sfxEnabled);
    if (!isStatusBuff) setAttackingUnit({ side: 'player', index: pIdx });

    const healTargetIndices = resolveHealTargetIndices(skill, currentP, pIdx);
    const targetGroups: CombatVfxTargetGroup[] = isStatusBuff
      ? [{ side: 'player', indices: resolveSupportTargetIndices(skill, currentP, pIdx), kind: 'support' }]
      : [
          { side: 'opp', indices: isAoe ? currentO.flatMap((_, idx) => (isLivingAt(currentO, idx) ? [idx] : [])) : [tIdx], kind: 'attack' },
          ...(skill.effectType === 'lifesteal' ? [{ side: 'player' as const, indices: [pIdx], kind: 'heal' as const }] : []),
          ...(skill.healPercent && healTargetIndices.length ? [{ side: 'player' as const, indices: healTargetIndices, kind: 'heal' as const }] : []),
        ];
    setActiveVfx({ type: skill.element, fromSide: 'player', fromIdx: pIdx, toIdx: isStatusBuff ? pIdx : tIdx, isAoe, isHeal: isStatusBuff, skillStyle: resolveSkillStyle(skill), targetGroups, durationMs: speedMultiplier === 2 ? (isAoe ? 380 : 300) : (isAoe ? 720 : 640), id: Date.now() });
    setFloatingText({ targetSide: isStatusBuff ? 'player' : 'opp', targetIdx: isStatusBuff ? pIdx : tIdx, text: skill.name, color: BEAST_ARENA_COLORS.yellow, isCrit: false, id: Date.now() });

    const animDelay = speedMultiplier === 2 ? 420 : 880;
    setTimeout(() => {
      setAttackingUnit(null);
      if (isStatusBuff) {
        applySupportEffects(skill, currentP, pIdx);
        setPlayerUnits([...currentP]);
        const label = [skill.healPercent ? 'HỒI MÁU' : '', skill.effectType === 'barrier' ? 'KHIÊN' : '', skill.effectType === 'atk_up' ? 'TĂNG CÔNG' : '', skill.effectType === 'cleanse' ? 'GỘT RỬA' : '', skill.effectType === 'taunt' ? 'KHIÊU KHÍCH' : '', skill.effectType === 'counter' ? 'PHẢN ĐÒN' : ''].filter(Boolean).join(' + ') || 'HỖ TRỢ';
        setFloatingText({ targetSide: 'player', targetIdx: pIdx, text: label, color: BEAST_ARENA_COLORS.cyan, isCrit: true, id: Date.now() });
        setCombatLogs((prev) => [`✨ ${actor.name} thi triển [${skill.name}] hỗ trợ đội hình 3v3!`, ...prev]);
        setTimeout(() => advanceTurn(currentP, currentO), animDelay);
        return;
      }

      playCombatSfx('hit', sfxEnabled);
      const atkMult = (actor.atkUpTurnsLeft > 0 ? 1.35 : 1.0) * teamSynergy.atkMult * resolveCombatTempoMultiplier(turnNumber);
      const targetsToHit = isAoe ? currentO.flatMap((_, i) => (isLivingAt(currentO, i) ? [i] : [])) : [tIdx];
      let totalLifeSteal = 0;
      let primaryPopupText = '';
      let primarySubText = '';
      let primaryCrit = false;
      const newLogs: string[] = [];

      targetsToHit.forEach((enemyIdx) => {
        const res = resolveOffensiveHitOnTarget({
          attacker: actor, defender: currentO[enemyIdx], attackerAllies: currentP, defenderAllies: currentO,
          skill, atkMultiplier: atkMult, attackerBond: actor.bond ?? 60, defenderBond: 40,
        });
        currentO[enemyIdx] = res.updatedDefender;
        currentP[pIdx] = actor;
        totalLifeSteal += res.lifestealHealed;
        newLogs.unshift(...res.logs);
        if (enemyIdx === tIdx || !primaryPopupText) {
          primaryPopupText = isAoe ? `💥 AOE -${res.finalDamage}` : `-${res.finalDamage}`;
          primaryCrit = res.isCrit;
          const notes: string[] = [];
          if (res.elementRating === 'super_effective') notes.push('🔥 KHẮC HỆ x1.4');
          else if (res.elementRating === 'resisted') notes.push('🛡️ BỊ KHÁNG x0.75');
          if (res.speciesElementBonus > 1) notes.push('ĐÚNG HỆ x1.15');
          primarySubText = notes.length > 0 ? notes.join(' · ') : res.statusAppliedType ? `⚡ +${res.statusAppliedType.toUpperCase()}` : '';
        }
      });

      if (totalLifeSteal > 0 && !actor.isFainted && actor.currentHp > 0) {
        const actualHeal = Math.min(actor.maxHp - actor.currentHp, totalLifeSteal);
        actor.currentHp += actualHeal;
        currentP[pIdx] = actor;
        if (actualHeal > 0) newLogs.unshift(`💚 ${actor.name} hút lại ${actualHeal} HP.`);
      }
      if (skill.healPercent || skill.effectType === 'atk_up') {
        applySupportEffects({ ...skill, effectType: skill.effectType === 'atk_up' ? 'atk_up' : undefined }, currentP, pIdx);
        newLogs.unshift(`✨ [${skill.name}] hồi máu/tăng công cho đồng minh.`);
      }
      setCombatLogs((prev) => [...newLogs, ...prev]);
      setPlayerUnits([...currentP]);
      setOppUnits([...currentO]);
      setHurtUnit({ side: 'opp', index: tIdx });
      setFloatingText({ targetSide: 'opp', targetIdx: tIdx, text: primaryPopupText, subText: primarySubText, isCrit: primaryCrit, id: Date.now() });
      setTimeout(() => { setHurtUnit(null); advanceTurn(currentP, currentO); }, animDelay);
    }, animDelay);
  };
  handleExecuteSkillRef.current = handleExecuteSkill;

  const runBotTurn = (botIdx: number) => {
    const currentP = [...playerUnitsRef.current];
    const currentO = [...oppUnitsRef.current];
    const bot = { ...currentO[botIdx] };
    if (!bot || bot.isFainted || bot.currentHp <= 0) { advanceTurn(currentP, currentO); return; }

    setIsTurnLocked(true);
    bot.tauntTurnsLeft = Math.max(0, bot.tauntTurnsLeft - 1);
    bot.counterTurnsLeft = Math.max(0, bot.counterTurnsLeft - 1);
    bot.markTurnsLeft = Math.max(0, bot.markTurnsLeft - 1);
    bot.atkUpTurnsLeft = Math.max(0, bot.atkUpTurnsLeft - 1);
    bot.defBreakTurnsLeft = Math.max(0, bot.defBreakTurnsLeft - 1);

    if (bot.burnTurnsLeft > 0) {
      bot.currentHp = Math.max(0, bot.currentHp - Math.round(bot.maxHp * 0.08));
      bot.burnTurnsLeft -= 1;
      if (bot.currentHp <= 0) {
        bot.isFainted = true;
        currentO[botIdx] = bot;
        setOppUnits(currentO);
        setCombatLogs((prev) => [`🔥 ${bot.name} gục ngã vì Thiêu Đốt!`, ...prev]);
        advanceTurn(currentP, currentO);
        return;
      }
    }
    bot.statusIcons = computeStatusIcons(bot);
    const botTurnPassive = applyTurnStartPassives(bot);
    Object.assign(bot, botTurnPassive.unit);
    if (botTurnPassive.log) setCombatLogs((prev) => [botTurnPassive.log!, ...prev]);

    if (bot.freezeTurnsLeft > 0 || bot.isStunned) {
      bot.freezeTurnsLeft = Math.max(0, bot.freezeTurnsLeft - 1);
      bot.isStunned = false;
      bot.statusIcons = computeStatusIcons(bot);
      currentO[botIdx] = bot;
      setOppUnits(currentO);
      setFloatingText({ targetSide: 'opp', targetIdx: botIdx, text: '❄️ MẤT LƯỢT!', color: BEAST_ARENA_COLORS.cyan, id: Date.now() });
      setCombatLogs((prev) => [`❄️ ${bot.name} bị Đóng Băng/Choáng, mất quyền hành động!`, ...prev]);
      setTimeout(() => advanceTurn(currentP, currentO), 420);
      return;
    }

    const stageKindNow = mode === 'pve' ? CAMPAIGN_STAGES[Math.min(stageIdx, CAMPAIGN_STAGES.length - 1)]?.kind : undefined;
    const isRageBoss = mode === 'pve' && isBossRageStage(stageKindNow) && botIdx === 0;
    if (isRageBoss && bossPhase === 2 && !bossAoeCharging) {
      setBossAoeCharging(true);
      setFloatingText({ targetSide: 'opp', targetIdx: botIdx, text: '☄️ ĐANG TỤ LỰC!', subText: 'Đòn diện rộng ở lượt kế tiếp', color: BEAST_ARENA_COLORS.purpleLight, id: Date.now() });
      setCombatLogs((prev) => ['Boss tụ AOE lượt sau.', ...prev]);
      setTimeout(() => advanceTurn(currentP, currentO), speedMultiplier === 2 ? 180 : 320);
      return;
    }
    const isBossAoe = isRageBoss && bossPhase === 2 && bossAoeCharging;
    const targetPIdx = resolveBotTargetIndex(bot, currentP);
    if (targetPIdx === -1) return;

    const s = BEAST_CATALOG[bot.speciesId] || BEAST_CATALOG.ember_lizard;
    const affordable = s.skills.filter((sk) => sk.energyCost <= bot.energy);
    const livingAllies = currentO.filter((u) => !u.isFainted && u.currentHp > 0);
    const woundedAlly = livingAllies.filter((u) => u.currentHp < u.maxHp * 0.55).sort((a, b) => a.currentHp / a.maxHp - b.currentHp / b.maxHp)[0];
    const isUseful = (sk: BeastSkill) => isCombatSkillUseful(sk, currentO, currentP, botIdx);
    const healSkill = affordable.find((sk) => (sk.healPercent || sk.healTarget) && isUseful(sk));
    const barrierSkill = affordable.find((sk) => (sk.barrierPercent || sk.effectType === 'barrier') && isUseful(sk));
    const cleanseSkill = affordable.find((sk) => sk.effectType === 'cleanse' && isUseful(sk));
    const taggedAlly = livingAllies.find((u) => u.isStunned || u.freezeTurnsLeft > 0 || u.burnTurnsLeft > 0 || u.markTurnsLeft > 0 || u.defBreakTurnsLeft > 0);

    const chosenSkill = (woundedAlly && healSkill) || (woundedAlly && barrierSkill) || (taggedAlly && cleanseSkill) || chooseUsefulCombatSkill(affordable, currentO, currentP, botIdx) || s.skills[0];
    const isAllySupportAction = Boolean((woundedAlly && (chosenSkill === healSkill || chosenSkill === barrierSkill)) || (taggedAlly && chosenSkill === cleanseSkill));

    bot.energy = chosenSkill.energyCost === 0 ? Math.min(3, bot.energy + 1) : bot.energy - chosenSkill.energyCost;
    bot.statusIcons = computeStatusIcons(bot);
    currentO[botIdx] = bot;

    if (isAllySupportAction) {
      const healTargets = applySupportEffects(chosenSkill, currentO, botIdx);
      const effectTargets = resolveSupportTargetIndices(chosenSkill, currentO, botIdx);
      const primaryTarget = healTargets[0] ?? effectTargets[0] ?? botIdx;
      setFloatingText({ targetSide: 'opp', targetIdx: primaryTarget, text: chosenSkill.healPercent ? `+${Math.round(currentO[primaryTarget].maxHp * chosenSkill.healPercent / 100)} HP` : 'HỖ TRỢ', subText: chosenSkill.name, color: BEAST_ARENA_COLORS.greenLight, id: Date.now() });
      setOppUnits([...currentO]);
      setActiveVfx({ type: chosenSkill.element, fromSide: 'opp', fromIdx: botIdx, toIdx: primaryTarget, isHeal: true, skillStyle: 'shield_pillar', targetGroups: [{ side: 'opp', indices: effectTargets, kind: 'support' }], durationMs: speedMultiplier === 2 ? 300 : 640, id: Date.now() });
      setCombatLogs((prev) => [`${bot.name} dùng [${chosenSkill.name}] hỗ trợ đội hình!`, ...prev]);
      playCombatSfx('buff', sfxEnabled);
      setTimeout(() => advanceTurn(currentP, currentO), speedMultiplier === 2 ? 420 : 880);
      return;
    }

    const isBotAoe = isBossAoe || chosenSkill.targeting === 'all_enemies';
    playCombatSfx('attack', sfxEnabled);
    setAttackingUnit({ side: 'opp', index: botIdx });
    setActiveVfx({ type: chosenSkill.element, fromSide: 'opp', fromIdx: botIdx, toIdx: targetPIdx, isAoe: isBotAoe, skillStyle: resolveSkillStyle(chosenSkill, isBotAoe), durationMs: speedMultiplier === 2 ? (isBotAoe ? 380 : 300) : (isBotAoe ? 720 : 640), id: Date.now() });
    setFloatingText({ targetSide: 'player', targetIdx: targetPIdx, text: chosenSkill.name, color: BEAST_ARENA_COLORS.rose, isCrit: false, id: Date.now() });

    const animDelay = speedMultiplier === 2 ? 420 : 880;
    setTimeout(() => {
      setAttackingUnit(null);
      const atkMult = (mode === 'ai' ? getSquadSynergyMultiplier(currentO) : 1) * (bot.atkUpTurnsLeft > 0 ? 1.35 : 1) * resolveCombatTempoMultiplier(turnNumber);
      const targets = isBotAoe ? currentP.flatMap((_, i) => (isLivingAt(currentP, i) ? [i] : [])) : [targetPIdx];
      let totalLifeSteal = 0;
      const hitSummaries: string[] = [];
      const newLogs: string[] = [];

      targets.forEach((pIdx) => {
        const res = resolveOffensiveHitOnTarget({
          attacker: bot, defender: currentP[pIdx], attackerAllies: currentO, defenderAllies: currentP,
          skill: chosenSkill, atkMultiplier: atkMult, attackerBond: 40, defenderBond: currentP[pIdx].bond ?? 60,
        });
        currentP[pIdx] = res.updatedDefender;
        currentO[botIdx] = bot;
        totalLifeSteal += res.lifestealHealed;
        hitSummaries.push(`${res.updatedDefender.name} -${res.damageDealt}`);
        if (!isBotAoe) newLogs.unshift(...res.logs);
        if (pIdx === targetPIdx) {
          setFloatingText({ targetSide: 'player', targetIdx: pIdx, text: res.damageDealt === 0 ? '🛡️ KHIÊN CHẮN!' : `-${res.damageDealt}`, subText: isBotAoe ? '☄️ VỰC THẲM TOÀN ĐỘI' : undefined, color: isBotAoe ? BEAST_ARENA_COLORS.purpleLight : undefined, isCrit: res.isCrit, id: Date.now() });
          setHurtUnit({ side: 'player', index: pIdx });
        }
      });

      if (totalLifeSteal > 0 && !bot.isFainted && bot.currentHp > 0) {
        const heal = Math.min(bot.maxHp - bot.currentHp, totalLifeSteal);
        bot.currentHp += heal;
        currentO[botIdx] = bot;
        if (heal > 0) newLogs.unshift(`💚 ${bot.name} hút lại ${heal} HP.`);
      }
      if (isBotAoe) {
        if (isBossAoe) setBossAoeCharging(false);
        newLogs.unshift(isBossAoe ? `☄️ Vực Thẳm giáng xuống toàn đội: ${hitSummaries.join(' · ')}` : `💥 [${chosenSkill.name}] đánh trúng toàn đội: ${hitSummaries.join(' · ')}`);
      }
      setCombatLogs((prev) => [...newLogs, ...prev]);
      setPlayerUnits([...currentP]);
      setOppUnits([...currentO]);
      setTimeout(() => { setHurtUnit(null); advanceTurn(currentP, currentO); }, isBotAoe ? (speedMultiplier === 2 ? 190 : 360) : animDelay);
    }, animDelay);
  };
  runBotTurnRef.current = runBotTurn;

  const currentStageDef = mode === 'ai' ? AI_CHALLENGES[Math.min(aiChallengeIdx, AI_CHALLENGES.length - 1)] : CAMPAIGN_STAGES[Math.min(stageIdx, CAMPAIGN_STAGES.length - 1)];
  const battleStaminaCost = resolveStaminaCost(mode, 'kind' in currentStageDef ? currentStageDef.kind : undefined, aiChallengeIdx);
  const startBattle = () => {
    const result = beastInventoryService.consumeStamina(battleStaminaCost);
    setCurrentStamina(result.currentStamina);
    if (!result.success) { setStaminaMessage(result.message || 'Hết thể lực.'); return; }
    setStaminaMessage('');
    setMatchPhase('fighting');
    recordTeamPick(resolveActiveTeam().map((b) => b.speciesId));
    onResourcesUpdated();
  };

  const campaignBrief = 'landmark' in currentStageDef ? currentStageDef : null;
  const activePUnit = playerUnits[activeUnit.side === 'player' ? activeUnit.index : 0] || playerUnits.find((u) => !u.isFainted) || playerUnits[0];
  const activePSpecies = BEAST_CATALOG[activePUnit?.speciesId || 'ember_lizard'] || BEAST_CATALOG.ember_lizard;
  const selectedOppUnit = oppUnits[selectedTargetIdx] || oppUnits.find((u) => !u.isFainted && u.currentHp > 0) || null;
  const interactionPrompt = buildInteractionPrompt({
    fightHud: matchPhase === 'fighting', matchPhase, battleOutcome, staminaMessage, isTurnLocked,
    activeSide: activeUnit.side, isAuto, activeUnitName: activePUnit?.name, selectedOppName: selectedOppUnit?.name,
  });

  return (
    <Box sx={{ width: '100%', height: '100%', minHeight: 0, position: 'relative', overflow: 'hidden' }}>
      <BeastArenaHud
        mode={mode} stageIdx={stageIdx} aiChallengeIdx={aiChallengeIdx}
        currentStageTitle={currentStageDef.title} currentStageRewardGold={currentStageDef.rewardGold}
        battleStaminaCost={battleStaminaCost} matchPhase={matchPhase} battleOutcome={battleOutcome}
        isAuto={isAuto} speedMultiplier={speedMultiplier} sfxEnabled={sfxEnabled} isTurnLocked={isTurnLocked}
        activeSide={activeUnit.side} activePUnit={activePUnit} activePSkills={activePSpecies.skills}
        selectedOppUnit={selectedOppUnit} interactionPrompt={interactionPrompt}
        recentCombatEvents={combatLogs.slice(0, 8)} showEventLog={showEventLog}
        onToggleEventLog={() => setShowEventLog((v) => !v)} onSyncCombatRoute={syncCombatRoute}
        onToggleAuto={handleToggleAuto} onToggleSpeed={() => setSpeedMultiplier(speedMultiplier === 1 ? 2 : 1)}
        onToggleSfx={() => setSfxEnabled(!sfxEnabled)} onResetMatch={() => initMatch(stageIdx, aiChallengeIdx)}
        onStartBattle={startBattle} onExecuteSkill={handleExecuteSkill} onHoverSkillType={setHoveredSkillType}
      />

      <Box sx={{ position: 'absolute', inset: 0, display: 'flex' }}>
        <Arena3v3Stage
          stageTheme={currentStageDef.theme} stageTitle={currentStageDef.title} turnNumber={turnNumber}
          turnOrderQueue={turnOrderQueue} playerTeam={playerUnits} oppTeam={oppUnits}
          activeUnit={activeUnit} selectedTargetIdx={selectedTargetIdx} onSelectTarget={chooseEnemyTarget}
          attackingUnit={attackingUnit} hurtUnit={hurtUnit} floatingText={floatingText}
          activeVfx={activeVfx} hoveredSkillType={hoveredSkillType} showTurnHud={matchPhase === 'fighting'}
        />
      </Box>

      <StageVictoryRewardModal
        open={battleOutcome !== 'ongoing'}
        outcome={battleOutcome === 'timeout' ? 'timeout' : battleOutcome === 'victory' ? 'victory' : 'defeat'}
        mode={mode} stageIdx={stageIdx} aiChallengeIdx={aiChallengeIdx} lastReward={lastBattleReward}
        playerUnits={playerUnits} playerTeam={team} currentStamina={currentStamina}
        onNextStage={() => {
          if (mode === 'pve') {
            const nextStageIdx = Math.min(CAMPAIGN_STAGES.length - 1, stageIdx + 1);
            if (onCombatRouteChange) syncCombatRoute({ mode: 'pve', stageIdx: nextStageIdx, aiChallengeIdx });
            else { setStageIdx(nextStageIdx); onContinueToStage?.(nextStageIdx, 'pve'); }
          } else {
            syncCombatRoute({ mode: 'ai', stageIdx, aiChallengeIdx: aiChallengeIdx + 1 });
          }
        }}
        onReplayStage={() => initMatch(stageIdx, aiChallengeIdx)}
        onBackToMap={() => onBackToCampaign?.()}
        defeatTip={
          mode === 'ai'
            ? 'Đổi đội hình hoặc sắp xếp lại vị trí chiến thuật rồi thử lại.'
            : suggestDefeatFix(team, (campaignBrief?.team || []).map((e) => BEAST_CATALOG[e.speciesId]?.element).filter((el): el is BeastElement => Boolean(el)))
        }
      />
    </Box>
  );
};
