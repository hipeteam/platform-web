import { useCallback, useEffect, useRef, useState } from 'react';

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

const CONTINUOUS_FLUSH_INTERVAL_MS = 66;

/**
 * Returns true when a state change affects discrete HUD elements that must
 * flush to React immediately (phase transitions, timer seconds, KO/mash/weapons,
 * kill-feed, or placements). Continuous values (stamina/dizzy/zone) are throttled.
 */
export function shouldFlushRenderStateImmediately(
  prev: GameRenderState,
  next: GameRenderState,
): boolean {
  return (
    prev.mode !== next.mode ||
    prev.partyCupMode !== next.partyCupMode ||
    prev.phase !== next.phase ||
    prev.roundNumber !== next.roundNumber ||
    prev.maxRounds !== next.maxRounds ||
    prev.remainingSec !== next.remainingSec ||
    prev.countdownSec !== next.countdownSec ||
    prev.safeColor !== next.safeColor ||
    prev.safeIcon !== next.safeIcon ||
    prev.chaosCard !== next.chaosCard ||
    prev.activeChaosCard !== next.activeChaosCard ||
    prev.eliminated !== next.eliminated ||
    prev.heldItem !== next.heldItem ||
    prev.grabLeft !== next.grabLeft ||
    prev.grabRight !== next.grabRight ||
    prev.waterAlert !== next.waterAlert ||
    prev.aliveCount !== next.aliveCount ||
    prev.totalCount !== next.totalCount ||
    prev.roundWinnerId !== next.roundWinnerId ||
    prev.roundWinnerName !== next.roundWinnerName ||
    prev.mash !== next.mash ||
    prev.killFeed !== next.killFeed ||
    prev.placements !== next.placements ||
    prev.partyCupStandings !== next.partyCupStandings ||
    prev.playerRoster !== next.playerRoster ||
    prev.giantCandyHolders !== next.giantCandyHolders
  );
}

export function useGameRenderState() {
  const renderStateRef = useRef<GameRenderState>(INITIAL_RENDER_STATE);
  const [renderState, setReactRenderState] = useState<GameRenderState>(INITIAL_RENDER_STATE);
  const lastFlushAtRef = useRef<number>(0);
  const pendingFlushRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const flushNow = useCallback(() => {
    if (pendingFlushRef.current !== null) {
      clearTimeout(pendingFlushRef.current);
      pendingFlushRef.current = null;
    }
    lastFlushAtRef.current = Date.now();
    setReactRenderState(renderStateRef.current);
  }, []);

  useEffect(() => {
    return () => {
      if (pendingFlushRef.current !== null) {
        clearTimeout(pendingFlushRef.current);
        pendingFlushRef.current = null;
      }
    };
  }, []);

  const getRenderState = useCallback((): GameRenderState => {
    return renderStateRef.current;
  }, []);

  const setRenderState = useCallback(
    (next: Partial<GameRenderState> | ((prev: GameRenderState) => GameRenderState)) => {
      const prev = renderStateRef.current;
      const updated =
        typeof next === 'function'
          ? (next as (prev: GameRenderState) => GameRenderState)(prev)
          : { ...prev, ...next };
      renderStateRef.current = updated;

      const now = Date.now();
      if (
        shouldFlushRenderStateImmediately(prev, updated) ||
        now - lastFlushAtRef.current >= CONTINUOUS_FLUSH_INTERVAL_MS
      ) {
        flushNow();
      } else if (pendingFlushRef.current === null) {
        const delay = Math.max(16, CONTINUOUS_FLUSH_INTERVAL_MS - (now - lastFlushAtRef.current));
        pendingFlushRef.current = setTimeout(() => {
          pendingFlushRef.current = null;
          lastFlushAtRef.current = Date.now();
          setReactRenderState(renderStateRef.current);
        }, delay);
      }
    },
    [flushNow],
  );

  const resetRenderState = useCallback(() => {
    renderStateRef.current = INITIAL_RENDER_STATE;
    flushNow();
  }, [flushNow]);

  return { renderStateRef, renderState, getRenderState, setRenderState, resetRenderState };
}
