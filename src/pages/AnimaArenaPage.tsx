import { lazy, Suspense, useEffect, useState } from 'react';
import {
  Box,
  Typography,
  Tabs,
  Tab,
  Button,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Tooltip,
  SvgIcon,
  useMediaQuery,
  type SvgIconProps,
} from '@mui/material';
import {
  AutoAwesome as SparkleIcon,
  Shield as SanctuaryIcon,
  Pets as BeastsIcon,
  Map as MapIcon,
  Home as HomeIcon,
  Whatshot as PvpIcon,
  Bolt as StaminaIcon,
  Paid as GoldIcon,
  Diamond as GemIcon,
} from '@mui/icons-material';
import { UserAccountMenu } from '@/components/auth/UserAccountMenu';
import { useAuth } from '@/lib/auth-context';
import { resolveTrainerName } from '@/features/anima-arena/guest-auth';
import { onAccountSaveApplied } from '@/features/anima-arena/services/animaCloudSync';
import { Link as RouterLink, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { CAMPAIGN_STAGES } from '@/features/anima-arena/data/campaignStages';
import { MAX_STAMINA } from '@/features/anima-arena/services/beastEconomy';
import CampaignIslandMap from '@/features/anima-arena/components/CampaignIslandMap';
import {
  beastInventoryService,
  type LevelSquishResult,
  type FullDeployResetResult,
} from '@/features/anima-arena/services/beastInventoryService';
import type { PlayerBeast } from '@/features/anima-arena/types/beast.types';
import { BEAST_CATALOG } from '@/features/anima-arena/services/beastCatalog';
import { GROUND_DIFF_URL } from '@/features/anima-arena/services/groundAssets';
import { hasSuitableBeastModel } from '@/features/anima-arena/services/beastModelCatalog';

const BeastArenaGame = lazy(() => import('@/features/anima-arena/components/BeastArenaGame').then((module) => ({ default: module.BeastArenaGame })));
const BeastSanctuary = lazy(() => import('@/features/anima-arena/components/BeastSanctuary').then((module) => ({ default: module.BeastSanctuary })));
const BeastGachaModal = lazy(() => import('@/features/anima-arena/components/BeastGachaModal').then((module) => ({ default: module.BeastGachaModal })));
const RealtimePvpPanel = lazy(() => import('@/features/anima-arena/components/RealtimePvpPanel').then((module) => ({ default: module.RealtimePvpPanel })));
const SlitherArena = lazy(() => import('@/features/anima-arena/components/SlitherArena').then((module) => ({ default: module.SlitherArena })));

const LAST_BEAST_PATH_KEY = 'anima_arena_last_beast_path';

function isBeastArenaPath(path: string) {
  return (path.startsWith('/anima-arena') || path.startsWith('/arena')) && !path.includes('/slither');
}

function BattleIcon(props: SvgIconProps) {
  return (
    <SvgIcon {...props} viewBox="0 -960 960 960">
      <path d="M762-96 645-212l-88 88-28-28q-23-23-23-57t23-57l169-169q23-23 57-23t57 23l28 28-88 88 116 117q12 12 12 28t-12 28l-50 50q-12 12-28 12t-28-12Zm118-628L426-270l5 4q23 23 23 57t-23 57l-28 28-88-88L198-96q-12 12-28 12t-28-12l-50-50q-12-12-12-28t12-28l116-117-88-88 28-28q23-23 57-23t57 23l4 5 454-454h160v160ZM334-583l24-23 23-24-23 24-24 23Zm-56 57L80-724v-160h160l198 198-57 56-174-174h-47v47l174 174-56 57Zm92 199 430-430v-47h-47L323-374l47 47Zm0 0-24-23-23-24 23 24 24 23Z" />
    </SvgIcon>
  );
}

function GameSectionLoading() {
  return (
    <Box role="status" aria-live="polite" sx={{ flex: 1, minHeight: 240, height: '100%', display: 'grid', placeItems: 'center', color: '#b7c6a6' }}>
      <Typography variant="body2">Đang tải…</Typography>
    </Box>
  );
}

export function AnimaArenaPage() {
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const reduceMotion = useMediaQuery('(prefers-reduced-motion: reduce)');
  const isSlither = location.pathname.replace(/\/$/, '').endsWith('/slither');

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

  const combatMode: 'pve' | 'ai' = searchParams.get('mode') === 'ai' ? 'ai' : 'pve';
  const requestedAiIdx = Number(searchParams.get('ai'));
  const combatAiChallengeIdx =
    Number.isInteger(requestedAiIdx) && requestedAiIdx >= 0 ? requestedAiIdx : 0;

  const openCombat = (stageIdx: number, mode: 'pve' | 'ai' = 'pve', aiChallengeIdx = 0) => {
    const unlocked = beastInventoryService.getUnlockedStageIdx();
    setUnlockedThroughIdx(unlocked);
    const safeStageIdx = Math.max(0, Math.min(stageIdx, unlocked, CAMPAIGN_STAGES.length - 1));
    const safeAiIdx = Math.max(0, aiChallengeIdx);
    setSelectedCampaignStageIdx(safeStageIdx);
    const query =
      mode === 'ai'
        ? `stage=${safeStageIdx}&mode=ai&ai=${safeAiIdx}`
        : `stage=${safeStageIdx}`;
    navigate(`/anima-arena/combat?${query}`);
  };

  const goToGameSection = (section: 'campaign' | 'combat' | 'sanctuary' | 'beasts' | 'pvp') => {
    if (section === 'campaign') navigate('/anima-arena');
    if (section === 'combat') openCombat(selectedCampaignStageIdx, combatMode, combatAiChallengeIdx);
    if (section === 'sanctuary') navigate('/anima-arena/sanctuary');
    if (section === 'beasts') navigate('/anima-arena/beasts');
    if (section === 'pvp') navigate('/anima-arena/pvp');
  };

  const goToSlither = () => {
    if (isSlither) return;
    try {
      sessionStorage.setItem(LAST_BEAST_PATH_KEY, `${location.pathname}${location.search}`);
    } catch {
      // ignore
    }
    navigate('/anima-arena/slither');
  };

  const goToBeast = () => {
    if (!isSlither) return;
    let last = '/anima-arena/sanctuary';
    try {
      last = sessionStorage.getItem(LAST_BEAST_PATH_KEY) || '/anima-arena';
    } catch {
      // ignore
    }
    navigate(isBeastArenaPath(last) ? last : '/anima-arena/sanctuary');
  };

  const paneMotion = {
    '@keyframes arenaModeIn': {
      from: { opacity: 0 },
      to: { opacity: 1 },
    },
    animation: reduceMotion ? 'none' : 'arenaModeIn 220ms cubic-bezier(0.22, 1, 0.36, 1)',
  };

  // Inventory, Team & Resources — season wipe must run before reading beasts
  const [fullResetResult, setFullResetResult] = useState<FullDeployResetResult | null>(() => {
    const result = beastInventoryService.checkAndApplyFullDeployReset();
    return result.migrated ? result : null;
  });
  const [starterWelcomeBeasts, setStarterWelcomeBeasts] = useState<PlayerBeast[] | null>(() =>
    beastInventoryService.consumeStarterWelcome(Boolean(fullResetResult)),
  );
  const [beasts, setBeasts] = useState<PlayerBeast[]>(() => beastInventoryService.getBeasts());
  const [teamSlots, setTeamSlots] = useState<(PlayerBeast | null)[]>(() => beastInventoryService.getActiveTeamSlots().map((beast) => beast && hasSuitableBeastModel(beast.speciesId) ? beast : null));
  const team = teamSlots.filter((beast): beast is PlayerBeast => Boolean(beast));
  const [activeBeast, setActiveBeast] = useState<PlayerBeast>(() => beastInventoryService.getActiveTeam()[0] || beastInventoryService.getBeasts()[0]);
  const [resources, setResources] = useState(() => beastInventoryService.getResources());
  const [isGachaOpen, setIsGachaOpen] = useState(false);
  const [squishResult, setSquishResult] = useState<LevelSquishResult | null>(null);

  useEffect(() => {
    resolveTrainerName(user?.displayName);
  }, [user?.id, user?.displayName]);

  useEffect(() => onAccountSaveApplied(() => {
    const nextBeasts = beastInventoryService.getBeasts();
    const nextTeam = beastInventoryService.getActiveTeam();
    setBeasts(nextBeasts);
    setTeamSlots(beastInventoryService.getActiveTeamSlots().map((beast) => beast && hasSuitableBeastModel(beast.speciesId) ? beast : null));
    setResources(beastInventoryService.getResources());
    setActiveBeast((current) => (
      nextBeasts.find((beast) => beast.instanceId === current.instanceId) || nextTeam[0] || nextBeasts[0]
    ));
  }), []);

  useEffect(() => {
    const resetRes = beastInventoryService.checkAndApplyLevelResetLv1();
    if (resetRes.migrated && resetRes.totalReducedLevels > 0) {
      setSquishResult(resetRes);
      setBeasts(beastInventoryService.getBeasts());
      setTeamSlots(beastInventoryService.getActiveTeamSlots().map((beast) => beast && hasSuitableBeastModel(beast.speciesId) ? beast : null));
      setResources(beastInventoryService.getResources());
      return;
    }
    const squish = beastInventoryService.checkAndApplyLevelSquish();
    if (squish.migrated && squish.totalReducedLevels > 0) {
      setSquishResult(squish);
      setBeasts(beastInventoryService.getBeasts());
      setTeamSlots(beastInventoryService.getActiveTeamSlots().map((beast) => beast && hasSuitableBeastModel(beast.speciesId) ? beast : null));
      setResources(beastInventoryService.getResources());
    }
  }, []);

  const refreshData = () => {
    const nextBeasts = beastInventoryService.getBeasts();
    setBeasts(nextBeasts);
    const nextTeam = beastInventoryService.getActiveTeam();
    setTeamSlots(beastInventoryService.getActiveTeamSlots().map((beast) => beast && hasSuitableBeastModel(beast.speciesId) ? beast : null));
    const updatedActive = nextBeasts.find((b) => b.instanceId === activeBeast.instanceId) || nextTeam[0] || nextBeasts[0];
    setActiveBeast(updatedActive);
    setResources(beastInventoryService.getResources());
  };

  const handleUpdateTeam = (teamIds: string[]) => {
    beastInventoryService.saveActiveTeam(teamIds);
    const newTeam = beastInventoryService.getActiveTeam();
    setTeamSlots(beastInventoryService.getActiveTeamSlots().map((beast) => beast && hasSuitableBeastModel(beast.speciesId) ? beast : null));
    if (!teamIds.includes(activeBeast.instanceId) && newTeam.length > 0) {
      setActiveBeast(newTeam[0]);
    } else if (newTeam.length === 0 && beasts[0]) {
      setActiveBeast(beasts[0]);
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
        px: 0.6,
        py: 0.35,
        borderRadius: 0,
          bgcolor: 'rgba(15, 23, 42, 0.92)',
          borderBottom: '1px solid rgba(56, 189, 248, 0.22)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'nowrap',
          gap: 0.6,
          minHeight: 44,
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.2, flexShrink: 0 }}>
          <IconButton
            component={RouterLink}
            to="/"
            size="small"
            aria-label="Về trang chủ"
            sx={{ color: '#cbd5e1' }}
          >
            <HomeIcon sx={{ fontSize: 18 }} />
          </IconButton>
          {isSlither && (
            <Tooltip title="Thần thú" arrow>
              <IconButton size="small" aria-label="Thần thú" onClick={goToBeast} sx={{ color: '#38bdf8' }}>
                <BeastsIcon sx={{ fontSize: 18 }} />
              </IconButton>
            </Tooltip>
          )}
        </Box>

        {!isSlither && (
          <Tabs
            value={beastSubTab}
            variant="scrollable"
            scrollButtons={false}
            onChange={(_, val: 'campaign' | 'combat' | 'sanctuary' | 'beasts' | 'pvp') => goToGameSection(val)}
            sx={{
              minHeight: 36,
              flex: 1,
              '& .MuiTab-root': {
                minHeight: 36,
                minWidth: 44,
                py: 0.2,
                px: { xs: 0.7, sm: 1 },
                color: '#94a3b8',
                fontSize: '0.68rem',
                fontWeight: 800,
                textTransform: 'none',
                gap: 0.4,
                '& .MuiTab-iconWrapper': { mb: '0 !important', mr: { xs: 0, sm: 0.4 } },
                '& .MuiTab-iconWrapper + *': { display: { xs: 'none', sm: 'inline' } },
              },
              '& .Mui-selected': { color: '#38bdf8' },
              '& .MuiTabs-indicator': { bgcolor: '#38bdf8', height: 2 },
            }}
          >
            <Tab icon={<MapIcon sx={{ fontSize: 18 }} />} iconPosition="start" aria-label="Bản đồ" label="Bản đồ" value="campaign" />
            <Tab icon={<SanctuaryIcon sx={{ fontSize: 18 }} />} iconPosition="start" aria-label="Chuồng" label="Chuồng" value="sanctuary" />
            <Tab icon={<BeastsIcon sx={{ fontSize: 18 }} />} iconPosition="start" aria-label="Thú" label="Thú" value="beasts" />
            <Tab icon={<BattleIcon sx={{ fontSize: 18 }} />} iconPosition="start" aria-label="Đấu" label="Đấu" value="combat" />
            <Tab icon={<PvpIcon sx={{ fontSize: 18 }} />} iconPosition="start" aria-label="PvP" label="PvP" value="pvp" />
          </Tabs>
        )}

        {!isSlither && (
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.7, flexShrink: 0 }}>
            <Tooltip title="Thể lực" arrow>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.25 }} aria-label={`Thể lực ${resources.stamina ?? MAX_STAMINA}`}>
                <StaminaIcon sx={{ fontSize: 14, color: '#4ade80' }} />
                <Typography variant="caption" fontWeight={900} sx={{ color: '#4ade80', fontVariantNumeric: 'tabular-nums' }}>
                  {resources.stamina ?? MAX_STAMINA}
                </Typography>
              </Box>
            </Tooltip>
            <Tooltip title="Vàng" arrow>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.25 }} aria-label={`Vàng ${resources.gold}`}>
                <GoldIcon sx={{ fontSize: 14, color: '#fde047' }} />
                <Typography variant="caption" fontWeight={900} sx={{ color: '#fde047', fontVariantNumeric: 'tabular-nums' }}>
                  {resources.gold.toLocaleString()}
                </Typography>
              </Box>
            </Tooltip>
            <Tooltip title="Kim cương" arrow>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.25 }} aria-label={`Kim cương ${resources.gems}`}>
                <GemIcon sx={{ fontSize: 14, color: '#38bdf8' }} />
                <Typography variant="caption" fontWeight={900} sx={{ color: '#38bdf8', fontVariantNumeric: 'tabular-nums' }}>
                  {resources.gems.toLocaleString()}
                </Typography>
              </Box>
            </Tooltip>
            <Tooltip title="Triệu hồi" arrow>
            <IconButton
              size="small"
              aria-label="Triệu hồi"
              onClick={() => setIsGachaOpen(true)}
              sx={{ color: '#eab308' }}
            >
              <SparkleIcon sx={{ fontSize: 18 }} />
            </IconButton>
            </Tooltip>
            <UserAccountMenu />
            <Button size="small" aria-label="Rắn" onClick={goToSlither} sx={{ minWidth: 0, px: 0.8, color: '#94a3b8', fontWeight: 800, textTransform: 'none' }}>
              Rắn
            </Button>
          </Box>
        )}
      </Box>

      {!isSlither && (
        <Box
          key="beast-mode"
          sx={{
            flex: 1,
            minHeight: 0,
            overflow: beastSubTab === 'campaign' || beastSubTab === 'combat' || beastSubTab === 'sanctuary' || beastSubTab === 'beasts' ? 'hidden' : 'auto',
            px: beastSubTab === 'combat' || beastSubTab === 'sanctuary' || beastSubTab === 'pvp' ? 0 : { xs: 1, md: 1.5 },
            py: beastSubTab === 'combat' || beastSubTab === 'sanctuary' ? 0 : beastSubTab === 'pvp' ? 1 : 1,
            display: 'flex',
            flexDirection: 'column',
            ...paneMotion,
          }}
        >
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
              key={`${combatMode}-${selectedCampaignStageIdx}-${combatAiChallengeIdx}`}
              playerBeast={activeBeast}
              team={team}
              onSwitchActiveBeast={setActiveBeast}
              resources={resources}
              onResourcesUpdated={refreshData}
              onOpenGacha={() => setIsGachaOpen(true)}
              initialStageIdx={selectedCampaignStageIdx}
              initialAiChallengeIdx={combatAiChallengeIdx}
              initialMode={combatMode}
              onBackToCampaign={() => navigate('/anima-arena')}
              onContinueToStage={(stageIdx, mode = 'pve') => openCombat(stageIdx, mode, combatAiChallengeIdx)}
              onCombatRouteChange={({ mode, stageIdx, aiChallengeIdx }) =>
                openCombat(stageIdx, mode, aiChallengeIdx)
              }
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
                team={teamSlots}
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
              team={teamSlots}
              onUpdateTeam={handleUpdateTeam}
              resources={resources}
              onRefreshData={refreshData}
              view="habitat"
              onOpenRoster={() => navigate('/anima-arena/beasts')}
              onOpenCampaign={() => navigate('/anima-arena')}
              onOpenSummon={() => setIsGachaOpen(true)}
              onOpenCombat={() => openCombat(selectedCampaignStageIdx, 'pve')}
              onOpenPvp={() => navigate('/anima-arena/pvp')}
            />
            </Suspense>
            </Box>
          )}

          {beastSubTab === 'beasts' && (
            <Box sx={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
            <Suspense fallback={<GameSectionLoading />}>
            <BeastSanctuary
              beasts={beasts}
              activeBeast={activeBeast}
              onSelectActiveBeast={setActiveBeast}
              team={teamSlots}
              onUpdateTeam={handleUpdateTeam}
              resources={resources}
              onRefreshData={refreshData}
              view="roster"
            />
            </Suspense>
            </Box>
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

          <Dialog
            open={Boolean(starterWelcomeBeasts)}
            onClose={() => setStarterWelcomeBeasts(null)}
            maxWidth="sm"
            fullWidth
          >
            <DialogTitle sx={{ textAlign: 'center', pb: 1, fontWeight: 900 }}>
              🎉 Đội hình khởi đầu đã sẵn sàng
            </DialogTitle>
            <DialogContent sx={{ textAlign: 'center' }}>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                Ba linh thú cấp 1 đã được gọi ngẫu nhiên cho bạn. Đội hình gồm đấu sĩ, hộ vệ và trợ thủ.
              </Typography>
              <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 1, mb: 1 }}>
                {(starterWelcomeBeasts ?? []).map((beast) => {
                  const species = BEAST_CATALOG[beast.speciesId];
                  return (
                    <Box
                      key={beast.instanceId}
                      sx={{ p: 1.5, borderRadius: 2, border: '1px solid rgba(56, 189, 248, 0.28)', bgcolor: 'rgba(14, 165, 233, 0.08)' }}
                    >
                      <Typography variant="subtitle2" fontWeight={900}>
                        {beast.nickname || species?.name || 'Linh thú'}
                      </Typography>
                      <Typography variant="caption" color="text.secondary" display="block">
                        {species?.role === 'fighter' ? 'Đấu sĩ' : species?.role === 'tank' ? 'Hộ vệ' : 'Trợ thủ'} · Cấp 1
                      </Typography>
                    </Box>
                  );
                })}
              </Box>
            </DialogContent>
            <DialogActions sx={{ justifyContent: 'center', pb: 2 }}>
              <Button
                variant="contained"
                onClick={() => setStarterWelcomeBeasts(null)}
                sx={{ px: 4, fontWeight: 800, textTransform: 'none' }}
              >
                Vào game
              </Button>
            </DialogActions>
          </Dialog>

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

          {/* Season Full Wipe & Welcome Modal */}
          <Dialog open={Boolean(fullResetResult)} onClose={() => setFullResetResult(null)} maxWidth="xs" fullWidth>
            <DialogTitle sx={{ textAlign: 'center', pb: 1, fontWeight: 900, fontSize: '1.15rem' }}>
              🌟 Mùa Giải Mới — Khởi Đầu Bình Đẳng Tuyệt Đối
            </DialogTitle>
            <DialogContent sx={{ textAlign: 'center' }}>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                Đợt deploy này đưa mọi tài khoản về gói tân thủ: cùng 3 thú cấp 1, cùng kim cương / vàng / mảnh.
              </Typography>
              <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 1.2, mb: 2, p: 1.5, bgcolor: 'rgba(255,255,255,0.05)', borderRadius: 2 }}>
                <Box>
                  <Typography variant="caption" color="text.secondary">Kim Cương</Typography>
                  <Typography variant="body1" fontWeight={800} sx={{ color: '#38bdf8' }}>
                    {fullResetResult?.resources.gems ?? 400} 💎
                  </Typography>
                </Box>
                <Box>
                  <Typography variant="caption" color="text.secondary">Vàng</Typography>
                  <Typography variant="body1" fontWeight={800} sx={{ color: '#facc15' }}>
                    {(fullResetResult?.resources.gold ?? 2500).toLocaleString('vi-VN')} 🪙
                  </Typography>
                </Box>
                <Box>
                  <Typography variant="caption" color="text.secondary">Mảnh Hồn</Typography>
                  <Typography variant="body1" fontWeight={800} sx={{ color: '#c084fc' }}>
                    {fullResetResult?.resources.shards ?? 24} 🔮
                  </Typography>
                </Box>
              </Box>
              <Typography variant="caption" sx={{ color: '#4ade80', fontWeight: 700, display: 'block' }}>
                🛡️ 3 Linh Thú Khởi Đầu (Cấp 1) + 100 ⚡ Thể Lực sẵn sàng xuất trận!
              </Typography>
              <Box sx={{ display: 'flex', justifyContent: 'center', flexWrap: 'wrap', gap: 0.75, mt: 1 }}>
                {(fullResetResult?.starterBeasts ?? []).map((beast) => (
                  <Typography key={beast.instanceId} variant="caption" sx={{ px: 1, py: 0.5, borderRadius: 1, bgcolor: 'rgba(56, 189, 248, 0.1)' }}>
                    {beast.nickname || BEAST_CATALOG[beast.speciesId]?.name || 'Linh thú'}
                  </Typography>
                ))}
              </Box>
            </DialogContent>
            <DialogActions sx={{ justifyContent: 'center', pb: 2 }}>
              <Button
                variant="contained"
                onClick={() => setFullResetResult(null)}
                sx={{ px: 4, fontWeight: 800, textTransform: 'none', background: 'linear-gradient(135deg, #0284c7 0%, #0369a1 100%)' }}
              >
                ⚔️ Bắt Đầu Khám Phá
              </Button>
            </DialogActions>
          </Dialog>
        </Box>
      )}

      {isSlither && (
        <Box key="slither-mode" sx={{ flex: 1, minHeight: 0, overflow: 'hidden', display: 'flex', flexDirection: 'column', ...paneMotion }}>
          <Suspense fallback={<GameSectionLoading />}>
            <SlitherArena />
          </Suspense>
        </Box>
      )}
    </Box>
  );
}

export default AnimaArenaPage;
