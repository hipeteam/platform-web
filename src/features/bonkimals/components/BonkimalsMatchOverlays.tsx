import React from 'react';
import { Box } from '@mui/material';
import { ActiveMashOverlay } from './ActiveMashOverlay';
import { PartyCupScoreboard } from './PartyCupScoreboard';
import { PartyCupIntermission } from './PartyCupIntermission';
import { PartyCupBracket } from './PartyCupBracket';
import type { GameRenderState } from '../lib/useGameRenderState';

export interface BonkimalsMatchOverlaysProps {
  vi: boolean;
  renderState: GameRenderState;
}

/**
 * BonkimalsMatchOverlays — tổng hợp các overlay phụ trong trận (Active Mash,
 * Party Cup intermission/scoreboard/bracket) dùng chung nguồn trạng thái reactive
 * từ BonkimalsRoomPage. (GhostToyHUD được render duy nhất trong MatchHudOverlay.)
 */
export function BonkimalsMatchOverlays({ vi, renderState: rs }: BonkimalsMatchOverlaysProps): React.JSX.Element {
  const mash = rs.mash;
  const partyCupMode = rs.partyCupMode;
  const phase = rs.phase;
  const roundNumber = rs.roundNumber;
  const maxRounds = rs.maxRounds;
  const standings = rs.partyCupStandings as Array<{ player_id: string; display_name: string; score: number; safe_rounds: number; rank: number }>;
  const placements = rs.placements;

  const inMatch = phase !== 'WAITING' && phase !== 'FINISHED';

  return (
    <Box>
      {inMatch && mash && mash.remaining > 0 && (
        <ActiveMashOverlay
          active={true}
          presses={mash.presses}
          required={mash.required}
          remaining={mash.remaining}
          vi={vi}
        />
      )}

      {partyCupMode && phase !== 'FINISHED' && (
        <PartyCupIntermission
          active={phase === 'COUNTDOWN' || phase === 'INTERMISSION'}
          currentRound={roundNumber}
          maxRounds={maxRounds}
          nextRoundSec={rs.countdownSec ?? 0}
          vi={vi}
        />
      )}

      {partyCupMode && (
        <Box sx={{ position: 'absolute', top: 72, right: 16, zIndex: 30, pointerEvents: 'none' }}>
          <PartyCupScoreboard standings={standings} currentRound={roundNumber} maxRounds={maxRounds} vi={vi} />
        </Box>
      )}

      {partyCupMode && placements.length > 0 && (
        <Box sx={{ position: 'absolute', bottom: 120, left: 16, zIndex: 30, pointerEvents: 'none', maxWidth: 300 }}>
          <PartyCupBracket
            results={placements.map((p) => ({
              round: p.rank,
              winnerId: p.player_id,
              winnerName: p.display_name,
              winnerScore: p.score,
            }))}
            vi={vi}
          />
        </Box>
      )}
    </Box>
  );
}
