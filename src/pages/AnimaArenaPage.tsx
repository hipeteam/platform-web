import { lazy, Suspense, useEffect, useState, useRef } from 'react';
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
  LinearProgress,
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
  SportsEsports as SlitherIcon,
  CardGiftcard as GiftIcon,
} from '@mui/icons-material';
import { UserAccountMenu } from '@/components/auth/UserAccountMenu';
import { useAuth } from '@/lib/auth-context';
import { api, getAccessToken } from '@/services/api';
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
import {
  BEAST_CATALOG,
  ELEMENT_CONFIG,
  ROLE_CONFIG,
  RARITY_CONFIG,
} from '@/features/anima-arena/services/beastCatalog';
import { GROUND_DIFF_URL } from '@/features/anima-arena/services/groundAssets';
import { gamePalette } from '@/lib/design-tokens';
import { hasSuitableBeastModel } from '@/features/anima-arena/services/beastModelCatalog';
import { MythicBeastVisual } from '@/features/anima-arena/components/MythicBeastVisual';
import { GameGuidelineModal } from '@/features/anima-arena/components/GameGuidelineModal';
import { DailyCheckInModal } from '@/features/anima-arena/components/DailyCheckInModal';
import { MenuBook as HandbookIcon } from '@mui/icons-material';
import { useSwipeGesture } from '@/hooks/useSwipeGesture';

