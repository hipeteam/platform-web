import { useCallback, useRef } from 'react';

/**
 * Singleton render state shared between React UI and the 60Hz game render loop.
 *
 * React components read from `renderStateRef.current` directly (no setState per frame),
 * while the game loop (requestAnimationFrame) writes interpolated/predicted state into
 * the same ref. This eliminates React re-render jank (10Hz lag) caused by calling
 * setState inside the render loop.
 */
export interface GameRenderState {
  mode: string;
  partyCupMode: boolean;
  phase: string;
  roundNumber: number;
  maxRounds: number;
  safeColor: string | null;
  safeIcon: string | null;
  remainingSec: number;
  countdownSec: number | null;
  chaosCard: string | null;
  activeChaosCard: { id: string; name: string; description: string; rarity: string } | null;
  mash: { presses: number; required: number; remaining: number } | null;
  eliminated: boolean;
  hauntCooldownSec: number;
  stamina: number;
  maxStamina: number;
  dizzy: number;
  koRemaining: number;
  heldItem: string | null;
  grabLeft: boolean;
  grabRight: boolean;
  zoneShrinkPercent: number;
  waterAlert: boolean;
  teamScores: number[];
  giantCandyHolders: number;
  partyCupStandings: unknown[];
  placements: Array<{
    player_id: string;
    display_name: string;
    score: number;
    safe_rounds: number;
    rank: number;
    plushie_type?: string;
    color?: string | null;
    accessory?: string;
  }>;
  aliveCount: number;
  totalCount: number;
  roundWinnerId: string | null;
  roundWinnerName: string | null;
  playerRoster: Array<{
    id: string;
    name: string;
    plushieId: string;
    score: number;
    roundWins: number;
    eliminated: boolean;
    dizzy: number;
    isBot: boolean;
  }>;
  killFeed: unknown[];
}

/** Initial empty render state. */
export const INITIAL_RENDER_STATE: GameRenderState = {
  mode: 'color_rush',
  partyCupMode: false,
  phase: 'WAITING',
  roundNumber: 1,
  maxRounds: 6,
  safeColor: null,
  safeIcon: null,
  remainingSec: 0,
  countdownSec: null,
  chaosCard: null,
  activeChaosCard: null,
  mash: null,
  eliminated: false,
  hauntCooldownSec: 0,
  stamina: 100,
  maxStamina: 100,
  dizzy: 0,
  koRemaining: 0,
  heldItem: null,
  grabLeft: false,
  grabRight: false,
  zoneShrinkPercent: 0,
  waterAlert: false,
  teamScores: [0, 0],
  giantCandyHolders: 0,
  partyCupStandings: [],
  placements: [],
  aliveCount: 0,
  totalCount: 0,
  roundWinnerId: null,
  roundWinnerName: null,
  playerRoster: [],
  killFeed: [],
};

export function useGameRenderState() {
  const renderStateRef = useRef<GameRenderState>(INITIAL_RENDER_STATE);

  const getRenderState = useCallback((): GameRenderState => {
    return renderStateRef.current;
  }, []);

  const setRenderState = useCallback((next: Partial<GameRenderState> | ((prev: GameRenderState) => GameRenderState)) => {
    renderStateRef.current =
      typeof next === 'function'
        ? (next as (prev: GameRenderState) => GameRenderState)(renderStateRef.current)
        : { ...renderStateRef.current, ...next };
  }, []);

  const resetRenderState = useCallback(() => {
    renderStateRef.current = INITIAL_RENDER_STATE;
  }, []);

  return { renderStateRef, getRenderState, setRenderState, resetRenderState };
}
