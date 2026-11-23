import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Box, useMediaQuery } from '@mui/material';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '@/lib/auth-context';
import { api, getAccessToken } from '@/services/api';
import { useSwipeGesture } from '@/hooks/useSwipeGesture';
import { resolveTrainerName } from '@/features/anima-arena/guest-auth';
import { onAccountSaveApplied } from '@/features/anima-arena/services/animaCloudSync';
import { CAMPAIGN_STAGES } from '@/features/anima-arena/data/campaignStages';
import {
  beastInventoryService,
  type FullDeployResetResult,
  type LevelSquishResult,
} from '@/features/anima-arena/services/beastInventoryService';
import type { PlayerBeast } from '@/features/anima-arena/types/beast.types';
import { GROUND_DIFF_URL } from '@/features/anima-arena/services/groundAssets';
import { hasSuitableBeastModel } from '@/features/anima-arena/services/beastModelCatalog';
import { GameGuidelineModal } from '@/features/anima-arena/components/GameGuidelineModal';
import { DailyCheckInModal } from '@/features/anima-arena/components/DailyCheckInModal';
import {
  ANIMA_ARENA_TABS,
  LAST_BEAST_PATH_KEY,
  buildCombatRoute,
  clampStageIdx,
  getArenaTabPath,
  isBeastArenaPath,
  isSlitherPath,
  resolveArenaTab,
  type AnimaArenaTab,
} from '@/features/anima-arena/arenaTabs';
import { ArenaHudBar } from '@/features/anima-arena/components/shell/ArenaHudBar';
import {
  ArenaTabViewport,
  GameSectionLoading,
} from '@/features/anima-arena/components/shell/ArenaTabViewport';
import { StarterClaimDialog } from '@/features/anima-arena/components/shell/StarterClaimDialog';
import { ArenaLifecycleDialogs } from '@/features/anima-arena/components/shell/ArenaLifecycleDialogs';

const BeastGachaModal = lazy(() =>
  import('@/features/anima-arena/components/BeastGachaModal').then((m) => ({ default: m.BeastGachaModal }))
);
const SlitherArena = lazy(() =>
  import('@/features/anima-arena/components/SlitherArena').then((m) => ({ default: m.SlitherArena }))
);

function filterValidTeamSlots(slots: (PlayerBeast | null)[]) {
  return slots.map((beast) => (beast && hasSuitableBeastModel(beast.speciesId) ? beast : null));
}

