import { lazy, Suspense } from 'react';
import { Box, Typography } from '@mui/material';
import { CAMPAIGN_STAGES } from '../../data/campaignStages';
import CampaignIslandMap from '../CampaignIslandMap';
import type { PlayerBeast } from '../../types/beast.types';
import type { beastInventoryService } from '../../services/beastInventoryService';
import type { AnimaArenaTab } from '../../arenaTabs';
import { arenaPalette } from '../../arenaPalette';

type ArenaResources = ReturnType<typeof beastInventoryService.getResources>;

const BeastArenaGame = lazy(() =>
  import('../BeastArenaGame').then((m) => ({ default: m.BeastArenaGame }))
);
const BeastSanctuary = lazy(() =>
  import('../BeastSanctuary').then((m) => ({ default: m.BeastSanctuary }))
);
const BeastGachaModal = lazy(() =>
  import('../BeastGachaModal').then((m) => ({ default: m.BeastGachaModal }))
);
const RealtimePvpPanel = lazy(() =>
  import('../RealtimePvpPanel').then((m) => ({ default: m.RealtimePvpPanel }))
);

export function GameSectionLoading() {
  return (
    <Box
      role="status"
      aria-live="polite"
      sx={{
        flex: 1,
        minHeight: 240,
        height: '100%',
        display: 'grid',
        placeItems: 'center',
        color: arenaPalette.loadingText,
      }}
    >
      <Typography variant="body2">Đang tải…</Typography>
    </Box>
  );
}

export interface ArenaTabViewportProps {
  activeTab: AnimaArenaTab;
  selectedCampaignStageIdx: number;
  unlockedThroughIdx: number;
  combatMode: 'pve' | 'ai';
  combatAiChallengeIdx: number;
  beasts: PlayerBeast[];
  teamSlots: (PlayerBeast | null)[];
  team: PlayerBeast[];
  activeBeast: PlayerBeast | null;
  resources: ArenaResources;
  onSelectCampaignStage: (idx: number) => void;
  onOpenCombat: (stageIdx: number, mode?: 'pve' | 'ai', aiChallengeIdx?: number) => void;
  onNavigate: (path: string) => void;
  onSelectActiveBeast: (beast: PlayerBeast) => void;
  onUpdateTeam: (teamIds: string[]) => void;
  onRefreshData: () => void;
  onOpenGachaModal: () => void;
  onGoToSlither: () => void;
}

export function ArenaTabViewport({
  activeTab,
  selectedCampaignStageIdx,
  unlockedThroughIdx,
  combatMode,
  combatAiChallengeIdx,
  beasts,
  teamSlots,
  team,
  activeBeast,
  resources,
  onSelectCampaignStage,
  onOpenCombat,
  onNavigate,
  onSelectActiveBeast,
  onUpdateTeam,
  onRefreshData,
  onOpenGachaModal,
  onGoToSlither,
}: ArenaTabViewportProps) {
  switch (activeTab) {
    case 'campaign':
      return (
        <Box sx={{ flex: 1, minHeight: 0 }}>
          <CampaignIslandMap
            nodes={CAMPAIGN_STAGES}
            selectedNodeId={selectedCampaignStageIdx}
            unlockedThroughId={unlockedThroughIdx}
            onSelectNode={onSelectCampaignStage}
            onStartStage={onOpenCombat}
            team={team}
            onOpenSanctuary={() => onNavigate('/anima-arena/sanctuary')}
          />
        </Box>
      );

    case 'combat':
      return (
        <Box sx={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
          <Suspense fallback={<GameSectionLoading />}>
            <BeastArenaGame
              key={`${combatMode}-${selectedCampaignStageIdx}-${combatAiChallengeIdx}`}
              playerBeast={activeBeast || beasts[0]}
              team={team}
              onSwitchActiveBeast={onSelectActiveBeast}
              resources={resources}
              onResourcesUpdated={onRefreshData}
              onOpenGacha={onOpenGachaModal}
              initialStageIdx={selectedCampaignStageIdx}
              initialAiChallengeIdx={combatAiChallengeIdx}
              initialMode={combatMode}
              onBackToCampaign={() => onNavigate('/anima-arena')}
              onContinueToStage={(stageIdx, mode = 'pve') =>
                onOpenCombat(stageIdx, mode, combatAiChallengeIdx)
              }
              onCombatRouteChange={({ mode, stageIdx, aiChallengeIdx }) =>
                onOpenCombat(stageIdx, mode, aiChallengeIdx)
              }
            />
          </Suspense>
        </Box>
      );

    case 'pvp':
      return (
        <Box
          sx={{
            flex: 1,
            minHeight: 0,
            display: 'flex',
            flexDirection: 'column',
            px: { xs: 1, md: 1.5 },
            pt: 1.5,
            pb: 2,
          }}
        >
          <Suspense fallback={<GameSectionLoading />}>
            <RealtimePvpPanel
              onOpenAiChallenges={() => onOpenCombat(selectedCampaignStageIdx, 'ai')}
              beasts={beasts}
              team={teamSlots}
              onUpdateTeam={onUpdateTeam}
            />
          </Suspense>
        </Box>
      );

    case 'gacha':
      return (
        <Box
          sx={{
            flex: 1,
            minHeight: 0,
            display: 'flex',
            flexDirection: 'column',
            px: { xs: 1, md: 1.5 },
            py: 1,
          }}
        >
          <Suspense fallback={<GameSectionLoading />}>
            <BeastGachaModal
              open
              fullScreenMode
              resources={resources}
              onResourcesUpdated={onRefreshData}
            />
          </Suspense>
        </Box>
      );

    case 'sanctuary':
      return (
        <Box sx={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
          <Suspense fallback={<GameSectionLoading />}>
            <BeastSanctuary
              beasts={beasts}
              activeBeast={activeBeast || beasts[0]}
              onSelectActiveBeast={onSelectActiveBeast}
              team={teamSlots}
              onUpdateTeam={onUpdateTeam}
              resources={resources}
              onRefreshData={onRefreshData}
              view="habitat"
              onOpenRoster={() => onNavigate('/anima-arena/beasts')}
              onOpenCampaign={() => onNavigate('/anima-arena')}
              onOpenSummon={() => onNavigate('/anima-arena/gacha')}
              onOpenCombat={() => onOpenCombat(selectedCampaignStageIdx, 'pve')}
              onOpenPvp={() => onNavigate('/anima-arena/pvp')}
              onOpenSlither={onGoToSlither}
            />
          </Suspense>
        </Box>
      );

    case 'beasts':
      return (
        <Box sx={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
          <Suspense fallback={<GameSectionLoading />}>
            <BeastSanctuary
              beasts={beasts}
              activeBeast={activeBeast || beasts[0]}
              onSelectActiveBeast={onSelectActiveBeast}
              team={teamSlots}
              onUpdateTeam={onUpdateTeam}
              resources={resources}
              onRefreshData={onRefreshData}
              view="roster"
            />
          </Suspense>
        </Box>
      );
  }
}