const ANIMA_ARENA_TABS = ['campaign', 'sanctuary', 'beasts', 'gacha', 'combat', 'pvp'] as const;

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
      <style>{`
        @keyframes summonSpin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
        @keyframes pulseGlow {
          0%, 100% { transform: scale(1); filter: drop-shadow(0 0 10px rgba(168,85,247,0.5)); }
          50% { transform: scale(1.12); filter: drop-shadow(0 0 25px rgba(236,72,153,0.9)); }
        }
        @keyframes cardPopIn {
          0% { opacity: 0; transform: scale(0.6) translateY(24px); }
          100% { opacity: 1; transform: scale(1) translateY(0); }
        }
      `}</style>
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
  const beastSubTab = location.pathname.endsWith('/gacha')
    ? 'gacha'
    : location.pathname.endsWith('/beasts')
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

  const goToGameSection = (section: 'campaign' | 'combat' | 'sanctuary' | 'beasts' | 'pvp' | 'gacha') => {
    if (section === 'campaign') navigate('/anima-arena');
    if (section === 'combat') openCombat(selectedCampaignStageIdx, combatMode, combatAiChallengeIdx);
    if (section === 'sanctuary') navigate('/anima-arena/sanctuary');
    if (section === 'beasts') navigate('/anima-arena/beasts');
    if (section === 'gacha') navigate('/anima-arena/gacha');
    if (section === 'pvp') navigate('/anima-arena/pvp');
  };

  const currentTabIndex = ANIMA_ARENA_TABS.indexOf(beastSubTab as (typeof ANIMA_ARENA_TABS)[number]);

  // Swipe gesture for mobile tab switching between Anima Arena views
  const arenaSwipeHandlers = useSwipeGesture({
    onSwipeLeft: () => {
      if (currentTabIndex >= 0 && currentTabIndex < ANIMA_ARENA_TABS.length - 1) {
        goToGameSection(ANIMA_ARENA_TABS[currentTabIndex + 1]);
      }
    },
    onSwipeRight: () => {
      if (currentTabIndex > 0) {
        goToGameSection(ANIMA_ARENA_TABS[currentTabIndex - 1]);
      }
    },
    disabled: isSlither || beastSubTab === 'combat',
    ignoredSelectors: 'canvas, input, textarea, select, button, [data-no-swipe]',
  });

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
  const [starterClaimed, setStarterClaimed] = useState<boolean>(() => beastInventoryService.hasClaimedStarterBeasts());
  const [starterClaimStep, setStarterClaimStep] = useState<'prompt' | 'summoning' | 'revealed'>('prompt');
  const [starterRevealList, setStarterRevealList] = useState<PlayerBeast[]>([]);
  const [summonProgress, setSummonProgress] = useState(0);
  const [beasts, setBeasts] = useState<PlayerBeast[]>(() => beastInventoryService.getBeasts());
  const [teamSlots, setTeamSlots] = useState<(PlayerBeast | null)[]>(() => beastInventoryService.getActiveTeamSlots().map((beast) => beast && hasSuitableBeastModel(beast.speciesId) ? beast : null));
  const team = teamSlots.filter((beast): beast is PlayerBeast => Boolean(beast));
  const [activeBeast, setActiveBeast] = useState<PlayerBeast | null>(() => beastInventoryService.getActiveTeam()[0] || beastInventoryService.getBeasts()[0] || null);
  const [resources, setResources] = useState(() => beastInventoryService.getResources());
  const [isGachaOpen, setIsGachaOpen] = useState(false);
  const [guidelineOpen, setGuidelineOpen] = useState(false);
  const [checkInOpen, setCheckInOpen] = useState(false);
  const [checkInStatus, setCheckInStatus] = useState(() => beastInventoryService.getDailyCheckInStatus());
  const [squishResult, setSquishResult] = useState<LevelSquishResult | null>(null);

  useEffect(() => {
    try {
      const alreadyPrompted = sessionStorage.getItem('anima_checkin_prompted_today');
      if (!alreadyPrompted && checkInStatus.canClaim) {
        sessionStorage.setItem('anima_checkin_prompted_today', 'true');
        setCheckInOpen(true);
      }
    } catch {
      // ignore
    }
  }, [checkInStatus.canClaim]);

  const handleCheckInClaimed = () => {
    setResources(beastInventoryService.getResources());
    setCheckInStatus(beastInventoryService.getDailyCheckInStatus());
  };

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
      (current ? nextBeasts.find((beast) => beast.instanceId === current.instanceId) : null) || nextTeam[0] || nextBeasts[0] || null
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

  const summonTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (summonTimerRef.current !== null) {
        window.clearInterval(summonTimerRef.current);
      }
    };
  }, []);

  const handleStartSummon = () => {
    if (starterClaimStep === 'summoning') return;
    setStarterClaimStep('summoning');
    setSummonProgress(10);
    const startTime = Date.now();
    const duration = 1800;
    if (summonTimerRef.current !== null) {
      window.clearInterval(summonTimerRef.current);
    }
    summonTimerRef.current = window.setInterval(() => {
      const elapsed = Date.now() - startTime;
      const progress = Math.min(100, Math.round((elapsed / duration) * 100));
      setSummonProgress(progress);
      if (progress >= 100) {
        if (summonTimerRef.current !== null) {
          window.clearInterval(summonTimerRef.current);
          summonTimerRef.current = null;
        }
        const starters = beastInventoryService.claimStarterBeasts();
        setStarterRevealList(starters);
        setBeasts(starters);
        setTeamSlots(beastInventoryService.getActiveTeamSlots().map((b) => b && hasSuitableBeastModel(b.speciesId) ? b : null));
        setActiveBeast(starters[0]);
        setResources(beastInventoryService.getResources());
        setStarterClaimStep('revealed');
        try {
          if (getAccessToken()) {
            void api.post('/accounts/claim-starter', {}).catch((err) => {
              const status = (err as { response?: { status?: number } })?.response?.status;
              if (status === 404) {
                void api.post('/anima/accounts/claim-starter', {}).catch(() => {});
              }
            });
          }
        } catch {
          // ignore
        }
      }
    }, 35);
  };

  const handleConfirmStarterRoster = () => {
    setStarterClaimed(true);
    setStarterClaimStep('prompt');
  };

  const refreshData = () => {
    const nextBeasts = beastInventoryService.getBeasts();
    setBeasts(nextBeasts);
    const nextTeam = beastInventoryService.getActiveTeam();
    setTeamSlots(beastInventoryService.getActiveTeamSlots().map((beast) => beast && hasSuitableBeastModel(beast.speciesId) ? beast : null));
    const updatedActive = (activeBeast ? nextBeasts.find((b) => b.instanceId === activeBeast.instanceId) : null) || nextTeam[0] || nextBeasts[0] || null;
    setActiveBeast(updatedActive);
    setResources(beastInventoryService.getResources());
  };

  const handleUpdateTeam = (teamIds: string[]) => {
    beastInventoryService.saveActiveTeam(teamIds);
    const newTeam = beastInventoryService.getActiveTeam();
    setTeamSlots(beastInventoryService.getActiveTeamSlots().map((beast) => beast && hasSuitableBeastModel(beast.speciesId) ? beast : null));
    if (activeBeast && !teamIds.includes(activeBeast.instanceId) && newTeam.length > 0) {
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
          bgcolor: gamePalette.hud,
          borderBottom: `1px solid ${gamePalette.hudBorder}`,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'nowrap',
          gap: { xs: 0.4, sm: 0.8 },
          minHeight: 46,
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
            onChange={(_, val: 'campaign' | 'combat' | 'sanctuary' | 'beasts' | 'pvp' | 'gacha') => goToGameSection(val)}
            sx={{
              minHeight: 40,
              flex: 1,
              '& .MuiTab-root': {
                minHeight: 40,
                minWidth: { xs: 36, sm: 54 },
                py: 0.4,
                px: { xs: 0.6, sm: 1.2 },
                color: '#94a3b8',
                fontSize: { xs: '0.72rem', sm: '0.8rem' },
                fontWeight: 800,
                textTransform: 'none',
                gap: 0.5,
                borderRadius: '8px',
                transition: 'all 0.15s ease',
                '&:hover': { color: '#e2e8f0', bgcolor: 'rgba(255, 255, 255, 0.05)' },
                '& .MuiTab-iconWrapper': { mb: '0 !important', mr: { xs: 0, sm: 0.3 } },
                '& .MuiTab-iconWrapper + *': { display: { xs: 'none', sm: 'inline' } },
              },
              '& .Mui-selected': {
                color: '#38bdf8',
                '& svg': { filter: 'drop-shadow(0 0 6px rgba(56, 189, 248, 0.6))' },
              },
              '& .MuiTabs-indicator': { bgcolor: '#38bdf8', height: 2.5, borderRadius: '2px' },
            }}
          >
            <Tab icon={<MapIcon sx={{ fontSize: 18 }} />} iconPosition="start" aria-label="Bản đồ" label="Bản đồ" value="campaign" />
            <Tab icon={<SanctuaryIcon sx={{ fontSize: 18 }} />} iconPosition="start" aria-label="Chuồng" label="Chuồng" value="sanctuary" />
            <Tab icon={<BeastsIcon sx={{ fontSize: 18 }} />} iconPosition="start" aria-label="Thú" label="Thú" value="beasts" />
            <Tab icon={<SparkleIcon sx={{ fontSize: 18 }} />} iconPosition="start" aria-label="Triệu hồi" label="Triệu hồi" value="gacha" />
            <Tab icon={<BattleIcon sx={{ fontSize: 18 }} />} iconPosition="start" aria-label="Đấu" label="Đấu" value="combat" />
            <Tab icon={<PvpIcon sx={{ fontSize: 18 }} />} iconPosition="start" aria-label="PvP" label="PvP" value="pvp" />
          </Tabs>
        )}

        {!isSlither && (
          <Box sx={{ display: 'flex', alignItems: 'center', gap: { xs: 0.6, sm: 0.9 }, flexShrink: 0 }}>
            <Tooltip title="Thể lực" arrow>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.25 }} aria-label={`Thể lực ${resources.stamina ?? MAX_STAMINA}`}>
                <StaminaIcon sx={{ fontSize: { xs: 13, sm: 14 }, color: '#4ade80' }} />
                <Typography variant="caption" fontWeight={900} sx={{ color: '#4ade80', fontVariantNumeric: 'tabular-nums', fontSize: { xs: '0.72rem', sm: '0.75rem' } }}>
                  {resources.stamina ?? MAX_STAMINA}
                </Typography>
              </Box>
            </Tooltip>
            <Tooltip title="Vàng" arrow>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.25 }} aria-label={`Vàng ${resources.gold}`}>
                <GoldIcon sx={{ fontSize: { xs: 13, sm: 14 }, color: '#fde047' }} />
                <Typography variant="caption" fontWeight={900} sx={{ color: '#fde047', fontVariantNumeric: 'tabular-nums', fontSize: { xs: '0.72rem', sm: '0.75rem' } }}>
                  {resources.gold >= 10000 ? `${(resources.gold / 1000).toFixed(1)}k` : resources.gold.toLocaleString()}
                </Typography>
              </Box>
            </Tooltip>
            <Tooltip title="Kim cương" arrow>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.25 }} aria-label={`Kim cương ${resources.gems}`}>
                <GemIcon sx={{ fontSize: { xs: 13, sm: 14 }, color: '#38bdf8' }} />
                <Typography variant="caption" fontWeight={900} sx={{ color: '#38bdf8', fontVariantNumeric: 'tabular-nums', fontSize: { xs: '0.72rem', sm: '0.75rem' } }}>
                  {resources.gems.toLocaleString()}
                </Typography>
              </Box>
            </Tooltip>
            <Tooltip title="Điểm danh 7 ngày" arrow>
              <IconButton
                size="small"
                aria-label="Điểm danh 7 ngày"
                data-testid="daily-checkin-button"
                onClick={() => setCheckInOpen(true)}
                sx={{
                  position: 'relative',
                  color: checkInStatus.canClaim ? '#f59e0b' : '#38bdf8',
                  bgcolor: checkInStatus.canClaim ? 'rgba(245, 158, 11, 0.15)' : 'rgba(56, 189, 248, 0.12)',
                  border: checkInStatus.canClaim ? '1px solid rgba(245, 158, 11, 0.4)' : '1px solid rgba(56, 189, 248, 0.3)',
                  p: 0.75,
                  '&:hover': { bgcolor: checkInStatus.canClaim ? 'rgba(245, 158, 11, 0.25)' : 'rgba(56, 189, 248, 0.25)' },
                }}
              >
                <GiftIcon sx={{ fontSize: 16 }} />
                {checkInStatus.canClaim && (
                  <Box
                    sx={{
                      position: 'absolute',
                      top: 2,
                      right: 2,
                      width: 7,
                      height: 7,
                      borderRadius: '50%',
                      bgcolor: '#ef4444',
                      boxShadow: '0 0 6px #ef4444',
                    }}
                  />
                )}
              </IconButton>
            </Tooltip>
            <Tooltip title="Cẩm nang" arrow>
              <IconButton
                size="small"
                aria-label="Cẩm Nang"
                onClick={() => setGuidelineOpen(true)}
                sx={{
                  color: '#38bdf8',
                  bgcolor: 'rgba(56, 189, 248, 0.12)',
                  border: '1px solid rgba(56, 189, 248, 0.3)',
                  p: 0.75,
                  '&:hover': { bgcolor: 'rgba(56, 189, 248, 0.25)' },
                }}
              >
                <HandbookIcon sx={{ fontSize: 16 }} />
              </IconButton>
            </Tooltip>
            <Tooltip title="Săn mồi" arrow>
              <IconButton
                size="small"
                aria-label="Săn Mồi"
                data-testid="slither-button"
                onClick={goToSlither}
                sx={{
                  color: '#38bdf8',
                  bgcolor: 'rgba(56, 189, 248, 0.12)',
                  border: '1px solid rgba(56, 189, 248, 0.3)',
                  p: 0.75,
                  '&:hover': { bgcolor: 'rgba(56, 189, 248, 0.25)' },
                }}
              >
                <SlitherIcon sx={{ fontSize: 16 }} />
              </IconButton>
            </Tooltip>
            <UserAccountMenu />
          </Box>
        )}

        {isSlither && (
          <Box sx={{ display: 'flex', alignItems: 'center', flexShrink: 0 }}>
            <UserAccountMenu />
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
            touchAction: 'pan-y',
            ...paneMotion,
          }}
          {...arenaSwipeHandlers}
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
              onOpenSanctuary={() => navigate('/anima-arena/sanctuary')}
            />
            </Box>
          )}

          {/* Campaign and combat are separate browser-history destinations. */}
          {beastSubTab === 'combat' && (
            <Box sx={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
            <Suspense fallback={<GameSectionLoading />}>
            <BeastArenaGame
              key={`${combatMode}-${selectedCampaignStageIdx}-${combatAiChallengeIdx}`}
              playerBeast={activeBeast || beasts[0]}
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
            <Box sx={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', px: { xs: 1, md: 1.5 }, pt: 1.5, pb: 2 }}>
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

          {beastSubTab === 'gacha' && (
            <Box sx={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', px: { xs: 1, md: 1.5 }, py: 1 }}>
              <Suspense fallback={<GameSectionLoading />}>
                <BeastGachaModal
                  open
                  fullScreenMode
                  resources={resources}
                  onResourcesUpdated={refreshData}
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
              activeBeast={activeBeast || beasts[0]}
              onSelectActiveBeast={setActiveBeast}
              team={teamSlots}
              onUpdateTeam={handleUpdateTeam}
              resources={resources}
              onRefreshData={refreshData}
              view="habitat"
              onOpenRoster={() => navigate('/anima-arena/beasts')}
              onOpenCampaign={() => navigate('/anima-arena')}
              onOpenSummon={() => navigate('/anima-arena/gacha')}
              onOpenCombat={() => openCombat(selectedCampaignStageIdx, 'pve')}
              onOpenPvp={() => navigate('/anima-arena/pvp')}
              onOpenSlither={goToSlither}
            />
            </Suspense>
            </Box>
          )}

          {beastSubTab === 'beasts' && (
            <Box sx={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
            <Suspense fallback={<GameSectionLoading />}>
            <BeastSanctuary
              beasts={beasts}
              activeBeast={activeBeast || beasts[0]}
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
                Bốn linh thú cấp 1 đã được triệu hồi cho bạn. Đội hình gồm Đấu Sĩ, Hộ Vệ, Hỗ Trợ và Xạ Thủ.
              </Typography>
              <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 1, mb: 1 }}>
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
                        {species?.role === 'fighter' ? 'Đấu sĩ' : species?.role === 'tank' ? 'Hộ vệ' : species?.role === 'ranged' ? 'Xạ thủ' : 'Trợ thủ'} · Cấp 1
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

          {/* Starter Claim Modal for Newbies with Animation & Beast Reveal */}
          <Dialog
            open={!starterClaimed}
            maxWidth={starterClaimStep === 'revealed' ? 'md' : 'xs'}
            fullWidth
            disableEscapeKeyDown
            PaperProps={{
              sx: {
                background: 'linear-gradient(135deg, #090e17 0%, #15102a 60%, #1a0b2e 100%)',
                border: starterClaimStep === 'revealed' ? '2px solid rgba(56, 189, 248, 0.6)' : '2px solid rgba(168, 85, 247, 0.6)',
                borderRadius: 3.5,
                p: { xs: 1.5, sm: 2.5 },
                color: '#f8fafc',
                textAlign: 'center',
                boxShadow: starterClaimStep === 'revealed' ? '0 0 50px rgba(56, 189, 248, 0.35)' : '0 0 50px rgba(168, 85, 247, 0.35)',
                transition: 'all 0.35s ease',
              },
            }}
          >
            {starterClaimStep === 'prompt' && (
              <>
                <DialogTitle sx={{ fontWeight: 900, fontSize: '1.35rem', color: '#c084fc', pb: 1 }}>
                  Chào mừng đến Anima Arena
                </DialogTitle>
                <DialogContent sx={{ px: { xs: 1, sm: 2 }, py: 1 }}>
                  <Typography variant="body2" sx={{ color: '#cbd5e1', mb: 2.5, lineHeight: 1.6 }}>
                    Nhận đội hình khởi đầu gồm <strong>4 thú cấp 1</strong>.
                  </Typography>
                  <Box
                    sx={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(4, 1fr)',
                      gap: 1,
                      mb: 3,
                      py: 2,
                      px: 1,
                      bgcolor: 'rgba(255, 255, 255, 0.04)',
                      borderRadius: 2.5,
                      border: '1px dashed rgba(168, 85, 247, 0.35)',
                    }}
                  >
                    <Box sx={{ textAlign: 'center' }}>
                      <Typography sx={{ fontSize: 30 }}>⚔️</Typography>
                      <Typography variant="caption" sx={{ color: '#f87171', fontWeight: 800, display: 'block', mt: 0.5 }}>Đấu Sĩ</Typography>
                    </Box>
                    <Box sx={{ textAlign: 'center' }}>
                      <Typography sx={{ fontSize: 30 }}>🛡️</Typography>
                      <Typography variant="caption" sx={{ color: '#60a5fa', fontWeight: 800, display: 'block', mt: 0.5 }}>Hộ Vệ</Typography>
                    </Box>
                    <Box sx={{ textAlign: 'center' }}>
                      <Typography sx={{ fontSize: 30 }}>💚</Typography>
                      <Typography variant="caption" sx={{ color: '#4ade80', fontWeight: 800, display: 'block', mt: 0.5 }}>Hỗ Trợ</Typography>
                    </Box>
                    <Box sx={{ textAlign: 'center' }}>
                      <Typography sx={{ fontSize: 30 }}>🏹</Typography>
                      <Typography variant="caption" sx={{ color: '#c084fc', fontWeight: 800, display: 'block', mt: 0.5 }}>Xạ Thủ</Typography>
                    </Box>
                  </Box>
                  <Button
                    variant="contained"
                    size="large"
                    fullWidth
                    onClick={handleStartSummon}
                    sx={{
                      py: 1.6,
                      fontSize: '1.05rem',
                      fontWeight: 900,
                      borderRadius: 2.5,
                      background: 'linear-gradient(90deg, #8b5cf6 0%, #ec4899 100%)',
                      boxShadow: '0 0 25px rgba(168, 85, 247, 0.55)',
                      textTransform: 'none',
                      '&:hover': {
                        background: 'linear-gradient(90deg, #7c3aed 0%, #db2777 100%)',
                        boxShadow: '0 0 35px rgba(236, 72, 153, 0.75)',
                      },
                    }}
                  >
                    Nhận 4 thú
                  </Button>
                </DialogContent>
              </>
            )}

            {starterClaimStep === 'summoning' && (
              <Box sx={{ py: 4, px: 2, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2.5 }}>
                <Box
                  sx={{
                    position: 'relative',
                    width: 120,
                    height: 120,
                    display: 'grid',
                    placeItems: 'center',
                  }}
                >
                  {/* Rotating Summon Magic Circle */}
                  <Box
                    sx={{
                      position: 'absolute',
                      inset: 0,
                      borderRadius: '50%',
                      border: '3px dashed #a855f7',
                      borderTopColor: '#ec4899',
                      borderRightColor: '#38bdf8',
                      borderBottomColor: '#facc15',
                      animation: 'summonSpin 2.4s linear infinite',
                      boxShadow: '0 0 30px rgba(168, 85, 247, 0.6)',
                    }}
                  />
                  <Box
                    sx={{
                      position: 'absolute',
                      inset: 12,
                      borderRadius: '50%',
                      border: '2px solid rgba(255, 255, 255, 0.15)',
                      animation: 'summonSpin 3.6s linear infinite reverse',
                    }}
                  />
                  <Typography sx={{ fontSize: 46, animation: 'pulseGlow 1.2s ease-in-out infinite' }}>
                    🔮
                  </Typography>
                </Box>

                <Box sx={{ width: '100%', maxWidth: 320 }}>
                  <Typography variant="h6" fontWeight={900} sx={{ color: '#f8fafc', mb: 0.5 }}>
                    {summonProgress < 40
                      ? 'Đang gọi thú…'
                      : summonProgress < 75
                        ? 'Đang tạo đội hình…'
                        : 'Sắp xong…'}
                  </Typography>
                  <Typography variant="caption" sx={{ color: '#cbd5e1', display: 'block', mb: 1.5 }}>
                    Đội hình gồm 2 thú trước, 2 thú sau.
                  </Typography>
                  <LinearProgress
                    variant="determinate"
                    value={summonProgress}
                    sx={{
                      height: 10,
                      borderRadius: 5,
                      bgcolor: 'rgba(255,255,255,0.08)',
                      '& .MuiLinearProgress-bar': {
                        background: 'linear-gradient(90deg, #8b5cf6 0%, #ec4899 50%, #38bdf8 100%)',
                        borderRadius: 5,
                      },
                    }}
                  />
                  <Typography variant="caption" sx={{ color: '#a855f7', fontWeight: 900, display: 'block', mt: 0.8 }}>
                    {summonProgress}%
                  </Typography>
                </Box>
              </Box>
            )}

            {starterClaimStep === 'revealed' && (
              <>
                <DialogTitle sx={{ fontWeight: 900, fontSize: { xs: '1.2rem', sm: '1.45rem' }, color: '#38bdf8', pb: 0.5 }}>
                  Đội hình sẵn sàng!
                </DialogTitle>
                <Typography variant="body2" sx={{ color: '#94a3b8', mb: 2 }}>
                  2 trước · 2 sau
                </Typography>
                <DialogContent sx={{ px: { xs: 0.5, sm: 1.5 }, py: 1 }}>
                  <Box
                    sx={{
                      display: 'grid',
                      gridTemplateColumns: { xs: 'repeat(2, 1fr)', sm: 'repeat(4, 1fr)' },
                      gap: { xs: 1.2, sm: 1.5 },
                      mb: 3,
                    }}
                  >
                    {starterRevealList.map((beast, idx) => {
                      const sp = BEAST_CATALOG[beast.speciesId] || BEAST_CATALOG.ember_lizard;
                      const elemCfg = ELEMENT_CONFIG[sp.element] || ELEMENT_CONFIG.nature;
                      const roleCfg = ROLE_CONFIG[sp.role] || ROLE_CONFIG.fighter;
                      const rarityCfg = RARITY_CONFIG[sp.rarity] || RARITY_CONFIG.Common;

                      return (
                        <Box
                          key={beast.instanceId}
                          sx={{
                            p: 1.2,
                            borderRadius: 2.5,
                            bgcolor: 'rgba(15, 23, 42, 0.85)',
                            border: `1.5px solid ${elemCfg.color}`,
                            boxShadow: `0 0 20px ${elemCfg.color}33`,
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            textAlign: 'center',
                            position: 'relative',
                            overflow: 'hidden',
                            animation: `cardPopIn 450ms cubic-bezier(0.34, 1.56, 0.64, 1) ${idx * 120}ms backwards`,
                          }}
                        >
                          {/* Role Pill */}
                          <Box
                            sx={{
                              alignSelf: 'stretch',
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              mb: 0.5,
                              px: 0.8,
                              py: 0.2,
                              borderRadius: 1,
                              bgcolor: 'rgba(255,255,255,0.06)',
                            }}
                          >
                            <Typography variant="caption" sx={{ color: roleCfg.color, fontWeight: 900, fontSize: '0.68rem' }}>
                              {roleCfg.icon} {roleCfg.label}
                            </Typography>
                            <Typography variant="caption" sx={{ color: '#eab308', fontWeight: 900, fontSize: '0.65rem' }}>
                              ★ 1
                            </Typography>
                          </Box>

                          {/* 3D Visual */}
                          <Box sx={{ my: 0.5, height: 78, display: 'grid', placeItems: 'center' }}>
                            <MythicBeastVisual
                              speciesId={beast.speciesId}
                              element={sp.element}
                              stage={sp.stage}
                              level={beast.level}
                              rarity={sp.rarity}
                              isShiny={beast.isShiny}
                              variant={beast.variant}
                              size={78}
                            />
                          </Box>

                          {/* Beast Name & Element */}
                          <Typography
                            variant="subtitle2"
                            fontWeight={900}
                            sx={{
                              color: '#f8fafc',
                              fontSize: '0.85rem',
                              lineHeight: 1.2,
                              whiteSpace: 'nowrap',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              maxWidth: '100%',
                            }}
                          >
                            {beast.nickname || sp.name}
                          </Typography>
                          <Typography variant="caption" sx={{ color: elemCfg.color, fontWeight: 800, fontSize: '0.68rem' }}>
                            {elemCfg.icon} {elemCfg.label} · {rarityCfg.label}
                          </Typography>

                          {/* Stats Preview */}
                          <Box
                            sx={{
                              mt: 1,
                              pt: 0.8,
                              borderTop: '1px solid rgba(255,255,255,0.08)',
                              width: '100%',
                              display: 'grid',
                              gridTemplateColumns: 'repeat(3, 1fr)',
                              gap: 0.3,
                              fontSize: '0.65rem',
                            }}
                          >
                            <Box>
                              <Typography variant="caption" sx={{ color: '#94a3b8', fontSize: '0.6rem', display: 'block' }}>HP</Typography>
                              <Typography variant="caption" sx={{ color: '#4ade80', fontWeight: 800 }}>{sp.baseStats.hp}</Typography>
                            </Box>
                            <Box>
                              <Typography variant="caption" sx={{ color: '#94a3b8', fontSize: '0.6rem', display: 'block' }}>Công</Typography>
                              <Typography variant="caption" sx={{ color: '#f87171', fontWeight: 800 }}>{sp.baseStats.atk}</Typography>
                            </Box>
                            <Box>
                              <Typography variant="caption" sx={{ color: '#94a3b8', fontSize: '0.6rem', display: 'block' }}>Thủ</Typography>
                              <Typography variant="caption" sx={{ color: '#60a5fa', fontWeight: 800 }}>{sp.baseStats.def}</Typography>
                            </Box>
                          </Box>
                        </Box>
                      );
                    })}
                  </Box>

                  <Button
                    variant="contained"
                    size="large"
                    fullWidth
                    onClick={handleConfirmStarterRoster}
                    sx={{
                      py: 1.6,
                      fontSize: '1.05rem',
                      fontWeight: 900,
                      borderRadius: 2.5,
                      background: 'linear-gradient(90deg, #0284c7 0%, #38bdf8 50%, #22c55e 100%)',
                      boxShadow: '0 0 28px rgba(56, 189, 248, 0.55)',
                      textTransform: 'none',
                      color: '#082f49',
                      '&:hover': {
                        background: 'linear-gradient(90deg, #0369a1 0%, #0284c7 50%, #16a34a 100%)',
                        color: '#f8fafc',
                        boxShadow: '0 0 35px rgba(56, 189, 248, 0.75)',
                      },
                    }}
                  >
                    ⚔️ Tiếp Nhận Đội Hình · Xuất Trận Ngay!
                  </Button>
                </DialogContent>
              </>
            )}
          </Dialog>

          <GameGuidelineModal open={guidelineOpen} onClose={() => setGuidelineOpen(false)} />
          <DailyCheckInModal
            open={checkInOpen}
            onClose={() => setCheckInOpen(false)}
            onClaimed={handleCheckInClaimed}
          />

          {/* Season Full Wipe & Welcome Modal */}
          <Dialog open={Boolean(fullResetResult)} onClose={() => setFullResetResult(null)} maxWidth="xs" fullWidth>
            <DialogTitle sx={{ textAlign: 'center', pb: 1, fontWeight: 900, fontSize: '1.15rem' }}>
                Mùa giải mới
            </DialogTitle>
            <DialogContent sx={{ textAlign: 'center' }}>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                Mùa giải mới bắt đầu với cùng tài nguyên và 4 thú cấp 1.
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
                4 thú cấp 1 · {MAX_STAMINA} thể lực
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
                Bắt đầu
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
      <style>{`
        @keyframes summonSpin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
        @keyframes pulseGlow {
          0%, 100% { transform: scale(1); filter: drop-shadow(0 0 10px rgba(168,85,247,0.5)); }
          50% { transform: scale(1.12); filter: drop-shadow(0 0 25px rgba(236,72,153,0.9)); }
        }
        @keyframes cardPopIn {
          0% { opacity: 0; transform: scale(0.6) translateY(24px); }
          100% { opacity: 1; transform: scale(1) translateY(0); }
        }
      `}</style>
    </Box>
  );
}

export default AnimaArenaPage;
