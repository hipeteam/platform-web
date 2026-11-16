import { useCallback, useEffect, useRef, useState } from 'react';
import { getApiErrorMessage } from '@/services/api';
import { HappyClubLocalClient, type HappyClubLocalStatus, type HappyClubLocalConfig } from '../services/happyClubLocalClient';
import type { HCSnapshotMessage, HCGameMode, HCMapId, HCTeamId, HCPlushieId } from '../types';
import type { HCPlushieAccessory } from '../theme';

interface UseHappyClubLocalSocketOptions {
  roomCode?: string | null;
  enabled?: boolean;
  onSnapshot?: (snapshot: HCSnapshotMessage) => void;
  /** Selected plushie for local player. */
  localPlushieId?: HCPlushieId;
  /** Selected color for local player. */
  localColor?: string | null;
  /** Selected accessory for local player. */
  localAccessory?: HCPlushieAccessory;
  /** Selected game mode. */
  gameMode?: HCGameMode;
  /** Selected map. */
  mapId?: HCMapId;
  /** Whether Party Cup mode. */
  isPartyCup?: boolean;
}

export function useHappyClubLocalSocket({
  roomCode,
  enabled = false,
  onSnapshot,
  localPlushieId = 'bo',
  localColor = null,
  localAccessory = 'none',
  gameMode = 'color_rush',
  mapId = 'gummy_spring_box',
  isPartyCup = false,
}: UseHappyClubLocalSocketOptions) {
  const [status, setStatus] = useState<HappyClubLocalStatus>('idle');
  const [error, setError] = useState<string | null>(null);
  const [playerId, setPlayerId] = useState<string | null>(null);
  const [latest, setLatest] = useState<HCSnapshotMessage | null>(null);
  const [isHost, setIsHost] = useState(false);
  const clientRef = useRef<HappyClubLocalClient | null>(null);
  const onSnapshotRef = useRef(onSnapshot);

  useEffect(() => { onSnapshotRef.current = onSnapshot; }, [onSnapshot]);

  const connect = useCallback(async () => {
    if (!roomCode || !enabled) return;
    setError(null);
    try {
      clientRef.current?.disconnect();
      
      // Create local player config
      const localPlayerId = `local_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
      const localPlayerName = 'Player 1';
      
      // Create bot players
      const botNames = ['Bot 1', 'Bot 2', 'Bot 3'];
      const botPlushies = ['miu', 'mochi', 'bep'] as HCPlushieId[];
      
      const players = [
        {
          id: localPlayerId,
          name: localPlayerName,
          plushieId: localPlushieId,
          color: localColor,
          accessory: localAccessory,
          teamId: null as HCTeamId,
          isHost: true,
          isLocal: true,
        },
        ...botNames.map((name, i) => ({
          id: `bot_${i + 1}`,
          name,
          plushieId: botPlushies[i],
          color: null,
          accessory: 'none' as HCPlushieAccessory,
          teamId: null as HCTeamId,
          isHost: false,
          isLocal: false,
        })),
      ];

      const config: HappyClubLocalConfig = {
        roomCode,
        mode: gameMode,
        mapId,
        maxRounds: 6,
        players,
        localPlayerId,
        localPlayerName,
        localPlayerPlushieId: localPlushieId,
        localPlayerColor: localColor,
        localPlayerAccessory: localAccessory,
        localPlayerTeamId: null,
        isPartyCup,
      };

      const client = new HappyClubLocalClient({
        onStatus: (s, msg) => {
          setStatus(s);
          if (msg && s === 'error') setError(msg);
        },
        onSnapshot: (snap) => {
          setLatest(snap);
          // Local snapshots have state.players structure
          const localSnap = snap as { state?: { players?: Array<{ player_id: string }> } };
          if (localSnap.state?.players?.[0]?.player_id) {
            setPlayerId(localSnap.state.players[0].player_id);
          }
          onSnapshotRef.current?.(snap);
        },
        onError: (code, message) => setError(`${code}: ${message}`),
        onHostChanged: (host) => setIsHost(host),
      });
      clientRef.current = client;
      
      await client.connect(config);
    } catch (e) {
      setStatus('error');
      setError(getApiErrorMessage(e, e instanceof Error ? e.message : 'Failed to connect to local session'));
    }
  }, [roomCode, enabled, localPlushieId, localColor, localAccessory, gameMode, mapId, isPartyCup]);

  const disconnect = useCallback(() => {
    clientRef.current?.disconnect();
    clientRef.current = null;
    setStatus('idle');
  }, []);

  const sendMove = useCallback((dx: number, dy: number) => {
    clientRef.current?.sendMove(dx, dy);
  }, []);

  const sendAction = useCallback((payload: { type: string; dx?: number; dy?: number; emoteIndex?: number }) => {
    clientRef.current?.sendAction(payload);
  }, []);

  const sendSync = useCallback(() => {
    clientRef.current?.sendSync();
  }, []);

  useEffect(() => {
    if (enabled && roomCode) {
      void connect();
    } else {
      disconnect();
    }
    return () => {
      clientRef.current?.disconnect();
    };
  }, [enabled, roomCode, connect, disconnect]);

  return {
    status,
    error,
    playerId,
    latest,
    isHost,
    sendMove,
    sendAction,
    sendSync,
    connect,
    disconnect,
    client: clientRef.current,
  };
}