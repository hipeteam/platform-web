import React from 'react';
import { Box, Button, Chip, Stack, Switch, Typography } from '@mui/material';
import { useTheme } from '@mui/material/styles';
import { resolveMapThemePalette } from '../../three/arenaThemes';
import type { HCMapId, HCRoomModeChoice } from '../../types';
import {
  BOT_DIFFICULTY_OPTIONS,
  ROOM_MODE_OPTIONS,
  ROUND_COUNT_OPTIONS,
  ROUND_DURATION_OPTIONS,
  getMapHazardBadge,
  getMapsForLobbyMode,
} from './lobbySettingsUtils';

export interface LobbyMatchRulesSectionProps {
  vi: boolean;
  canEdit: boolean;
  selectedLobbyMode: HCRoomModeChoice;
  selectedMapId: HCMapId;
  maxRounds: number;
  roundDurationSec: number;
  teamMode: boolean;
  myTeamId: number | null;
  botCount: number;
  botDifficulty: string;
  skillsEnabled: boolean;
  chaosEnabled: boolean;
  onSelectMode: (mode: HCRoomModeChoice) => void;
  onSelectMap: (mapId: HCMapId) => void;
  onSelectMaxRounds?: (rounds: number) => void;
  onSelectRoundDuration?: (sec: number) => void;
  onToggleTeamMode: (enabled: boolean) => void;
  onSelectTeam: (teamId: number | null) => void;
  onConfigureBots: (count: number, difficulty: string) => void;
  onToggleSkills: (enabled: boolean) => void;
  onToggleChaos?: (enabled: boolean) => void;
}

