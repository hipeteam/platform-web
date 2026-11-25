import React from 'react';
import { Box } from '@mui/material';
import { ActiveMashOverlay } from './ActiveMashOverlay';
import type { GameRenderState } from '../lib/useGameRenderState';

export interface BonkimalsMatchOverlaysProps {
  vi: boolean;
  renderState: GameRenderState;
}

/**
 * BonkimalsMatchOverlays — renders the Active Mash break-free overlay when
 * a player is knocked out or grabbed during an active match.
 */
export function BonkimalsMatchOverlays({ vi, renderState: rs }: BonkimalsMatchOverlaysProps): React.JSX.Element {
  const mash = rs.mash;
  const phase = rs.phase;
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
    </Box>
  );
}