export function AnimaArenaPage() {
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const reduceMotion = useMediaQuery('(prefers-reduced-motion: reduce)');
  const isSlither = isSlitherPath(location.pathname);
  const beastSubTab = resolveArenaTab(location.pathname);

  const unlockedStageIdx = beastInventoryService.getUnlockedStageIdx();
  const stageParam = searchParams.get('stage');
  const requestedStageIdx = stageParam === null ? Number.NaN : Number(stageParam);
  const initialStageIdx = clampStageIdx(
    requestedStageIdx,
    unlockedStageIdx,
    CAMPAIGN_STAGES.length
  );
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
    setSelectedCampaignStageIdx(safeStageIdx);
    navigate(buildCombatRoute(safeStageIdx, mode, aiChallengeIdx));
  };

  const goToGameSection = (section: AnimaArenaTab) => {
    if (section === 'combat') {
      openCombat(selectedCampaignStageIdx, combatMode, combatAiChallengeIdx);
      return;
    }
    navigate(getArenaTabPath(section));
  };

  const currentTabIndex = ANIMA_ARENA_TABS.indexOf(beastSubTab);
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
    '@keyframes arenaModeIn': { from: { opacity: 0 }, to: { opacity: 1 } },
    animation: reduceMotion ? 'none' : 'arenaModeIn 220ms cubic-bezier(0.22, 1, 0.36, 1)',
  };

  // Inventory, Team & Resources — season wipe must run before reading beasts
  const [fullResetResult, setFullResetResult] = useState<FullDeployResetResult | null>(() => {
    const result = beastInventoryService.checkAndApplyFullDeployReset();
    return result.migrated ? result : null;
  });
  const [starterWelcomeBeasts, setStarterWelcomeBeasts] = useState<PlayerBeast[] | null>(() =>
    beastInventoryService.consumeStarterWelcome(Boolean(fullResetResult))
  );
  const [starterClaimed, setStarterClaimed] = useState<boolean>(() =>
    beastInventoryService.hasClaimedStarterBeasts()
  );
  const [starterClaimStep, setStarterClaimStep] = useState<'prompt' | 'summoning' | 'revealed'>('prompt');
  const [starterRevealList, setStarterRevealList] = useState<PlayerBeast[]>([]);
  const [summonProgress, setSummonProgress] = useState(0);
  const [beasts, setBeasts] = useState<PlayerBeast[]>(() => beastInventoryService.getBeasts());
  const [teamSlots, setTeamSlots] = useState<(PlayerBeast | null)[]>(() =>
    filterValidTeamSlots(beastInventoryService.getActiveTeamSlots())
  );
  const team = teamSlots.filter((beast): beast is PlayerBeast => Boolean(beast));
  const [activeBeast, setActiveBeast] = useState<PlayerBeast | null>(
    () => beastInventoryService.getActiveTeam()[0] || beastInventoryService.getBeasts()[0] || null
  );
  const [resources, setResources] = useState(() => beastInventoryService.getResources());
  const [isGachaOpen, setIsGachaOpen] = useState(false);
  const [guidelineOpen, setGuidelineOpen] = useState(false);
  const [checkInOpen, setCheckInOpen] = useState(false);
  const [checkInStatus, setCheckInStatus] = useState(() => beastInventoryService.getDailyCheckInStatus());
  const [squishResult, setSquishResult] = useState<LevelSquishResult | null>(null);
  const summonTimerRef = useRef<number | null>(null);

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

  useEffect(() => {
    resolveTrainerName(user?.displayName);
  }, [user?.id, user?.displayName]);

  useEffect(
    () =>
      onAccountSaveApplied(() => {
        const nextBeasts = beastInventoryService.getBeasts();
        const nextTeam = beastInventoryService.getActiveTeam();
        setBeasts(nextBeasts);
        setTeamSlots(filterValidTeamSlots(beastInventoryService.getActiveTeamSlots()));
        setResources(beastInventoryService.getResources());
        setActiveBeast(
          (current) =>
            (current ? nextBeasts.find((beast) => beast.instanceId === current.instanceId) : null) ||
            nextTeam[0] ||
            nextBeasts[0] ||
            null
        );
      }),
    []
  );

  useEffect(() => {
    const resetRes = beastInventoryService.checkAndApplyLevelResetLv1();
    if (resetRes.migrated && resetRes.totalReducedLevels > 0) {
      setSquishResult(resetRes);
      setBeasts(beastInventoryService.getBeasts());
      setTeamSlots(filterValidTeamSlots(beastInventoryService.getActiveTeamSlots()));
      setResources(beastInventoryService.getResources());
      return;
    }
    const squish = beastInventoryService.checkAndApplyLevelSquish();
    if (squish.migrated && squish.totalReducedLevels > 0) {
      setSquishResult(squish);
      setBeasts(beastInventoryService.getBeasts());
      setTeamSlots(filterValidTeamSlots(beastInventoryService.getActiveTeamSlots()));
      setResources(beastInventoryService.getResources());
    }
  }, []);

  useEffect(() => {
    return () => {
      if (summonTimerRef.current !== null) {
        window.clearInterval(summonTimerRef.current);
      }
    };
  }, []);

  const handleCheckInClaimed = () => {
    setResources(beastInventoryService.getResources());
    setCheckInStatus(beastInventoryService.getDailyCheckInStatus());
  };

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
      const progress = Math.min(100, Math.round(((Date.now() - startTime) / duration) * 100));
      setSummonProgress(progress);
      if (progress >= 100) {
        if (summonTimerRef.current !== null) {
          window.clearInterval(summonTimerRef.current);
          summonTimerRef.current = null;
        }
        const starters = beastInventoryService.claimStarterBeasts();
        setStarterRevealList(starters);
        setBeasts(starters);
        setTeamSlots(filterValidTeamSlots(beastInventoryService.getActiveTeamSlots()));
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

  const refreshData = () => {
    const nextBeasts = beastInventoryService.getBeasts();
    setBeasts(nextBeasts);
    const nextTeam = beastInventoryService.getActiveTeam();
    setTeamSlots(filterValidTeamSlots(beastInventoryService.getActiveTeamSlots()));
    const updatedActive =
      (activeBeast ? nextBeasts.find((b) => b.instanceId === activeBeast.instanceId) : null) ||
      nextTeam[0] ||
      nextBeasts[0] ||
      null;
    setActiveBeast(updatedActive);
    setResources(beastInventoryService.getResources());
  };

  const handleUpdateTeam = (teamIds: string[]) => {
    beastInventoryService.saveActiveTeam(teamIds);
    const newTeam = beastInventoryService.getActiveTeam();
    setTeamSlots(filterValidTeamSlots(beastInventoryService.getActiveTeamSlots()));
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
      <ArenaHudBar
        isSlither={isSlither}
        activeTab={beastSubTab}
        resources={resources}
        canClaimCheckIn={checkInStatus.canClaim}
        onSelectTab={goToGameSection}
        onGoToBeast={goToBeast}
        onGoToSlither={goToSlither}
        onOpenCheckIn={() => setCheckInOpen(true)}
        onOpenGuideline={() => setGuidelineOpen(true)}
      />

      {!isSlither && (
        <Box
          key="beast-mode"
          sx={{
            flex: 1,
            minHeight: 0,
            overflow:
              beastSubTab === 'campaign' ||
              beastSubTab === 'combat' ||
              beastSubTab === 'sanctuary' ||
              beastSubTab === 'beasts'
                ? 'hidden'
                : 'auto',
            px:
              beastSubTab === 'combat' || beastSubTab === 'sanctuary' || beastSubTab === 'pvp'
                ? 0
                : { xs: 1, md: 1.5 },
            py: beastSubTab === 'combat' || beastSubTab === 'sanctuary' ? 0 : 1,
            display: 'flex',
            flexDirection: 'column',
            touchAction: 'pan-y',
            ...paneMotion,
          }}
          {...arenaSwipeHandlers}
        >
          <ArenaTabViewport
            activeTab={beastSubTab}
            selectedCampaignStageIdx={selectedCampaignStageIdx}
            unlockedThroughIdx={unlockedThroughIdx}
            combatMode={combatMode}
            combatAiChallengeIdx={combatAiChallengeIdx}
            beasts={beasts}
            teamSlots={teamSlots}
            team={team}
            activeBeast={activeBeast}
            resources={resources}
            onSelectCampaignStage={setSelectedCampaignStageIdx}
            onOpenCombat={openCombat}
            onNavigate={navigate}
            onSelectActiveBeast={setActiveBeast}
            onUpdateTeam={handleUpdateTeam}
            onRefreshData={refreshData}
            onOpenGachaModal={() => setIsGachaOpen(true)}
            onGoToSlither={goToSlither}
          />

          <Suspense fallback={null}>
            <BeastGachaModal
              open={isGachaOpen}
              onClose={() => setIsGachaOpen(false)}
              resources={resources}
              onResourcesUpdated={refreshData}
            />
          </Suspense>

          <ArenaLifecycleDialogs
            starterWelcomeBeasts={starterWelcomeBeasts}
            squishResult={squishResult}
            fullResetResult={fullResetResult}
            onCloseStarterWelcome={() => setStarterWelcomeBeasts(null)}
            onCloseSquish={() => setSquishResult(null)}
            onCloseFullReset={() => setFullResetResult(null)}
          />

          <StarterClaimDialog
            open={!starterClaimed}
            step={starterClaimStep}
            summonProgress={summonProgress}
            revealList={starterRevealList}
            onStartSummon={handleStartSummon}
            onConfirmRoster={() => {
              setStarterClaimed(true);
              setStarterClaimStep('prompt');
            }}
          />

          <GameGuidelineModal open={guidelineOpen} onClose={() => setGuidelineOpen(false)} />
          <DailyCheckInModal
            open={checkInOpen}
            onClose={() => setCheckInOpen(false)}
            onClaimed={handleCheckInClaimed}
          />
        </Box>
      )}

      {isSlither && (
        <Box
          key="slither-mode"
          sx={{
            flex: 1,
            minHeight: 0,
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column',
            ...paneMotion,
          }}
        >
          <Suspense fallback={<GameSectionLoading />}>
            <SlitherArena />
          </Suspense>
        </Box>
      )}
    </Box>
  );
}

export default AnimaArenaPage;
