import React, { useState, useEffect, useCallback } from 'react';
import {
  Box,
  Container,
  Typography,
  Paper,
  Button,
  Grid,
  LinearProgress,
  Chip,
  CircularProgress,
  Snackbar,
  Tabs,
  Tab,
} from '@mui/material';
import {
  Whatshot as BattleIcon,
  SportsEsports as ArenaIcon,
  Public as SocialIcon,
  FitnessCenter as TrainIcon,
  AutoAwesome as EvolveIcon,
  MonetizationOn as CoinIcon,
  Favorite as BondIcon,
  Shield as ShieldIcon,
  FlashOn as AtkIcon,
  Speed as SpdIcon,
  FavoriteBorder as HpIcon,
  MenuBook as CodexIcon,
  Games as MiniGameIcon,
} from '@mui/icons-material';
import { InstantStarterSelection } from './components/InstantStarterSelection';
import { BattleArenaStage } from './components/BattleArenaStage';
import { SocialTamerHub } from './components/SocialTamerHub';
import { InteractivePlaygroundStage } from './components/InteractivePlaygroundStage';
import { SpeciesRosterGrid } from './components/SpeciesRosterGrid';
import { MiniGameHub } from './components/MiniGameHub';
import { TrainingDojoModal } from './components/TrainingDojoModal';
import { LevelUpCeremonyModal } from './components/LevelUpCeremonyModal';
import { getOrCreateGuestId } from './utils/guestIdentity';
import {
  BattleSpecies,
  PlayerCreature,
  SocialTamer,
  fetchStarterCreatures,
  fetchFullCatalog,
  fetchMyCreatures,
  adoptStarterCreature,
  trainCreature,
  evolveCreature,
  fetchOtherTamers,
} from '@/services/battlePetsApi';
import { useLanguage } from '@/lib/language-context';
import {
  formatElement,
  formatRole,
  formatTier,
  translateSkillName,
  translateSkillDesc,
  translateSocialMessage,
} from './utils/petI18n';

const COINS_STORAGE_KEY = 'devnexus_pet_coins';

