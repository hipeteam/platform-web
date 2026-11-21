import React from 'react';
import { Box } from '@mui/material';
import { ActiveMashOverlay } from './ActiveMashOverlay';
import { GhostToyHUD } from './GhostToyHUD';
import { PartyCupScoreboard } from './PartyCupScoreboard';
import { PartyCupIntermission } from './PartyCupIntermission';
import { PartyCupBracket } from './PartyCupBracket';
import { useGameRenderState } from '../lib/useGameRenderState';

export interface BonkimalsMatchOverlaysProps {
  vi: boolean;
}

/**
 * BonkimalsMatchOverlays — tổng hợp tất cả overlay trong trận (Active Mash, Ghost Toy,
 * Party Cup intermission/scoreboard/bracket). Đọc trạng thái từ renderStateRef
 * (không gây React re-render mỗi frame).
 */
export function BonkimalsMatchOverlays({ vi }: BonkimalsMatchOverlaysProps): React.JSX.Element {
  const { getRenderState } = useGameRenderState();
  const rs = getRenderState();

  const mash = rs.mash;
  const eliminated = rs.eliminated;
  const hauntCooldownSec = rs.hauntCooldownSec;
  const partyCupMode = rs.partyCupMode;
  const phase = rs.phase;
  const roundNumber = rs.roundNumber;
  const maxRounds = rs.maxRounds;
  const standings = rs.partyCupStandings as Array<{ player_id: string; display_name: string; score: number; safe_rounds: number; rank: number }>;
  const placements = rs.placements;

  const inMatch = phase !== 'WAITING' && phase !== 'FINISHED';

  return (
    <Box>
      {inMatch && mash && (
        <ActiveMashOverlay
          active={true}
          presses={mash.presses}
          required={mash.required}
          remaining={mash.remaining}
        />
      )}

      {eliminated && (
        <GhostToyHUD hauntCooldownSec={hauntCooldownSec} />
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
