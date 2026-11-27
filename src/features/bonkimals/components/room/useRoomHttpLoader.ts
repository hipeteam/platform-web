import React from 'react';
import { getApiErrorMessage } from '@/services/api';
import { getBonkimalsRoom, joinBonkimalsRoom } from '../../api/bonkimalsApi';
import { resolveBmMapId } from '../../hooks/useRoomMatchLoop';
import type { HCMapId, HCRoomInfo, HCRoomModeChoice } from '../../types';
import { normalizeRustRoom, readStorage } from './roomPageUtils';
import { DEFAULT_LOCAL_BOT_COUNT } from './useRoomLoadoutState';

export interface UseRoomHttpLoaderOptions {
  roomCode: string;
  isLocalBotRoom: boolean;
  authStatus: string;
  user: { id: string; displayName?: string | null } | null;
  selectedPlushieId: string;
  vi: boolean;
  onSyncConfig: (cfg: {
    mode?: HCRoomModeChoice;
    mapId?: HCMapId;
    teamMode?: boolean;
    botCount?: number;
    botDifficulty?: string;
  }) => void;
}

/** Local lobby controls own their bot count; loading a room must not reset it. */
export function localRoomConfigPatch(): Pick<UseRoomHttpLoaderOptions['onSyncConfig'] extends (cfg: infer T) => void ? T : never, never> {
  return {};
}

export function useRoomHttpLoader({
  roomCode,
  isLocalBotRoom,
  authStatus,
  user,
  selectedPlushieId,
  vi,
  onSyncConfig,
}: UseRoomHttpLoaderOptions) {
  const [room, setRoom] = React.useState<HCRoomInfo | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const onSyncConfigRef = React.useRef(onSyncConfig);
  onSyncConfigRef.current = onSyncConfig;

  const loadRoom = React.useCallback(async () => {
    if (!roomCode) return;
    if (isLocalBotRoom) {
      const playerName = user?.displayName || readStorage('bonkimals_guest_name', 'Bạn');
      const localId = user?.id ?? 'guest_player';
      onSyncConfigRef.current(localRoomConfigPatch());
      setRoom({
        room_code: roomCode,
        room_id: roomCode,
        host_player_id: localId,
        status: 'lobby',
        player_count: 1,
        max_players: 10,
        you_are_member: true,
        bot_count: DEFAULT_LOCAL_BOT_COUNT,
        bot_difficulty: 'normal',
        players: [{ player_id: localId, display_name: playerName, is_host: true, ready: true, connected: true, team_id: 0 }],
      });
      setError(null);
      setLoading(false);
      return;
    }
    if (authStatus === 'loading') return;
    try {
      const playerName = user?.displayName || readStorage('bonkimals_guest_name', 'Bạn');
      let raw = await getBonkimalsRoom(roomCode);
      let norm = normalizeRustRoom(raw, roomCode, user?.id, playerName);
      if (!norm.you_are_member) {
        await joinBonkimalsRoom(roomCode, { playerName, plushieType: selectedPlushieId, isGuest: !user });
        raw = await getBonkimalsRoom(roomCode);
        norm = normalizeRustRoom(raw, roomCode, user?.id, playerName);
        if (!norm.you_are_member) norm = { ...norm, you_are_member: true };
      }
      onSyncConfigRef.current({
        mode: norm.config?.mode,
        mapId: norm.config?.map_id ? resolveBmMapId(norm.config.map_id, 'bouncy_arena') : undefined,
        teamMode: typeof norm.config?.team_mode === 'boolean' ? norm.config.team_mode : undefined,
        botCount: typeof norm.config?.bot_count === 'number' ? norm.config.bot_count : undefined,
        botDifficulty: norm.config?.bot_difficulty,
      });
      setRoom(norm);
      setError(null);
    } catch (e) {
      setError(getApiErrorMessage(e, vi ? 'Không tải được phòng' : 'Failed to load room'));
    } finally {
      setLoading(false);
    }
  }, [roomCode, isLocalBotRoom, authStatus, user, selectedPlushieId, vi]);

  React.useEffect(() => {
    void loadRoom();
  }, [loadRoom]);

  return { room, setRoom, loading, error, setError };
}
