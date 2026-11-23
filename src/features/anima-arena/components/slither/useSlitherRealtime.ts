import { useCallback, useEffect, useRef } from 'react';
import { SocketEngine } from '@/core/realtime';
import { submitMatchToBackend } from '../../services/slitherCareerService';
import {
  fetchSlitherOnlineStatus,
  issueSlitherTicketAndWsUrl,
  sanitizeSlitherRoomId,
  type SlitherInboundEnvelope,
  type SlitherPeerData,
} from '../../services/slitherRealtimeService';
import { slitherSfx } from './slitherSoundFx';
import { BASE_SPEED, INITIAL_LENGTH, type Point, type SlitherGameState } from './slitherTypes';

export interface UseSlitherRealtimeOptions {
  roomId: string;
  selectedSkin: string;
  playerIdRef: React.MutableRefObject<string>;
  playerNameRef: React.MutableRefObject<string>;
  selectedSkinRef: React.MutableRefObject<string>;
  gameStateRef: React.MutableRefObject<SlitherGameState>;
  socketEngineRef: React.MutableRefObject<SocketEngine<SlitherInboundEnvelope> | null>;
  matchReceiptRef: React.MutableRefObject<string | null>;
  pendingMatchRecordRef: React.MutableRefObject<
    Omit<Parameters<typeof submitMatchToBackend>[0], 'player_id' | 'match_receipt'> | null
  >;
  onOnlineCountChange: (count: number) => void;
  onWsConnectedChange: (connected: boolean) => void;
  onSpawnFoodFromCorpse: (segments: Point[], skinId: string) => void;
  onKillNotification: (text: string) => void;
}

