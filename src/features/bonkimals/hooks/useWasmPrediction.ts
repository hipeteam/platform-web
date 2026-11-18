import * as React from 'react';
import { WasmPredictor } from '../lib/wasmPrediction';
import type { PredictedPosition } from '../lib/wasmPrediction';
import type { RoomSnapshot } from '../transport/roomSnapshot';

export interface WasmPredictionApi {
  /** True once the wasm module has loaded and a predictor is available. */
  ready: boolean;
  /** Rebuild the prediction world from an authoritative server snapshot. */
  reconcile: (snapshot: RoomSnapshot, playerId: string) => void;
  /** Predict the local player's position for the current input. */
  predictLocal: (
    move: { dx: number; dy: number },
    ticks: number,
    flags?: number,
  ) => PredictedPosition | null;
}

/**
 * Loads the `bm-sim` wasm module and exposes a predictor that reconciles with
 * server snapshots and predicts local movement between them. Pass `enabled =
 * false` (e.g. for local bot rooms or before the socket connects) to skip the
 * download entirely. Prediction is best-effort: if the wasm fails to load, the
 * hook reports `ready = false` and callers simply fall back to server snapshots.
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
    (snapshot: RoomSnapshot, playerId: string) => {
      predictorRef.current?.reconcile(snapshot, playerId);
    },
    [],
  );

  const predictLocal = React.useCallback(
    (move: { dx: number; dy: number }, ticks: number, flags = 0) =>
      predictorRef.current?.predictLocal(move, ticks, flags) ?? null,
    [],
  );

  return { ready, reconcile, predictLocal };
}