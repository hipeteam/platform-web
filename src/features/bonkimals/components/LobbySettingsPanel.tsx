import React from 'react';
import { Box, Button, Chip, Paper, Stack, Tab, Tabs } from '@mui/material';
import { useTheme } from '@mui/material/styles';
import { ContentCopy as ContentCopyIcon } from '@mui/icons-material';
import type { PlushieMeshStyle } from '../three/plushie3DBuilder';
import type { HCSocketAccessoryId } from '../theme';
import type { HCMapId, HCRoomModeChoice, HCRoomPlayer } from '../types';
import {
  type LobbyPreset,
  buildDisplayRoster,
  canStartLobbyMatch,
} from './lobby-settings/lobbySettingsUtils';
import { LobbyCharacterPanel } from './lobby-settings/LobbyCharacterPanel';
import { LobbyPresetsSection } from './lobby-settings/LobbyPresetsSection';
import { LobbyMatchRulesSection } from './lobby-settings/LobbyMatchRulesSection';
import { LobbyRosterSection } from './lobby-settings/LobbyRosterSection';

export {
  ARENA_MAP_IDS,
  BOT_DIFFICULTY_OPTIONS,
  DEFAULT_LOBBY_PRESET,
  LOBBY_PRESET_STORAGE_KEY,
  PLUSHIE_SKILLS,
  ROOM_MODE_OPTIONS,
  ROUND_COUNT_OPTIONS,
  ROUND_DURATION_OPTIONS,
  buildDisplayRoster,
  canStartLobbyMatch,
  getMapHazardBadge,
  getPlushieStatBars,
  pickRandomPlushieLoadout,
  type LobbyPreset,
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
  selectedLobbyMode: HCRoomModeChoice;
  selectedMapId: HCMapId;
  teamMode: boolean;
  botCount: number;
  botDifficulty: string;
  skillsEnabled: boolean;
  meshStyle: PlushieMeshStyle;
  reducedMotion: boolean;
  mobileTab: 'character' | 'match';
  roomCode?: string;
  maxRounds?: number;
  roundDurationSec?: number;
  chaosEnabled?: boolean;
  onMobileTabChange: (tab: 'character' | 'match') => void;
  onSelectPlushie: (id: string) => void;
  onSelectColor: (color: string | null) => void;
  onSelectAccessory: (acc: HCSocketAccessoryId) => void;
  onSelectMode: (mode: HCRoomModeChoice) => void;
  onSelectMap: (mapId: HCMapId) => void;
  onSelectMaxRounds?: (rounds: number) => void;
  onSelectRoundDuration?: (sec: number) => void;
  onToggleChaos?: (enabled: boolean) => void;
  onToggleTeamMode: (enabled: boolean) => void;
  onSelectTeam: (teamId: number | null) => void;
  onConfigureBots: (count: number, difficulty: string) => void;
  onToggleSkills: (enabled: boolean) => void;
  onStart: () => void;
  onReady: (ready: boolean) => void;
}

