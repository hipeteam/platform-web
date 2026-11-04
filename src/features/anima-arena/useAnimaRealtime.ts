import { useState, useEffect, useRef, useCallback } from "react";
import type { ConnectionStatus, Creature, PvpDuelState, TurnCombatEvent, PvpMatchResult, ElementType } from "./types";
import { fetchRealtimeTicket } from "./api";

interface UseAnimaRealtimeOptions {
  guestId: string;
  wsUrlOverride?: string;
}

export function useAnimaRealtime({ guestId, wsUrlOverride }: UseAnimaRealtimeOptions) {
  const [connectionStatus, setConnectionStatus] = useState<ConnectionStatus>("DISCONNECTED");
  const [isQueueing, setIsQueueing] = useState(false);
  const [pvpState, setPvpState] = useState<PvpDuelState | null>(null);
  const [turnSecondsLeft, setTurnSecondsLeft] = useState(15);
  const [reconnectCountdown, setReconnectCountdown] = useState(0);

  const socketRef = useRef<WebSocket | null>(null);
  const pingIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const turnTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const reconnectTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const activePetRef = useRef<Creature | null>(null);
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const pendingQueueRef = useRef<{ myPet: Creature; rating: number } | null>(null);
  const targetWsUrlRef = useRef<string>(wsUrlOverride || "ws://127.0.0.1:3001/ws");

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const sendQueueJoinPayload = useCallback(
    (ws: WebSocket, myPet: Creature, rating: number) => {
      ws.send(
        JSON.stringify({
          protocol: "v1",
          type: "QUEUE_JOIN",
          playerId: guestId,
          rating,
          pet: {
            petId: myPet.id,
            ownerId: guestId,
            name: myPet.nickname || myPet.name,
            element: myPet.element.toUpperCase(),
            level: myPet.level,
            maxHp: myPet.max_hp,
            currentHp: myPet.current_hp,
            atk: myPet.attack,
            def: myPet.defense,
            spd: myPet.speed,
            maxEnergy: 100,
            currentEnergy: 100,
            currentShield: 0,
            skills: myPet.skills.map((s) => ({
              id: s.id,
              name: s.name,
              type: "ATTACK",
              multiplier: s.multiplier ?? (s.power ? s.power / 50 : 1.2),
              energyCost: s.type === "basic" ? 0 : (s.energyCost ?? 15),
              cooldownTurns: s.cooldownTurns ?? 0,
            })),
            skillCooldowns: {},
            statusEffects: {},
          },
        })
      );
    },
    [guestId]
  );

  // Clear timers on unmount
  useEffect(() => {
    return () => {
      if (pingIntervalRef.current) clearInterval(pingIntervalRef.current);
      if (turnTimerRef.current) clearInterval(turnTimerRef.current);
      if (reconnectTimerRef.current) clearInterval(reconnectTimerRef.current);
      if (socketRef.current) {
        socketRef.current.close();
      }
    };
  }, []);

  interface ServerEnvelope {
    protocol?: string;
    type: string;
    data?: Record<string, unknown>;
    [key: string]: unknown;
  }

  const handleServerMessageRef = useRef<(envelope: ServerEnvelope) => void>(() => {});

  const hasActiveDuel = Boolean(pvpState && !pvpState.isFinished);
  const currentTurn = pvpState?.currentTurn;

  // Turn countdown clock
  useEffect(() => {
    if (hasActiveDuel) {
      setTurnSecondsLeft(15);
      if (turnTimerRef.current) clearInterval(turnTimerRef.current);

      turnTimerRef.current = setInterval(() => {
        setTurnSecondsLeft((prev) => {
          if (prev <= 1) {
            return 0;
          }
          return prev - 1;
        });
      }, 1000);

      return () => {
        if (turnTimerRef.current) clearInterval(turnTimerRef.current);
      };
    }
  }, [hasActiveDuel, currentTurn]);

  // Connect to realtime server
  const connect = useCallback(async () => {
    if (socketRef.current && socketRef.current.readyState === WebSocket.OPEN) {
      return;
    }

    try {
      setConnectionStatus("CONNECTING");

      // Obtain ticket from backend
      let wsUrl = targetWsUrlRef.current;
      try {
        const ticketRes = await fetchRealtimeTicket(guestId);
        if (ticketRes.ws_url) {
          wsUrl = ticketRes.ws_url;
          targetWsUrlRef.current = ticketRes.ws_url;
        }
      } catch {
        // Fallback to local default if backend ticket endpoint isn't up
      }

      const ws = new WebSocket(wsUrl);
      socketRef.current = ws;

      ws.onopen = () => {
        setConnectionStatus("CONNECTED");
        // Start ping interval
        if (pingIntervalRef.current) clearInterval(pingIntervalRef.current);
        pingIntervalRef.current = setInterval(() => {
          if (ws.readyState === WebSocket.OPEN) {
            ws.send(JSON.stringify({ protocol: "v1", type: "PING", timestamp: Date.now() }));
          }
        }, 15000);
      };

      ws.onmessage = (event) => {
        try {
          const envelope = JSON.parse(event.data) as ServerEnvelope;
          handleServerMessageRef.current(envelope);
        } catch {
          // ignore parsing error
        }
      };

      ws.onclose = () => {
        setConnectionStatus("DISCONNECTED");
        setIsQueueing(false);
        if (pingIntervalRef.current) clearInterval(pingIntervalRef.current);
      };

      ws.onerror = () => {
        setConnectionStatus("OFFLINE");
      };
    } catch {
      setConnectionStatus("OFFLINE");
    }
  }, [guestId]);

  // Handle incoming protocol envelopes
  const handleServerMessage = useCallback((envelope: ServerEnvelope) => {
    switch (envelope.type) {
      case "QUEUE_JOINED":
        setIsQueueing(true);
        break;

      case "QUEUE_LEFT":
        setIsQueueing(false);
        break;

      case "MATCH_FOUND": {
        setIsQueueing(false);
        const data = envelope.data as {
          roomId: string;
          ticket: string;
          opponent: {
            playerId: string;
            rating: number;
            pet?: {
              petId?: string;
              name?: string;
              element?: ElementType;
              maxHp?: number;
              currentHp?: number;
              atk?: number;
              def?: number;
              spd?: number;
            };
          };
        };
        const { roomId, ticket, opponent } = data;

        // Automatically join the provisioned room with ticket
        if (socketRef.current && socketRef.current.readyState === WebSocket.OPEN) {
          socketRef.current.send(
            JSON.stringify({
              protocol: "v1",
              type: "ROOM_JOIN",
              ticket,
              roomId,
            })
          );
        }

        // Initialize state
        setPvpState({
          roomId,
          ticket,
          currentTurn: 1,
          turnDeadline: new Date(Date.now() + 15000).toISOString(),
          myPlayerId: guestId,
          opponentPlayerId: opponent.playerId,
          opponentRating: opponent.rating,
          myPet: activePetRef.current!,
          opponentPet: {
            petId: opponent.pet?.petId || `pet_${opponent.playerId}`,
            name: opponent.pet?.name || "Linh thú đối thủ",
            element: opponent.pet?.element || "fire",
            maxHp: opponent.pet?.maxHp || 1000,
            currentHp: opponent.pet?.currentHp || 1000,
            atk: opponent.pet?.atk || 200,
            def: opponent.pet?.def || 60,
            spd: opponent.pet?.spd || 100,
          },
          myActionSubmitted: false,
          recentEvents: [],
          combatLogs: [`Trận đấu bắt đầu! Đối thủ: ${opponent.playerId} (${opponent.rating} Elo)`],
          isFinished: false,
          opponentDisconnected: false,
          disconnectGraceSeconds: 60,
        });
        break;
      }

      case "ROOM_JOINED": {
        // Send ROOM_READY immediately
        const data = envelope.data as { roomId?: string } | undefined;
        if (socketRef.current && socketRef.current.readyState === WebSocket.OPEN && data?.roomId) {
          socketRef.current.send(
            JSON.stringify({
              protocol: "v1",
              type: "ROOM_READY",
              roomId: data.roomId,
              ready: true,
            })
          );
        }
        break;
      }

      case "PVP_MATCH_STARTED": {
        const data = envelope.data as {
          currentTurn: number;
          turnDeadline: string;
          player1: { id: string; pet?: { maxHp?: number; currentHp?: number } };
          player2: { id: string; pet?: { maxHp?: number; currentHp?: number } };
        };
        const { currentTurn, turnDeadline, player1, player2 } = data;
        setPvpState((prev) => {
          if (!prev) return null;
          const isP1 = player1.id === guestId;
          const myPetData = isP1 ? player1.pet : player2.pet;
          const oppPetData = isP1 ? player2.pet : player1.pet;

          return {
            ...prev,
            currentTurn,
            turnDeadline,
            myActionSubmitted: false,
            myPet: {
              ...prev.myPet,
              max_hp: myPetData?.maxHp || prev.myPet.max_hp,
              current_hp: myPetData?.currentHp || prev.myPet.current_hp,
            },
            opponentPet: {
              ...prev.opponentPet,
              maxHp: oppPetData?.maxHp || prev.opponentPet.maxHp,
              currentHp: oppPetData?.currentHp || prev.opponentPet.currentHp,
            },
            combatLogs: [...prev.combatLogs, `--- LƯỢT 1 BẮT ĐẦU ---`],
          };
        });
        break;
      }

      case "ACTION_ACCEPTED":
        setPvpState((prev) => (prev ? { ...prev, myActionSubmitted: true } : null));
        break;

      case "PVP_TURN_RESOLVED": {
        const data = envelope.data as {
          turn: number;
          events: TurnCombatEvent[];
          isFinished?: boolean;
          result?: PvpMatchResult;
        };
        const { turn, events, isFinished, result } = data;
        setPvpState((prev) => {
          if (!prev) return null;

          let updatedMyHp = prev.myPet.current_hp;
          let updatedOppHp = prev.opponentPet.currentHp;
          const newLogs: string[] = [];

          for (const ev of events) {
            const isMe = ev.actorId === guestId;
            const actorName = isMe ? prev.myPet.nickname || prev.myPet.name : prev.opponentPet.name;
            const critText = ev.isCrit ? " [CHÍ MẠNG! 🔥]" : "";

            newLogs.push(`${actorName} tung chiêu! Gây ${ev.damageDealt} sát thương!${critText}`);

            if (isMe) {
              updatedOppHp = ev.targetHpRemaining;
            } else {
              updatedMyHp = ev.targetHpRemaining;
            }
          }

          if (!isFinished) {
            newLogs.push(`--- LƯỢT ${turn + 1} BẮT ĐẦU ---`);
          }

          return {
            ...prev,
            currentTurn: turn + 1,
            myActionSubmitted: false,
            myPet: { ...prev.myPet, current_hp: Math.max(0, updatedMyHp) },
            opponentPet: { ...prev.opponentPet, currentHp: Math.max(0, updatedOppHp) },
            recentEvents: events,
            combatLogs: [...prev.combatLogs, ...newLogs],
            isFinished: Boolean(isFinished),
            result: result || prev.result,
          };
        });
        break;
      }

      case "PVP_MATCH_FINISHED": {
        const result = envelope.data as unknown as PvpMatchResult;
        setPvpState((prev) => {
          if (!prev) return null;
          const isWinner = result.winnerId === guestId;
          const winText = isWinner ? "🏆 BẠN ĐÃ CHIẾN THẮNG!" : "💀 BẠN ĐÃ THUA TRẬN!";
          return {
            ...prev,
            isFinished: true,
            result,
            combatLogs: [...prev.combatLogs, winText],
          };
        });
        break;
      }

      case "PLAYER_DISCONNECTED": {
        const data = envelope.data as { playerId?: string; gracePeriodSeconds?: number };
        const { playerId, gracePeriodSeconds } = data;
        if (playerId !== guestId) {
          setPvpState((prev) => (prev ? { ...prev, opponentDisconnected: true, disconnectGraceSeconds: gracePeriodSeconds || 60 } : null));
          setReconnectCountdown(gracePeriodSeconds || 60);

          if (reconnectTimerRef.current) clearInterval(reconnectTimerRef.current);
          reconnectTimerRef.current = setInterval(() => {
            setReconnectCountdown((c) => {
              if (c <= 1) {
                if (reconnectTimerRef.current) clearInterval(reconnectTimerRef.current);
                return 0;
              }
              return c - 1;
            });
          }, 1000);
        }
        break;
      }

      case "MATCH_ANNULLED": {
        const data = envelope.data as { reason?: string; result?: PvpMatchResult };
        const { reason, result } = data;
        if (reconnectTimerRef.current) clearInterval(reconnectTimerRef.current);
        setPvpState((prev) => {
          if (!prev) return null;
          return {
            ...prev,
            isFinished: true,
            result: result || {
              matchId: "annulled",
              roomId: prev.roomId,
              status: "ANNULLED",
              turnsTotal: prev.currentTurn,
              ratingChanges: [
                { playerId: guestId, previousRating: 1000, newRating: 1000, delta: 0 },
                { playerId: prev.opponentPlayerId, previousRating: prev.opponentRating, newRating: prev.opponentRating, delta: 0 },
              ],
              rewards: [],
              annulmentReason: reason,
              settledAt: new Date().toISOString(),
            },
            combatLogs: [
              ...prev.combatLogs,
              `⚠️ Trận đấu bị hủy bỏ do đối thủ mất kết nối quá thời gian chờ (Điểm xếp hạng không đổi 0 Elo).`,
            ],
          };
        });
        break;
      }
    }
  }, [guestId]);

  useEffect(() => {
    handleServerMessageRef.current = handleServerMessage;
  }, [handleServerMessage]);

  // User actions
  const joinQueue = useCallback(
    (myPet: Creature, rating = 1000) => {
      activePetRef.current = myPet;
      if (!socketRef.current || socketRef.current.readyState !== WebSocket.OPEN) {
        connect();
        setTimeout(() => joinQueue(myPet, rating), 800);
        return;
      }

      socketRef.current.send(
        JSON.stringify({
          protocol: "v1",
          type: "QUEUE_JOIN",
          playerId: guestId,
          rating,
          pet: {
            petId: myPet.id,
            name: myPet.nickname || myPet.name,
            element: myPet.element.toUpperCase(),
            maxHp: myPet.max_hp,
            currentHp: myPet.current_hp,
            atk: myPet.attack,
            def: myPet.defense,
            spd: myPet.speed,
            skills: myPet.skills.map((s) => ({
              id: s.id,
              name: s.name,
              multiplier: s.multiplier || s.power ? (s.power! / 50) : 1.2,
              energyCost: s.energyCost || 15,
            })),
          },
        })
      );
    },
    [connect, guestId]
  );

  const leaveQueue = useCallback(() => {
    if (socketRef.current && socketRef.current.readyState === WebSocket.OPEN) {
      socketRef.current.send(
        JSON.stringify({
          protocol: "v1",
          type: "QUEUE_LEAVE",
          playerId: guestId,
        })
      );
    }
    setIsQueueing(false);
  }, [guestId]);

  const submitTurnAction = useCallback(
    (skillId: string, targetId: string) => {
      if (!pvpState || pvpState.isFinished || pvpState.myActionSubmitted) return;
      if (!socketRef.current || socketRef.current.readyState !== WebSocket.OPEN) return;

      const actionId = crypto.randomUUID();
      socketRef.current.send(
        JSON.stringify({
          protocol: "v1",
          type: "BATTLE_ACTION",
          roomId: pvpState.roomId,
          turnId: pvpState.currentTurn,
          actionId,
          petInstanceId: pvpState.myPet.id,
          skillId,
          targetId,
        })
      );

      setPvpState((prev) => (prev ? { ...prev, myActionSubmitted: true } : null));
    },
    [pvpState]
  );

  const resetMatch = useCallback(() => {
    setPvpState(null);
    setIsQueueing(false);
  }, []);

  return {
    connectionStatus,
    isQueueing,
    pvpState,
    turnSecondsLeft,
    reconnectCountdown,
    connect,
    joinQueue,
    leaveQueue,
    submitTurnAction,
    resetMatch,
  };
}
