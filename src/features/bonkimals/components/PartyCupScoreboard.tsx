import React from 'react';
import { Box, Paper, Typography } from '@mui/material';

export interface PartyCupStanding {
  player_id: string;
  display_name: string;
  score: number;
  safe_rounds: number;
  rank: number;
}

export interface PartyCupScoreboardProps {
  standings: PartyCupStanding[];
  currentRound: number;
  maxRounds: number;
  vi?: boolean;
}

/**
 * Party Cup cumulative scoreboard — hiển thị xếp hạng tích lũy qua các hiệp.
 */
export function PartyCupScoreboard({
  standings,
  currentRound,
  maxRounds,
  vi = false,
}: PartyCupScoreboardProps): React.JSX.Element {
  const sorted = [...standings].sort((a, b) => b.score - a.score || b.safe_rounds - a.safe_rounds || a.rank - b.rank);

  return (
    <Paper
      data-testid="bonkimals-party-cup-scoreboard"
      sx={{
        p: 2,
        borderRadius: 2,
        boxShadow: '0 8px 24px rgba(0,0,0,0.25)',
        backdropFilter: 'blur(12px)',
        background: 'linear-gradient(180deg, rgba(255,255,255,0.82), rgba(255,255,255,0.6))',
        border: '1px solid rgba(255,255,255,0.5)',
        maxWidth: 340,
      }}
    >
      <Box sx={{ mb: 1.5, pb: 1, borderBottom: '1px solid rgba(0,0,0,0.08)' }}>
        <Typography variant="subtitle2" sx={{ fontWeight: 900, textTransform: 'uppercase', letterSpacing: '0.08em', m: 0 }}>
          {vi ? 'GIẢI HẠNG PARTY CUP' : 'PARTY CUP STANDINGS'}
        </Typography>
        <Typography variant="caption" sx={{ color: 'rgba(0,0,0,0.55)', m: 0 }}>
          {vi ? `Hiệp ${currentRound} / ${maxRounds}` : `Round ${currentRound} / ${maxRounds}`}
        </Typography>
      </Box>

      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.75 }}>
        {sorted.map((s, i) => (
          <Box key={s.player_id} sx={{ display: 'flex', alignItems: 'center', gap: 1, p: 0.75, borderRadius: 1, bgcolor: i === 0 ? 'rgba(255, 212, 59, 0.12)' : 'transparent' }}>
            <Box sx={{ width: 24, height: 24, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 900, fontSize: '0.75rem', flexShrink: 0, bgcolor: i === 0 ? '#FFD43B' : 'rgba(0,0,0,0.06)', color: i === 0 ? '#0f172a' : 'rgba(0,0,0,0.55)' }}>
              {i + 1}
            </Box>
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Typography variant="body2" sx={{ fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', m: 0, color: 'rgba(0,0,0,0.85)' }}>
                {s.display_name}
              </Typography>
              <Typography variant="caption" sx={{ color: 'rgba(0,0,0,0.5)', m: 0 }}>
                {s.safe_rounds} {vi ? 'an toàn' : 'safe rounds'}
              </Typography>
            </Box>
            <Typography variant="body2" sx={{ fontWeight: 900, fontVariantNumeric: 'tabular-nums', color: 'rgba(0,0,0,0.8)', m: 0, whiteSpace: 'nowrap' }}>
              {s.score}
            </Typography>
          </Box>
        ))}
      </Box>
    </Paper>
  );
}
