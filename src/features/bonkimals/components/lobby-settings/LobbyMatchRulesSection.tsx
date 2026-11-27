import React from 'react';
import { Box, Button, Chip, Stack, Switch, Typography } from '@mui/material';
import { useTheme } from '@mui/material/styles';
import { resolveMapThemePalette } from '../../three/arenaThemes';
import type { HCMapId } from '../../types';
import {
  BOT_DIFFICULTY_OPTIONS,
  ROUND_DURATION_OPTIONS,
  getMapHazardBadge,
  getMapsForLobbyMode,
} from './lobbySettingsUtils';

export interface LobbyMatchRulesSectionProps {
  vi: boolean;
  canEdit: boolean;
  isLocalBotRoom: boolean;
  selectedMapId: HCMapId;
  roundDurationSec: number;
  teamMode: boolean;
  myTeamId: number | null;
  botCount: number;
  botDifficulty: string;
  onSelectMap: (mapId: HCMapId) => void;
  onSelectRoundDuration?: (sec: number) => void;
  onToggleTeamMode: (enabled: boolean) => void;
  onSelectTeam: (teamId: number | null) => void;
  onConfigureBots: (count: number, difficulty: string) => void;
}

export function LobbyMatchRulesSection({
  vi,
  canEdit,
  isLocalBotRoom: _isLocalBotRoom,
  selectedMapId,
  roundDurationSec,
  teamMode,
  myTeamId,
  botCount,
  botDifficulty,
  onSelectMap,
  onSelectRoundDuration,
  onToggleTeamMode,
  onSelectTeam,
  onConfigureBots,
}: LobbyMatchRulesSectionProps): React.JSX.Element {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const mapsToShow = getMapsForLobbyMode();
  const minBots = 0;

  return (
    <>
      {/* 4 Signature Party Animals Last Stand Arena Cards */}
      <Box>
        <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 800, display: 'block', mb: 0.5 }}>
          {vi ? `Chọn Võ Đài (${mapsToShow.length})` : `Select Arena (${mapsToShow.length})`}
        </Typography>
        <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 0.65 }}>
          {mapsToShow.map((m) => {
            const active = selectedMapId === m.id;
            const pal = resolveMapThemePalette(m.id);
            const floorHex = `#${pal.deckColor.toString(16).padStart(6, '0')}`;
            return (
              <Box
                key={m.id}
                role="button"
                tabIndex={0}
                aria-pressed={active}
                data-testid={`map-card-${m.id}`}
                onClick={() => { if (canEdit) onSelectMap(m.id); }}
                onKeyDown={(e) => { if ((e.key === 'Enter' || e.key === ' ') && canEdit) { e.preventDefault(); onSelectMap(m.id); } }}
                sx={{
                  p: 0.75,
                  borderRadius: '10px',
                  cursor: canEdit ? 'pointer' : 'default',
                  border: active ? `2px solid ${theme.palette.primary.main}` : '1px solid rgba(148,163,184,0.28)',
                  bgcolor: active ? (isDark ? 'rgba(56,189,248,0.14)' : 'rgba(3,105,161,0.08)') : 'transparent',
                }}
              >
                <Box
                  sx={{
                    height: 26,
                    borderRadius: '6px',
                    mb: 0.5,
                    background: `linear-gradient(135deg, ${pal.skyLight} 0%, ${floorHex} 100%)`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '0.95rem',
                  }}
                >
                  {m.thumbnail}
                </Box>
                <Typography sx={{ fontSize: '0.73rem', fontWeight: 800 }} noWrap>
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

      {/* AI Bots (1..7 local / 0..7 online) + Difficulty */}
      <Stack spacing={0.5}>
        <Stack direction="row" alignItems="center" justifyContent="space-between">
          <Typography variant="caption" sx={{ fontWeight: 800 }}>
            {vi
              ? (botCount === 0 ? 'Bot AI: 0 (Tập tự do)' : `Bot AI: ${botCount}`)
              : (botCount === 0 ? 'AI Bots: 0 (Solo Practice)' : `AI Bots: ${botCount}`)}
          </Typography>
          <Stack direction="row" spacing={0.4}>
            <Button
              size="small"
              variant="outlined"
              data-testid="lobby-bot-count-decrease"
              aria-label={vi ? 'Giảm số Bot AI' : 'Decrease AI bot count'}
              disabled={!canEdit || botCount <= minBots}
              onClick={() => onConfigureBots(Math.max(minBots, botCount - 1), botDifficulty)}
              sx={{ minWidth: 28, px: 0.5, py: 0.1, fontWeight: 900 }}
            >
              -
            </Button>
            <Button
              size="small"
              variant="outlined"
              data-testid="lobby-bot-count-increase"
              aria-label={vi ? 'Tăng số Bot AI' : 'Increase AI bot count'}
              disabled={!canEdit || botCount >= 7}
              onClick={() => onConfigureBots(Math.min(7, botCount + 1), botDifficulty)}
              sx={{ minWidth: 28, px: 0.5, py: 0.1, fontWeight: 900 }}
            >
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
                sx={{ flex: 1, fontWeight: 800, fontSize: '0.68rem', cursor: canEdit ? 'pointer' : 'default' }}
              />
            ))}
          </Stack>
        )}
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
    </>
  );
}
