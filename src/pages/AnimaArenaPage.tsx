import { lazy, Suspense, useEffect, useState } from 'react';
import {
  Box,
  Typography,
  Tabs,
  Tab,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
} from '@mui/material';
import {
  SportsEsports as GameIcon,
  AutoAwesome as SparkleIcon,
  Shield as SanctuaryIcon,
  Diamond as DiamondIcon,
  Paid as GoldIcon,
  Pets as BeastsIcon,
  Map as MapIcon,
  Home as HomeIcon,
  Bolt as BoltIcon,
} from '@mui/icons-material';
import { Link as RouterLink, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { SlitherArena } from '@/features/anima-arena/components/SlitherArena';
import { CAMPAIGN_STAGES } from '@/features/anima-arena/data/campaignStages';
import CampaignIslandMap from '@/features/anima-arena/components/CampaignIslandMap';
import { beastInventoryService, type LevelSquishResult } from '@/features/anima-arena/services/beastInventoryService';
import type { PlayerBeast } from '@/features/anima-arena/types/beast.types';
import { GROUND_DIFF_URL } from '@/features/anima-arena/services/groundAssets';

const BeastArenaGame = lazy(() => import('@/features/anima-arena/components/BeastArenaGame').then((module) => ({ default: module.BeastArenaGame })));
const BeastSanctuary = lazy(() => import('@/features/anima-arena/components/BeastSanctuary').then((module) => ({ default: module.BeastSanctuary })));
const BeastGachaModal = lazy(() => import('@/features/anima-arena/components/BeastGachaModal').then((module) => ({ default: module.BeastGachaModal })));
const RealtimePvpPanel = lazy(() => import('@/features/anima-arena/components/RealtimePvpPanel').then((module) => ({ default: module.RealtimePvpPanel })));

function GameSectionLoading() {
  return (
    <Box role="status" aria-live="polite" sx={{ flex: 1, minHeight: 240, height: '100%', display: 'grid', placeItems: 'center', color: '#b7c6a6' }}>
      <Typography variant="body2">Đang tải…</Typography>
    </Box>
  );
}

export function AnimaArenaPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  // Top-level Arena Game Selector: 'slither' vs 'beast'
  const [selectedGame, setSelectedGame] = useState<'slither' | 'beast'>('beast');

  // Keep campaign, combat, and sanctuary as addressable game destinations.
  const beastSubTab = location.pathname.endsWith('/beasts')
    ? 'beasts'
    : location.pathname.endsWith('/pvp')
      ? 'pvp'
    : location.pathname.endsWith('/sanctuary')
      ? 'sanctuary'
      : location.pathname.endsWith('/combat') || location.pathname === '/arena'
        ? 'combat'
        : 'campaign';
  const unlockedStageIdx = beastInventoryService.getUnlockedStageIdx();
  const stageParam = searchParams.get('stage');
  const requestedStageIdx = stageParam === null ? Number.NaN : Number(stageParam);
  const initialStageIdx = Number.isInteger(requestedStageIdx) && requestedStageIdx >= 0 && requestedStageIdx <= unlockedStageIdx
    ? Math.min(requestedStageIdx, CAMPAIGN_STAGES.length - 1)
    : unlockedStageIdx;
  const [selectedCampaignStageIdx, setSelectedCampaignStageIdx] = useState(initialStageIdx);
  const [unlockedThroughIdx, setUnlockedThroughIdx] = useState(unlockedStageIdx);

  useEffect(() => {
    const unlocked = beastInventoryService.getUnlockedStageIdx();
    setUnlockedThroughIdx(unlocked);
    const routeStageParam = new URLSearchParams(location.search).get('stage');
    const routeStage = routeStageParam === null ? Number.NaN : Number(routeStageParam);
    if (Number.isInteger(routeStage) && routeStage >= 0 && routeStage <= unlocked) {
      setSelectedCampaignStageIdx(Math.min(routeStage, CAMPAIGN_STAGES.length - 1));
    } else {
      setSelectedCampaignStageIdx((current) => Math.min(current, unlocked));
    }
  }, [location.pathname, location.search]);

  const openCombat = (stageIdx: number, mode: 'pve' | 'ai' = 'pve') => {
    const unlocked = beastInventoryService.getUnlockedStageIdx();
    setUnlockedThroughIdx(unlocked);
    const safeStageIdx = Math.max(0, Math.min(stageIdx, unlocked, CAMPAIGN_STAGES.length - 1));
    setSelectedCampaignStageIdx(safeStageIdx);
    navigate(`/anima-arena/combat?stage=${safeStageIdx}${mode === 'ai' ? '&mode=ai' : ''}`);
  };

  const goToGameSection = (section: 'campaign' | 'combat' | 'sanctuary' | 'beasts' | 'pvp') => {
    if (section === 'campaign') navigate('/anima-arena');
    if (section === 'combat') openCombat(selectedCampaignStageIdx);
    if (section === 'sanctuary') navigate('/anima-arena/sanctuary');
    if (section === 'beasts') navigate('/anima-arena/beasts');
    if (section === 'pvp') navigate('/anima-arena/pvp');
  };

  // Inventory, Team & Resources
  const [beasts, setBeasts] = useState<PlayerBeast[]>(() => beastInventoryService.getBeasts());
  const [team, setTeam] = useState<PlayerBeast[]>(() => {
    let t = beastInventoryService.getActiveTeam();
    const all = beastInventoryService.getBeasts();
    if (t.length < 3) {
      for (const b of all) {
        if (!t.some((item) => item.instanceId === b.instanceId)) {
          t.push(b);
          if (t.length >= 3) break;
        }
      }
      beastInventoryService.saveActiveTeam(t.map((b) => b.instanceId));
    }
    return t;
  });
  const [activeBeast, setActiveBeast] = useState<PlayerBeast>(() => team[0] || beasts[0]);
  const [resources, setResources] = useState(() => beastInventoryService.getResources());
  const [isGachaOpen, setIsGachaOpen] = useState(false);
  const [squishResult, setSquishResult] = useState<LevelSquishResult | null>(null);

  useEffect(() => {
    const resetRes = beastInventoryService.checkAndApplyLevelResetLv1();
    if (resetRes.migrated && resetRes.totalReducedLevels > 0) {
      setSquishResult(resetRes);
      setBeasts(beastInventoryService.getBeasts());
      setTeam(beastInventoryService.getActiveTeam());
      setResources(beastInventoryService.getResources());
      return;
    }
    const squish = beastInventoryService.checkAndApplyLevelSquish();
    if (squish.migrated && squish.totalReducedLevels > 0) {
      setSquishResult(squish);
      setBeasts(beastInventoryService.getBeasts());
      setTeam(beastInventoryService.getActiveTeam());
      setResources(beastInventoryService.getResources());
    }
  }, []);

  const refreshData = () => {
    const nextBeasts = beastInventoryService.getBeasts();
    setBeasts(nextBeasts);
    let nextTeam = beastInventoryService.getActiveTeam();
    if (nextTeam.length < 3) {
      for (const b of nextBeasts) {
        if (!nextTeam.some((t) => t.instanceId === b.instanceId)) {
          nextTeam.push(b);
          if (nextTeam.length >= 3) break;
        }
      }
      beastInventoryService.saveActiveTeam(nextTeam.map((b) => b.instanceId));
    }
    setTeam(nextTeam);
    const updatedActive = nextBeasts.find((b) => b.instanceId === activeBeast.instanceId) || nextTeam[0] || nextBeasts[0];
    setActiveBeast(updatedActive);
    setResources(beastInventoryService.getResources());
  };

  const handleUpdateTeam = (teamIds: string[]) => {
    const nextBeasts = beastInventoryService.getBeasts();
    let newTeam = nextBeasts.filter((b) => teamIds.includes(b.instanceId));
    if (newTeam.length < 3) {
      for (const b of nextBeasts) {
        if (!newTeam.some((t) => t.instanceId === b.instanceId)) {
          newTeam.push(b);
          if (newTeam.length >= 3) break;
        }
      }
    }
    beastInventoryService.saveActiveTeam(newTeam.map((b) => b.instanceId));
    setTeam(newTeam);
    if (!teamIds.includes(activeBeast.instanceId) && newTeam.length > 0) {
      setActiveBeast(newTeam[0]);
    }
  };

  return (
    <Box
      sx={{
        width: '100%',
        minHeight: '100dvh',
        height: '100dvh',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        backgroundImage: `linear-gradient(180deg, rgba(18, 32, 22, 0.62) 0%, rgba(12, 22, 18, 0.72) 100%), url(${GROUND_DIFF_URL.moss})`,
        backgroundSize: 'cover, 420px 420px',
        backgroundAttachment: 'fixed',
      }}
    >
      {/* Sleek Game HUD Top Bar (Zero Fluff, 1-Row Compact Navigation & Resources) */}
      <Box
        sx={{
        flexShrink: 0,
        mb: 0,
        p: { xs: 0.8, sm: 1 },
        borderRadius: 0,
          bgcolor: 'rgba(15, 23, 42, 0.92)',
          border: '1.5px solid rgba(56, 189, 248, 0.25)',
          boxShadow: '0 8px 30px rgba(0,0,0,0.45)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 1,
        }}
      >
        {/* Game Title & Quick Mode Switcher */}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <Button
            component={RouterLink}
            to="/"
            size="small"
            startIcon={<HomeIcon sx={{ fontSize: 16 }} />}
            aria-label="Về trang chủ"
            sx={{
              minWidth: 0,
              color: '#cbd5e1',
              fontWeight: 800,
              fontSize: '0.68rem',
              textTransform: 'none',
              px: 0.8,
            }}
          >
            App
          </Button>
          <Typography
            variant="subtitle1"
            fontWeight={900}
            sx={{
              letterSpacing: '-0.01em',
              background: 'linear-gradient(135deg, #f8fafc 0%, #38bdf8 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
            }}
          >
            {selectedGame === 'beast' ? 'Thần thú' : 'Rắn săn mồi'}
          </Typography>
          <Button
            size="small"
            onClick={() => setSelectedGame(selectedGame === 'beast' ? 'slither' : 'beast')}
            sx={{
              fontSize: '0.68rem',
              py: 0.2,
              px: 0.8,
              borderRadius: 1.5,
              bgcolor: 'rgba(255,255,255,0.08)',
              color: '#cbd5e1',
              fontWeight: 800,
              textTransform: 'none',
              '&:hover': { bgcolor: 'rgba(255,255,255,0.15)' },
            }}
          >
            {selectedGame === 'beast' ? 'Rắn' : 'Thú'}
          </Button>
        </Box>

        {/* Central Game Subtabs */}
        {selectedGame === 'beast' && (
          <Tabs
            value={beastSubTab}
            variant="scrollable"
            scrollButtons={false}
            onChange={(_, val: 'campaign' | 'combat' | 'sanctuary' | 'beasts' | 'pvp') => goToGameSection(val)}
            sx={{
              minHeight: 36,
              '& .MuiTab-root': {
                minHeight: 36,
                py: 0.4,
                px: { xs: 1, sm: 1.8 },
                fontSize: { xs: '0.74rem', sm: '0.82rem' },
                fontWeight: 800,
                color: '#94a3b8',
                textTransform: 'none',
                '& .MuiTab-icon': { fontSize: 16, mr: 0.5 },
              },
              '& .Mui-selected': { color: '#38bdf8' },
              '& .MuiTabs-indicator': { bgcolor: '#38bdf8', height: 2 },
            }}
          >
            <Tab icon={<MapIcon sx={{ fontSize: 16 }} />} iconPosition="start" label="Bản đồ" value="campaign" />
            <Tab icon={<SanctuaryIcon sx={{ fontSize: 16 }} />} iconPosition="start" label="Chuồng" value="sanctuary" />
            <Tab icon={<BeastsIcon sx={{ fontSize: 16 }} />} iconPosition="start" label="Thú" value="beasts" />
            <Tab icon={<GameIcon sx={{ fontSize: 16 }} />} iconPosition="start" label="Đấu" value="combat" />
            <Tab icon={<GameIcon sx={{ fontSize: 16 }} />} iconPosition="start" label="PvP" value="pvp" />
          </Tabs>
        )}

        {/* Resources & Gacha Shortcut */}
        {selectedGame === 'beast' && (
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, bgcolor: 'rgba(255,255,255,0.06)', px: 0.9, py: 0.3, borderRadius: 1.5 }}>
              <BoltIcon sx={{ color: '#22c55e', fontSize: 16 }} />
              <Typography variant="caption" fontWeight={900} sx={{ color: '#4ade80' }}>
                {resources.stamina ?? 100}/{resources.maxStamina ?? 100}
              </Typography>
            </Box>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, bgcolor: 'rgba(255,255,255,0.06)', px: 0.9, py: 0.3, borderRadius: 1.5 }}>
              <GoldIcon sx={{ color: '#eab308', fontSize: 16 }} />
              <Typography variant="caption" fontWeight={900} sx={{ color: '#fde047' }}>
                {resources.gold.toLocaleString()}
              </Typography>
            </Box>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, bgcolor: 'rgba(255,255,255,0.06)', px: 0.9, py: 0.3, borderRadius: 1.5 }}>
              <DiamondIcon sx={{ color: '#38bdf8', fontSize: 16 }} />
              <Typography variant="caption" fontWeight={900} sx={{ color: '#38bdf8' }}>
                {resources.gems.toLocaleString()}
              </Typography>
            </Box>
            <Button
              variant="contained"
              size="small"
              startIcon={<SparkleIcon sx={{ fontSize: 14 }} />}
              onClick={() => setIsGachaOpen(true)}
              sx={{
                background: 'linear-gradient(135deg, #eab308 0%, #ca8a04 100%)',
                color: '#000',
                fontWeight: 900,
                fontSize: '0.74rem',
                py: 0.4,
                px: 1.2,
                borderRadius: 1.5,
                textTransform: 'none',
                boxShadow: '0 0 12px rgba(234, 179, 8, 0.4)',
              }}
            >
              Gacha
            </Button>
          </Box>
        )}
      </Box>

      {/* RENDER BEAST ARENA GAME */}
      {selectedGame === 'beast' && (
        <Box sx={{ flex: 1, minHeight: 0, overflow: beastSubTab === 'campaign' || beastSubTab === 'combat' || beastSubTab === 'sanctuary' ? 'hidden' : 'auto', px: beastSubTab === 'combat' || beastSubTab === 'sanctuary' || beastSubTab === 'pvp' ? 0 : { xs: 1, md: 1.5 }, py: beastSubTab === 'combat' || beastSubTab === 'sanctuary' ? 0 : beastSubTab === 'pvp' ? 1 : 1, display: 'flex', flexDirection: 'column' }}>
          {beastSubTab === 'campaign' && (
            <Box sx={{ flex: 1, minHeight: 0 }}>
            <CampaignIslandMap
              nodes={CAMPAIGN_STAGES}
              selectedNodeId={selectedCampaignStageIdx}
              unlockedThroughId={unlockedThroughIdx}
              onSelectNode={setSelectedCampaignStageIdx}
              onStartStage={openCombat}
              team={team}
              onOpenSanctuary={() => navigate('/anima-arena/beasts')}
            />
            </Box>
          )}

          {/* Campaign and combat are separate browser-history destinations. */}
          {beastSubTab === 'combat' && (
            <Box sx={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
            <Suspense fallback={<GameSectionLoading />}>
            <BeastArenaGame
              playerBeast={activeBeast}
              team={team}
              onSwitchActiveBeast={setActiveBeast}
              resources={resources}
              onResourcesUpdated={refreshData}
              onOpenGacha={() => setIsGachaOpen(true)}
              initialStageIdx={selectedCampaignStageIdx}
              initialMode={searchParams.get('mode') === 'ai' ? 'ai' : 'pve'}
              onBackToCampaign={() => navigate('/anima-arena')}
              onContinueToStage={openCombat}
            />
            </Suspense>
            </Box>
          )}

          {beastSubTab === 'pvp' && (
            <Box sx={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', px: { xs: 1, md: 1.5 } }}>
            <Suspense fallback={<GameSectionLoading />}>
              <RealtimePvpPanel
                onOpenAiChallenges={() => openCombat(selectedCampaignStageIdx, 'ai')}
                beasts={beasts}
                team={team}
                onUpdateTeam={handleUpdateTeam}
              />
            </Suspense>
            </Box>
          )}

          {/* Subtab 2: Sanctuary, Habitat AFK & Evolution */}
          {beastSubTab === 'sanctuary' && (
            <Box sx={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
            <Suspense fallback={<GameSectionLoading />}>
            <BeastSanctuary
              beasts={beasts}
              activeBeast={activeBeast}
              onSelectActiveBeast={setActiveBeast}
              team={team}
              onUpdateTeam={handleUpdateTeam}
              resources={resources}
              onRefreshData={refreshData}
              view="habitat"
              onOpenRoster={() => navigate('/anima-arena/beasts')}
            />
            </Suspense>
            </Box>
          )}

          {beastSubTab === 'beasts' && (
            <Suspense fallback={<GameSectionLoading />}>
            <BeastSanctuary
              beasts={beasts}
              activeBeast={activeBeast}
              onSelectActiveBeast={setActiveBeast}
              team={team}
              onUpdateTeam={handleUpdateTeam}
              resources={resources}
              onRefreshData={refreshData}
              view="roster"
            />
            </Suspense>
          )}

          {/* Gacha & Shard Shop Modal */}
          <Suspense fallback={null}>
          <BeastGachaModal
            open={isGachaOpen}
            onClose={() => setIsGachaOpen(false)}
            resources={resources}
            onResourcesUpdated={refreshData}
          />
          </Suspense>

          {/* Level Cap Squish & Reset Compensation Modal */}
          <Dialog open={Boolean(squishResult)} onClose={() => setSquishResult(null)} maxWidth="xs" fullWidth>
            <DialogTitle sx={{ textAlign: 'center', pb: 1, fontWeight: 900 }}>
              Đền bù cấp
            </DialogTitle>
            <DialogContent sx={{ textAlign: 'center' }}>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                {squishResult?.beastsAffected[0]?.newLevel === 1 ? 'Thú về cấp 1.' : 'Trần cấp 65.'} Đổi phần cấp thừa thành quà:
              </Typography>
              <Box sx={{ display: 'flex', justifyContent: 'center', gap: 2, mb: 2, p: 1.5, bgcolor: 'rgba(255,255,255,0.05)', borderRadius: 2 }}>
                <Box>
                  <Typography variant="caption" color="text.secondary">Kim Cương</Typography>
                  <Typography variant="h6" fontWeight={800} sx={{ color: '#38bdf8' }}>
                    +{squishResult?.compensation.gems} 💎
                  </Typography>
                </Box>
                <Box>
                  <Typography variant="caption" color="text.secondary">Vàng</Typography>
                  <Typography variant="h6" fontWeight={800} sx={{ color: '#facc15' }}>
                    +{squishResult?.compensation.gold.toLocaleString()} 🪙
                  </Typography>
                </Box>
                <Box>
                  <Typography variant="caption" color="text.secondary">Mảnh</Typography>
                  <Typography variant="h6" fontWeight={800} sx={{ color: '#c084fc' }}>
                    +{squishResult?.compensation.shards} 🔮
                  </Typography>
                </Box>
              </Box>
            </DialogContent>
            <DialogActions sx={{ justifyContent: 'center', pb: 2 }}>
              <Button
                variant="contained"
                onClick={() => setSquishResult(null)}
                sx={{ px: 4, fontWeight: 800, textTransform: 'none', background: 'linear-gradient(135deg, #22c55e 0%, #16a34a 100%)' }}
              >
                Nhận
              </Button>
            </DialogActions>
          </Dialog>
        </Box>
      )}

      {/* RENDER SLITHER ARENA GAME */}
      {selectedGame === 'slither' && (
        <Box sx={{ flex: 1, minHeight: 0, overflow: 'auto' }}>
          <SlitherArena />
        </Box>
      )}
    </Box>
  );
}

export default AnimaArenaPage;
