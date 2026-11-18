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
      predictorRef.current?.reconcile(snapshot, playerId, sharedInputBuffer);
    },
    [],
  );

  const predictLocal = React.useCallback(
    (move: { dx: number; dy: number }, ticks: number, flags = 0) =>
      predictorRef.current?.predictLocal(move, ticks, flags) ?? null,
    [],
  );

  const predictFrame = React.useCallback(
    (
      move: { dx: number; dy: number },
      dtSeconds: number,
      flags = 0,
      lookYaw = 0,
      onFixedStep?: (input: ClientInput) => void,
    ) => predictorRef.current?.predictFrame(move, dtSeconds, flags, lookYaw, onFixedStep) ?? null,
    [],
  );

  const reset = React.useCallback(() => {
    predictorRef.current?.dispose();
  }, []);

  return React.useMemo(
    () => ({ ready, reconcile, predictLocal, predictFrame, reset }),
    [ready, reconcile, predictLocal, predictFrame, reset],
  );
}
