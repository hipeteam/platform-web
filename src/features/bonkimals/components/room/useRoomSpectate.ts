import React from 'react';
import { sound } from '../../lib/sound';
import type { GameRenderState } from '../../lib/useGameRenderState';
import type { HCRoomPlayer } from '../../types';

export function useRoomSpectate(
  renderState: GameRenderState,
  getRenderState: () => GameRenderState,
  myPlayerIdRef: React.MutableRefObject<string | null>,
  roomPlayers: ReadonlyArray<HCRoomPlayer>,
) {
  const [spectateTargetId, setSpectateTargetId] = React.useState<string | null>(null);

  const handleCycleSpectate = React.useCallback(() => {
    const roster = getRenderState().playerRoster ?? [];
    const aliveIds = roster
      .filter((p) => !p.eliminated && p.id !== myPlayerIdRef.current)
      .map((p) => p.id);
    if (aliveIds.length === 0) {
      setSpectateTargetId(null);
      return;
    }
    sound.play('click');
    setSpectateTargetId((prev) => {
      if (!prev) return aliveIds[0];
      const idx = aliveIds.indexOf(prev);
      if (idx === -1) return aliveIds[0];
      return idx + 1 < aliveIds.length ? aliveIds[idx + 1] : null;
    });
  }, [getRenderState, myPlayerIdRef]);

  React.useEffect(() => {
    if (!renderState.eliminated || renderState.phase === 'FINISHED') {
      setSpectateTargetId((prev) => (prev === null ? prev : null));
    }
  }, [renderState.eliminated, renderState.phase]);

  const spectatedPlayerName = React.useMemo(() => {
    if (!spectateTargetId) return null;
    const fromRoster = renderState.playerRoster?.find((p) => p.id === spectateTargetId);
    if (fromRoster) return fromRoster.name;
    return roomPlayers.find((p) => p.player_id === spectateTargetId)?.display_name ?? null;
  }, [renderState.playerRoster, roomPlayers, spectateTargetId]);

  return { spectateTargetId, spectatedPlayerName, handleCycleSpectate };
}
