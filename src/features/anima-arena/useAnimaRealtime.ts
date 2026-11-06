import { useState, useEffect, useRef, useCallback } from "react";
import type { ConnectionStatus, Creature, PvpDuelState, TurnCombatEvent, PvpMatchResult, ElementType } from "./types";
import { fetchRealtimeTicket } from "./api";
import { pvpEloService } from "./services/pvpEloService";
import { getGuestProfile } from "./guest-auth";
import {
  createChallengeId,
  findOutgoingChallenge,
  getOrCreatePvpSessionId,
  listLivePeers,
  listPendingChallengesFor,
  removePresence,
  resolveInviteTarget,
  saveChallenge,
  updateChallengeStatus,
  upsertPresence,
  type PvpChallenge,
  type PvpChallengePet,
  type PvpLobbyPeer,
} from "./services/pvpLobbyService";

interface UseAnimaRealtimeOptions {
  guestId: string;
  wsUrlOverride?: string;
  displayName?: string;
  rating?: number;
  petName?: string;
}

function creatureToChallengePet(pet: Creature): PvpChallengePet {
  return {
    petId: pet.id,
    name: pet.nickname || pet.name,
    element: pet.element,
    maxHp: pet.max_hp,
    currentHp: pet.current_hp,
    atk: pet.attack,
    def: pet.defense,
    spd: pet.speed,
    skills: pet.skills?.map((skill) => ({
      id: skill.id,
      name: skill.name,
      power: skill.power,
      energyCost: skill.energyCost,
    })),
  };
}

interface ServerEnvelope {
  protocol?: string;
  type: string;
  data?: Record<string, unknown>;
  [key: string]: unknown;
}

function resolveWsUrl(rawUrl: string): string {
  if (rawUrl.startsWith("ws://") || rawUrl.startsWith("wss://")) {
    return rawUrl;
  }
  if (typeof window !== "undefined") {
    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const host = window.location.host || "localhost:5173";
    const cleanPath = rawUrl.startsWith("/") ? rawUrl : `/${rawUrl}`;
    return `${protocol}//${host}${cleanPath}`;
  }
  return rawUrl;
}

