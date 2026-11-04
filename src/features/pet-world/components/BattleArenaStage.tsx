import { useState, useRef, useEffect } from 'react';
import {
  Box,
  Typography,
  Paper,
  Button,
  LinearProgress,
  Chip,
  CircularProgress,
  Divider,
  IconButton,
  Tooltip,
  keyframes,
  Stack,
  Tabs,
  Tab,
} from '@mui/material';
import {
  SportsEsports as BattleIcon,
  CheckCircle as VictoryIcon,
  Cancel as DefeatIcon,
  VolumeUp as VolumeUpIcon,
  VolumeOff as VolumeOffIcon,
  FastForward as FastForwardIcon,
  FlashOn as SkillIcon,
  EmojiEvents as TrophyIcon,
  Person as PersonIcon,
  Pets as BeastIcon,
  Groups as TamerIcon,
} from '@mui/icons-material';
import { CreatureVisual } from './CreatureVisual';
import {
  PlayerCreature,
  BattleResult,
  SocialTamer,
  executePvEBattle,
  performSocialInteraction,
} from '@/services/battlePetsApi';
import { petSound } from '../utils/petSoundFx';
import { useLanguage } from '@/lib/language-context';
import {
  formatElement,
  formatRole,
  formatHabitat,
  translateSkillName,
  translateSpeciesName,
  translateCombatLog,
  getSpeciesElement,
  getElementAdvantage,
} from '../utils/petI18n';

const floatDamage = keyframes`
  0% { transform: translate(-50%, 0) scale(0.6); opacity: 0; }
  20% { transform: translate(-50%, -15px) scale(1.3); opacity: 1; }
  75% { transform: translate(-50%, -45px) scale(1.1); opacity: 1; }
  100% { transform: translate(-50%, -75px) scale(0.85); opacity: 0; }
`;

const arenaRumble = keyframes`
  0%, 100% { transform: translate(0, 0); }
  20% { transform: translate(-4px, 2px); }
  40% { transform: translate(4px, -2px); }
  60% { transform: translate(-3px, -1px); }
  80% { transform: translate(3px, 1px); }
`;

export type BattleMode = 'pve' | 'pvp';

interface BattleArenaArenaProps {
  creature: PlayerCreature;
  guestId: string;
  tamers?: SocialTamer[];
  initialMode?: BattleMode;
  initialTamerId?: string | null;
  onBattleFinished: (result: BattleResult) => void;
  onPvPFinished?: (coinsDelta: number, eloDelta: number, winner: boolean) => void;
}