export function LobbySettingsPanel(props: LobbySettingsPanelProps): React.JSX.Element {
  const {
    vi, isHost, isLocalBotRoom, busy, meId, maxPlayers, players, myReady, myTeamId,
    selectedPlushieId, selectedColor, selectedAccessory, selectedMapId, selectedLobbyMode,
    teamMode, botCount, botDifficulty, skillsEnabled, meshStyle, reducedMotion,
    mobileTab, roomCode, maxRounds = 3, roundDurationSec = 90, chaosEnabled = true,
    onMobileTabChange, onSelectPlushie, onSelectColor, onSelectAccessory,
    onSelectMap, onSelectMaxRounds, onSelectRoundDuration, onToggleChaos, onToggleTeamMode,
    onSelectTeam, onConfigureBots, onToggleSkills, onStart, onReady, onSelectMode,
  } = props;

  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const [copiedCode, setCopiedCode] = React.useState(false);

  const panelSx = {
    borderRadius: '20px',
    backdropFilter: 'blur(12px)',
    backgroundColor: isDark ? 'rgba(15, 23, 42, 0.86)' : 'rgba(255, 255, 255, 0.92)',
    border: isDark ? '1px solid rgba(255, 255, 255, 0.12)' : '1px solid rgba(203, 213, 225, 0.85)',
    boxShadow: isDark ? '0 16px 40px rgba(0, 0, 0, 0.4)' : '0 16px 40px rgba(15, 23, 42, 0.1)',
  };

  const canEdit = isHost || isLocalBotRoom;
  const roster = buildDisplayRoster(players, botCount, teamMode).slice(0, 8);
  const canStart = canStartLobbyMatch(players, botCount, isLocalBotRoom);

  const applyPreset = (p: LobbyPreset) => {
    onSelectMode(p.mode);
    onSelectMap(p.mapId);
    if (onSelectMaxRounds) onSelectMaxRounds(p.maxRounds);
    onToggleTeamMode(p.teamMode);
    onConfigureBots(p.botCount, p.botDifficulty);
    onToggleSkills(p.skillsEnabled);
    if (onToggleChaos) onToggleChaos(p.chaosEnabled);
  };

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
      <Box sx={{ display: { xs: 'flex', md: 'none' }, justifyContent: 'center', pointerEvents: 'auto' }}>
        <Paper elevation={0} sx={{ ...panelSx, borderRadius: '999px', px: 0.75 }}>
          <Tabs
            value={mobileTab}
            onChange={(_, val: 'character' | 'match') => onMobileTabChange(val)}
            sx={{ minHeight: 34, '& .MuiTab-root': { minHeight: 34, py: 0.4, fontWeight: 800, fontSize: '0.76rem' } }}
          >
            <Tab value="character" label={vi ? 'Nhân vật' : 'Character'} />
            <Tab value="match" label={vi ? 'Trận đấu' : 'Match'} />
          </Tabs>
        </Paper>
      </Box>

      {/* Left: Plushie360Preview3D + Species + Swatches + Accessories */}
      <LobbyCharacterPanel
        vi={vi}
        panelSx={panelSx}
        visibleOnMobile={mobileTab === 'character'}
        selectedPlushieId={selectedPlushieId}
        selectedColor={selectedColor}
        selectedAccessory={selectedAccessory}
        meshStyle={meshStyle}
        reducedMotion={reducedMotion}
        onSelectPlushie={onSelectPlushie}
        onSelectColor={onSelectColor}
        onSelectAccessory={onSelectAccessory}
      />

      {/* Right: Arena Maps + Rules + Roster + Start/Ready */}
      <Paper
        elevation={0}
        sx={{
          ...panelSx,
          width: { xs: '100%', md: 332 },
          maxHeight: { xs: '46dvh', md: 'calc(100dvh - 104px)' },
          overflowY: 'auto',
          overflowX: 'hidden',
          p: 1.5,
          pointerEvents: 'auto',
          display: { xs: mobileTab === 'match' ? 'flex' : 'none', md: 'flex' },
          flexDirection: 'column',
          gap: 1,
        }}
      >
        <Stack direction="row" alignItems="center" justifyContent="space-between" spacing={1}>
          <Chip
            size="small"
            color="primary"
            data-testid="bonkimals-arena-mode-badge"
            label={vi ? '⚔️ Đấu Trường (Knockout)' : '⚔️ Arena Knockout'}
            sx={{ fontWeight: 900, fontSize: '0.74rem' }}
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

        <LobbyPresetsSection
          vi={vi}
          canEdit={canEdit}
          selectedLobbyMode={selectedLobbyMode}
          selectedMapId={selectedMapId}
          maxRounds={maxRounds}
          teamMode={teamMode}
          botCount={botCount}
          botDifficulty={botDifficulty}
          skillsEnabled={skillsEnabled}
          chaosEnabled={chaosEnabled}
          onApplyPreset={applyPreset}
        />

        <LobbyMatchRulesSection
          vi={vi}
          canEdit={canEdit}
          selectedLobbyMode={selectedLobbyMode}
          selectedMapId={selectedMapId}
          maxRounds={maxRounds}
          roundDurationSec={roundDurationSec}
          teamMode={teamMode}
          myTeamId={myTeamId}
          botCount={botCount}
          botDifficulty={botDifficulty}
          skillsEnabled={skillsEnabled}
          chaosEnabled={chaosEnabled}
          onSelectMode={onSelectMode}
          onSelectMap={onSelectMap}
          onSelectMaxRounds={onSelectMaxRounds}
          onSelectRoundDuration={onSelectRoundDuration}
          onToggleTeamMode={onToggleTeamMode}
          onSelectTeam={onSelectTeam}
          onConfigureBots={onConfigureBots}
          onToggleSkills={onToggleSkills}
          onToggleChaos={onToggleChaos}
        />

        <LobbyRosterSection
          vi={vi}
          meId={meId}
          maxPlayers={maxPlayers}
          selectedPlushieId={selectedPlushieId}
          roster={roster}
        />

        {isHost ? (
          <Button
            data-testid="bonkimals-start-match-btn"
            variant="contained"
            size="large"
            fullWidth
            onClick={onStart}
            disabled={busy !== null || (!isLocalBotRoom && !canStart)}
            sx={{ borderRadius: '999px', fontWeight: 800, py: 0.95 }}
          >
            {vi ? 'Bắt đầu trận' : 'Start match'}
          </Button>
        ) : (
          <Button
            data-testid="bonkimals-ready-btn"
            variant="contained"
            size="large"
            fullWidth
            onClick={() => onReady(!myReady)}
            disabled={busy !== null}
            sx={{ borderRadius: '999px', fontWeight: 800, py: 0.95 }}
          >
            {myReady ? (vi ? 'Hủy sẵn sàng' : 'Unready') : (vi ? 'Sẵn sàng' : 'Ready')}
          </Button>
        )}
      </Paper>
    </Box>
  );
}