export function LobbyMatchRulesSection({
  vi,
  canEdit,
  selectedLobbyMode,
  selectedMapId,
  maxRounds,
  roundDurationSec,
  teamMode,
  myTeamId,
  botCount,
  botDifficulty,
  skillsEnabled,
  chaosEnabled,
  onSelectMode,
  onSelectMap,
  onSelectMaxRounds,
  onSelectRoundDuration,
  onToggleTeamMode,
  onSelectTeam,
  onConfigureBots,
  onToggleSkills,
  onToggleChaos,
}: LobbyMatchRulesSectionProps): React.JSX.Element {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const mapsToShow = getMapsForLobbyMode(selectedLobbyMode);

  return (
    <>
      {/* Mode filter chips */}
      <Box>
        <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 800, display: 'block', mb: 0.4 }}>
          {vi ? 'Chế độ trận đấu' : 'Game Mode'}
        </Typography>
        <Stack direction="row" spacing={0.5} flexWrap="wrap" useFlexGap>
          {ROOM_MODE_OPTIONS.map((o) => (
            <Chip
              key={o.id}
              size="small"
              data-testid={`lobby-mode-${o.id}`}
              label={vi ? o.viLabel : o.label}
              color={selectedLobbyMode === o.id ? 'primary' : 'default'}
              variant={selectedLobbyMode === o.id ? 'filled' : 'outlined'}
              onClick={() => { if (canEdit) onSelectMode(o.id); }}
              sx={{ fontWeight: 800, fontSize: '0.7rem', cursor: canEdit ? 'pointer' : 'default' }}
            />
          ))}
        </Stack>
      </Box>

      {/* Arena Maps Grid */}
      <Box>
        <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 800, display: 'block', mb: 0.4 }}>
          {vi ? `Sân đấu trường (${mapsToShow.length})` : `Arena Maps (${mapsToShow.length})`}
        </Typography>
        <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 0.5, maxHeight: 132, overflowY: 'auto' }}>
          {mapsToShow.map((m) => {
            const active = selectedMapId === m.id;
            const pal = resolveMapThemePalette(m.id);
            const floorHex = `#${pal.deckColor.toString(16).padStart(6, '0')}`;
            return (
              <Box
                key={m.id}
                role="button"
                tabIndex={0}
                data-testid={`map-card-${m.id}`}
                onClick={() => { if (canEdit) onSelectMap(m.id); }}
                onKeyDown={(e) => { if ((e.key === 'Enter' || e.key === ' ') && canEdit) { e.preventDefault(); onSelectMap(m.id); } }}
                sx={{
                  p: 0.65,
                  borderRadius: '10px',
                  cursor: canEdit ? 'pointer' : 'default',
                  border: active ? `2px solid ${theme.palette.primary.main}` : '1px solid rgba(148,163,184,0.28)',
                  bgcolor: active ? (isDark ? 'rgba(56,189,248,0.14)' : 'rgba(3,105,161,0.08)') : 'transparent',
                }}
              >
                <Box
                  sx={{
                    height: 22,
                    borderRadius: '6px',
                    mb: 0.45,
                    background: `linear-gradient(135deg, ${pal.skyLight} 0%, ${floorHex} 100%)`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '0.85rem',
                  }}
                >
                  {m.thumbnail}
                </Box>
                <Typography sx={{ fontSize: '0.72rem', fontWeight: 800 }} noWrap>
                  {vi ? m.viLabel : m.label}
                </Typography>
                <Typography
                  variant="caption"
                  data-testid={`map-hazard-badge-${m.id}`}
                  sx={{ display: 'block', fontSize: '0.62rem', fontWeight: 700, color: 'text.secondary', lineHeight: 1.2, mt: 0.2 }}
                  noWrap
                >
                  {getMapHazardBadge(m.id, vi)}
                </Typography>
              </Box>
            );
          })}
        </Box>
      </Box>

      {/* Round Count (3 / 5 / 6) */}
      <Stack direction="row" alignItems="center" justifyContent="space-between" spacing={1}>
        <Typography variant="caption" sx={{ fontWeight: 800 }}>
          {vi ? 'Số hiệp' : 'Rounds'}
        </Typography>
        <Stack direction="row" spacing={0.5}>
          {ROUND_COUNT_OPTIONS.map((r) => (
            <Chip
              key={r}
              size="small"
              data-testid={`lobby-rounds-${r}`}
              label={`${r}`}
              color={maxRounds === r ? 'primary' : 'default'}
              variant={maxRounds === r ? 'filled' : 'outlined'}
              onClick={() => { if (canEdit && onSelectMaxRounds) onSelectMaxRounds(r); }}
              sx={{ fontWeight: 800, fontSize: '0.72rem', minWidth: 34, cursor: canEdit ? 'pointer' : 'default' }}
            />
          ))}
        </Stack>
      </Stack>

      {/* Round Duration (60s / 90s / 120s) */}
      <Stack direction="row" alignItems="center" justifyContent="space-between" spacing={1} data-testid="lobby-round-duration-selector">
        <Typography variant="caption" sx={{ fontWeight: 800 }}>
          {vi ? 'Thời gian hiệp' : 'Round Time'}
        </Typography>
        <Stack direction="row" spacing={0.5}>
          {ROUND_DURATION_OPTIONS.map((sec) => (
            <Chip
              key={sec}
              size="small"
              data-testid={`lobby-round-duration-${sec}`}
              label={`${sec}s`}
              color={roundDurationSec === sec ? 'primary' : 'default'}
              variant={roundDurationSec === sec ? 'filled' : 'outlined'}
              onClick={() => { if (canEdit && onSelectRoundDuration) onSelectRoundDuration(sec); }}
              sx={{ fontWeight: 800, fontSize: '0.72rem', minWidth: 42, cursor: canEdit ? 'pointer' : 'default' }}
            />
          ))}
        </Stack>
      </Stack>

      {/* Team Mode 2v2 / 4v4 + Red/Blue Switcher */}
      <Stack spacing={0.5}>
        <Stack direction="row" alignItems="center" justifyContent="space-between">
          <Typography variant="caption" sx={{ fontWeight: 800 }}>
            {vi ? 'Chia đội 2v2 / 4v4' : 'Team Mode (2v2 / 4v4)'}
          </Typography>
          <Switch size="small" checked={teamMode} disabled={!canEdit} onChange={(e) => onToggleTeamMode(e.target.checked)} />
        </Stack>
        {teamMode && (
          <Stack direction="row" spacing={0.6}>
            <Button size="small" fullWidth variant={myTeamId === 0 ? 'contained' : 'outlined'} color="error" onClick={() => onSelectTeam(0)} sx={{ borderRadius: '999px', fontWeight: 800, fontSize: '0.72rem' }}>
              {vi ? 'Đội Đỏ' : 'Red Team'}
            </Button>
            <Button size="small" fullWidth variant={myTeamId === 1 ? 'contained' : 'outlined'} color="info" onClick={() => onSelectTeam(1)} sx={{ borderRadius: '999px', fontWeight: 800, fontSize: '0.72rem' }}>
              {vi ? 'Đội Xanh' : 'Blue Team'}
            </Button>
          </Stack>
        )}
      </Stack>

      {/* AI Bots (0-7) + Difficulty */}
      <Stack spacing={0.5}>
        <Stack direction="row" alignItems="center" justifyContent="space-between">
          <Typography variant="caption" sx={{ fontWeight: 800 }}>
            {vi ? `Bot AI: ${botCount}` : `AI Bots: ${botCount}`}
          </Typography>
          <Stack direction="row" spacing={0.4}>
            <Button size="small" variant="outlined" disabled={!canEdit || botCount <= 0} onClick={() => onConfigureBots(Math.max(0, botCount - 1), botDifficulty)} sx={{ minWidth: 28, px: 0.5, py: 0.1, fontWeight: 900 }}>
              -
            </Button>
            <Button size="small" variant="outlined" disabled={!canEdit || botCount >= 7} onClick={() => onConfigureBots(Math.min(7, botCount + 1), botDifficulty)} sx={{ minWidth: 28, px: 0.5, py: 0.1, fontWeight: 900 }}>
              +
            </Button>
          </Stack>
        </Stack>
        {botCount > 0 && (
          <Stack direction="row" spacing={0.5}>
            {BOT_DIFFICULTY_OPTIONS.map((d) => (
              <Chip
                key={d.id}
                size="small"
                label={vi ? d.viLabel : d.label}
                color={botDifficulty === d.id ? 'secondary' : 'default'}
                variant={botDifficulty === d.id ? 'filled' : 'outlined'}
                onClick={() => { if (canEdit) onConfigureBots(botCount, d.id); }}
                sx={{ flex: 1, fontWeight: 800, fontSize: '0.68rem', cursor: 'pointer' }}
              />
            ))}
          </Stack>
        )}
      </Stack>

      <Stack direction="row" alignItems="center" justifyContent="space-between">
        <Typography variant="caption" sx={{ fontWeight: 700 }}>{vi ? 'Kỹ năng thú' : 'Plushie skills'}</Typography>
        <Switch checked={skillsEnabled} onChange={(e) => onToggleSkills(e.target.checked)} size="small" />
      </Stack>

      {onToggleChaos && (
        <Stack direction="row" alignItems="center" justifyContent="space-between">
          <Typography variant="caption" sx={{ fontWeight: 700 }}>{vi ? 'Thẻ hỗn loạn' : 'Chaos Cards'}</Typography>
          <Switch data-testid="lobby-chaos-toggle" checked={chaosEnabled} disabled={!canEdit} onChange={(e) => onToggleChaos(e.target.checked)} size="small" />
        </Stack>
      )}
    </>
  );
}
