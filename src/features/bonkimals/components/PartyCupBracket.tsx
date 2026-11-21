import React from 'react';
import { Box, Paper, Typography } from '@mui/material';

export interface PartyCupRoundResult {
  round: number;
  winnerId: string | null;
  winnerName: string | null;
  winnerScore: number;
}

export interface PartyCupBracketProps {
  results: PartyCupRoundResult[];
  vi?: boolean;
}

/**
 * Party Cup bracket — hiển thị lịch sử các hiệp đã qua và người chiến thắng.
 */
export function PartyCupBracket({ results, vi = false }: PartyCupBracketProps): React.JSX.Element {
  return (
    <Paper
      data-testid="bonkimals-party-cup-bracket"
      sx={{
        p: 2,
        borderRadius: 2,
        boxShadow: '0 8px 24px rgba(0,0,0,0.25)',
        backdropFilter: 'blur(12px)',
        background: 'linear-gradient(180deg, rgba(255,255,255,0.82), rgba(255,255,255,0.6))',
        border: '1px solid rgba(255,255,255,0.5)',
        maxWidth: 300,
      }}
    >
      <Box sx={{ mb: 1.5, pb: 1, borderBottom: '1px solid rgba(0,0,0,0.08)' }}>
        <Typography variant="subtitle2" sx={{ fontWeight: 900, textTransform: 'uppercase', letterSpacing: '0.08em', m: 0 }}>
          {vi ? 'LỊCH TRÌNH GIẢI' : 'TOURNAMENT BRACKET'}
        </Typography>
      </Box>

      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.75 }}>
        {results.map((r) => (
          <Box key={r.round} sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', p: 0.75, borderRadius: 1, bgcolor: 'rgba(0,0,0,0.03)' }}>
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Typography variant="body2" sx={{ fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', m: 0, color: 'rgba(0,0,0,0.85)' }}>
                {vi ? `Hiệp ${r.round}` : `Round ${r.round}`}
              </Typography>
            </Box>
            <Box sx={{ textAlign: 'right', minWidth: 90 }}>
              <Typography variant="body2" sx={{ fontWeight: 900, fontVariantNumeric: 'tabular-nums', color: 'rgba(0,0,0,0.8)', m: 0, whiteSpace: 'nowrap' }}>
                {r.winnerScore}
              </Typography>
              <Typography variant="caption" sx={{ color: 'rgba(0,0,0,0.5)', m: 0 }}>
                {r.winnerName ?? (vi ? 'Chưa có' : 'None')}
              </Typography>
            </Box>
          </Box>
        ))}
        {results.length === 0 && (
          <Typography variant="caption" sx={{ color: 'rgba(0,0,0,0.5)', textAlign: 'center', m: 0 }}>
            {vi ? 'Chưa có hiệp nào' : 'No rounds yet'}
          </Typography>
        )}
      </Box>
    </Paper>
  );
}
