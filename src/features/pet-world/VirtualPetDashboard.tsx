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
} from '@mui/icons-material';
import { InstantStarterSelection } from './components/InstantStarterSelection';
import { BattleArenaStage } from './components/BattleArenaStage';
import { SocialTamerHub } from './components/SocialTamerHub';
import { InteractivePlaygroundStage } from './components/InteractivePlaygroundStage';
import { getOrCreateGuestId } from './utils/guestIdentity';
import {
  BattleSpecies,
  PlayerCreature,
  SocialTamer,
  fetchStarterCreatures,
  fetchMyCreatures,
  adoptStarterCreature,
  trainCreature,
  evolveCreature,
  fetchOtherTamers,
} from '@/services/battlePetsApi';

export function VirtualPetDashboard() {
  const [starters, setStarters] = useState<BattleSpecies[]>([]);
  const [creatures, setCreatures] = useState<PlayerCreature[]>([]);
  const [tamers, setTamers] = useState<SocialTamer[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [currentTab, setCurrentTab] = useState(0);
  const [coins, setCoins] = useState(250);

  const guestId = getOrCreateGuestId();

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [starterList, myCreatures, otherTamers] = await Promise.all([
        fetchStarterCreatures(),
        fetchMyCreatures(guestId),
        fetchOtherTamers(guestId),
      ]);
      setStarters(starterList);
      setCreatures(myCreatures);
      setTamers(otherTamers);
    } finally {
      setLoading(false);
    }
  }, [guestId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const activeCreature = creatures[0] || null;

  // Handle instant adoption
  const handleSelectStarter = async (speciesId: string, nickname: string) => {
    setActionLoading(true);
    try {
      const newCreature = await adoptStarterCreature(speciesId, nickname, guestId);
      setCreatures([newCreature]);
      setToastMessage(`Welcome ${newCreature.nickname}! Your battle journey begins! ⚔️🔥`);
    } finally {
      setActionLoading(false);
    }
  };

  const handleTrain = async () => {
    if (!activeCreature) return;
    setActionLoading(true);
    try {
      const updated = await trainCreature(activeCreature.id, guestId);
      setCreatures([updated]);
      setToastMessage(`${updated.nickname} finished intense training! (+35 XP, +Stats)`);
    } finally {
      setActionLoading(false);
    }
  };

  const handleEvolve = async () => {
    if (!activeCreature) return;
    setActionLoading(true);
    try {
      const evolved = await evolveCreature(activeCreature.id, guestId);
      setCreatures([evolved]);
      setToastMessage(`✨ INCREDIBLE! ${evolved.nickname} EVOLVED to Tier ${evolved.evolution_tier}! ✨`);
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { detail?: string } } };
      setToastMessage(axiosErr.response?.data?.detail || 'Evolution requirements not met yet.');
    } finally {
      setActionLoading(false);
    }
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
    <Container maxWidth="lg" sx={{ py: 3.5 }}>
      {/* Top Banner Status */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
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
            <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', mt: 0.5 }}>
              <Chip size="small" label={`Lv.${activeCreature.level}`} color="warning" sx={{ fontWeight: 800 }} />
              <Chip size="small" label={activeCreature.element.toUpperCase()} color="error" sx={{ fontWeight: 700 }} />
              <Chip size="small" label={activeCreature.role.toUpperCase()} variant="outlined" sx={{ fontWeight: 700 }} />
              <Chip size="small" label={`Tier ${activeCreature.evolution_tier}`} sx={{ fontWeight: 700 }} />
            </Box>
          </Box>
        </Box>

        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2.5 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.8, bgcolor: 'rgba(245, 158, 11, 0.15)', px: 1.5, py: 0.8, borderRadius: 3 }}>
            <CoinIcon sx={{ color: '#f59e0b', fontSize: 20 }} />
            <Typography variant="subtitle2" sx={{ fontWeight: 800, color: '#f59e0b' }}>
              {coins} Xu
            </Typography>
          </Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.8, bgcolor: 'rgba(236, 72, 153, 0.15)', px: 1.5, py: 0.8, borderRadius: 3 }}>
            <BondIcon sx={{ color: '#ec4899', fontSize: 18 }} />
            <Typography variant="subtitle2" sx={{ fontWeight: 800, color: '#ec4899' }}>
              {activeCreature.bond} Thân thiết
            </Typography>
          </Box>
        </Box>
      </Box>

      {/* Tabs */}
      <Tabs
        value={currentTab}
        onChange={(_, val) => setCurrentTab(val)}
        sx={{
          mb: 3,
          '& .MuiTab-root': {
            textTransform: 'none',
            fontWeight: 700,
            fontSize: '0.95rem',
            color: 'text.secondary',
            '&.Mui-selected': { color: '#f97316' },
          },
          '& .MuiTabs-indicator': { backgroundColor: '#f97316', height: 3, borderRadius: 2 },
        }}
      >
        <Tab icon={<BattleIcon sx={{ fontSize: 18 }} />} iconPosition="start" label="Sân Chơi Tương Tác" />
        <Tab icon={<ArenaIcon sx={{ fontSize: 18 }} />} iconPosition="start" label="Đấu Trường PvE" />
        <Tab icon={<SocialIcon sx={{ fontSize: 18 }} />} iconPosition="start" label={`Huấn Luyện Viên Khác (${tamers.length})`} />
      </Tabs>

      {/* Tab 0: My Creature Playground & Training */}
      {currentTab === 0 && (
        <Grid container spacing={3}>
          <Grid item xs={12} md={7}>
            <InteractivePlaygroundStage
              creature={activeCreature}
              onBondGain={(amt) => {
                setToastMessage(`✨ Tình cảm với ${activeCreature.nickname} tăng +${amt}!`);
              }}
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
              }}
            >
              <Button
                variant="contained"
                disabled={actionLoading}
                startIcon={<TrainIcon />}
                onClick={handleTrain}
                sx={{
                  py: 1.2,
                  px: 3,
                  borderRadius: 3,
                  textTransform: 'none',
                  fontWeight: 800,
                  bgcolor: '#f97316',
                  '&:hover': { bgcolor: '#ea580c' },
                }}
              >
                Rèn luyện Chiến đấu (+35 XP)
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
                Đột phá Tiến hóa (Y/c Lv.5)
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
                Chỉ số Chiến đấu
              </Typography>

              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <HpIcon sx={{ color: '#22c55e', fontSize: 20 }} />
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>Sinh lực (HP)</Typography>
                </Box>
                <Typography variant="body2" sx={{ fontWeight: 800 }}>{activeCreature.max_hp}</Typography>
              </Box>

              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <AtkIcon sx={{ color: '#ef4444', fontSize: 20 }} />
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>Sức công (ATK)</Typography>
                </Box>
                <Typography variant="body2" sx={{ fontWeight: 800 }}>{activeCreature.attack}</Typography>
              </Box>

              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <ShieldIcon sx={{ color: '#3b82f6', fontSize: 20 }} />
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>Phòng ngự (DEF)</Typography>
                </Box>
                <Typography variant="body2" sx={{ fontWeight: 800 }}>{activeCreature.defense}</Typography>
              </Box>

              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <SpdIcon sx={{ color: '#eab308', fontSize: 20 }} />
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>Thân pháp (SPD)</Typography>
                </Box>
                <Typography variant="body2" sx={{ fontWeight: 800 }}>{activeCreature.speed}</Typography>
              </Box>

              <Box sx={{ pt: 1, borderTop: '1px solid rgba(255, 255, 255, 0.08)' }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.8 }}>
                  <Typography variant="caption" sx={{ color: 'text.secondary' }}>Tiến độ Cấp độ</Typography>
                  <Typography variant="caption" sx={{ fontWeight: 800 }}>{activeCreature.xp} / {activeCreature.level * 60}</Typography>
                </Box>
                <LinearProgress variant="determinate" value={Math.min(100, (activeCreature.xp / (activeCreature.level * 60)) * 100)} sx={{ height: 6, borderRadius: 3 }} />
              </Box>

              {/* Skills List */}
              <Box sx={{ pt: 1 }}>
                <Typography variant="subtitle2" sx={{ fontWeight: 800, mb: 1, color: '#f97316' }}>
                  Tuyệt kỹ Thức tỉnh:
                </Typography>
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                  {activeCreature.skills.map((sk) => (
                    <Box key={sk.id} sx={{ p: 1.2, borderRadius: 2, bgcolor: 'rgba(255, 255, 255, 0.04)' }}>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                        <Typography variant="caption" sx={{ fontWeight: 800 }}>{sk.name}</Typography>
                        <Typography variant="caption" sx={{ color: 'warning.main' }}>Uy lực: {sk.power || 40}</Typography>
                      </Box>
                      {sk.desc && (
                        <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', fontSize: '0.7rem' }}>
                          {sk.desc}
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
          onBattleFinished={(res) => {
            setCoins((prev) => prev + res.coins_reward);
            loadData();
          }}
        />
      )}

      {/* Tab 2: Social Tamers & Raids */}
      {currentTab === 2 && (
        <SocialTamerHub
          tamers={tamers}
          guestId={guestId}
          onInteractionFinished={(msg, coinsDelta) => {
            setCoins((prev) => prev + coinsDelta);
            setToastMessage(msg);
          }}
        />
      )}

      <Snackbar
        open={Boolean(toastMessage)}
        autoHideDuration={3500}
        onClose={() => setToastMessage(null)}
        message={toastMessage}
      />
    </Container>
  );
}
