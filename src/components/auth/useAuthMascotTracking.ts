import type React from 'react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  MASCOT_TYPES,
  type MascotFieldTracking,
  type MascotType,
  computeSensitiveGazeRatio,
  getRandomMascot,
} from './authMascotUtils';

export function useAuthMascotTracking(open: boolean) {
  const [mascotType, setMascotType] = useState<MascotType>(() => getRandomMascot());
  const [activeFieldType, setActiveFieldType] = useState<'text' | 'password' | null>(null);
  const [caretRatio, setCaretRatio] = useState(0);
  const [pointerRatio, setPointerRatio] = useState<number | null>(null);
  const [activeTextValue, setActiveTextValue] = useState('');
  const [typingPulseKey, setTypingPulseKey] = useState(0);

  const blurTimeoutRef = useRef<number | null>(null);
  const syncCaretFrameRef = useRef<number | null>(null);

  const clearPendingBlur = useCallback(() => {
    if (blurTimeoutRef.current !== null) {
      window.clearTimeout(blurTimeoutRef.current);
      blurTimeoutRef.current = null;
    }
  }, []);

  const scheduleBlurReset = useCallback(() => {
    clearPendingBlur();
    blurTimeoutRef.current = window.setTimeout(() => {
      setActiveFieldType(null);
      setPointerRatio(null);
    }, 90);
  }, [clearPendingBlur]);

  const syncCaret = useCallback((target: EventTarget | null, triggerPulse = false) => {
    if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement) {
      if (syncCaretFrameRef.current !== null) {
        window.cancelAnimationFrame(syncCaretFrameRef.current);
      }
      syncCaretFrameRef.current = window.requestAnimationFrame(() => {
        const pos = target.selectionStart ?? target.value.length;
        setCaretRatio(computeSensitiveGazeRatio(target, pos));
        setActiveTextValue(target.value);
        setPointerRatio(null);
        if (triggerPulse) setTypingPulseKey((k) => k + 1);
        syncCaretFrameRef.current = null;
      });
    }
  }, []);

  const handleTextFieldPointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (activeFieldType !== 'text') return;
      const rect = e.currentTarget.getBoundingClientRect();
      setPointerRatio(Math.max(0, Math.min((e.clientX - rect.left) / Math.max(rect.width, 1), 1)));
    },
    [activeFieldType],
  );

  const resetTracking = useCallback(
    (randomizeMascot = false) => {
      clearPendingBlur();
      if (randomizeMascot) setMascotType(getRandomMascot());
      setActiveFieldType(null);
      setCaretRatio(0);
      setPointerRatio(null);
      setActiveTextValue('');
    },
    [clearPendingBlur],
  );

  const cycleMascot = useCallback(() => {
    clearPendingBlur();
    setMascotType((curr) => MASCOT_TYPES[(MASCOT_TYPES.indexOf(curr) + 1) % MASCOT_TYPES.length]);
  }, [clearPendingBlur]);

  useEffect(() => {
    if (open) {
      resetTracking(true);
    }
    return () => clearPendingBlur();
  }, [open, resetTracking, clearPendingBlur]);

  useEffect(() => () => {
    if (syncCaretFrameRef.current !== null) {
      window.cancelAnimationFrame(syncCaretFrameRef.current);
      syncCaretFrameRef.current = null;
    }
  }, []);

  const tracking: MascotFieldTracking = useMemo(
    () => ({
      clearPendingBlur,
      scheduleBlurReset,
      setActiveFieldType,
      setPointerRatio,
      syncCaret,
      handleTextFieldPointerMove,
    }),
    [clearPendingBlur, scheduleBlurReset, syncCaret, handleTextFieldPointerMove],
  );

  return {
    mascotType,
    activeFieldType,
    effectiveGazeRatio: pointerRatio !== null ? pointerRatio : caretRatio,
    activeTextLength: activeTextValue.length,
    hasSpecialChar: activeTextValue.includes('@') || activeTextValue.includes('.'),
    typingPulseKey,
    cycleMascot,
    resetTracking,
    tracking,
  };
}
