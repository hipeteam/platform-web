import { useCallback, useEffect, useRef, useState } from 'react';

import {
  advanceBotPractice,
  DEFAULT_BOT_PRACTICE_CONFIG,
  createBotPracticeSnapshot,
  performBotPracticeAction,
  type BotPracticeAction,
  type BotPracticeConfig,
  type BotPracticeInput,
  type BotPracticeSnapshot,
} from '../services/faction-survival-bot-match';
import type { FsMatchEvent } from '../types/protocol';

const TICK_INTERVAL_MS = 100;
const FLAG_EVENT_FEEDBACK_MS = 2_000;

export function useFactionSurvivalBotMatch() {
  const [isActive, setIsActive] = useState(false);
  const [snapshot, setSnapshot] = useState<BotPracticeSnapshot | null>(null);
  const [lastEvent, setLastEvent] = useState<FsMatchEvent | null>(null);
  const snapshotRef = useRef<BotPracticeSnapshot | null>(null);
  const lastEventRef = useRef<FsMatchEvent | null>(null);
  const flagEventUntilRef = useRef(0);
  const inputRef = useRef<BotPracticeInput>({ dx: 0, dy: 0, facing: 'RIGHT' });

  const publishEvent = useCallback((event: FsMatchEvent | null) => {
    if (!event) {
      lastEventRef.current = null;
      flagEventUntilRef.current = 0;
      setLastEvent(null);
      return;
    }

    const isFlagEvent = event.eventType.startsWith('FLAG_');
    if (
      !isFlagEvent
      && lastEventRef.current?.eventType.startsWith('FLAG_')
      && Date.now() < flagEventUntilRef.current
    ) {
      return;
    }

    if (isFlagEvent) flagEventUntilRef.current = Date.now() + FLAG_EVENT_FEEDBACK_MS;
    lastEventRef.current = event;
    setLastEvent(event);
  }, []);

  const start = useCallback((config: BotPracticeConfig = DEFAULT_BOT_PRACTICE_CONFIG) => {
    const initialSnapshot = createBotPracticeSnapshot(config);
    snapshotRef.current = initialSnapshot;
    inputRef.current = { dx: 0, dy: 0, facing: 'RIGHT' };
    setSnapshot(initialSnapshot);
    lastEventRef.current = null;
    flagEventUntilRef.current = 0;
    setLastEvent(null);
    setIsActive(true);
  }, []);

  const stop = useCallback(() => {
    snapshotRef.current = null;
    inputRef.current = { dx: 0, dy: 0, facing: 'RIGHT' };
    setSnapshot(null);
    lastEventRef.current = null;
    flagEventUntilRef.current = 0;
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
    publishEvent(result.event);
    return result.event;
  }, [publishEvent]);

  useEffect(() => {
    if (!isActive) return undefined;
    const timer = window.setInterval(() => {
      const currentSnapshot = snapshotRef.current;
      if (!currentSnapshot || currentSnapshot.status !== 'ACTIVE') return;
      const result = advanceBotPractice(currentSnapshot, inputRef.current, TICK_INTERVAL_MS);
      snapshotRef.current = result.snapshot;
      setSnapshot(result.snapshot);
      if (result.event) publishEvent(result.event);
    }, TICK_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [isActive, publishEvent]);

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
