import * as React from 'react';
import { WasmPredictor } from '../lib/wasmPrediction';
import type { PredictedFrame, PredictedPosition } from '../lib/wasmPrediction';
import type { InputRingBuffer } from '../transport/inputBuffer';
import type { ClientInput, RoomSnapshot } from '../transport/roomSnapshot';

export interface WasmPredictionApi {
  /** True once the wasm module has loaded and a predictor is available. */
  ready: boolean;
  /** Reconcile the prediction world from an authoritative server snapshot. */
  reconcile: (
    snapshot: RoomSnapshot,
    playerId: string,
    sharedInputBuffer?: InputRingBuffer,
  ) => void;
  /** Predict the local player's position for a fixed integer number of ticks. */
  predictLocal: (
    move: { dx: number; dy: number },
    ticks: number,
    flags?: number,
  ) => PredictedPosition | null;
  /** Advance fixed steps & extrapolate smoothly for 60–240 Hz RAF rendering. */
  predictFrame: (
    move: { dx: number; dy: number },
    dtSeconds: number,
    flags?: number,
    lookYaw?: number,
    onFixedStep?: (input: ClientInput) => void,
  ) => PredictedFrame | null;
  /** Reset predictor state without unloading the compiled wasm module. */
  reset: () => void;
}

/** Guard against NaN / Infinity prediction drift from WASM physics. */
export function sanitizePredictedFrame(frame: PredictedFrame | null | undefined): PredictedFrame | null {
  if (!frame) return null;
  if (
    !Number.isFinite(frame.x) ||
    !Number.isFinite(frame.y) ||
    !Number.isFinite(frame.z) ||
    !Number.isFinite(frame.vx) ||
    !Number.isFinite(frame.vz)
  ) {
    return null;
  }
  return {
    ...frame,
    look_yaw: Number.isFinite(frame.look_yaw) ? frame.look_yaw : 0,
    stamina: Number.isFinite(frame.stamina) ? Math.max(0, Math.min(200, frame.stamina)) : 100,
    muscle_strength:
      typeof frame.muscle_strength === 'number' && Number.isFinite(frame.muscle_strength)
        ? Math.max(0, Math.min(1, frame.muscle_strength))
        : 1.0,
  };
}

export function sanitizePredictedPosition(pos: PredictedPosition | null | undefined): PredictedPosition | null {
  if (!pos) return null;
  if (!Number.isFinite(pos.x) || !Number.isFinite(pos.y) || !Number.isFinite(pos.z)) {
    return null;
  }
  return pos;
}

/**
 * Loads the `bm-sim` wasm module and exposes a persistent predictor that
 * reconciles with server snapshots and predicts local movement across 60–240 Hz
 * frames. Pass `enabled = false` (e.g. for local bot rooms) to skip loading.
 */
export function useWasmPrediction(enabled: boolean): WasmPredictionApi {
  const predictorRef = React.useRef<WasmPredictor | null>(null);
  const [ready, setReady] = React.useState(false);

  React.useEffect(() => {
    if (!enabled) {
      setReady(false);
      return;
    }
    let cancelled = false;
    WasmPredictor.create()
      .then((predictor) => {
        if (cancelled) {
          predictor.dispose();
          return;
        }
        predictorRef.current = predictor;
        setReady(true);
      })
      .catch(() => {
        if (!cancelled) setReady(false);
      });
    return () => {
      cancelled = true;
      predictorRef.current?.dispose();
      predictorRef.current = null;
    };
  }, [enabled]);

  const reconcile = React.useCallback(
    (snapshot: RoomSnapshot, playerId: string, sharedInputBuffer?: InputRingBuffer) => {
      try {
        predictorRef.current?.reconcile(snapshot, playerId, sharedInputBuffer);
      } catch {
        // Ignore transient wasm reconcile mismatch; next authoritative snapshot recovers cleanly
      }
    },
    [],
  );

  const predictLocal = React.useCallback(
    (move: { dx: number; dy: number }, ticks: number, flags = 0) => {
      try {
        const dx = Number.isFinite(move.dx) ? move.dx : 0;
        const dy = Number.isFinite(move.dy) ? move.dy : 0;
        return sanitizePredictedPosition(predictorRef.current?.predictLocal({ dx, dy }, ticks, flags));
      } catch {
        return null;
      }
    },
    [],
  );

  const predictFrame = React.useCallback(
    (
      move: { dx: number; dy: number },
      dtSeconds: number,
      flags = 0,
      lookYaw = 0,
      onFixedStep?: (input: ClientInput) => void,
    ) => {
      try {
        const dx = Number.isFinite(move.dx) ? move.dx : 0;
        const dy = Number.isFinite(move.dy) ? move.dy : 0;
        const dt = Number.isFinite(dtSeconds) ? Math.min(0.1, Math.max(0, dtSeconds)) : 0;
        const yaw = Number.isFinite(lookYaw) ? lookYaw : 0;
        return sanitizePredictedFrame(
          predictorRef.current?.predictFrame({ dx, dy }, dt, flags, yaw, onFixedStep),
        );
      } catch {
        return null;
      }
    },
    [],
  );

  const reset = React.useCallback(() => {
    try {
      predictorRef.current?.dispose();
    } catch {
      // ignore
    }
    predictorRef.current = null;
    setReady(false);
  }, []);

  return React.useMemo(
    () => ({ ready, reconcile, predictLocal, predictFrame, reset }),
    [ready, reconcile, predictLocal, predictFrame, reset],
  );
}
