import { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Button,
  Grid,
  Chip,
  Paper,
  Tabs,
  Tab,
} from '@mui/material';
import {
  SportsKabaddi as FightIcon,
  AutoAwesome as SparkleIcon,
  Shield as ShieldIcon,
  Refresh as ResetIcon,
  SmartToy as BotIcon,
  Group as PvpIcon,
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
  resources: UserResources;
  onResourcesUpdated: () => void;
  onOpenGacha: () => void;
}

// Bot Presets for PvE Trial Tower
const BOT_PRESETS = [
  { level: 5, speciesId: 'ember_lizard', name: 'Tiểu Hỏa Vệ Sĩ', stageTitle: 'Tầng 1: Đầm Lầy Tro' },
  { level: 15, speciesId: 'flame_raptor', name: 'Hỏa Khủng Long Điên Cuồng', stageTitle: 'Tầng 5: Khe Nứt Nham Thạch' },
  { level: 25, speciesId: 'leviathan_cannon', name: 'Pháo Đài Biển Sâu', stageTitle: 'Tầng 10: Vực Sâu Thủy Quái' },
  { level: 35, speciesId: 'thunder_monarch', name: 'Lôi Đình Cuồng Thú', stageTitle: 'Tầng 20: Đỉnh Bão Tố' },
  { level: 50, speciesId: 'void_emperor', name: 'Hư Không Siêu Thần (BOSS)', stageTitle: 'Tầng 50: Hư Không Tận Cùng' },
];