export function useSlitherRealtime({
  roomId,
  selectedSkin,
  playerIdRef,
  playerNameRef,
  selectedSkinRef,
  gameStateRef,
  socketEngineRef,
  matchReceiptRef,
  pendingMatchRecordRef,
  onOnlineCountChange,
  onWsConnectedChange,
  onSpawnFoodFromCorpse,
  onKillNotification,
}: UseSlitherRealtimeOptions): void {
  const handlePeerMessage = useCallback(
    (type: string, data?: SlitherPeerData) => {
      if (!data) return;
      const gState = gameStateRef.current;

      if (type === 'MATCH_RECEIPT') {
        const receipt = typeof data.receipt === 'string' ? data.receipt : '';
        if (receipt) {
          matchReceiptRef.current = receipt;
          if (pendingMatchRecordRef.current) {
            void submitMatchToBackend({
              ...pendingMatchRecordRef.current,
              player_id: playerIdRef.current,
              match_receipt: receipt,
            });
            pendingMatchRecordRef.current = null;
            matchReceiptRef.current = null;
          }
        }
      } else if (type === 'SYNC_POSITION') {
        if (data.id && data.id !== playerIdRef.current) {
          const x = Number(data.x ?? 0);
          const y = Number(data.y ?? 0);
          const angle = Number(data.angle ?? 0);
          const speed = Number(data.speed ?? BASE_SPEED);
          const isBoosting = Boolean(data.isBoosting);
          const score = Number(data.score ?? INITIAL_LENGTH * 10);
          const kills = Number(data.kills ?? 0);
          const segments = Array.isArray(data.segments) && data.segments.length > 0 ? data.segments : [{ x, y }];
          const existing = gState.remoteSnakes.get(data.id);
          if (existing) {
            Object.assign(existing, {
              name: data.name || existing.name,
              skinId: data.skinId || existing.skinId,
              score,
              kills,
              speed,
              isBoosting,
              targetX: x,
              targetY: y,
              snapshotX: x,
              snapshotY: y,
              snapshotAt: performance.now(),
              targetAngle: angle,
              targetSegments: segments,
            });
          } else {
            gState.remoteSnakes.set(data.id, {
              id: data.id,
              name: data.name || 'Chiến Xà',
              isBot: false,
              isRemote: true,
              skinId: data.skinId || 'gold',
              x,
              y,
              prevX: x,
              prevY: y,
              angle,
              targetAngle: angle,
              speed,
              isBoosting,
              segments: segments.map((pt) => ({ ...pt })),
              score,
              kills,
              isDead: false,
              targetX: x,
              targetY: y,
              snapshotX: x,
              snapshotY: y,
              snapshotAt: performance.now(),
              targetSegments: segments,
            });
            onOnlineCountChange(Math.max(1, gState.remoteSnakes.size + 1));
          }
        }
        if (data.eatenFoods && Array.isArray(data.eatenFoods) && data.eatenFoods.length > 0) {
          const eatenSet = new Set(data.eatenFoods);
          gState.foods = gState.foods.filter((f) => !eatenSet.has(f.id));
        }
      } else if (type === 'ROOM_WELCOME' || type === 'MEMBER_JOINED' || type === 'MEMBER_LEFT') {
        if (data.player_count !== undefined) onOnlineCountChange(data.player_count);
        if (type === 'MEMBER_LEFT' && data.id) {
          gState.remoteSnakes.delete(data.id);
          onOnlineCountChange(Math.max(1, gState.remoteSnakes.size + 1));
        }
        if (type === 'MEMBER_JOINED' && data.id !== playerIdRef.current) {
          const p = gState.player;
          if (p && !p.isDead) {
            gState.broadcastChannel?.postMessage({
              type: 'SYNC_POSITION',
              data: {
                id: p.id,
                name: p.name,
                skinId: p.skinId,
                x: Math.round(p.x * 10) / 10,
                y: Math.round(p.y * 10) / 10,
                angle: Math.round(p.angle * 100) / 100,
                speed: Math.round(p.speed * 10) / 10,
                isBoosting: p.isBoosting,
                score: p.score,
                kills: p.kills,
                segments: p.segments.slice(0, 50).map((pt) => ({
                  x: Math.round(pt.x * 10) / 10,
                  y: Math.round(pt.y * 10) / 10,
                })),
              },
            });
          }
        }
      } else if (type === 'SNAKE_DIED') {
        if (!data.serverVerified) return;
        if (data.id && data.id === playerIdRef.current) {
          gState.pendingPeerDeath = { killerId: data.killerId, killerName: data.killerName };
          return;
        }
        if (data.id && data.id !== playerIdRef.current) {
          const dead = gState.remoteSnakes.get(data.id);
          if (!dead) return;
          onSpawnFoodFromCorpse(data.segments || dead.segments, data.skinId || dead.skinId || 'gold');
          gState.remoteSnakes.delete(data.id);
          onOnlineCountChange(Math.max(1, gState.remoteSnakes.size + 1));

          const localPlayer = gState.player;
          if (localPlayer && data.killerId === playerIdRef.current && !localPlayer.isDead) {
            localPlayer.kills += 1;
            localPlayer.score += 250;
            slitherSfx.playKill();
            onKillNotification(`⚔️ Bạn đã hạ gục ${data.victimName || 'đối thủ'}! (+250 điểm)`);
          } else if (data.victimName && data.killerName) {
            onKillNotification(`💀 ${data.killerName} đã hạ gục ${data.victimName}!`);
          }
        }
      }
    },
    [
      gameStateRef,
      matchReceiptRef,
      onKillNotification,
      onOnlineCountChange,
      onSpawnFoodFromCorpse,
      pendingMatchRecordRef,
      playerIdRef,
    ],
  );

  const handlePeerMessageRef = useRef(handlePeerMessage);
  useEffect(() => {
    handlePeerMessageRef.current = handlePeerMessage;
  }, [handlePeerMessage]);

  // Same-browser multi-tab BroadcastChannel per room
  useEffect(() => {
    const playerId = playerIdRef.current;
    const cleanRoomId = sanitizeSlitherRoomId(roomId);
    let channel: BroadcastChannel | null = null;
    const gameState = gameStateRef.current;
    gameState.remoteSnakes.clear();

    try {
      channel = new BroadcastChannel(`slither_arena_room_${cleanRoomId}`);
      gameState.broadcastChannel = channel;
      channel.postMessage({
        type: 'MEMBER_JOINED',
        data: {
          id: playerId,
          name: playerNameRef.current.trim() || 'Chiến Xà',
          skinId: selectedSkinRef.current,
        },
      });
      channel.onmessage = (event: MessageEvent<SlitherInboundEnvelope>) => {
        const { type, data } = event.data || {};
        if (type) handlePeerMessageRef.current(type, data);
      };
    } catch { /* ignore unsupported */ }

    return () => {
      if (channel) {
        channel.postMessage({ type: 'MEMBER_LEFT', data: { id: playerId } });
        channel.close();
      }
      if (gameState.broadcastChannel === channel) gameState.broadcastChannel = null;
    };
  }, [gameStateRef, playerIdRef, playerNameRef, roomId, selectedSkinRef]);

  // Unified Realtime Multiplayer WebSocket via @/core/realtime + signed /api/slither/ticket
  useEffect(() => {
    const cleanRoomId = sanitizeSlitherRoomId(roomId);
    const abortController = new AbortController();
    let isDisposed = false;

    void fetchSlitherOnlineStatus().then((status) => {
      if (!isDisposed && status && socketEngineRef.current?.currentState !== 'CONNECTED') {
        onOnlineCountChange(Math.max(1, Number(status.total_online || status.default_arena_count || 0) + 1));
      }
    });

    const engine = new SocketEngine<SlitherInboundEnvelope>({
      url: async () => {
        const { url, ticketData } = await issueSlitherTicketAndWsUrl({
          roomId: cleanRoomId,
          skinId: selectedSkin,
          playerId: playerIdRef.current,
          playerName: playerNameRef.current,
          signal: abortController.signal,
        });
        if (ticketData.player_id) {
          playerIdRef.current = ticketData.player_id;
          if (gameStateRef.current.player) gameStateRef.current.player.id = ticketData.player_id;
        }
        return url;
      },
      heartbeat: { intervalMs: 25_000, timeoutMs: 12_000, buildPingMessage: () => ({ type: 'PING' }) },
      backoff: { initialDelayMs: 2_000, maxDelayMs: 12_000, factor: 1.5, jitterRatio: 0.2, maxAttempts: 6 },
      onStateChange: (state) => {
        if (!isDisposed) onWsConnectedChange(state === 'CONNECTED');
      },
      onMessage: (parsed) => {
        if (!isDisposed && parsed?.type) handlePeerMessageRef.current(parsed.type, parsed.data);
      },
      onError: () => {
        if (!isDisposed) onWsConnectedChange(false);
      },
    });

    socketEngineRef.current = engine;
    engine.connect();

    return () => {
      isDisposed = true;
      abortController.abort();
      engine.disconnect();
      if (socketEngineRef.current === engine) socketEngineRef.current = null;
      onWsConnectedChange(false);
    };
  }, [gameStateRef, onOnlineCountChange, onWsConnectedChange, playerIdRef, playerNameRef, roomId, selectedSkin, socketEngineRef]);
}
