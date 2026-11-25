import React from 'react';
import { Box, Button, Chip, Paper, Stack, Tab, Tabs, useMediaQuery } from '@mui/material';
import { useTheme } from '@mui/material/styles';
import { ContentCopy as ContentCopyIcon } from '@mui/icons-material';
import type { HCSocketAccessoryId } from '../theme';
import type { HCMapId, HCRoomPlayer } from '../types';
import {
  buildDisplayRoster,
  canStartLobbyMatch,
} from './lobby-settings/lobbySettingsUtils';
import { LobbyCharacterPanel } from './lobby-settings/LobbyCharacterPanel';
import { LobbyMatchRulesSection } from './lobby-settings/LobbyMatchRulesSection';
import { LobbyRosterSection } from './lobby-settings/LobbyRosterSection';

export {
  ARENA_MAP_IDS,
  BOT_DIFFICULTY_OPTIONS,
  PLUSHIE_SKILLS,
  ROOM_MODE_OPTIONS,
  ROUND_COUNT_OPTIONS,
  ROUND_DURATION_OPTIONS,
  buildDisplayRoster,
  canStartLobbyMatch,
  getMapHazardBadge,
  getPlushieStatBars,
  pickRandomPlushieLoadout,
  type PlushieStatBars,
} from './lobby-settings/lobbySettingsUtils';

export interface LobbySettingsPanelProps {
  vi: boolean;
  isHost: boolean;
  isLocalBotRoom: boolean;
  busy: string | null;
  meId: string | null;
  maxPlayers: number;
  players: HCRoomPlayer[];
  myReady: boolean;
  myTeamId: number | null;
  selectedPlushieId: string;
  selectedColor: string | null;
  selectedAccessory: HCSocketAccessoryId;
  selectedMapId: HCMapId;
  teamMode: boolean;
  botCount: number;
  botDifficulty: string;
  mobileTab: 'character' | 'match';
  roomCode?: string;
  roundDurationSec?: number;
  onMobileTabChange: (tab: 'character' | 'match') => void;
  onSelectPlushie: (id: string) => void;
  onSelectColor: (color: string | null) => void;
  onSelectAccessory: (acc: HCSocketAccessoryId) => void;
  onSelectMap: (mapId: HCMapId) => void;
  onSelectRoundDuration?: (sec: number) => void;
  onToggleTeamMode: (enabled: boolean) => void;
  onSelectTeam: (teamId: number | null) => void;
  onConfigureBots: (count: number, difficulty: string) => void;
  onStart: () => void;
  onReady: (ready: boolean) => void;
}