export function VirtualPetDashboard() {
  const { t, lang } = useLanguage();
  const guestId = getOrCreateGuestId();

  const [starters, setStarters] = useState<BattleSpecies[]>([]);
  const [catalog, setCatalog] = useState<BattleSpecies[]>([]);
  const [creatures, setCreatures] = useState<PlayerCreature[]>([]);
  const [activeCreatureId, setActiveCreatureId] = useState<string | null>(null);
  const [tamers, setTamers] = useState<SocialTamer[]>([]);

  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [currentTab, setCurrentTab] = useState(0);

  // Interactive Dojo & Celebration Modals
  const [trainingDojoOpen, setTrainingDojoOpen] = useState(false);
  const [celebrationModalOpen, setCelebrationModalOpen] = useState(false);
  const [celebrationOldCreature, setCelebrationOldCreature] = useState<PlayerCreature | null>(null);
  const [celebrationNewCreature, setCelebrationNewCreature] = useState<PlayerCreature | null>(null);
  const [isEvolutionCelebration, setIsEvolutionCelebration] = useState(false);

  // PvP Arena Duel State
  const [duelTargetTamerId, setDuelTargetTamerId] = useState<string | null>(null);
  const [battleArenaMode, setBattleArenaMode] = useState<'pve' | 'pvp'>('pve');

  // Persistent coins state
  const [coins, setCoins] = useState<number>(() => {
    const saved = localStorage.getItem(COINS_STORAGE_KEY);
    return saved ? parseInt(saved, 10) || 250 : 250;
  });

  const saveCoins = (newCoins: number) => {
    setCoins(newCoins);
    localStorage.setItem(COINS_STORAGE_KEY, String(newCoins));
  };

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [starterList, fullCatalog, myCreatures, otherTamers] = await Promise.all([
        fetchStarterCreatures().catch(() => []),
        fetchFullCatalog().catch(() => []),
        fetchMyCreatures(guestId).catch(() => []),
        fetchOtherTamers(guestId).catch(() => []),
      ]);
      setStarters(starterList);
      setCatalog(fullCatalog.length > 0 ? fullCatalog : starterList);
      setCreatures(myCreatures);
      setTamers(otherTamers);

      if (myCreatures.length > 0 && !activeCreatureId) {
        setActiveCreatureId(myCreatures[0].id);
      }
    } finally {
      setLoading(false);
    }
  }, [guestId, activeCreatureId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Active Creature selection
  const activeCreature = creatures.find((c) => c.id === activeCreatureId) || creatures[0] || null;

  // Handle instant adoption from starter screen
  const handleSelectStarter = async (speciesId: string, nickname: string) => {
    setActionLoading(true);
    try {
      const newCreature = await adoptStarterCreature(speciesId, nickname, guestId);
      setCreatures([newCreature]);
      setActiveCreatureId(newCreature.id);
      setToastMessage(t(`Chào mừng ${newCreature.nickname}! Hành trình huyền thoại bắt đầu! ⚔️🔥`, `Welcome ${newCreature.nickname}! Your battle journey begins! ⚔️🔥`));
    } finally {
      setActionLoading(false);
    }
  };

  // Adopt new creature from Codex
  const handleAdoptNewFromCodex = async (speciesId: string, nickname: string) => {
    setActionLoading(true);
    try {
      const newCreature = await adoptStarterCreature(speciesId, nickname, guestId);
      setCreatures((prev) => [...prev, newCreature]);
      setActiveCreatureId(newCreature.id);
      setToastMessage(t(`✨ Thu nhận thành công ${newCreature.nickname}!`, `✨ Successfully adopted ${newCreature.nickname}!`));
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { detail?: string } } };
      setToastMessage(axiosErr.response?.data?.detail || t('Không thể thu nhận linh thú này.', 'Failed to adopt creature.'));
    } finally {
      setActionLoading(false);
    }
  };

  // Switch active creature
  const handleSelectActiveCreature = (creatureId: string) => {
    setActiveCreatureId(creatureId);
    const chosen = creatures.find((c) => c.id === creatureId);
    if (chosen) {
      setToastMessage(t(`⚔️ ${chosen.nickname} đã xuất trận đồng hành!`, `⚔️ ${chosen.nickname} is now your active battle partner!`));
    }
  };

  // Open Interactive Training Dojo
  const handleOpenTrainingDojo = () => {
    setTrainingDojoOpen(true);
  };

  // Execution of Training when orbs are tapped or fast-forwarded
  const handleExecuteTrainingSession = async () => {
    if (!activeCreature) return;
    setActionLoading(true);
    const oldSnapshot = { ...activeCreature };
    try {
      const updated = await trainCreature(activeCreature.id, guestId);
      setCreatures((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
      setTrainingDojoOpen(false);

      // Check if leveled up!
      if (updated.level > oldSnapshot.level) {
        setCelebrationOldCreature(oldSnapshot);
        setCelebrationNewCreature(updated);
        setIsEvolutionCelebration(false);
        setCelebrationModalOpen(true);
      } else {
        setToastMessage(t(`⚡ ${updated.nickname} hoàn thành khóa rèn luyện! (+35 XP, +Chỉ số)`, `⚡ ${updated.nickname} finished training session! (+35 XP, +Stats)`));
      }
    } finally {
      setActionLoading(false);
    }
  };

  const handleEvolve = async () => {
    if (!activeCreature) return;
    setActionLoading(true);
    const oldSnapshot = { ...activeCreature };
    try {
      const evolved = await evolveCreature(activeCreature.id, guestId);
      setCreatures((prev) => prev.map((c) => (c.id === evolved.id ? evolved : c)));
      // Open grand evolution ceremony modal!
      setCelebrationOldCreature(oldSnapshot);
      setCelebrationNewCreature(evolved);
      setIsEvolutionCelebration(true);
      setCelebrationModalOpen(true);
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { detail?: string } } };
      setToastMessage(axiosErr.response?.data?.detail || t('Chưa đủ điều kiện tiến hóa (Y/c Lv.5).', 'Evolution requirements not met yet (Req Lv.5).'));
    } finally {
      setActionLoading(false);
    }
  };

  const handleBondGain = (amt: number) => {
    if (!activeCreature) return;
    setCreatures((prev) =>
      prev.map((c) => (c.id === activeCreature.id ? { ...c, bond: c.bond + amt } : c))
    );
    setToastMessage(t(`✨ Tình cảm với ${activeCreature.nickname} tăng +${amt}!`, `✨ Bond with ${activeCreature.nickname} +${amt}!`));
  };

  // Instant switch to PvP Duel from Tamer Hub
  const handleChallengeTamer = (tamer: SocialTamer) => {
    setDuelTargetTamerId(tamer.guest_id);
    setBattleArenaMode('pvp');
    setCurrentTab(1);
    setToastMessage(t(`⚔️ Bước vào Đấu Trường thách đấu Huấn Luyện Viên ${tamer.display_name}!`, `⚔️ Entering Arena to duel Tamer ${tamer.display_name}!`));
  };

  const handleMiniGameComplete = (coinsEarned: number, xpEarned: number) => {
    saveCoins(coins + coinsEarned);
    if (activeCreature) {
      setCreatures((prev) =>
        prev.map((c) => (c.id === activeCreature.id ? { ...c, xp: c.xp + xpEarned } : c))
      );
    }
    setToastMessage(t(`🎉 Thử thách hoàn tất: +${coinsEarned} Xu • +${xpEarned} XP!`, `🎉 Trial completed: +${coinsEarned} Coins • +${xpEarned} XP!`));
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '65vh' }}>
        <CircularProgress sx={{ color: '#f97316' }} />
      </Box>
    );
  }

  // If user has NO creature yet: Instant Play Screen
  if (!activeCreature) {
    return (
      <Container maxWidth="lg" sx={{ py: 4 }}>
        <InstantStarterSelection
          starters={starters}
          onSelectStarter={handleSelectStarter}
          loading={actionLoading}
        />
        <Snackbar
          open={Boolean(toastMessage)}
          autoHideDuration={3500}
          onClose={() => setToastMessage(null)}
          message={toastMessage}
        />
      </Container>
    );
  }

  return (
    <Container maxWidth="lg" sx={{ py: { xs: 2, sm: 3.5 } }}>
      {/* Top Banner Status Bar */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3, flexWrap: 'wrap', gap: 2 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
          <Box
            sx={{
              p: 1.2,
              borderRadius: 3,
              background: 'linear-gradient(135deg, rgba(249, 115, 22, 0.25), rgba(239, 68, 68, 0.3))',
              color: '#f97316',
            }}
          >
            <BattleIcon sx={{ fontSize: 28 }} />
          </Box>
          <Box>
            <Typography variant="h5" sx={{ fontWeight: 900 }}>
              {activeCreature.nickname}
            </Typography>
            <Box sx={{ display: 'flex', gap: 0.8, alignItems: 'center', mt: 0.5, flexWrap: 'wrap' }}>
              <Chip size="small" label={`Lv.${activeCreature.level}`} color="warning" sx={{ fontWeight: 800 }} />
              <Chip size="small" label={formatElement(activeCreature.element, lang)} color="error" sx={{ fontWeight: 700 }} />
              <Chip size="small" label={formatRole(activeCreature.role, lang)} variant="outlined" sx={{ fontWeight: 700 }} />
              <Chip size="small" label={formatTier(activeCreature.evolution_tier, lang)} sx={{ fontWeight: 700 }} />
              {creatures.length > 1 && (
                <Chip
                  size="small"
                  label={`${creatures.length} ${t('Linh Thú', 'Pets')}`}
                  color="info"
                  variant="outlined"
                  onClick={() => setCurrentTab(2)}
                  sx={{ fontWeight: 700, cursor: 'pointer' }}
                />
              )}
            </Box>
          </Box>
        </Box>

        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.8, bgcolor: 'rgba(245, 158, 11, 0.15)', px: 1.5, py: 0.8, borderRadius: 3 }}>
            <CoinIcon sx={{ color: '#f59e0b', fontSize: 20 }} />
            <Typography variant="subtitle2" sx={{ fontWeight: 800, color: '#f59e0b' }}>
              {coins} {t('Xu', 'Coins')}
            </Typography>
          </Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.8, bgcolor: 'rgba(236, 72, 153, 0.15)', px: 1.5, py: 0.8, borderRadius: 3 }}>
            <BondIcon sx={{ color: '#ec4899', fontSize: 18 }} />
            <Typography variant="subtitle2" sx={{ fontWeight: 800, color: '#ec4899' }}>
              {activeCreature.bond} {t('Thân thiết', 'Bond')}
            </Typography>
          </Box>
        </Box>
      </Box>

      {/* Tabs Navigation (5 Rich Views) */}
      <Tabs
        value={currentTab}
        onChange={(_, val) => setCurrentTab(val)}
        variant="scrollable"
        scrollButtons="auto"
        sx={{
          mb: 3,
          '& .MuiTab-root': {
            textTransform: 'none',
            fontWeight: 700,
            fontSize: '0.92rem',
            color: 'text.secondary',
            '&.Mui-selected': { color: '#f97316' },
          },
          '& .MuiTabs-indicator': { backgroundColor: '#f97316', height: 3, borderRadius: 2 },
        }}
      >
        <Tab icon={<BattleIcon sx={{ fontSize: 18 }} />} iconPosition="start" label={t('Sân Chơi Tương Tác', 'Living Sanctuary')} />
        <Tab icon={<ArenaIcon sx={{ fontSize: 18 }} />} iconPosition="start" label={t('Đấu Trường PvE', 'Turn-Based Arena')} />
        <Tab icon={<CodexIcon sx={{ fontSize: 18 }} />} iconPosition="start" label={`${t('Bách Khoa & Đội Hình', 'Codex & Team')} (${catalog.length})`} />
        <Tab icon={<MiniGameIcon sx={{ fontSize: 18 }} />} iconPosition="start" label={t('Thử Thách Luyện Tập', 'Training Trials')} />
        <Tab icon={<SocialIcon sx={{ fontSize: 18 }} />} iconPosition="start" label={`${t('Huấn Luyện Viên', 'Tamers')} (${tamers.length})`} />
      </Tabs>

      {/* Tab 0: Living Playground & Creature Training */}
      {currentTab === 0 && (
        <Grid container spacing={3}>
          <Grid item xs={12} md={7}>
            <InteractivePlaygroundStage
              creature={activeCreature}
              onBondGain={handleBondGain}
              onOpenDojo={handleOpenTrainingDojo}
            />

            {/* Action Bar */}
            <Paper
              elevation={0}
              sx={{
                mt: 2.5,
                p: 2,
                borderRadius: 4,
                background: 'rgba(255, 255, 255, 0.03)',
                border: '1px solid rgba(255, 255, 255, 0.08)',
                display: 'flex',
                gap: 2,
                justifyContent: 'center',
                flexWrap: 'wrap',
              }}
            >
              <Button
                variant="contained"
                disabled={actionLoading}
                startIcon={<TrainIcon />}
                onClick={handleOpenTrainingDojo}
                sx={{
                  py: 1.2,
                  px: 3,
                  borderRadius: 3,
                  textTransform: 'none',
                  fontWeight: 800,
                  bgcolor: '#f97316',
                  boxShadow: '0 8px 20px -5px rgba(249, 115, 22, 0.5)',
                  '&:hover': { bgcolor: '#ea580c' },
                }}
              >
                {t('⚡ Võ Đường Rèn Luyện & Truyền Khí', '⚡ Interactive Training Dojo')}
              </Button>
              <Button
                variant="contained"
                disabled={actionLoading}
                startIcon={<EvolveIcon />}
                onClick={handleEvolve}
                sx={{
                  py: 1.2,
                  px: 3,
                  borderRadius: 3,
                  textTransform: 'none',
                  fontWeight: 800,
                  bgcolor: '#a855f7',
                  '&:hover': { bgcolor: '#9333ea' },
                }}
              >
                {t('Đột Phá Tiến Hóa (Y/c Lv.5)', 'Ascend & Evolve (Req Lv.5)')}
              </Button>
            </Paper>
          </Grid>

          {/* Combat Stats Column */}
          <Grid item xs={12} md={5}>
            <Paper
              elevation={0}
              sx={{
                p: 3.5,
                borderRadius: 5,
                background: 'rgba(255, 255, 255, 0.03)',
                border: '1px solid rgba(255, 255, 255, 0.08)',
                display: 'flex',
                flexDirection: 'column',
                gap: 2.5,
              }}
            >
              <Typography variant="h6" sx={{ fontWeight: 800 }}>
                {t('Chỉ Số Chiến Đấu', 'Combat Attributes')}
              </Typography>

              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <HpIcon sx={{ color: '#22c55e', fontSize: 20 }} />
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>{t('Sinh Lực (HP)', 'Health Points (HP)')}</Typography>
                </Box>
                <Typography variant="body2" sx={{ fontWeight: 800 }}>{activeCreature.max_hp}</Typography>
              </Box>

              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <AtkIcon sx={{ color: '#ef4444', fontSize: 20 }} />
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>{t('Sức Công (ATK)', 'Attack Power (ATK)')}</Typography>
                </Box>
                <Typography variant="body2" sx={{ fontWeight: 800 }}>{activeCreature.attack}</Typography>
              </Box>

              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <ShieldIcon sx={{ color: '#3b82f6', fontSize: 20 }} />
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>{t('Phòng Ngự (DEF)', 'Defense (DEF)')}</Typography>
                </Box>
                <Typography variant="body2" sx={{ fontWeight: 800 }}>{activeCreature.defense}</Typography>
              </Box>

              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <SpdIcon sx={{ color: '#eab308', fontSize: 20 }} />
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>{t('Thân Pháp (SPD)', 'Speed (SPD)')}</Typography>
                </Box>
                <Typography variant="body2" sx={{ fontWeight: 800 }}>{activeCreature.speed}</Typography>
              </Box>

              <Box sx={{ pt: 1, borderTop: '1px solid rgba(255, 255, 255, 0.08)' }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.8 }}>
                  <Typography variant="caption" sx={{ color: 'text.secondary' }}>{t('Tiến Độ Cấp Độ', 'Level Progress')}</Typography>
                  <Typography variant="caption" sx={{ fontWeight: 800 }}>{activeCreature.xp} / {activeCreature.level * 60}</Typography>
                </Box>
                <LinearProgress variant="determinate" value={Math.min(100, (activeCreature.xp / (activeCreature.level * 60)) * 100)} sx={{ height: 6, borderRadius: 3 }} />
              </Box>

              {/* Skills List */}
              <Box sx={{ pt: 1 }}>
                <Typography variant="subtitle2" sx={{ fontWeight: 800, mb: 1, color: '#f97316' }}>
                  {t('Tuyệt Kỹ Thức Tỉnh:', 'Awakened Skills:')}
                </Typography>
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                  {activeCreature.skills.map((sk) => (
                    <Box key={sk.id} sx={{ p: 1.2, borderRadius: 2, bgcolor: 'rgba(255, 255, 255, 0.04)' }}>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                        <Typography variant="caption" sx={{ fontWeight: 800 }}>{translateSkillName(sk.name, lang)}</Typography>
                        <Typography variant="caption" sx={{ color: 'warning.main' }}>{t('Uy lực', 'Power')}: {sk.power || 40}</Typography>
                      </Box>
                      {(sk.desc || translateSkillDesc(sk.name, '', lang)) && (
                        <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', fontSize: '0.72rem', mt: 0.3 }}>
                          {translateSkillDesc(sk.name, sk.desc || '', lang)}
                        </Typography>
                      )}
                    </Box>
                  ))}
                </Box>
              </Box>
            </Paper>
          </Grid>
        </Grid>
      )}

      {/* Tab 1: Battle Arena Stage */}
      {currentTab === 1 && (
        <BattleArenaStage
          creature={activeCreature}
          guestId={guestId}
          tamers={tamers}
          initialMode={battleArenaMode}
          initialTamerId={duelTargetTamerId}
          onBattleFinished={(res) => {
            saveCoins(coins + res.coins_reward);
            loadData();
          }}
          onPvPFinished={(coinsDelta, eloDelta, winner) => {
            saveCoins(coins + coinsDelta);
            loadData();
            if (winner) {
              setToastMessage(t(`🏆 Chiến thắng Huấn luyện viên! Nhận +${coinsDelta} Xu & +${eloDelta} Điểm Elo!`, `🏆 Tamer Victory! Earned +${coinsDelta} Coins & +${eloDelta} Elo!`));
            } else {
              setToastMessage(t(`💀 Phòng thủ đối phương quá kiên cố! Nhận +${coinsDelta} Xu.`, `💀 Enemy defense held strong! Received +${coinsDelta} Coins.`));
            }
          }}
        />
      )}

      {/* Tab 2: Creature Codex & Team Management */}
      {currentTab === 2 && (
        <SpeciesRosterGrid
          speciesList={catalog}
          myCreatures={creatures}
          activeCreatureId={activeCreature.id}
          onSelectActive={handleSelectActiveCreature}
          onAdoptNew={handleAdoptNewFromCodex}
        />
      )}

      {/* Tab 3: Mini-Game Hub */}
      {currentTab === 3 && (
        <MiniGameHub
          onGameComplete={handleMiniGameComplete}
        />
      )}

      {/* Tab 4: Social Tamers & Raids */}
      {currentTab === 4 && (
        <SocialTamerHub
          tamers={tamers}
          guestId={guestId}
          onChallengeDuel={handleChallengeTamer}
          onInteractionFinished={(msg, coinsDelta) => {
            saveCoins(coins + coinsDelta);
            setToastMessage(translateSocialMessage(msg, lang));
          }}
        />
      )}

      {/* Interactive Training Dojo Modal */}
      {activeCreature && (
        <TrainingDojoModal
          open={trainingDojoOpen}
          onClose={() => setTrainingDojoOpen(false)}
          creature={activeCreature}
          loading={actionLoading}
          onConfirmTraining={handleExecuteTrainingSession}
        />
      )}

      {/* Level-Up & Evolution Celebration Ceremony Modal */}
      <LevelUpCeremonyModal
        open={celebrationModalOpen}
        onClose={() => setCelebrationModalOpen(false)}
        oldCreature={celebrationOldCreature}
        newCreature={celebrationNewCreature}
        isEvolution={isEvolutionCelebration}
      />

      <Snackbar
        open={Boolean(toastMessage)}
        autoHideDuration={3500}
        onClose={() => setToastMessage(null)}
        message={toastMessage}
      />
    </Container>
  );
}