export function BattleArenaStage({
  creature,
  guestId,
  tamers = [],
  initialMode = 'pve',
  initialTamerId,
  onBattleFinished,
  onPvPFinished,
}: BattleArenaArenaProps) {
  const { lang, t } = useLanguage();

  const [mode, setMode] = useState<BattleMode>(initialMode);
  const [selectedTamerId, setSelectedTamerId] = useState<string | null>(
    initialTamerId || (tamers.length > 0 ? tamers[0].guest_id : null)
  );

  useEffect(() => {
    if (initialMode) setMode(initialMode);
    if (initialTamerId) setSelectedTamerId(initialTamerId);
  }, [initialMode, initialTamerId]);

  const currentTamer = tamers.find((tm) => tm.guest_id === selectedTamerId) || tamers[0] || null;

  const [inBattle, setInBattle] = useState(false);
  const [battleResult, setBattleResult] = useState<BattleResult | null>(null);
  const [pvpResult, setPvpResult] = useState<{
    winner: boolean;
    tamerName: string;
    coinsDelta: number;
    eloDelta: number;
    log: string[];
  } | null>(null);

  const [selectedSkillId, setSelectedSkillId] = useState<string>(creature.skills[0]?.id || 'strike');

  // Animation states for both combatants
  const [playerAttacking, setPlayerAttacking] = useState(false);
  const [playerHurt, setPlayerHurt] = useState(false);
  const [opponentAttacking, setOpponentAttacking] = useState(false);
  const [opponentHurt, setOpponentHurt] = useState(false);
  const [shaking, setShaking] = useState(false);

  // Turn-based live HP
  const [playerCurrentHp, setPlayerCurrentHp] = useState<number>(creature.max_hp);
  const opponentMaxHp = mode === 'pvp' && currentTamer ? Math.floor(currentTamer.defense_power * 1.5) + 200 : 480;
  const [opponentCurrentHp, setOpponentCurrentHp] = useState<number>(opponentMaxHp);

  const [isMuted, setIsMuted] = useState(() => petSound.isMuted());
  const [floatingDamage, setFloatingDamage] = useState<{ id: number; target: 'player' | 'opponent'; text: string; isCrit?: boolean } | null>(null);
  const [currentTurnAnnouncement, setCurrentTurnAnnouncement] = useState<string | null>(null);

  // Dragon Rage Ultimate Meter (Chuẩn Đảo Rồng: Tích nộ bộc phát tuyệt kỹ)
  const [dragonRage, setDragonRage] = useState<number>(50);

  const abortPlaybackRef = useRef(false);

  // Sync HP when creature or opponent changes
  useEffect(() => {
    setPlayerCurrentHp(creature.max_hp);
    setOpponentCurrentHp(opponentMaxHp);
  }, [creature, opponentMaxHp]);

  const toggleMute = () => {
    setIsMuted(petSound.toggleMute());
  };

  const selectedSkill = creature.skills.find((s) => s.id === selectedSkillId) || creature.skills[0] || {
    id: 'strike',
    name: t('Đòn Đánh Nguyên Tố', 'Elemental Strike'),
    power: 50,
  };

  const triggerRumble = () => {
    setShaking(true);
    setTimeout(() => setShaking(false), 350);
  };

  // Main combat dispatcher
  const handleFight = async () => {
    if (mode === 'pve') {
      await handlePvEFight();
    } else {
      await handlePvPFight();
    }
  };

  // 1. PvE Wild Battle Flow
  const handlePvEFight = async () => {
    setInBattle(true);
    setBattleResult(null);
    setPvpResult(null);
    abortPlaybackRef.current = false;
    setCurrentTurnAnnouncement(t('⚔️ Trận chiến bắt đầu!', '⚔️ Battle Begins!'));

    setPlayerCurrentHp(creature.max_hp);
    setOpponentCurrentHp(opponentMaxHp);

    try {
      const res = await executePvEBattle(guestId, creature.id);

      // Turn 1: Player launches attack
      const isRageBurst = dragonRage >= 100;
      setPlayerAttacking(true);

      if (isRageBurst) {
        petSound.playUltimateBurst();
        setCurrentTurnAnnouncement(`💥 ${creature.nickname} ${t('BỘC PHÁT NỘ CHIÊU TỐI THƯỢNG (DRAGON BURST)!', 'UNLEASHES ULTIMATE DRAGON BURST!')}`);
      } else {
        setCurrentTurnAnnouncement(`${creature.nickname} ${t('sử dụng', 'used')} [${selectedSkill.name}]!`);
        const isCrit = Math.random() > 0.65;
        if (isCrit) petSound.playCritHit();
        else petSound.playHit();
      }

      await new Promise((r) => setTimeout(r, 450));
      if (abortPlaybackRef.current) return finishPvEInstantly(res);

      setPlayerAttacking(false);
      setOpponentHurt(true);
      triggerRumble();

      const pDmg = isRageBurst
        ? Math.floor(creature.attack * 2.5)
        : Math.floor(creature.attack * 1.5);

      setFloatingDamage({
        id: Date.now(),
        target: 'opponent',
        text: `-${pDmg} ${isRageBurst ? t('💥 NỘ CHIÊU!', '💥 BURST!') : '⚔️'}`,
        isCrit: isRageBurst,
      });

      if (isRageBurst) {
        setDragonRage(0);
      } else {
        setDragonRage((r) => Math.min(100, r + 40));
      }

      const nextOppHp = res.is_victory ? 0 : Math.max(30, opponentMaxHp - pDmg * 2);
      setOpponentCurrentHp(nextOppHp);

      await new Promise((r) => setTimeout(r, 600));
      setOpponentHurt(false);
      if (abortPlaybackRef.current) return finishPvEInstantly(res);

      // Opponent counter-attack
      if (!res.is_victory) {
        setOpponentAttacking(true);
        setCurrentTurnAnnouncement(`${res.opponent_name || t('Bạch Hổ Hắc Ám', 'Shadow Tiger')} ${t('phản công!', 'counter-attacks!')}`);
        petSound.playHit();

        await new Promise((r) => setTimeout(r, 450));
        setOpponentAttacking(false);
        setPlayerHurt(true);
        triggerRumble();

        const oDmg = Math.floor(creature.max_hp * 0.7);
        setFloatingDamage({
          id: Date.now() + 1,
          target: 'player',
          text: `-${oDmg} 💀`,
          isCrit: false,
        });
        setPlayerCurrentHp(0);

        await new Promise((r) => setTimeout(r, 600));
        setPlayerHurt(false);
      }

      finishPvEInstantly(res);
    } catch {
      setInBattle(false);
      setPlayerAttacking(false);
      setOpponentAttacking(false);
    }
  };

  const finishPvEInstantly = (res: BattleResult) => {
    setInBattle(false);
    setPlayerAttacking(false);
    setPlayerHurt(false);
    setOpponentAttacking(false);
    setOpponentHurt(false);
    setBattleResult(res);
    setCurrentTurnAnnouncement(null);

    if (res.is_victory) {
      setOpponentCurrentHp(0);
      petSound.playVictory();
    } else {
      setPlayerCurrentHp(0);
      setOpponentCurrentHp(Math.max(50, Math.floor(opponentMaxHp * 0.35)));
      petSound.playDefeat();
    }

    onBattleFinished(res);
  };

  // 2. PvP Tamer Duel Combat Flow
  const handlePvPFight = async () => {
    if (!currentTamer) return;

    setInBattle(true);
    setBattleResult(null);
    setPvpResult(null);
    abortPlaybackRef.current = false;
    setCurrentTurnAnnouncement(t(`⚔️ Quyết Đấu Huấn Luyện Viên: ${currentTamer.display_name}!`, `⚔️ Tamer Duel: ${currentTamer.display_name}!`));

    setPlayerCurrentHp(creature.max_hp);
    setOpponentCurrentHp(opponentMaxHp);

    try {
      const res = await performSocialInteraction(guestId, currentTamer.guest_id, 'raid');
      const win = res.success;
      const coins = res.coins_delta;
      const elo = win ? 15 : -5;

      const oppSpecies = translateSpeciesName(currentTamer.avatar_species_id, lang);

      // Hiệp 1: Người chơi tung đòn mở màn
      const isRageBurst = dragonRage >= 100;
      setPlayerAttacking(true);

      if (isRageBurst) {
        petSound.playUltimateBurst();
        setCurrentTurnAnnouncement(`💥 ${creature.nickname} ${t('BỘC PHÁT NỘ CHIÊU TỐI THƯỢNG (DRAGON BURST)!', 'UNLEASHES ULTIMATE DRAGON BURST!')}`);
      } else {
        setCurrentTurnAnnouncement(`${creature.nickname} ${t('tung tuyệt kỹ', 'unleashes')} [${translateSkillName(selectedSkill.name, lang)}]!`);
        const isCrit = Math.random() > 0.5;
        if (isCrit) petSound.playCritHit();
        else petSound.playHit();
      }

      await new Promise((r) => setTimeout(r, 450));
      setPlayerAttacking(false);
      setOpponentHurt(true);
      triggerRumble();

      const pDmg = isRageBurst
        ? Math.floor(creature.attack * 2.6)
        : Math.floor(creature.attack * 1.5);

      setFloatingDamage({
        id: Date.now(),
        target: 'opponent',
        text: `-${pDmg} ${isRageBurst ? t('💥 NỘ CHIÊU!', '💥 BURST!') : '⚡'}`,
        isCrit: isRageBurst,
      });

      if (isRageBurst) {
        setDragonRage(0);
      } else {
        setDragonRage((r) => Math.min(100, r + 40));
      }

      const nextOppHp = win ? 0 : Math.max(40, opponentMaxHp - pDmg);
      setOpponentCurrentHp(nextOppHp);

      await new Promise((r) => setTimeout(r, 650));
      setOpponentHurt(false);

      // Hiệp 2: Linh thú của đối thủ đáp trả nếu không bị one-shot
      if (!win) {
        setOpponentAttacking(true);
        setCurrentTurnAnnouncement(`${oppSpecies} ${t('của đối phương phản công dữ dội!', 'counters furiously!')}`);
        petSound.playCritHit();

        await new Promise((r) => setTimeout(r, 500));
        setOpponentAttacking(false);
        setPlayerHurt(true);
        triggerRumble();

        const oDmg = Math.floor(creature.max_hp * 0.85);
        setFloatingDamage({
          id: Date.now() + 1,
          target: 'player',
          text: `-${oDmg} 💀`,
          isCrit: true,
        });
        setPlayerCurrentHp(0);

        await new Promise((r) => setTimeout(r, 650));
        setPlayerHurt(false);
      }

      // Finish PvP
      setInBattle(false);
      setCurrentTurnAnnouncement(null);

      const log = [
        `Hiệp 1: ${creature.nickname} tung ${translateSkillName(selectedSkill.name, lang)} gây ${pDmg} sát thương!`,
        !win
          ? `Hiệp 2: ${oppSpecies} của HLV ${currentTamer.display_name} phòng thủ kiên cố và phản đòn hạ gục ${creature.nickname}!`
          : `Hiệp 2: ${oppSpecies} của HLV ${currentTamer.display_name} không thể chịu nổi xung lực và bị hạ gục!`,
        win
          ? `🏆 Bạn đã giành chiến thắng vang dội trước HLV ${currentTamer.display_name}!`
          : `💀 Thất bại đáng tiếc trước HLV ${currentTamer.display_name}!`,
      ];

      setPvpResult({
        winner: win,
        tamerName: currentTamer.display_name,
        coinsDelta: coins,
        eloDelta: elo,
        log,
      });

      if (win) {
        setOpponentCurrentHp(0);
        petSound.playVictory();
      } else {
        setPlayerCurrentHp(0);
        petSound.playDefeat();
      }

      if (onPvPFinished) {
        onPvPFinished(coins, elo, win);
      }
    } catch {
      setInBattle(false);
      setPlayerAttacking(false);
      setOpponentAttacking(false);
    }
  };

  const skipBattle = () => {
    abortPlaybackRef.current = true;
  };

  const opponentSpeciesId = mode === 'pvp' && currentTamer ? currentTamer.avatar_species_id : 'shadow_abyss_tiger';
  const opponentElement = mode === 'pvp' && currentTamer ? getSpeciesElement(currentTamer.avatar_species_id) : 'dark';
  const opponentDisplayName =
    mode === 'pvp' && currentTamer
      ? `${translateSpeciesName(currentTamer.avatar_species_id, lang)}`
      : battleResult?.opponent_name
      ? translateSpeciesName(battleResult.opponent_name, lang)
      : t('Bạch Hổ Hắc Ám', 'Shadow Abyss Tiger');

  return (
    <Box>
      {/* Header bar with Battle Mode Selection and Sound Toggle */}
      <Box sx={{ mb: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 1.5 }}>
        <Box>
          <Typography variant="h5" sx={{ fontWeight: 800, color: mode === 'pvp' ? '#3b82f6' : '#ef4444' }}>
            {mode === 'pvp'
              ? t('⚔️ Đấu Trường Huấn Luyện Viên (Tamer PvP Duel)', '⚔️ Tamer PvP Duel Arena')
              : t('🐾 Đấu Quái Hoang Dã (Turn-Based PvE)', '🐾 Wild Beast Arena (Turn-Based PvE)')}
          </Typography>
          <Typography variant="body2" sx={{ color: 'text.secondary' }}>
            {mode === 'pvp'
              ? t(
                  'Thách đấu trực tiếp linh thú của các Huấn luyện viên online khác. Tranh cúp Elo và đoạt Xu chiến lợi phẩm!',
                  'Challenge real creatures of other online tamers. Battle for Elo rating and raid prize coins!',
                )
              : t(
                  'Thách đấu quái thú hắc ám hoang dã. Kết quả chiến đấu và phần thưởng kinh nghiệm được tính toán trực tiếp từ máy chủ.',
                  'Challenge wild abyss beasts. Combat resolution, critical strikes, and rewards are calculated live from the server.',
                )}
          </Typography>
        </Box>

        <Stack direction="row" spacing={1} alignItems="center">
          {inBattle && (
            <Button
              size="small"
              variant="outlined"
              color="warning"
              onClick={skipBattle}
              startIcon={<FastForwardIcon />}
              sx={{ borderRadius: 2, textTransform: 'none', fontWeight: 700 }}
            >
              {t('Bỏ qua', 'Skip')}
            </Button>
          )}

          <Tooltip title={isMuted ? t('Bật âm thanh đấu trường', 'Unmute sound') : t('Tắt âm thanh', 'Mute sound')}>
            <IconButton
              size="small"
              onClick={toggleMute}
              sx={{
                p: 1,
                borderRadius: '12px',
                border: mode === 'pvp' ? '1px solid rgba(59, 130, 246, 0.3)' : '1px solid rgba(239, 68, 68, 0.3)',
                bgcolor: isMuted
                  ? 'rgba(0,0,0,0.2)'
                  : mode === 'pvp'
                  ? 'rgba(59, 130, 246, 0.15)'
                  : 'rgba(239, 68, 68, 0.15)',
                color: isMuted ? 'text.secondary' : mode === 'pvp' ? '#3b82f6' : '#ef4444',
              }}
            >
              {isMuted ? <VolumeOffIcon fontSize="small" /> : <VolumeUpIcon fontSize="small" />}
            </IconButton>
          </Tooltip>
        </Stack>
      </Box>

      {/* Mode Switcher Tabs */}
      <Tabs
        value={mode}
        onChange={(_, val) => {
          if (!inBattle) {
            setMode(val);
            setBattleResult(null);
            setPvpResult(null);
          }
        }}
        sx={{
          mb: 2.5,
          '& .MuiTab-root': {
            textTransform: 'none',
            fontWeight: 800,
            fontSize: '0.88rem',
            minHeight: 38,
            py: 0.5,
          },
          '& .MuiTabs-indicator': {
            backgroundColor: mode === 'pvp' ? '#3b82f6' : '#ef4444',
            height: 3,
            borderRadius: 2,
          },
        }}
      >
        <Tab
          icon={<BeastIcon sx={{ fontSize: 18 }} />}
          iconPosition="start"
          value="pve"
          label={t('🐾 Quái Hoang Dã (PvE)', '🐾 Wild Beasts (PvE)')}
        />
        <Tab
          icon={<TamerIcon sx={{ fontSize: 18 }} />}
          iconPosition="start"
          value="pvp"
          label={`${t('⚔️ Đấu Huấn Luyện Viên (PvP)', '⚔️ Tamer Duel (PvP)')} (${tamers.length})`}
        />
      </Tabs>

      {/* If in PvP Mode: Select Target Tamer Roster Chips */}
      {mode === 'pvp' && tamers.length > 0 && (
        <Box sx={{ mb: 2, p: 1.5, borderRadius: 3, bgcolor: 'rgba(59, 130, 246, 0.08)', border: '1px solid rgba(59, 130, 246, 0.2)' }}>
          <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 800, display: 'block', mb: 1, textTransform: 'uppercase' }}>
            {t('🎯 Chọn Huấn Luyện Viên Đối Thủ Để Thách Đấu:', '🎯 Select Opponent Tamer to Challenge:')}
          </Typography>
          <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
            {tamers.map((tm) => {
              const isSelected = tm.guest_id === selectedTamerId;
              return (
                <Chip
                  key={tm.guest_id}
                  icon={<PersonIcon sx={{ fontSize: 16 }} />}
                  label={`${tm.display_name} (${tm.arena_score} Elo • ${tm.defense_power} Power)`}
                  color={isSelected ? 'primary' : 'default'}
                  variant={isSelected ? 'filled' : 'outlined'}
                  disabled={inBattle}
                  onClick={() => {
                    setSelectedTamerId(tm.guest_id);
                    setPvpResult(null);
                  }}
                  sx={{ fontWeight: 800, fontSize: '0.75rem', cursor: 'pointer' }}
                />
              );
            })}
          </Stack>
        </Box>
      )}

      {/* Battlefield Display */}
      <Paper
        elevation={0}
        sx={{
          minHeight: { xs: 460, sm: 400 },
          borderRadius: 5,
          background: mode === 'pvp'
            ? 'linear-gradient(180deg, #091e3a 0%, #1e293b 100%)'
            : 'linear-gradient(180deg, #18181b 0%, #27272a 100%)',
          border: mode === 'pvp' ? '2px solid rgba(59, 130, 246, 0.4)' : '1px solid rgba(239, 68, 68, 0.35)',
          p: { xs: 2, sm: 3 },
          position: 'relative',
          display: 'flex',
          flexDirection: { xs: 'column', md: 'row' },
          justifyContent: 'space-between',
          alignItems: 'center',
          overflow: 'hidden',
          gap: 2,
          animation: shaking ? `${arenaRumble} 0.35s ease-in-out` : 'none',
        }}
      >
        {/* Turn Announcement Banner */}
        {currentTurnAnnouncement && (
          <Box
            sx={{
              position: 'absolute',
              top: 15,
              left: '50%',
              transform: 'translateX(-50%)',
              bgcolor: 'rgba(0, 0, 0, 0.85)',
              border: mode === 'pvp' ? '1px solid #3b82f6' : '1px solid #f97316',
              px: 2.5,
              py: 0.6,
              borderRadius: 4,
              color: '#facc15',
              fontWeight: 800,
              fontSize: '0.85rem',
              zIndex: 10,
              backdropFilter: 'blur(8px)',
              boxShadow: mode === 'pvp' ? '0 4px 15px rgba(59, 130, 246, 0.5)' : '0 4px 15px rgba(249, 115, 22, 0.4)',
            }}
          >
            {currentTurnAnnouncement}
          </Box>
        )}

        {/* Player Creature Side */}
        <Box sx={{ textAlign: 'center', zIndex: 2, flex: 1, minWidth: { xs: '100%', md: 180 }, position: 'relative' }}>
          {floatingDamage && floatingDamage.target === 'player' && (
            <Box
              key={floatingDamage.id}
              sx={{
                position: 'absolute',
                top: 20,
                left: '50%',
                fontWeight: 900,
                fontSize: floatingDamage.isCrit ? '1.6rem' : '1.3rem',
                color: '#ef4444',
                textShadow: '0 0 10px rgba(0,0,0,0.9)',
                zIndex: 10,
                pointerEvents: 'none',
                whiteSpace: 'nowrap',
                animation: `${floatDamage} 1s ease-out forwards`,
              }}
            >
              {floatingDamage.text}
            </Box>
          )}

          <Chip label={t('ĐỒNG MINH CỦA BẠN', 'YOUR ALLY')} color="primary" size="small" sx={{ fontWeight: 800, mb: 0.5 }} />
          <Typography variant="h6" sx={{ fontWeight: 800 }}>
            {creature.nickname}
          </Typography>
          <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', mb: 1 }}>
            Lv.{creature.level} • {formatElement(creature.element, lang)} • {formatRole(creature.role, lang)}
          </Typography>

          <Box sx={{ width: { xs: 180, sm: 160 }, mx: 'auto', mb: 1.5 }}>
            <LinearProgress
              variant="determinate"
              value={Math.max(0, Math.min(100, (playerCurrentHp / creature.max_hp) * 100))}
              color={playerCurrentHp > creature.max_hp * 0.3 ? 'success' : 'error'}
              sx={{ height: 7, borderRadius: 4, transition: 'value 0.5s ease' }}
            />
            <Typography variant="caption" sx={{ fontSize: '0.72rem', fontWeight: 700 }}>
              HP: {playerCurrentHp} / {creature.max_hp}
            </Typography>
          </Box>

          <CreatureVisual
            speciesId={creature.species_id}
            element={creature.element}
            size={160}
            isAttacking={playerAttacking}
            isHurt={playerHurt}
            state={
              (mode === 'pve' && battleResult?.is_victory) || (mode === 'pvp' && pvpResult?.winner)
                ? 'victory'
                : playerCurrentHp <= 0
                ? 'hurt'
                : playerAttacking
                ? 'attacking'
                : 'idle'
            }
            evolutionTier={creature.evolution_tier}
          />
        </Box>

        {/* Center VS Indicator & Fight Control */}
        <Box sx={{ textAlign: 'center', zIndex: 2, my: { xs: 1, md: 0 }, px: 2 }}>
          <Typography
            variant="h4"
            sx={{
              fontWeight: 900,
              fontStyle: 'italic',
              background: mode === 'pvp'
                ? 'linear-gradient(135deg, #3b82f6, #8b5cf6)'
                : 'linear-gradient(135deg, #f97316, #ef4444)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              display: { xs: 'none', md: 'block' },
            }}
          >
            VS
          </Typography>

          {/* Elemental Advantage Wheel Indicator (Chuẩn Đảo Rồng: Khắc hệ) */}
          {(() => {
            const advantage = getElementAdvantage(creature.element, opponentElement, lang);
            return (
              <Box sx={{ my: 0.8 }}>
                <Chip
                  label={advantage.label}
                  size="small"
                  sx={{
                    bgcolor: `${advantage.color}20`,
                    color: advantage.color,
                    border: `1.5px solid ${advantage.color}`,
                    fontWeight: 900,
                    fontSize: '0.68rem',
                    letterSpacing: '0.04em',
                    boxShadow: advantage.isSuperEffective ? `0 0 12px ${advantage.color}66` : 'none',
                  }}
                />
              </Box>
            );
          })()}

          {/* Skill Selector Pills */}
          <Box sx={{ mt: 0.5, mb: 1.5 }}>
            <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', mb: 0.5, fontWeight: 700 }}>
              {t('Chọn Tuyệt Kỹ Mở Màn:', 'Opening Skill:')}
            </Typography>
            <Stack direction="row" spacing={0.8} justifyContent="center" flexWrap="wrap">
              {creature.skills.map((sk) => (
                <Chip
                  key={sk.id}
                  size="small"
                  icon={<SkillIcon sx={{ fontSize: '14px !important' }} />}
                  label={`${translateSkillName(sk.name, lang)} (${sk.power || 40})`}
                  color={selectedSkillId === sk.id ? 'warning' : 'default'}
                  variant={selectedSkillId === sk.id ? 'filled' : 'outlined'}
                  onClick={() => setSelectedSkillId(sk.id)}
                  disabled={inBattle}
                  sx={{ fontWeight: 700, fontSize: '0.7rem', cursor: 'pointer' }}
                />
              ))}
            </Stack>
          </Box>

          {/* Dragon Rage Meter (Thanh Nộ Khí) */}
          <Box sx={{ width: { xs: 200, sm: 220 }, mx: 'auto', mb: 1.5 }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.3 }}>
              <Typography variant="caption" sx={{ color: dragonRage >= 100 ? '#facc15' : 'text.secondary', fontSize: '0.68rem', fontWeight: 900 }}>
                {dragonRage >= 100 ? t('🔥 NỘ KHÍ ĐẦY! BỘC PHÁT!', '🔥 RAGE FULL! READY!') : t('Nộ Khí Rồng:', 'Dragon Rage:')}
              </Typography>
              <Typography variant="caption" sx={{ color: dragonRage >= 100 ? '#facc15' : 'text.secondary', fontSize: '0.7rem', fontWeight: 900 }}>
                {dragonRage}%
              </Typography>
            </Box>
            <LinearProgress
              variant="determinate"
              value={dragonRage}
              sx={{
                height: 7,
                borderRadius: 4,
                bgcolor: 'rgba(255,255,255,0.08)',
                '& .MuiLinearProgress-bar': {
                  background: dragonRage >= 100
                    ? 'linear-gradient(90deg, #f59e0b, #ef4444)'
                    : 'linear-gradient(90deg, #eab308, #f97316)',
                },
              }}
            />
          </Box>

          <Button
            variant="contained"
            disabled={inBattle}
            onClick={handleFight}
            startIcon={inBattle ? <CircularProgress size={16} color="inherit" /> : <BattleIcon />}
            sx={{
              px: 4,
              py: 1.2,
              borderRadius: 3,
              fontWeight: 900,
              textTransform: 'none',
              background: dragonRage >= 100
                ? 'linear-gradient(135deg, #f59e0b, #ef4444, #b91c1c)'
                : mode === 'pvp'
                ? 'linear-gradient(135deg, #3b82f6, #1d4ed8)'
                : 'linear-gradient(135deg, #ef4444, #b91c1c)',
              boxShadow: dragonRage >= 100
                ? '0 0 25px rgba(245, 158, 11, 0.8)'
                : mode === 'pvp'
                ? '0 8px 20px -5px rgba(59, 130, 246, 0.6)'
                : '0 8px 20px -5px rgba(239, 68, 68, 0.6)',
              '&:hover': {
                background: dragonRage >= 100
                  ? 'linear-gradient(135deg, #d97706, #dc2626)'
                  : mode === 'pvp'
                  ? 'linear-gradient(135deg, #2563eb, #1e40af)'
                  : 'linear-gradient(135deg, #dc2626, #991b1b)',
              },
            }}
          >
            {inBattle
              ? t('Đang giao chiến...', 'Battling...')
              : dragonRage >= 100
              ? t('💥 NỘ CHIÊU TỐI THƯỢNG (250% SÁT THƯƠNG)!', '💥 ULTIMATE BURST (250% DMG)!')
              : mode === 'pvp'
              ? t('Giao Đấu Huấn Luyện Viên!', 'Fight Tamer Duel!')
              : t('Giao Đấu Ngay!', 'Fight Now!')}
          </Button>
        </Box>

        {/* Opponent Side (Wild Beast OR Tamer Companion) */}
        <Box sx={{ textAlign: 'center', zIndex: 2, flex: 1, minWidth: { xs: '100%', md: 180 }, position: 'relative' }}>
          {floatingDamage && floatingDamage.target === 'opponent' && (
            <Box
              key={floatingDamage.id}
              sx={{
                position: 'absolute',
                top: 20,
                left: '50%',
                fontWeight: 900,
                fontSize: floatingDamage.isCrit ? '1.6rem' : '1.3rem',
                color: floatingDamage.isCrit ? '#facc15' : '#ef4444',
                textShadow: '0 0 10px rgba(0,0,0,0.9), 0 2px 4px rgba(0,0,0,0.6)',
                zIndex: 10,
                pointerEvents: 'none',
                whiteSpace: 'nowrap',
                animation: `${floatDamage} 1s ease-out forwards`,
              }}
            >
              {floatingDamage.text}
            </Box>
          )}

          <Chip
            label={
              mode === 'pvp' && currentTamer
                ? `${t('HLV ĐỐI THỦ:', 'OPPONENT:')} ${currentTamer.display_name}`
                : t('ĐỐI THỦ HOANG DÃ', 'WILD OPPONENT')
            }
            color={mode === 'pvp' ? 'secondary' : 'error'}
            size="small"
            sx={{ fontWeight: 800, mb: 0.5 }}
          />

          <Typography variant="h6" sx={{ fontWeight: 800 }}>
            {opponentDisplayName}
          </Typography>

          <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', mb: 1 }}>
            {mode === 'pvp' && currentTamer
              ? `${formatElement(opponentElement, lang)} • ${currentTamer.defense_power} Power • ${formatHabitat(currentTamer.habitat_theme, lang)}`
              : t('Tinh Anh Vực Thẳm • HẮC ÁM', 'Abyss Elite • DARK')}
          </Typography>

          <Box sx={{ width: { xs: 180, sm: 160 }, mx: 'auto', mb: 1.5 }}>
            <LinearProgress
              variant="determinate"
              value={Math.max(0, Math.min(100, (opponentCurrentHp / opponentMaxHp) * 100))}
              color="error"
              sx={{ height: 7, borderRadius: 4, transition: 'value 0.5s ease' }}
            />
            <Typography variant="caption" sx={{ fontSize: '0.72rem', fontWeight: 700 }}>
              HP: {opponentCurrentHp} / {opponentMaxHp}
            </Typography>
          </Box>

          <CreatureVisual
            speciesId={opponentSpeciesId}
            element={opponentElement}
            size={160}
            isAttacking={opponentAttacking}
            isHurt={opponentHurt}
            state={opponentCurrentHp <= 0 ? 'hurt' : opponentAttacking ? 'attacking' : 'idle'}
          />
        </Box>
      </Paper>

      {/* PvE Combat Result Card */}
      {mode === 'pve' && battleResult && (
        <Paper
          elevation={0}
          sx={{
            mt: 3,
            p: 3,
            borderRadius: 4,
            background: 'rgba(255, 255, 255, 0.03)',
            border: battleResult.is_victory ? '1px solid #22c55e' : '1px solid #ef4444',
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 2 }}>
            {battleResult.is_victory ? (
              <VictoryIcon sx={{ color: '#22c55e', fontSize: 36 }} />
            ) : (
              <DefeatIcon sx={{ color: '#ef4444', fontSize: 36 }} />
            )}
            <Box>
              <Typography variant="h6" sx={{ fontWeight: 800 }}>
                {battleResult.is_victory
                  ? t('CHIẾN THẮNG HUY HOÀNG! 🏆', 'GLORIOUS VICTORY! 🏆')
                  : t('THẤT BẠI TIẾC NUỐI! 💀', 'DEFEATED! 💀')}
              </Typography>
              <Typography variant="caption" sx={{ color: 'text.secondary', fontSize: '0.8rem' }}>
                {t('Phần thưởng:', 'Rewards:')} +{battleResult.coins_reward} {t('Xu', 'Coins')} • +{battleResult.xp_reward} XP
                {battleResult.level_up && ` • ${t('THĂNG CẤP LÊN LV.', 'LEVELED UP TO LV.')}${battleResult.new_level}! ⭐`}
              </Typography>
            </Box>
          </Box>

          <Divider sx={{ my: 1.5, opacity: 0.1 }} />

          <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1, color: '#f59e0b' }}>
            {t('📜 Nhật Ký Đòn Đánh Chi Tiết Từ Máy Chủ:', '📜 Server Combat Turn Log:')}
          </Typography>
          <Box sx={{ maxHeight: 160, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 0.6 }}>
            {battleResult.combat_log.map((log, idx) => (
              <Typography key={idx} variant="body2" sx={{ fontFamily: 'monospace', fontSize: '0.8rem', color: 'text.secondary' }}>
                {translateCombatLog(log, lang)}
              </Typography>
            ))}
          </Box>
        </Paper>
      )}

      {/* PvP Combat Result Card */}
      {mode === 'pvp' && pvpResult && (
        <Paper
          elevation={0}
          sx={{
            mt: 3,
            p: 3,
            borderRadius: 4,
            background: 'rgba(255, 255, 255, 0.03)',
            border: pvpResult.winner ? '1px solid #3b82f6' : '1px solid #ef4444',
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 2 }}>
            {pvpResult.winner ? (
              <TrophyIcon sx={{ color: '#3b82f6', fontSize: 36 }} />
            ) : (
              <DefeatIcon sx={{ color: '#ef4444', fontSize: 36 }} />
            )}
            <Box>
              <Typography variant="h6" sx={{ fontWeight: 800 }}>
                {pvpResult.winner
                  ? t(`ĐÁNH BẠI HUẤN LUYỆN VIÊN ${pvpResult.tamerName.toUpperCase()}! 🏆`, `TRIUMPH OVER TAMER ${pvpResult.tamerName.toUpperCase()}! 🏆`)
                  : t(`PHÒNG THỦ CỦA ${pvpResult.tamerName.toUpperCase()} QUÁ KIÊN CỐ! 💀`, `DEFENSE OF ${pvpResult.tamerName.toUpperCase()} HELD STRONG! 💀`)}
              </Typography>
              <Typography variant="caption" sx={{ color: 'text.secondary', fontSize: '0.8rem' }}>
                {t('Phần thưởng giao đấu:', 'Duel Spoils:')} +{pvpResult.coinsDelta} {t('Xu', 'Coins')} •{' '}
                {pvpResult.eloDelta > 0 ? `+${pvpResult.eloDelta}` : pvpResult.eloDelta} {t('Điểm Elo Đấu Trường 🎖️', 'Arena Elo 🎖️')}
              </Typography>
            </Box>
          </Box>

          <Divider sx={{ my: 1.5, opacity: 0.1 }} />

          <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1, color: '#3b82f6' }}>
            {t('📜 Diễn Biến Trận Đấu Huấn Luyện Viên Đối Kháng:', '📜 Tamer Duel Combat Log:')}
          </Typography>
          <Box sx={{ maxHeight: 160, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 0.6 }}>
            {pvpResult.log.map((log, idx) => (
              <Typography key={idx} variant="body2" sx={{ fontFamily: 'monospace', fontSize: '0.8rem', color: 'text.secondary' }}>
                {log}
              </Typography>
            ))}
          </Box>
        </Paper>
      )}
    </Box>
  );
}