export function useAnimaRealtime({
  guestId,
  wsUrlOverride,
  displayName,
  rating = 1000,
  petName = "",
}: UseAnimaRealtimeOptions) {
  const sessionId = getOrCreatePvpSessionId();
  const [connectionStatus, setConnectionStatus] = useState<ConnectionStatus>("DISCONNECTED");
  const [isQueueing, setIsQueueing] = useState(false);
  const [pvpState, setPvpState] = useState<PvpDuelState | null>(null);
  const [turnSecondsLeft, setTurnSecondsLeft] = useState(15);
  const [reconnectCountdown, setReconnectCountdown] = useState(0);
  const [lobbyPeers, setLobbyPeers] = useState<PvpLobbyPeer[]>([]);
  const [incomingChallenge, setIncomingChallenge] = useState<PvpChallenge | null>(null);
  const [outgoingChallenge, setOutgoingChallenge] = useState<PvpChallenge | null>(null);

  const socketRef = useRef<WebSocket | null>(null);
  const bcRef = useRef<BroadcastChannel | null>(null);
  const pingIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const turnTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const reconnectTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const presenceTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const activePetRef = useRef<Creature | null>(null);
  const activeRatingRef = useRef<number>(rating);
  const isQueueingRef = useRef<boolean>(false);
  const pvpStateRef = useRef<PvpDuelState | null>(null);
  const targetWsUrlRef = useRef<string | null>(wsUrlOverride || null);
  const pendingActionsRef = useRef<{ [guestId: string]: { skillId: string; targetId: string } }>({});
  const displayNameRef = useRef(displayName || getGuestProfile().displayName);
  const petNameRef = useRef(petName);
  const opponentGuestIdRef = useRef<string | null>(null);

  useEffect(() => {
    displayNameRef.current = displayName || getGuestProfile().displayName;
    activeRatingRef.current = rating;
    petNameRef.current = petName;
  }, [displayName, rating, petName]);

  useEffect(() => {
    isQueueingRef.current = isQueueing;
  }, [isQueueing]);

  useEffect(() => {
    pvpStateRef.current = pvpState;
  }, [pvpState]);

  // Turn countdown clock
  const hasActiveDuel = Boolean(pvpState && !pvpState.isFinished);
  const currentTurn = pvpState?.currentTurn;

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

  // Handle server and local duel messages
  const handleServerMessage = useCallback((envelope: ServerEnvelope) => {
    const type = envelope.type;
    const data = (envelope.data as Record<string, unknown>) || envelope;

    switch (type) {
      case "QUEUE_JOINED":
        setIsQueueing(true);
        break;

      case "QUEUE_LEFT":
        setIsQueueing(false);
        break;

      case "PRESENCE_LIST": {
        const players = (data.players || data.peers || envelope.players) as PvpLobbyPeer[] | undefined;
        if (Array.isArray(players)) {
          const now = Date.now();
          players.forEach((peer) => {
            const sid = peer?.sessionId || peer?.guestId;
            if (sid && sid !== sessionId) {
              upsertPresence({
                sessionId: sid,
                guestId: peer.guestId || sid,
                displayName: peer.displayName || peer.guestId,
                rating: peer.rating || 1000,
                petName: peer.petName || "",
                lastSeen: now,
              });
            }
          });
          setLobbyPeers(listLivePeers(now, sessionId));
        }
        break;
      }

      case "PRESENCE_UPDATE": {
        const peerId = String(data.sessionId || data.playerId || data.guestId || "");
        if (peerId && peerId !== sessionId) {
          upsertPresence({
            sessionId: peerId,
            guestId: String(data.guestId || peerId),
            displayName: String(data.displayName || data.nickname || peerId),
            rating: Number(data.rating || 1000),
            petName: String(data.petName || ""),
            lastSeen: Date.now(),
          });
          setLobbyPeers(listLivePeers(Date.now(), sessionId));
        }
        break;
      }

      case "CHALLENGE_RECEIVED": {
        const challenge = (data.challenge || data) as PvpChallenge;
        if (challenge?.toSessionId === sessionId || challenge?.toGuestId === guestId) {
          const normalized: PvpChallenge = {
            id: challenge.id || createChallengeId(),
            fromGuestId: challenge.fromGuestId || String(data.fromPlayerId || ""),
            fromSessionId: challenge.fromSessionId || String(data.fromSessionId || data.fromPlayerId || ""),
            fromName: challenge.fromName || String(data.fromName || "Huấn luyện viên"),
            fromRating: Number(challenge.fromRating || data.fromRating || 1000),
            toGuestId: challenge.toGuestId || guestId,
            toSessionId: challenge.toSessionId || sessionId,
            pet: challenge.pet || (data.pet as PvpChallengePet),
            team: Array.isArray(challenge.team) && challenge.team.length
              ? challenge.team
              : [(challenge.pet || data.pet) as PvpChallengePet].filter(Boolean),
            createdAt: challenge.createdAt || Date.now(),
            status: "pending",
          };
          saveChallenge(normalized);
          setIncomingChallenge(normalized);
        }
        break;
      }

      case "CHALLENGE_DECLINED":
      case "CHALLENGE_CANCELLED": {
        const challengeId = String(data.challengeId || data.id || "");
        if (challengeId) updateChallengeStatus(challengeId, type === "CHALLENGE_DECLINED" ? "declined" : "cancelled");
        setOutgoingChallenge(null);
        setIncomingChallenge((prev) => (prev && prev.id === challengeId ? null : prev));
        break;
      }

      case "MATCH_FOUND": {
        setIsQueueing(false);
        const roomId = (data.roomId as string) || `pvp_${Date.now()}`;
        const ticket = (data.ticket as string) || "live_ticket";
        const oppData = data.opponent as {
          playerId?: string;
          guestId?: string;
          rating?: number;
          nickname?: string;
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

        const oppId = oppData?.playerId || "opponent_tamer";
        const oppRating = oppData?.rating || 1000;
        const oppPetRaw = oppData?.pet;

        const opponentPet = {
          petId: oppPetRaw?.petId || `pet_${oppId}`,
          name: oppPetRaw?.name || oppData?.nickname || "Linh thú đối thủ",
          element: oppPetRaw?.element || ("fire" as ElementType),
          maxHp: oppPetRaw?.maxHp || 1000,
          currentHp: oppPetRaw?.currentHp || 1000,
          atk: oppPetRaw?.atk || 120,
          def: oppPetRaw?.def || 60,
          spd: oppPetRaw?.spd || 100,
        };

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

        pendingActionsRef.current = {};
        opponentGuestIdRef.current = String(oppData?.guestId || "");

        setPvpState({
          roomId,
          ticket,
          currentTurn: 1,
          turnDeadline: new Date(Date.now() + 15000).toISOString(),
          myPlayerId: sessionId,
          opponentPlayerId: oppId,
          opponentRating: oppRating,
          myPet: activePetRef.current!,
          opponentPet,
          myActionSubmitted: false,
          recentEvents: [],
          combatLogs: [`⚔️ Ghép trận thành công! Đối thủ: ${oppData?.nickname || oppId} (${oppRating} Elo)`],
          isFinished: false,
          opponentDisconnected: false,
          disconnectGraceSeconds: 60,
        });
        break;
      }

      case "ACTION_ACCEPTED":
        setPvpState((prev) => (prev ? { ...prev, myActionSubmitted: true } : null));
        break;

      case "PVP_TURN_RESOLVED": {
        const turn = (data.turn as number) || (pvpStateRef.current?.currentTurn ?? 1);
        const events = (data.events as TurnCombatEvent[]) || [];
        const isFinished = Boolean(data.isFinished);
        const result = data.result as PvpMatchResult | undefined;

        setPvpState((prev) => {
          if (!prev) return null;

          let updatedMyHp = prev.myPet.current_hp;
          let updatedOppHp = prev.opponentPet.currentHp;
          const newLogs: string[] = [];

          for (const ev of events) {
            const isMe = ev.actorId === sessionId || ev.actorId === guestId;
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
            isFinished,
            result: result || prev.result,
          };
        });
        break;
      }

      case "PVP_MATCH_FINISHED":
      case "MATCH_FINISHED": {
        const result = (envelope.data || envelope) as unknown as PvpMatchResult;
        const winnerId = result.winnerId || (result as unknown as Record<string, unknown>).winner;
        const isWinner = winnerId === sessionId || winnerId === guestId;
        const oppRating = pvpStateRef.current?.opponentRating || 1000;
        const skipElo = opponentGuestIdRef.current === guestId;
        const eloRecord = skipElo
          ? { delta: 0, newRating: pvpEloService.getProfile(guestId).rating, profile: pvpEloService.getProfile(guestId) }
          : pvpEloService.recordMatch(guestId, Boolean(isWinner), oppRating);

        setPvpState((prev) => {
          if (!prev) return null;
          const winText = isWinner
            ? `Thắng · ${eloRecord.delta >= 0 ? '+' : ''}${eloRecord.delta} Elo`
            : `Thua · ${eloRecord.delta} Elo`;

          return {
            ...prev,
            isFinished: true,
            result: result || {
              matchId: `match_${Date.now()}`,
              roomId: prev.roomId,
              status: "FINISHED",
              winnerId: typeof winnerId === "string" ? winnerId : undefined,
              turnsTotal: prev.currentTurn,
              ratingChanges: [
                {
                  playerId: guestId,
                  previousRating: eloRecord.newRating - eloRecord.delta,
                  newRating: eloRecord.newRating,
                  delta: eloRecord.delta,
                },
              ],
              rewards: [{ playerId: guestId, gold: isWinner ? 200 : 50, exp: isWinner ? 80 : 25 }],
              settledAt: new Date().toISOString(),
            },
            combatLogs: [...prev.combatLogs, winText],
          };
        });
        break;
      }

      case "OPPONENT_DISCONNECTED":
      case "PLAYER_DISCONNECTED": {
        const discPlayerId = (data.disconnectedPlayerId || data.playerId) as string;
        if (discPlayerId !== sessionId && discPlayerId !== guestId) {
          setPvpState((prev) => (prev ? { ...prev, opponentDisconnected: true, disconnectGraceSeconds: 30 } : null));
          setReconnectCountdown(30);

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
    }
  }, [guestId, sessionId]);

  const handleServerMessageRef = useRef(handleServerMessage);
  useEffect(() => {
    handleServerMessageRef.current = handleServerMessage;
  }, [handleServerMessage]);

  // BroadcastChannel for instant local multiplayer & multi-tab fallback
  useEffect(() => {
    if (typeof BroadcastChannel === "undefined") return;

    const bc = new BroadcastChannel("anima_arena_pvp_channel");
    bcRef.current = bc;

    bc.onmessage = (event) => {
      const msg = event.data;
      if (!msg || typeof msg !== "object") return;

      if (msg.type === "BC_PRESENCE" && msg.sessionId && msg.sessionId !== sessionId) {
        upsertPresence({
          sessionId: msg.sessionId,
          guestId: msg.guestId,
          displayName: msg.displayName,
          rating: msg.rating,
          petName: msg.petName,
          lastSeen: Date.now(),
        });
        setLobbyPeers(listLivePeers(Date.now(), sessionId));
      } else if (msg.type === "BC_CHALLENGE" && msg.challenge?.toSessionId === sessionId) {
        saveChallenge(msg.challenge);
        setIncomingChallenge(msg.challenge);
      } else if (msg.type === "BC_CHALLENGE_DECLINE" && msg.challengeId) {
        updateChallengeStatus(msg.challengeId, "declined");
        setOutgoingChallenge((prev) => (prev?.id === msg.challengeId ? null : prev));
        setIncomingChallenge((prev) => (prev?.id === msg.challengeId ? null : prev));
      } else if (msg.type === "BC_CHALLENGE_CANCEL" && msg.challengeId) {
        updateChallengeStatus(msg.challengeId, "cancelled");
        setIncomingChallenge((prev) => (prev?.id === msg.challengeId ? null : prev));
        setOutgoingChallenge((prev) => (prev?.id === msg.challengeId ? null : prev));
      } else if (msg.type === "BC_CHALLENGE_ACCEPT" && msg.challenge && msg.challenge.fromSessionId === sessionId) {
        updateChallengeStatus(msg.challenge.id, "accepted");
        setOutgoingChallenge(null);
        setIsQueueing(false);
        handleServerMessageRef.current({
          type: "MATCH_FOUND",
          data: {
            roomId: msg.roomId,
            ticket: "invite_p2p",
            opponent: {
              playerId: msg.accepterSessionId,
              guestId: msg.accepterGuestId,
              rating: msg.accepterRating,
              nickname: msg.accepterName,
              pet: msg.accepterPet,
            },
          },
        });
      } else if (msg.type === "BC_QUEUE_JOIN") {
        if (isQueueingRef.current && msg.sessionId !== sessionId && activePetRef.current) {
          if (sessionId < msg.sessionId) {
            const roomId = `local_pvp_${Date.now()}`;
            bc.postMessage({
              type: "BC_MATCH_FOUND",
              roomId,
              host: { sessionId, guestId, rating: activeRatingRef.current, pet: activePetRef.current },
              challenger: { sessionId: msg.sessionId, guestId: msg.guestId, rating: msg.rating, pet: msg.pet },
            });
            handleServerMessageRef.current({
              type: "MATCH_FOUND",
              data: {
                roomId,
                ticket: "local_p2p",
                opponent: {
                  playerId: msg.sessionId,
                  guestId: msg.guestId,
                  rating: msg.rating,
                  pet: msg.pet,
                },
              },
            });
          }
        }
      } else if (msg.type === "BC_MATCH_FOUND") {
        if (isQueueingRef.current && msg.challenger.sessionId === sessionId && activePetRef.current) {
          handleServerMessageRef.current({
            type: "MATCH_FOUND",
            data: {
              roomId: msg.roomId,
              ticket: "local_p2p",
              opponent: {
                playerId: msg.host.sessionId,
                guestId: msg.host.guestId,
                rating: msg.host.rating,
                pet: msg.host.pet,
              },
            },
          });
        }
      } else if (msg.type === "BC_ACTION") {
        if (pvpStateRef.current && pvpStateRef.current.roomId === msg.roomId && msg.sessionId !== sessionId) {
          pendingActionsRef.current[msg.sessionId] = { skillId: msg.skillId, targetId: msg.targetId };
          const myAction = pendingActionsRef.current[sessionId];
          if (myAction) {
            resolveLocalTurn(myAction, pendingActionsRef.current[msg.sessionId]);
          }
        }
      }
    };

    return () => {
      bc.close();
    };
  }, [guestId, sessionId]);

  // Local turn resolution helper
  const resolveLocalTurn = (
    myAction: { skillId: string; targetId: string },
    oppAction: { skillId: string; targetId: string }
  ) => {
    const state = pvpStateRef.current;
    if (!state || state.isFinished) return;

    const myPet = state.myPet;
    const oppPet = state.opponentPet;

    // Calculate damage
    const mySkill = myPet.skills.find((s) => s.id === myAction.skillId) || myPet.skills[0];
    const myPower = mySkill?.power || 50;
    const myDmg = Math.round(myPower * (myPet.attack / 50) * (0.9 + Math.random() * 0.25));
    const nextOppHp = Math.max(0, oppPet.currentHp - myDmg);

    const oppDmg = Math.round(55 * (oppPet.atk / 50) * (0.85 + Math.random() * 0.3));
    const nextMyHp = Math.max(0, myPet.current_hp - oppDmg);

    const events: TurnCombatEvent[] = [
      {
        actorId: sessionId,
        skillId: myAction.skillId,
        damageDealt: myDmg,
        targetHpRemaining: nextOppHp,
        isCrit: Math.random() < 0.2,
      },
      {
        actorId: state.opponentPlayerId,
        skillId: oppAction.skillId,
        damageDealt: oppDmg,
        targetHpRemaining: nextMyHp,
        isCrit: Math.random() < 0.15,
      },
    ];

    const isFinished = nextOppHp <= 0 || nextMyHp <= 0;
    const winnerId = nextOppHp <= 0 ? sessionId : nextMyHp <= 0 ? state.opponentPlayerId : undefined;

    pendingActionsRef.current = {};

    handleServerMessageRef.current({
      type: "PVP_TURN_RESOLVED",
      data: {
        turn: state.currentTurn,
        events,
        isFinished,
        result: isFinished
          ? {
              matchId: `local_match_${Date.now()}`,
              roomId: state.roomId,
              status: "FINISHED",
              winnerId,
              turnsTotal: state.currentTurn,
              ratingChanges: [],
              rewards: [],
              settledAt: new Date().toISOString(),
            }
          : undefined,
      },
    });

    if (isFinished && winnerId) {
      handleServerMessageRef.current({
        type: "PVP_MATCH_FINISHED",
        data: {
          matchId: `local_match_${Date.now()}`,
          roomId: state.roomId,
          status: "FINISHED",
          winnerId,
          turnsTotal: state.currentTurn,
          ratingChanges: [],
          rewards: [],
          settledAt: new Date().toISOString(),
        },
      });
    }
  };

  // Connect to realtime server
  const connect = useCallback(async () => {
    if (socketRef.current && socketRef.current.readyState === WebSocket.OPEN) {
      return;
    }
    if (socketRef.current && socketRef.current.readyState === WebSocket.CONNECTING) {
      return;
    }

    try {
      setConnectionStatus("CONNECTING");

      // Attempt to obtain ticket from backend
      let wsUrl = targetWsUrlRef.current;
      try {
        const ticketRes = await fetchRealtimeTicket(guestId);
        wsUrl = ticketRes.ws_url || wsUrl;
      } catch {
        // Fallback to local default endpoint if ticket request fails
        wsUrl = wsUrl || "/api/battle-pets/ws/pvp/lobby";
      }

      if (!wsUrl) {
        wsUrl = "/api/battle-pets/ws/pvp/lobby";
      }
      targetWsUrlRef.current = wsUrl;

      const normalizedWsUrl = resolveWsUrl(wsUrl);
      const ws = new WebSocket(normalizedWsUrl);
      socketRef.current = ws;

      ws.onopen = () => {
        setConnectionStatus("CONNECTED");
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

  const publishPresence = useCallback(() => {
    const snapshot = {
      sessionId,
      guestId,
      displayName: displayNameRef.current,
      rating: activeRatingRef.current,
      petName: petNameRef.current,
      lastSeen: Date.now(),
    };
    upsertPresence(snapshot);
    if (bcRef.current) {
      bcRef.current.postMessage({ type: "BC_PRESENCE", ...snapshot });
    }
    const socket = socketRef.current;
    if (socket && socket.readyState === WebSocket.OPEN) {
      socket.send(
        JSON.stringify({
          protocol: "v1",
          type: "PRESENCE_UPDATE",
          playerId: sessionId,
          sessionId,
          guestId,
          displayName: snapshot.displayName,
          rating: snapshot.rating,
          petName: snapshot.petName,
        })
      );
    }
    setLobbyPeers(listLivePeers(Date.now(), sessionId));
    setIncomingChallenge(listPendingChallengesFor(sessionId)[0] || null);
    setOutgoingChallenge(findOutgoingChallenge(sessionId));
  }, [guestId, sessionId]);

  useEffect(() => {
    void connect();
    publishPresence();
    presenceTimerRef.current = setInterval(publishPresence, 2500);
    const onStorage = (event: StorageEvent) => {
      if (event.key === "anima_arena_pvp_lobby_v1" || event.key === "anima_arena_pvp_challenges_v1") {
        publishPresence();
      }
    };
    window.addEventListener("storage", onStorage);
    return () => {
      if (presenceTimerRef.current) clearInterval(presenceTimerRef.current);
      window.removeEventListener("storage", onStorage);
      removePresence(sessionId);
    };
  }, [connect, guestId, publishPresence, sessionId]);

  // Clean up on unmount
  useEffect(() => {
    return () => {
      if (pingIntervalRef.current) clearInterval(pingIntervalRef.current);
      if (turnTimerRef.current) clearInterval(turnTimerRef.current);
      if (reconnectTimerRef.current) clearInterval(reconnectTimerRef.current);
      if (presenceTimerRef.current) clearInterval(presenceTimerRef.current);
      if (socketRef.current) {
        socketRef.current.close();
      }
    };
  }, []);

  // User actions
  const joinQueue = useCallback(
    async (myPet: Creature, rating = 1000) => {
      activePetRef.current = myPet;
      activeRatingRef.current = rating;
      setIsQueueing(true);

      // 1. Post to local BroadcastChannel for zero-latency multi-tab matching
      if (bcRef.current) {
        bcRef.current.postMessage({
          type: "BC_QUEUE_JOIN",
          sessionId,
          guestId,
          rating,
          pet: {
            petId: myPet.id,
            name: myPet.nickname || myPet.name,
            element: myPet.element,
            maxHp: myPet.max_hp,
            currentHp: myPet.current_hp,
            atk: myPet.attack,
            def: myPet.defense,
            spd: myPet.speed,
            skills: myPet.skills,
          },
        });
      }

      // 2. Connect to WebSocket if not already connected
      if (!socketRef.current || socketRef.current.readyState >= WebSocket.CLOSING) {
        await connect();
      }

      const sendQueueJoin = () => {
        const socket = socketRef.current;
        if (!socket || socket.readyState !== WebSocket.OPEN) return;
        socket.send(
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
                multiplier: s.multiplier || (s.power ? s.power / 50 : 1.2),
                energyCost: s.energyCost || 15,
              })),
            },
          })
        );
      };

      if (!socketRef.current || socketRef.current.readyState !== WebSocket.OPEN) {
        socketRef.current?.addEventListener("open", sendQueueJoin, { once: true });
        return;
      }
      sendQueueJoin();
    },
    [connect, guestId, sessionId]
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

  const sendChallenge = useCallback(
    async (targetCode: string, myPet: Creature, myRating = 1000, team: Creature[] = []) => {
      const live = listLivePeers(Date.now(), sessionId);
      const target = resolveInviteTarget(targetCode, live, sessionId);
      if (!target) return false;
      const teamPets = (team.length ? team : [myPet]).slice(0, 3).map(creatureToChallengePet);
      const leadPet = creatureToChallengePet(myPet);
      activePetRef.current = myPet;
      activeRatingRef.current = myRating;
      const challenge: PvpChallenge = {
        id: createChallengeId(),
        fromGuestId: guestId,
        fromSessionId: sessionId,
        fromName: displayNameRef.current,
        fromRating: myRating,
        toGuestId: target.guestId,
        toSessionId: target.sessionId,
        pet: leadPet,
        team: teamPets,
        createdAt: Date.now(),
        status: "pending",
      };
      saveChallenge(challenge);
      setOutgoingChallenge(challenge);
      if (bcRef.current) {
        bcRef.current.postMessage({ type: "BC_CHALLENGE", challenge });
      }
      if (!socketRef.current || socketRef.current.readyState >= WebSocket.CLOSING) {
        await connect();
      }
      const socket = socketRef.current;
      if (socket && socket.readyState === WebSocket.OPEN) {
        socket.send(
          JSON.stringify({
            protocol: "v1",
            type: "CHALLENGE_CREATE",
            playerId: sessionId,
            targetPlayerId: challenge.toSessionId,
            challenge,
          })
        );
      }
      return true;
    },
    [connect, guestId, sessionId]
  );

  const declineChallenge = useCallback(
    (challengeId: string) => {
      updateChallengeStatus(challengeId, "declined");
      setIncomingChallenge(null);
      if (bcRef.current) {
        bcRef.current.postMessage({ type: "BC_CHALLENGE_DECLINE", challengeId });
      }
      const socket = socketRef.current;
      if (socket && socket.readyState === WebSocket.OPEN) {
        socket.send(JSON.stringify({ protocol: "v1", type: "CHALLENGE_DECLINE", challengeId, playerId: guestId }));
      }
    },
    [guestId]
  );

  const cancelChallenge = useCallback(
    (challengeId: string) => {
      updateChallengeStatus(challengeId, "cancelled");
      setOutgoingChallenge(null);
      if (bcRef.current) {
        bcRef.current.postMessage({ type: "BC_CHALLENGE_CANCEL", challengeId });
      }
      const socket = socketRef.current;
      if (socket && socket.readyState === WebSocket.OPEN) {
        socket.send(JSON.stringify({ protocol: "v1", type: "CHALLENGE_CANCEL", challengeId, playerId: guestId }));
      }
    },
    [guestId]
  );

  const acceptChallenge = useCallback(
    (challenge: PvpChallenge, myPet: Creature, myRating = 1000, team: Creature[] = []) => {
      const teamPets = (team.length ? team : [myPet]).slice(0, 3).map(creatureToChallengePet);
      activePetRef.current = myPet;
      activeRatingRef.current = myRating;
      updateChallengeStatus(challenge.id, "accepted");
      setIncomingChallenge(null);
      const roomId = `invite_${challenge.id}`;
      const accepterPet = creatureToChallengePet(myPet);
      if (bcRef.current) {
        bcRef.current.postMessage({
          type: "BC_CHALLENGE_ACCEPT",
          challenge,
          roomId,
          accepterGuestId: guestId,
          accepterSessionId: sessionId,
          accepterName: displayNameRef.current,
          accepterRating: myRating,
          accepterPet,
          accepterTeam: teamPets,
        });
      }
      const socket = socketRef.current;
      if (socket && socket.readyState === WebSocket.OPEN) {
        socket.send(
          JSON.stringify({
            protocol: "v1",
            type: "CHALLENGE_ACCEPT",
            challengeId: challenge.id,
            playerId: guestId,
            pet: accepterPet,
            team: teamPets,
            rating: myRating,
          })
        );
      }
      handleServerMessageRef.current({
        type: "MATCH_FOUND",
        data: {
          roomId,
          ticket: "invite_p2p",
          opponent: {
            playerId: challenge.fromSessionId,
            guestId: challenge.fromGuestId,
            rating: challenge.fromRating,
            nickname: challenge.fromName,
            pet: challenge.pet,
          },
        },
      });
    },
    [guestId, sessionId]
  );

  const submitTurnAction = useCallback(
    (skillId: string, targetId: string) => {
      if (!pvpState || pvpState.isFinished || pvpState.myActionSubmitted) return;

      const actionId = crypto.randomUUID();
      pendingActionsRef.current[sessionId] = { skillId, targetId };

      // 1. Broadcast to local channel
      if (bcRef.current) {
        bcRef.current.postMessage({
          type: "BC_ACTION",
          roomId: pvpState.roomId,
          sessionId,
          actionId,
          skillId,
          targetId,
        });
      }

      // 2. Send to WebSocket
      if (socketRef.current && socketRef.current.readyState === WebSocket.OPEN) {
        socketRef.current.send(
          JSON.stringify({
            protocol: "v1",
            type: "ACTION_SUBMIT",
            roomId: pvpState.roomId,
            turnId: pvpState.currentTurn,
            actionId,
            petInstanceId: pvpState.myPet.id,
            skillId,
            targetId,
          })
        );
      }

      setPvpState((prev) => (prev ? { ...prev, myActionSubmitted: true } : null));

      // If opponent's action is already waiting, resolve local turn
      const oppAction = pendingActionsRef.current[pvpState.opponentPlayerId];
      if (oppAction) {
        resolveLocalTurn({ skillId, targetId }, oppAction);
      }
    },
    [pvpState, sessionId]
  );

  const resetMatch = useCallback(() => {
    setPvpState(null);
    setIsQueueing(false);
    pendingActionsRef.current = {};
  }, []);

  return {
    connectionStatus,
    isQueueing,
    pvpState,
    turnSecondsLeft,
    reconnectCountdown,
    sessionId,
    lobbyPeers,
    incomingChallenge,
    outgoingChallenge,
    connect,
    joinQueue,
    leaveQueue,
    sendChallenge,
    acceptChallenge,
    declineChallenge,
    cancelChallenge,
    submitTurnAction,
    resetMatch,
  };
}