export function LobbySettingsPanel(props: LobbySettingsPanelProps): React.JSX.Element {
  const {
    vi, isHost, isLocalBotRoom, busy, meId, maxPlayers, players, myReady, myTeamId,
    selectedPlushieId, selectedColor, selectedAccessory, selectedMapId,
    teamMode, botCount, botDifficulty,
    mobileTab, roomCode, roundDurationSec = 90,
    onMobileTabChange, onSelectPlushie, onSelectColor, onSelectAccessory,
    onSelectMap, onSelectRoundDuration, onToggleTeamMode,
    onSelectTeam, onConfigureBots, onStart, onReady,
  } = props;

  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const isDesktop = useMediaQuery(theme.breakpoints.up('md'), { defaultMatches: true });
  const [copiedCode, setCopiedCode] = React.useState(false);

  const panelSx = {
    borderRadius: '18px',
    backdropFilter: 'blur(14px)',
    backgroundColor: isDark ? 'rgba(7, 11, 20, 0.84)' : 'rgba(255, 255, 255, 0.90)',
    border: isDark ? '1px solid rgba(255, 255, 255, 0.12)' : '1px solid rgba(203, 213, 225, 0.85)',
    boxShadow: isDark ? '0 16px 40px rgba(0, 0, 0, 0.42)' : '0 16px 40px rgba(15, 23, 42, 0.12)',
  };

  const canEdit = isHost || isLocalBotRoom;
  const roster = buildDisplayRoster(players, botCount, teamMode).slice(0, 8);
  const canStart = canStartLobbyMatch(players, botCount, isLocalBotRoom);

  const primaryActionButton = isHost ? (
    <Button
      data-testid="bonkimals-start-match-btn"
      variant="contained"
      size="large"
      fullWidth
      onClick={onStart}
      disabled={busy !== null || (!isLocalBotRoom && !canStart)}
      sx={{ borderRadius: '999px', fontWeight: 900, py: { xs: 0.8, md: 0.95 } }}
    >
      {vi ? 'Bắt đầu trận (Đua 3 👑)' : 'Start match (First to 3 👑)'}
    </Button>
  ) : (
    <Button
      data-testid="bonkimals-ready-btn"
      variant="contained"
      size="large"
      fullWidth
      onClick={() => onReady(!myReady)}
      disabled={busy !== null}
      sx={{ borderRadius: '999px', fontWeight: 900, py: { xs: 0.8, md: 0.95 } }}
    >
      {myReady ? (vi ? 'Hủy Sẵn Sàng' : 'Cancel Ready') : (vi ? 'Sẵn Sàng (Đua 3 👑)' : 'Ready Up (First to 3 👑)')}
    </Button>
  );

  return (
    <Box
      sx={{
        position: 'absolute',
        inset: 0,
        zIndex: 3,
        pointerEvents: 'none',
        display: 'flex',
        flexDirection: { xs: 'column', md: 'row' },
        justifyContent: { xs: 'flex-end', md: 'space-between' },
        alignItems: { xs: 'stretch', md: 'center' },
        px: { xs: 1, sm: 2.5 },
        pt: { xs: 7, md: 8 },
        pb: { xs: 1.25, md: 2.5 },
        gap: 1,
      }}
    >
      {/* Mobile Tab Bar */}
      <Box sx={{ display: { xs: 'flex', md: 'none' }, justifyContent: 'center', pointerEvents: 'auto' }}>
        <Paper elevation={0} sx={{ ...panelSx, borderRadius: '999px', px: 0.75 }}>
          <Tabs
            value={mobileTab}
            onChange={(_, val: 'character' | 'match') => onMobileTabChange(val)}
            sx={{ minHeight: 34, '& .MuiTab-root': { minHeight: 34, py: 0.4, fontWeight: 800, fontSize: '0.76rem' } }}
          >
            <Tab value="character" label={vi ? 'Thú bông' : 'Plushie'} />
            <Tab value="match" label={vi ? 'Võ đài' : 'Arena'} />
          </Tabs>
        </Paper>
      </Box>

      {/* Left Dock: Species + Swatches + Accessories (center 3D Party Lineup stays wide open!) */}
      <LobbyCharacterPanel
        vi={vi}
        panelSx={panelSx}
        visibleOnMobile={mobileTab === 'character'}
        selectedPlushieId={selectedPlushieId}
        selectedColor={selectedColor}
        selectedAccessory={selectedAccessory}
        onSelectPlushie={onSelectPlushie}
        onSelectColor={onSelectColor}
        onSelectAccessory={onSelectAccessory}
      />

      {/* Right Dock: 4 Signature Arena Cards + Bots + Roster + Start/Ready */}
      <Paper
        elevation={0}
        sx={{
          ...panelSx,
          width: { xs: '100%', md: 316 },
          maxHeight: { xs: '30dvh', md: 'calc(100dvh - 104px)' },
          overflowY: 'auto',
          overflowX: 'hidden',
          p: { xs: 1.1, md: 1.5 },
          pointerEvents: 'auto',
          display: { xs: mobileTab === 'match' ? 'flex' : 'none', md: 'flex' },
          flexDirection: 'column',
          gap: 0.85,
        }}
      >
        <Stack direction="row" alignItems="center" justifyContent="space-between" spacing={1}>
          <Chip
            size="small"
            color="primary"
            data-testid="bonkimals-arena-mode-badge"
            label={vi ? '👑 Last Stand · Đua 3 Vương Miện' : '👑 Last Stand · First to 3'}
            sx={{ fontWeight: 900, fontSize: '0.72rem' }}
          />
          {roomCode && (
            <Button
              size="small"
              variant="outlined"
              data-testid="lobby-copy-room-code"
              startIcon={<ContentCopyIcon sx={{ fontSize: 13 }} />}
              onClick={() => {
                void navigator.clipboard?.writeText(roomCode);
                setCopiedCode(true);
                window.setTimeout(() => setCopiedCode(false), 1500);
              }}
              sx={{ borderRadius: '999px', fontWeight: 800, fontSize: '0.68rem', py: 0.2, px: 1 }}
            >
              {copiedCode ? (vi ? 'Đã chép!' : 'Copied!') : roomCode}
            </Button>
          )}
        </Stack>

        <LobbyMatchRulesSection
          vi={vi}
          canEdit={canEdit}
          isLocalBotRoom={isLocalBotRoom}
          selectedMapId={selectedMapId}
          roundDurationSec={roundDurationSec}
          teamMode={teamMode}
          myTeamId={myTeamId}
          botCount={botCount}
          botDifficulty={botDifficulty}
          onSelectMap={onSelectMap}
          onSelectRoundDuration={onSelectRoundDuration}
          onToggleTeamMode={onToggleTeamMode}
          onSelectTeam={onSelectTeam}
          onConfigureBots={onConfigureBots}
        />

        <LobbyRosterSection
          vi={vi}
          meId={meId}
          maxPlayers={maxPlayers}
          selectedPlushieId={selectedPlushieId}
          roster={roster}
        />

        {isDesktop && primaryActionButton}
      </Paper>

      {/* Always-visible Sticky Bottom Start/Ready Bar on Mobile (< md) */}
      {!isDesktop && (
        <Paper
          elevation={0}
          sx={{
            ...panelSx,
            borderRadius: '999px',
            p: 0.65,
            pointerEvents: 'auto',
            width: '100%',
          }}
        >
          {primaryActionButton}
        </Paper>
      )}
    </Box>
  );
}
