import { useCallback, useEffect, useRef, useState } from 'react';

import {
  advanceBotPractice,
  DEFAULT_BOT_PRACTICE_CONFIG,
  createBotPracticeSnapshot,
  performBotPracticeAction,
  type BotPracticeAction,
  type BotPracticeConfig,
  type BotPracticeInput,
} from '../services/faction-survival-bot-match';
import type { FsMatchEvent, FsStateSnapshot } from '../types/protocol';

const TICK_INTERVAL_MS = 100;

export function useFactionSurvivalBotMatch() {
  const [isActive, setIsActive] = useState(false);
  const [snapshot, setSnapshot] = useState<FsStateSnapshot | null>(null);
  const [lastEvent, setLastEvent] = useState<FsMatchEvent | null>(null);
  const snapshotRef = useRef<FsStateSnapshot | null>(null);
  const inputRef = useRef<BotPracticeInput>({ dx: 0, dy: 0, facing: 'RIGHT' });

  const start = useCallback((config: BotPracticeConfig = DEFAULT_BOT_PRACTICE_CONFIG) => {
    const initialSnapshot = createBotPracticeSnapshot(config);
    snapshotRef.current = initialSnapshot;
    inputRef.current = { dx: 0, dy: 0, facing: 'RIGHT' };
    setSnapshot(initialSnapshot);
    setLastEvent(null);
    setIsActive(true);
  }, []);

  const stop = useCallback(() => {
    snapshotRef.current = null;
    inputRef.current = { dx: 0, dy: 0, facing: 'RIGHT' };
    setSnapshot(null);
    setLastEvent(null);
    setIsActive(false);
  }, []);

  const sendInput = useCallback((input: BotPracticeInput) => {
    inputRef.current = input;
  }, []);

  const sendAction = useCallback((action: BotPracticeAction): FsMatchEvent | null => {
    const currentSnapshot = snapshotRef.current;
    if (!currentSnapshot) return null;
    const result = performBotPracticeAction(currentSnapshot, action);
    snapshotRef.current = result.snapshot;
    setSnapshot(result.snapshot);
    setLastEvent(result.event);
    return result.event;
  }, []);

  useEffect(() => {
    if (!isActive) return undefined;
    const timer = window.setInterval(() => {
      const currentSnapshot = snapshotRef.current;
      if (!currentSnapshot) return;
      const result = advanceBotPractice(currentSnapshot, inputRef.current, TICK_INTERVAL_MS);
      snapshotRef.current = result.snapshot;
      setSnapshot(result.snapshot);
      if (result.event) setLastEvent(result.event);
    }, TICK_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [isActive]);

  return {
    isActive,
    snapshot,
    lastEvent,
    playerId: isActive ? 'training-player' : null,
    start,
    stop,
    sendInput,
    sendAction,
  };
}