export const BeastArenaGame: React.FC<BeastArenaGameProps> = ({
  playerBeast,
  resources,
  onResourcesUpdated,
  onOpenGacha,
}) => {
  const [mode, setMode] = useState<'pve' | 'pvp'>('pve');
  const [stageIndex, setStageIndex] = useState(0);

  // Combat States
  const [playerState, setPlayerState] = useState<CombatantState>(() => createCombatantState(playerBeast));
  const [oppState, setOppState] = useState<CombatantState>(() => {
    const preset = BOT_PRESETS[0];
    const dummyOpp: PlayerBeast = {
      instanceId: 'bot_0',
      speciesId: preset.speciesId,
      nickname: preset.name,
      level: preset.level,
      xp: 0,
      stars: 2,
      isShiny: false,
      bond: 50,
      currentHp: 400,
      energy: 1,
      equippedSkillIds: BEAST_CATALOG[preset.speciesId]?.skills.map((s) => s.id) || [],
    };
    return createCombatantState(dummyOpp);
  });

  const [combatLogs, setCombatLogs] = useState<string[]>([]);
  const [isTurnLocked, setIsTurnLocked] = useState(false);
  const [battleOutcome, setBattleOutcome] = useState<'ongoing' | 'victory' | 'defeat'>('ongoing');

  // Animation triggers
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

  // Reset match when active beast or stage changes
  const initMatch = (newStageIdx = stageIndex) => {
    const preset = BOT_PRESETS[Math.min(newStageIdx, BOT_PRESETS.length - 1)];
    const dummyOpp: PlayerBeast = {
      instanceId: `bot_${newStageIdx}`,
      speciesId: preset.speciesId,
      nickname: mode === 'pvp' ? `Chiến Thần Elo: ${1200 + newStageIdx * 80}` : preset.name,
      level: mode === 'pvp' ? Math.max(1, playerBeast.level + (newStageIdx % 3) - 1) : preset.level,
      xp: 0,
      stars: mode === 'pvp' ? 3 : 2,
      isShiny: newStageIdx >= 4,
      bond: 60,
      currentHp: 500,
      energy: 1,
      equippedSkillIds: BEAST_CATALOG[preset.speciesId]?.skills.map((s) => s.id) || [],
    };

    setPlayerState(createCombatantState(playerBeast));
    setOppState(createCombatantState(dummyOpp));
    setBattleOutcome('ongoing');
    setIsTurnLocked(false);
    setCombatLogs([`⚔️ BẮT ĐẦU TRẬN ĐẤU: ${playerBeast.nickname} vs ${dummyOpp.nickname}!`]);
  };

  useEffect(() => {
    initMatch(stageIndex);
  }, [playerBeast.instanceId, playerBeast.level, stageIndex, mode]);

  // Execute Player Turn
  const handlePlayerAttack = (skill: BeastSkill) => {
    if (isTurnLocked || battleOutcome !== 'ongoing') return;
    if (playerState.energy < skill.energyCost) {
      alert(`Cần ${skill.energyCost} Năng Lượng để dùng kỹ năng này!`);
      return;
    }

    setIsTurnLocked(true);

    // 1. Consume Energy & Trigger Player Attack
    setPlayerState((prev) => ({
      ...prev,
      energy: skill.energyCost === 0 ? Math.min(3, prev.energy + 1) : prev.energy - skill.energyCost,
    }));
    setPlayerAnim('attacking');
    setActiveVfx({ type: skill.element, from: 'player', id: Date.now() });

    // 2. Calculate Damage
    const result = calculateDamage(playerState, oppState, skill);

    setTimeout(() => {
      setPlayerAnim('idle');
      setOppAnim('hurt');
      setFloatingText({
        target: 'opp',
        text: `-${result.finalDamage}`,
        isCrit: result.isCrit,
        elementRating: result.elementRating,
        id: Date.now(),
      });

      const nextOppHp = Math.max(0, oppState.currentHp - result.finalDamage);
      setOppState((prev) => ({ ...prev, currentHp: nextOppHp }));
      setCombatLogs((prev) => [result.log, ...prev]);

      setTimeout(() => {
        setOppAnim('idle');

        // Check if Opponent Fainted
        if (nextOppHp <= 0) {
          setOppAnim('fainted');
          setBattleOutcome('victory');
          setCombatLogs((prev) => [`🏆 CHIẾN THẮNG! ${oppState.beast.nickname} đã gục ngã!`, ...prev]);

          // Reward Gems & Gold
          const res = beastInventoryService.getResources();
          res.gold += 300 + stageIndex * 100;
          res.gems += 50;
          res.foodBait += 2;
          beastInventoryService.saveResources(res);
          onResourcesUpdated();
          setIsTurnLocked(false);
          return;
        }

        // 3. AI / Bot Counter-Attack after 650ms
        setTimeout(() => {
          executeBotTurn(nextOppHp);
        }, 650);
      }, 450);
    }, 400);
  };

  // Bot Turn Execution
  const executeBotTurn = (currentOppHp: number) => {
    const oppSkills = oppState.species.skills;
    // Choose strongest available skill
    const affordableSkills = oppSkills.filter((s) => s.energyCost <= oppState.energy);
    const chosenSkill = affordableSkills.length > 0
      ? affordableSkills[affordableSkills.length - 1]
      : oppSkills[0];

    setOppState((prev) => ({
      ...prev,
      energy: chosenSkill.energyCost === 0 ? Math.min(3, prev.energy + 1) : prev.energy - chosenSkill.energyCost,
    }));
    setOppAnim('attacking');
    setActiveVfx({ type: chosenSkill.element, from: 'opp', id: Date.now() });

    const botResult = calculateDamage(oppState, playerState, chosenSkill);

    setTimeout(() => {
      setOppAnim('idle');
      setPlayerAnim('hurt');
      setFloatingText({
        target: 'player',
        text: `-${botResult.finalDamage}`,
        isCrit: botResult.isCrit,
        elementRating: botResult.elementRating,
        id: Date.now(),
      });

      const nextPlayerHp = Math.max(0, playerState.currentHp - botResult.finalDamage);
      setPlayerState((prev) => ({ ...prev, currentHp: nextPlayerHp }));
      setCombatLogs((prev) => [botResult.log, ...prev]);

      setTimeout(() => {
        setPlayerAnim('idle');
        if (nextPlayerHp <= 0) {
          setPlayerAnim('fainted');
          setBattleOutcome('defeat');
          setCombatLogs((prev) => [`💀 THẤT BẠI! ${playerState.beast.nickname} đã kiệt sức.`, ...prev]);
        }
        setIsTurnLocked(false);
      }, 450);
    }, 400);
  };

  const skills = playerState.species.skills;

  return (
    <Box sx={{ width: '100%' }}>
      {/* Top Controls: Mode Switcher & Stage Select */}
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
          <Button
            variant="outlined"
            size="small"
            startIcon={<ResetIcon />}
            onClick={() => initMatch(stageIndex)}
            sx={{ borderColor: 'rgba(255,255,255,0.2)', color: '#cbd5e1' }}
          >
            Làm Mới Trận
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
            Triệu Hồi Gacha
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
        playerIsShiny={playerState.beast.isShiny}

        oppSpeciesId={oppState.species.pokedexId}
        oppName={oppState.beast.nickname}
        oppElement={oppState.species.element}
        oppLevel={oppState.beast.level}
        oppCurrentHp={oppState.currentHp}
        oppMaxHp={oppState.maxHp}
        oppEnergy={oppState.energy}
        oppIsShiny={oppState.beast.isShiny}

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
              ? 'Nhận thưởng: +50 Kim Cương 💎, +500 Vàng 🪙, +2 Thức Ăn 🍖'
              : 'Hãy vào khu Nuôi Dưỡng cho ăn và luyện tập để gia tăng sức mạnh.'}
          </Typography>
          <Button
            variant="contained"
            onClick={() => {
              if (battleOutcome === 'victory') {
                setStageIndex((prev) => (prev + 1) % BOT_PRESETS.length);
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

      {/* Skill Action Panel & Combat Log */}
      <Grid container spacing={2} sx={{ mt: 1.5 }}>
        {/* Left: 3-4 Beast Skills */}
        <Grid item xs={12} md={7}>
          <Box sx={{ p: 2, borderRadius: 2.5, bgcolor: 'rgba(15, 23, 42, 0.85)', border: '1px solid rgba(255,255,255,0.08)' }}>
            <Typography variant="subtitle2" fontWeight={800} sx={{ color: '#94a3b8', mb: 1.2 }}>
              KỸ NĂNG XUẤT CHIÊU (CHỌN 1 TRONG 3):
            </Typography>

            <Grid container spacing={1.5}>
              {skills.map((skill, idx) => {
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
                        Sát thương: {skill.power} • {skill.category === 'physical' ? 'Vật Lý' : 'Phép Thuật'}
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
    </Box>
  );
};
