import type React from 'react';

export type MascotType = 'cat' | 'shiba' | 'panda';

export const MASCOT_TYPES: MascotType[] = ['cat', 'shiba', 'panda'];

export const AUTH_LOGIN_ERROR_ID = 'auth-login-error';

export function getRandomMascot(): MascotType {
  const index = Math.floor(Math.random() * MASCOT_TYPES.length);
  return MASCOT_TYPES[index];
}

let sharedMeasureCtx: CanvasRenderingContext2D | null = null;

export function computeSensitiveGazeRatio(
  input: HTMLInputElement | HTMLTextAreaElement,
  caretPos?: number | null,
): number {
  const value = input.value || '';
  const pos = Math.max(0, Math.min(caretPos ?? input.selectionStart ?? value.length, value.length));
  if (pos === 0) return 0;

  let pixelWidth = pos * 8.5;
  if (typeof document !== 'undefined') {
    if (!sharedMeasureCtx) {
      const canvas = document.createElement('canvas');
      sharedMeasureCtx = canvas.getContext('2d');
    }
    if (sharedMeasureCtx && typeof window !== 'undefined') {
      const style = window.getComputedStyle(input);
      sharedMeasureCtx.font =
        style.font || `${style.fontWeight} ${style.fontSize} ${style.fontFamily || 'sans-serif'}`;
      pixelWidth = sharedMeasureCtx.measureText(value.slice(0, pos)).width;
    }
  }

  const inputWidth = Math.max(140, (input.clientWidth || 240) - 28);
  const effectiveSpan = Math.min(inputWidth * 0.75, 170);
  const rawPixelRatio = Math.max(0, Math.min(pixelWidth / effectiveSpan, 1));

  // Tăng độ nhạy cao cho những ký tự đầu tiên
  const curvedPixelRatio = 1 - Math.pow(1 - rawPixelRatio, 2.25);
  const shortCharBoost = 1 - Math.pow(1 - Math.min(pos / 14, 1), 2.1);

  return Math.max(0, Math.min(curvedPixelRatio * 0.55 + shortCharBoost * 0.45, 1));
}

export interface MascotFieldTracking {
  clearPendingBlur: () => void;
  scheduleBlurReset: () => void;
  setActiveFieldType: (type: 'text' | 'password' | null) => void;
  setPointerRatio: (ratio: number | null) => void;
  syncCaret: (target: EventTarget | null, triggerPulse?: boolean) => void;
  handleTextFieldPointerMove: (e: React.PointerEvent<HTMLDivElement>) => void;
}
