import type { BackoffOptions } from './types';

const DEFAULT_INITIAL_DELAY_MS = 1000;
const DEFAULT_MAX_DELAY_MS = 15000;
const DEFAULT_FACTOR = 1.8;
const DEFAULT_JITTER_RATIO = 0.25;

/**
 * Computes exponential backoff delay with symmetric bounded jitter to prevent
 * thundering-herd reconnect spikes when backend services restart.
 */
export function computeReconnectDelay(
  attempt: number,
  options?: BackoffOptions,
  randomFn: () => number = Math.random,
): number {
  const initialDelayMs = Math.max(0, options?.initialDelayMs ?? DEFAULT_INITIAL_DELAY_MS);
  const maxDelayMs = Math.max(initialDelayMs, options?.maxDelayMs ?? DEFAULT_MAX_DELAY_MS);
  const factor = Math.max(1, options?.factor ?? DEFAULT_FACTOR);
  const jitterRatio = Math.max(0, Math.min(1, options?.jitterRatio ?? DEFAULT_JITTER_RATIO));

  const safeAttempt = Math.max(0, attempt);
  const exponential = Math.min(maxDelayMs, initialDelayMs * Math.pow(factor, safeAttempt));

  if (jitterRatio === 0) {
    return Math.round(exponential);
  }

  const normalizedRandom = Math.max(0, Math.min(1, randomFn()));
  const jitterOffset = (normalizedRandom * 2 - 1) * jitterRatio * exponential;
  return Math.max(0, Math.min(maxDelayMs, Math.round(exponential + jitterOffset)));
}
