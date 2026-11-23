import React from 'react';
import { Box, Typography } from '@mui/material';
import { useTheme } from '@mui/material/styles';
import { PLUSHIES } from '../../theme';
import type { HCRoomPlayer } from '../../types';

export interface LobbyRosterSectionProps {
  vi: boolean;
  meId: string | null;
  maxPlayers: number;
  selectedPlushieId: string;
  roster: HCRoomPlayer[];
}

export function LobbyRosterSection({
  vi,
  meId,
  maxPlayers,
  selectedPlushieId,
  roster,
}: LobbyRosterSectionProps): React.JSX.Element {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';

  return (
    <Box>
      <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 700, display: 'block', mb: 0.4 }}>
        {vi ? `Sảnh chờ (${roster.length}/${Math.min(8, maxPlayers)} slot)` : `Waiting Roster (${roster.length}/${Math.min(8, maxPlayers)} slots)`}
      </Typography>
      <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 0.5 }}>
        {roster.map((p, idx) => {
          const isMe = p.player_id === meId;
          const speciesDef =
            PLUSHIES.find((pl) => pl.id === (isMe ? selectedPlushieId : p.plushie_type)) ??
            PLUSHIES[idx % PLUSHIES.length];
          const teamTag = p.team_id === 0 ? '🔴 ' : p.team_id === 1 ? '🔵 ' : '';
          const statusLabel = p.is_host
            ? (vi ? '👑 Chủ phòng' : '👑 Host')
            : p.is_bot
              ? '🤖 Bot'
              : p.ready
                ? (vi ? '✓ Sẵn sàng' : '✓ Ready')
                : (vi ? '… Chờ' : '… Wait');
          return (
            <Box
              key={p.player_id}
              data-testid={`lobby-roster-slot-${idx}`}
              sx={{
                p: 0.55,
                borderRadius: '10px',
                border: isMe ? `1.5px solid ${theme.palette.primary.main}` : '1px solid rgba(148,163,184,0.28)',
                bgcolor: isMe ? (isDark ? 'rgba(56,189,248,0.14)' : 'rgba(3,105,161,0.08)') : 'transparent',
                display: 'flex',
                alignItems: 'center',
                gap: 0.6,
                minWidth: 0,
              }}
            >
              <Typography sx={{ fontSize: '0.95rem', lineHeight: 1 }}>{speciesDef.emoji}</Typography>
              <Box sx={{ minWidth: 0, flexGrow: 1 }}>
                <Typography sx={{ fontSize: '0.7rem', fontWeight: 800 }} noWrap>
                  {teamTag}{p.display_name}{isMe ? (vi ? ' (Bạn)' : ' (You)') : ''}
                </Typography>
                <Typography sx={{ fontSize: '0.62rem', fontWeight: 700, color: p.ready || p.is_host ? 'success.main' : 'text.secondary' }} noWrap>
                  {statusLabel}
                </Typography>
              </Box>
            </Box>
          );
        })}
      </Box>
    </Box>
  );
}
