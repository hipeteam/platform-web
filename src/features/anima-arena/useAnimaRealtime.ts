import { useState, useEffect, useRef, useCallback } from "react";
import type { ConnectionStatus, Creature, PvpDuelState, TurnCombatEvent, PvpMatchResult } from "./types";
import { fetchRealtimeTicket } from "./api";
import { buildRealtimeWebSocketUrl } from "@/core/realtime";
import { pvpEloService, type PvpEloProfile } from "./services/pvpEloService";
import { getGuestProfile } from "./guest-auth";
import {
  DEFAULT_PVP_STAGE_ID,
  DEFAULT_PVP_TURN_SECONDS,
  MAX_PVP_SQUAD_SIZE,
  buildActionSubmitPayload,
  buildSquadPayload,
  getPvpStageLabel,
  resolveAuthoritativeTeamsFromTurn,
  sanitizePvpStageId,
  serverFighterToCreature,
  serverFighterToOpponentUnit,
} from "./services/pvpProtocol";
import {
  createChallengeId,
  createRoomCode,
  findOutgoingChallenge,
  getCustomRoom,
  getOrCreatePvpSessionId,
  listLivePeers,
  listPendingChallengesFor,
  removeCustomRoom,
  removePresence,
  resolveInviteTarget,
  saveChallenge,
  saveCustomRoom,
  updateChallengeStatus,
  upsertPresence,
  type PvpChallenge,
  type PvpChallengePet,
  type PvpCustomRoom,
  type PvpLobbyPeer,
} from "./services/pvpLobbyService";

interface UseAnimaRealtimeOptions {
  guestId: string;
  wsUrlOverride?: string;
  displayName?: string;
  rating?: number;
  petName?: string;
}

interface ServerEnvelope {
  protocol?: string;
  type: string;
  data?: Record<string, unknown>;
  [key: string]: unknown;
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
  const [serverProfile, setServerProfile] = useState<PvpEloProfile | null>(null);
  const [realtimeError, setRealtimeError] = useState("");
  const [currentRoom, setCurrentRoom] = useState<PvpCustomRoom | null>(null);
  const [incomingRoomInvite, setIncomingRoomInvite] = useState<{
    roomCode: string;
    fromName: string;
    fromRating: number;
    fromSessionId: string;
    fromPet?: PvpChallengePet;
  } | null>(null);
  const currentRoomRef = useRef<PvpCustomRoom | null>(null);
  useEffect(() => {
    currentRoomRef.current = currentRoom;
  }, [currentRoom]);

  const socketRef = useRef<WebSocket | null>(null);
  const bcRef = useRef<BroadcastChannel | null>(null);
  const pingIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const turnTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const reconnectTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const reconnectBackoffTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const presenceTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const unmountedRef = useRef(false);
  const autoReconnectAttemptRef = useRef(0);

  const activePetRef = useRef<Creature | null>(null);
  const activeTeamRef = useRef<Creature[]>([]);
  const activeRatingRef = useRef<number>(rating);
  const pvpStateRef = useRef<PvpDuelState | null>(null);
  const targetWsUrlRef = useRef<string | null>(wsUrlOverride || null);
  const displayNameRef = useRef(displayName || getGuestProfile().displayName);
  const petNameRef = useRef(petName);
  const opponentGuestIdRef = useRef<string | null>(null);

  useEffect(() => {
    displayNameRef.current = displayName || getGuestProfile().displayName;
    activeRatingRef.current = rating;
    petNameRef.current = petName;
  }, [displayName, rating, petName]);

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
        if (typeof data.rating === "number") {
          setServerProfile(pvpEloService.syncFromServer(guestId, {
            rating: Number(data.rating),
            wins: Number(data.wins || 0),
            losses: Number(data.losses || 0),
            streak: Number(data.streak || 0),
          }));
        }
        break;

      case "QUEUE_LEFT":
        setIsQueueing(false);
        break;

      case "QUEUE_REJECTED":
      case "CHALLENGE_REJECTED":
        setIsQueueing(false);
        setRealtimeError("Máy chủ chưa thể tạo trận với linh thú này. Hãy kết nối lại rồi thử lại.");
        break;

      case "ROOM_CREATED": {
        const room = (data.room || data) as PvpCustomRoom;
        if (room && room.roomCode) {
          saveCustomRoom(room);
          setCurrentRoom(room);
        }
        break;
      }

      case "ROOM_INVITE_RECEIVED": {
        setIncomingRoomInvite({
          roomCode: String(data.roomCode || ""),
          fromName: String(data.fromName || "Huấn luyện viên"),
          fromRating: Number(data.fromRating || 1000),
          fromSessionId: String(data.fromSessionId || ""),
          fromPet: data.fromPet as PvpChallengePet | undefined,
        });
        break;
      }

      case "ROOM_UPDATED": {
        const room = (data.room || data) as PvpCustomRoom;
        if (room && room.roomCode) {
          saveCustomRoom(room);
          setCurrentRoom(room);
        }
        break;
      }

      case "ROOM_DISBANDED": {
        setCurrentRoom(null);
        if (data.roomCode) removeCustomRoom(String(data.roomCode));
        setRealtimeError("Chủ phòng đã giải tán phòng đấu.");
        break;
      }

      case "ROOM_LEFT": {
        setCurrentRoom(null);
        break;
      }

      case "ROOM_ERROR": {
        setRealtimeError(String(data.message || "Lỗi thao tác phòng đấu."));
        break;
      }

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
          setLobbyPeers(listLivePeers(now, sessionId, guestId));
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
          setLobbyPeers(listLivePeers(Date.now(), sessionId, guestId));
        }
        break;
      }

      case "PRESENCE_LEFT": {
        const peerId = String(data.sessionId || "");
        if (peerId) removePresence(peerId);
        setLobbyPeers(listLivePeers(Date.now(), sessionId, guestId));
        break;
      }

      case "PVP_PROFILE": {
        const profile = pvpEloService.syncFromServer(guestId, {
          rating: Number(data.rating || 1000),
          wins: Number(data.wins || 0),
          losses: Number(data.losses || 0),
          streak: Number(data.streak || 0),
        });
        setServerProfile(profile);
        break;
      }

      case "CHALLENGE_TARGET_OFFLINE": {
        const challengeId = String(data.challengeId || "");
        if (challengeId) updateChallengeStatus(challengeId, "cancelled");
        setOutgoingChallenge((previous) => (previous?.id === challengeId ? null : previous));
        setIncomingChallenge((previous) => (previous?.id === challengeId ? null : previous));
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
        setRealtimeError("");
        setCurrentRoom(null);
        setIncomingRoomInvite(null);
        if (pvpStateRef.current && !pvpStateRef.current.isFinished) break;
        setIsQueueing(false);

        const roomId = String(data.roomId || `pvp_${Date.now()}`);
        const ticket = String(data.ticket || "live_ticket");
        const stageId = sanitizePvpStageId(
          typeof data.stageId === "string"
            ? data.stageId
            : typeof data.stage_id === "string"
              ? data.stage_id
              : DEFAULT_PVP_STAGE_ID,
        );
        const oppData = (data.opponent as {
          playerId?: string;
          guestId?: string;
          rating?: number;
          nickname?: string;
          pet?: Record<string, unknown>;
          team?: Array<Record<string, unknown>>;
        } | undefined) || {};

        const oppId = oppData.playerId || "opponent_tamer";
        const oppGuestId = String(oppData.guestId || oppId);
        const oppRating = Number(oppData.rating || 1000);
        opponentGuestIdRef.current = oppGuestId;

        const rawOppTeam = Array.isArray(oppData.team) && oppData.team.length > 0
          ? oppData.team
          : Array.isArray(data.opponentTeam) && (data.opponentTeam as unknown[]).length > 0
            ? (data.opponentTeam as Array<Record<string, unknown>>)
            : oppData.pet
              ? [oppData.pet]
              : [];

        const opponentTeam = rawOppTeam.length > 0
          ? rawOppTeam.slice(0, MAX_PVP_SQUAD_SIZE).map((item, idx) => serverFighterToOpponentUnit(item, idx))
          : [serverFighterToOpponentUnit({ petId: `pet_${oppId}`, name: oppData.nickname || "Linh thú đối thủ" }, 0)];

        const rawMyTeam = Array.isArray(data.yourTeam) && (data.yourTeam as unknown[]).length > 0
          ? (data.yourTeam as Array<Record<string, unknown>>)
          : data.yourPet
            ? [data.yourPet as Record<string, unknown>]
            : [];

        const myTeam = rawMyTeam.length > 0
          ? rawMyTeam.slice(0, MAX_PVP_SQUAD_SIZE).map((item, idx) => serverFighterToCreature(item, idx))
          : (activeTeamRef.current.length > 0
              ? activeTeamRef.current.slice(0, MAX_PVP_SQUAD_SIZE)
              : activePetRef.current
                ? [activePetRef.current]
                : [serverFighterToCreature({}, 0)]);

        const leadMyPet = myTeam.find((pet) => pet.current_hp > 0) ?? myTeam[0];
        const leadOppPet = opponentTeam.find((pet) => pet.currentHp > 0) ?? opponentTeam[0];

        setPvpState({
          roomId,
          ticket,
          stageId,
          currentTurn: Number(data.turn || 1),
          turnDeadline: String(
            data.turnDeadline || new Date(Date.now() + DEFAULT_PVP_TURN_SECONDS * 1000).toISOString(),
          ),
          myPlayerId: sessionId,
          opponentPlayerId: oppId,
          opponentGuestId: oppGuestId,
          opponentRating: oppRating,
          myPet: leadMyPet,
          opponentPet: leadOppPet,
          myTeam,
          opponentTeam,
          myActionSubmitted: false,
          recentEvents: [],
          combatLogs: [
            `⚔️ Ghép trận ${myTeam.length}v${opponentTeam.length} (${getPvpStageLabel(stageId)})! Đối thủ: ${oppData.nickname || oppId} (${oppRating} Elo)`,
          ],
          isFinished: false,
          opponentDisconnected: false,
          disconnectGraceSeconds: 30,
        });
        break;
      }

      case "MATCH_RESUMED": {
        setRealtimeError("");
        setIsQueueing(false);
        if (reconnectTimerRef.current) clearInterval(reconnectTimerRef.current);
        setReconnectCountdown(0);

        const roomId = String(data.roomId || pvpStateRef.current?.roomId || "");
        if (!roomId) break;

        const turn = Math.max(1, Number(data.turn || pvpStateRef.current?.currentTurn || 1));
        const stageId = sanitizePvpStageId(
          typeof data.stageId === "string"
            ? data.stageId
            : typeof data.stage_id === "string"
              ? data.stage_id
              : pvpStateRef.current?.stageId || DEFAULT_PVP_STAGE_ID,
        );
        const rawMyTeam = Array.isArray(data.yourTeam)
          ? (data.yourTeam as Array<Record<string, unknown>>)
          : [];
        const rawOppTeam = Array.isArray(data.opponentTeam)
          ? (data.opponentTeam as Array<Record<string, unknown>>)
          : [];

        const resumedMyTeam = rawMyTeam.length > 0
          ? rawMyTeam.slice(0, MAX_PVP_SQUAD_SIZE).map((item, idx) => serverFighterToCreature(item, idx))
          : pvpStateRef.current?.myTeam || [];
        const resumedOppTeam = rawOppTeam.length > 0
          ? rawOppTeam.slice(0, MAX_PVP_SQUAD_SIZE).map((item, idx) => serverFighterToOpponentUnit(item, idx))
          : pvpStateRef.current?.opponentTeam || [];

        if (resumedMyTeam.length === 0 || resumedOppTeam.length === 0) break;

        const leadMyPet = resumedMyTeam.find((p) => p.current_hp > 0) ?? resumedMyTeam[0];
        const leadOppPet = resumedOppTeam.find((p) => p.currentHp > 0) ?? resumedOppTeam[0];
        const oppData = (data.opponent as Record<string, unknown> | undefined) || {};
        const oppPlayerId = String(oppData.playerId || pvpStateRef.current?.opponentPlayerId || "opponent_tamer");
        const oppGuestId = String(oppData.guestId || pvpStateRef.current?.opponentGuestId || oppPlayerId);
        opponentGuestIdRef.current = oppGuestId;

        setTurnSecondsLeft(Number(data.turnSecondsLeft || DEFAULT_PVP_TURN_SECONDS));
        setPvpState((prev) => ({
          roomId,
          ticket: String(data.ticket || prev?.ticket || "resumed_ticket"),
          stageId,
          currentTurn: turn,
          turnDeadline: String(
            data.turnDeadline || new Date(Date.now() + DEFAULT_PVP_TURN_SECONDS * 1000).toISOString(),
          ),
          myPlayerId: sessionId,
          opponentPlayerId: oppPlayerId,
          opponentGuestId: oppGuestId,
          opponentRating: Number(oppData.rating || prev?.opponentRating || 1000),
          myPet: leadMyPet,
          opponentPet: leadOppPet,
          myTeam: resumedMyTeam,
          opponentTeam: resumedOppTeam,
          myActionSubmitted: Boolean(data.myActionSubmitted),
          recentEvents: prev?.recentEvents || [],
          combatLogs: [
            ...(prev?.combatLogs || []),
            `🔄 Đã kết nối lại trận đấu ở lượt ${turn} (${getPvpStageLabel(stageId)}).`,
          ],
          isFinished: false,
          opponentDisconnected: false,
          disconnectGraceSeconds: 30,
        }));
        break;
      }

      case "OPPONENT_RECONNECTED": {
        if (reconnectTimerRef.current) clearInterval(reconnectTimerRef.current);
        setReconnectCountdown(0);
        setPvpState((prev) =>
          prev
            ? {
                ...prev,
                opponentDisconnected: false,
                combatLogs: [...prev.combatLogs, "🟢 Đối thủ đã kết nối lại trận đấu."],
              }
            : null,
        );
        break;
      }

      case "PVP_ACTION_SUBMITTED": {
        // The server resolves complete turns and never broadcasts private action payloads.
        break;
      }

      case "ACTION_ACCEPTED":
        setPvpState((prev) => (prev ? { ...prev, myActionSubmitted: true } : null));
        break;

      case "ACTION_REJECTED":
        setPvpState((prev) => prev ? {
          ...prev,
          myActionSubmitted: false,
          combatLogs: [...prev.combatLogs, "Lượt đánh chưa được máy chủ nhận; hãy chọn lại chiêu."],
        } : null);
        break;

      case "PVP_TURN_RESOLVED": {
        const turn = Number(data.turn || pvpStateRef.current?.currentTurn || 1);
        const events = Array.isArray(data.events) ? (data.events as TurnCombatEvent[]) : [];
        const teams = data.teams as
          | { a?: Array<Record<string, unknown>>; b?: Array<Record<string, unknown>> }
          | undefined;
        const resolvedStageId =
          typeof data.stageId === "string"
            ? sanitizePvpStageId(data.stageId)
            : typeof data.stage_id === "string"
              ? sanitizePvpStageId(data.stage_id)
              : undefined;
        const isFinished = Boolean(data.isFinished);
        const result = data.result as PvpMatchResult | undefined;

        setPvpState((prev) => {
          if (!prev) return null;

          const reconciled = resolveAuthoritativeTeamsFromTurn({
            prev,
            teams,
            events,
            sessionId,
            guestId,
          });
          const newLogs: string[] = [];

          for (const ev of events) {
            const isMe = ev.actorId === sessionId || ev.actorId === guestId;
            const actorName = isMe
              ? (reconciled.myTeam.find((pet) => pet.id === ev.actorPetId)?.nickname ||
                  reconciled.myTeam.find((pet) => pet.id === ev.actorPetId)?.name ||
                  prev.myPet.name)
              : (reconciled.opponentTeam.find((pet) => pet.petId === ev.actorPetId)?.name ||
                  prev.opponentPet.name);

            const isHeal =
              ev.actionType === "heal" ||
              (typeof ev.healAmount === "number" && ev.healAmount > 0 && ev.damageDealt === 0);
            const isSupport = ev.actionType === "support";

            if (isHeal) {
              const targetName = isMe
                ? (reconciled.myTeam.find((pet) => pet.id === ev.targetPetId)?.nickname || "đồng minh")
                : (reconciled.opponentTeam.find((pet) => pet.petId === ev.targetPetId)?.name || "đồng minh");
              newLogs.push(
                `${actorName} kích hoạt hồi phục! Hồi ${ev.healAmount ?? 0} máu cho ${targetName}! 💚`,
              );
            } else if (isSupport) {
              newLogs.push(
                `${actorName} kích hoạt hỗ trợ phòng thủ${ev.shieldAmount ? ` (+${ev.shieldAmount} giáp)` : ""}! 🛡️`,
              );
            } else {
              const critText = ev.isCrit ? " [CHÍ MẠNG! 🔥]" : "";
              const elemText =
                ev.elementMultiplier && ev.elementMultiplier > 1.0
                  ? " 🔥 [KHẮC HỆ]"
                  : ev.elementMultiplier && ev.elementMultiplier < 1.0
                    ? " 🛡️ [BỊ KHÁNG]"
                    : "";
              const hybridHealText =
                ev.healAmount && ev.healAmount > 0
                  ? ` (+${ev.healAmount} HP đồng minh)`
                  : "";
              newLogs.push(
                `${actorName} tung chiêu gây ${ev.damageDealt} sát thương!${critText}${elemText}${hybridHealText}`,
              );
            }
          }

          if (!isFinished) {
            newLogs.push(`--- LƯỢT ${turn + 1} BẮT ĐẦU ---`);
          }

          return {
            ...prev,
            stageId: resolvedStageId || prev.stageId,
            currentTurn: isFinished ? turn : Math.max(prev.currentTurn + 1, turn + 1),
            turnDeadline: new Date(Date.now() + DEFAULT_PVP_TURN_SECONDS * 1000).toISOString(),
            myActionSubmitted: false,
            myPet: reconciled.myPet,
            opponentPet: reconciled.opponentPet,
            myTeam: reconciled.myTeam,
            opponentTeam: reconciled.opponentTeam,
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
        const myRatingChange = result.ratingChanges?.find((change) => change.playerId === sessionId || change.playerId === guestId);
        const settlementProfile = result.ratingChanges?.find((change) => change.guestId === guestId || change.playerId === sessionId);
        if (settlementProfile) {
          setServerProfile(pvpEloService.syncFromServer(guestId, {
            rating: settlementProfile.newRating,
            wins: settlementProfile.wins || 0,
            losses: settlementProfile.losses || 0,
            streak: settlementProfile.streak || 0,
          }));
        }

        setPvpState((prev) => {
          if (!prev) return null;
          const winText = result.status === "ANNULLED"
            ? "Trận bị hủy · Elo không thay đổi"
            : myRatingChange
            ? `${isWinner ? "Thắng" : "Thua"} · ${myRatingChange.delta >= 0 ? "+" : ""}${myRatingChange.delta} Elo`
            : (isWinner ? "Thắng" : "Thua");

          return {
            ...prev,
            isFinished: true,
            result,
            combatLogs: [...prev.combatLogs, winText],
          };
        });
        break;
      }

      case "OPPONENT_DISCONNECTED":
      case "PLAYER_DISCONNECTED": {
        const discPlayerId = (data.disconnectedPlayerId || data.playerId) as string;
        const graceSeconds = Math.max(5, Number(data.graceSeconds || 30));
        if (discPlayerId !== sessionId && discPlayerId !== guestId) {
          setPvpState((prev) =>
            prev ? { ...prev, opponentDisconnected: true, disconnectGraceSeconds: graceSeconds } : null,
          );
          setReconnectCountdown(graceSeconds);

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
        setLobbyPeers(listLivePeers(Date.now(), sessionId, guestId));
      }

      if (msg.type === "BC_PRESENCE_QUERY" && msg.sessionId !== sessionId) {
        bcRef.current?.postMessage({
          type: "BC_PRESENCE",
          sessionId,
          guestId,
          displayName: displayNameRef.current,
          rating: activeRatingRef.current,
          petName: petNameRef.current,
          lastSeen: Date.now(),
        });
      }

      if (msg.type === "BC_ROOM_INVITE" && msg.targetSessionId === sessionId) {
        setIncomingRoomInvite({
          roomCode: msg.roomCode,
          fromName: msg.fromName,
          fromRating: msg.fromRating,
          fromSessionId: msg.fromSessionId,
          fromPet: msg.fromPet,
        });
      }

      if (msg.type === "BC_ROOM_JOIN" && currentRoomRef.current && currentRoomRef.current.roomCode === msg.roomCode) {
        const updatedRoom: PvpCustomRoom = {
          ...currentRoomRef.current,
          guestSessionId: msg.guestSessionId,
          guestGuestId: msg.guestGuestId,
          guestName: msg.guestName,
          guestRating: msg.guestRating,
          guestPet: msg.guestPet,
          guestTeam: msg.guestTeam,
          status: "ready",
        };
        saveCustomRoom(updatedRoom);
        setCurrentRoom(updatedRoom);
        bcRef.current?.postMessage({
          type: "BC_ROOM_UPDATED",
          room: updatedRoom,
        });
      }

      if (msg.type === "BC_ROOM_UPDATED" && (currentRoomRef.current?.roomCode === msg.room?.roomCode)) {
        saveCustomRoom(msg.room);
        setCurrentRoom(msg.room);
      }

      if (msg.type === "BC_ROOM_DISBANDED" && currentRoomRef.current?.roomCode === msg.roomCode) {
        setCurrentRoom(null);
        removeCustomRoom(msg.roomCode);
        setRealtimeError("Chủ phòng đã giải tán phòng đấu.");
      }

      if (msg.type === "BC_ROOM_LEFT" && currentRoomRef.current && currentRoomRef.current.roomCode === msg.roomCode) {
        if (currentRoomRef.current.hostSessionId === sessionId) {
          const resetRoom: PvpCustomRoom = {
            ...currentRoomRef.current,
            guestSessionId: null,
            guestGuestId: null,
            guestName: null,
            guestRating: null,
            guestPet: null,
            guestTeam: [],
            status: "waiting",
          };
          saveCustomRoom(resetRoom);
          setCurrentRoom(resetRoom);
        }
      }

      if (msg.type === "BC_ROOM_START" && currentRoomRef.current && currentRoomRef.current.roomCode === msg.roomCode) {
        const room = currentRoomRef.current;
        if (room.guestSessionId === sessionId && room.hostPet) {
          handleServerMessageRef.current({
            type: "MATCH_FOUND",
            data: {
              roomId: `local_room_${room.roomCode}`,
              ticket: "local_room",
              opponent: {
                playerId: room.hostSessionId,
                guestId: room.hostGuestId,
                rating: room.hostRating,
                nickname: room.hostName,
                pet: room.hostPet,
              },
              yourPet: room.guestPet,
            },
          });
        }
      }
    };

    return () => {
      bc.close();
    };
  }, [guestId, sessionId]);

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
      setRealtimeError("");

      // Attempt to obtain a fresh single-use WS ticket from backend
      const ticketRes = await fetchRealtimeTicket(guestId);
      const rawWsUrl = wsUrlOverride || ticketRes.ws_url || "/api/anima-arena/ws/pvp/lobby";
      targetWsUrlRef.current = rawWsUrl;

      const normalizedWsUrl = buildRealtimeWebSocketUrl(
        rawWsUrl,
        { ticket: ticketRes.ticket || undefined },
        {
          pageOrigin: window.location.origin,
          apiBaseUrl: import.meta.env.VITE_API_URL,
          isDevelopment: Boolean(import.meta.env.DEV),
          wsHost: import.meta.env.VITE_WS_HOST,
        },
      );
      const ws = new WebSocket(normalizedWsUrl);
      socketRef.current = ws;

      ws.onopen = () => {
        autoReconnectAttemptRef.current = 0;
        setConnectionStatus("CONNECTED");
        setRealtimeError("");
        ws.send(JSON.stringify({
          protocol: "v1",
          type: "PRESENCE_UPDATE",
          sessionId,
          guestId,
          displayName: displayNameRef.current,
          rating: activeRatingRef.current,
          petName: petNameRef.current,
        }));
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

        // If a duel is still live, auto-reconnect with a fresh ticket to trigger MATCH_RESUMED.
        if (
          !unmountedRef.current &&
          pvpStateRef.current &&
          !pvpStateRef.current.isFinished &&
          autoReconnectAttemptRef.current < 5
        ) {
          const attempt = autoReconnectAttemptRef.current;
          autoReconnectAttemptRef.current += 1;
          const delayMs = Math.min(8000, 1200 * Math.pow(2, attempt));
          if (reconnectBackoffTimerRef.current) clearTimeout(reconnectBackoffTimerRef.current);
          reconnectBackoffTimerRef.current = setTimeout(() => {
            if (!unmountedRef.current && pvpStateRef.current && !pvpStateRef.current.isFinished) {
              void connect();
            }
          }, delayMs);
        }
      };

      ws.onerror = () => {
        setConnectionStatus("OFFLINE");
        setRealtimeError("Không thể kết nối WebSocket PvP. Hãy kiểm tra API URL và CORS_ORIGINS trên backend.");
      };
    } catch (error) {
      setConnectionStatus("OFFLINE");
      setRealtimeError(error instanceof Error ? error.message : "Không thể kết nối máy chủ PvP.");
    }
  }, [guestId, sessionId, wsUrlOverride]);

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
      socket.send(
        JSON.stringify({
          protocol: "v1",
          type: "PRESENCE_QUERY",
          sessionId,
        })
      );
    }
    setLobbyPeers(listLivePeers(Date.now(), sessionId, guestId));
    setIncomingChallenge(listPendingChallengesFor(sessionId)[0] || null);
    setOutgoingChallenge(findOutgoingChallenge(sessionId));
  }, [guestId, sessionId]);

  useEffect(() => {
    void connect();
    publishPresence();
    presenceTimerRef.current = setInterval(publishPresence, 5000);
    const onStorage = (event: StorageEvent) => {
      if (event.key === "anima_arena_pvp_lobby_v1" || event.key === "anima_arena_pvp_challenges_v1") {
        publishPresence();
      }
    };
    const onFocus = () => {
      publishPresence();
    };
    window.addEventListener("storage", onStorage);
    window.addEventListener("focus", onFocus);
    return () => {
      if (presenceTimerRef.current) clearInterval(presenceTimerRef.current);
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("focus", onFocus);
      removePresence(sessionId);
    };
  }, [connect, guestId, publishPresence, sessionId]);

  // Clean up on unmount
  useEffect(() => {
    unmountedRef.current = false;
    return () => {
      unmountedRef.current = true;
      if (pingIntervalRef.current) clearInterval(pingIntervalRef.current);
      if (turnTimerRef.current) clearInterval(turnTimerRef.current);
      if (reconnectTimerRef.current) clearInterval(reconnectTimerRef.current);
      if (reconnectBackoffTimerRef.current) clearTimeout(reconnectBackoffTimerRef.current);
      if (presenceTimerRef.current) clearInterval(presenceTimerRef.current);
      if (socketRef.current) {
        socketRef.current.close();
      }
    };
  }, []);

  // User actions
  const joinQueue = useCallback(
    async (
      myPet: Creature,
      rating = 1000,
      team: Creature[] = [],
      stageId = DEFAULT_PVP_STAGE_ID,
    ) => {
      const normalizedStageId = sanitizePvpStageId(stageId);
      const boundedTeam = (team.length > 0 ? team : [myPet]).slice(0, MAX_PVP_SQUAD_SIZE);
      const squad = buildSquadPayload(boundedTeam, myPet);
      activePetRef.current = myPet;
      activeTeamRef.current = boundedTeam;
      activeRatingRef.current = rating;
      setIsQueueing(true);

      // Matchmaking must be performed by the backend.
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
            playerId: sessionId,
            sessionId,
            guestId,
            nickname: displayNameRef.current,
            rating,
            stageId: normalizedStageId,
            stage_id: normalizedStageId,
            squad,
            team: squad,
            pet: squad[0],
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
          playerId: sessionId,
          sessionId,
        })
      );
    }
    setIsQueueing(false);
  }, [sessionId]);

  const sendChallenge = useCallback(
    async (
      targetCode: string,
      myPet: Creature,
      myRating = 1000,
      team: Creature[] = [],
      stageId = DEFAULT_PVP_STAGE_ID,
    ) => {
      const live = listLivePeers(Date.now(), sessionId, guestId);
      const target = resolveInviteTarget(targetCode, live, sessionId, guestId);
      if (!target) return false;
      const normalizedStageId = sanitizePvpStageId(stageId);
      const boundedTeam = (team.length ? team : [myPet]).slice(0, MAX_PVP_SQUAD_SIZE);
      const teamPets = buildSquadPayload(boundedTeam, myPet);
      const leadPet = teamPets[0];
      activePetRef.current = myPet;
      activeTeamRef.current = boundedTeam;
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
            stageId: normalizedStageId,
            stage_id: normalizedStageId,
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
      const socket = socketRef.current;
      if (socket && socket.readyState === WebSocket.OPEN) {
        socket.send(JSON.stringify({ protocol: "v1", type: "CHALLENGE_DECLINE", challengeId, playerId: guestId, sessionId }));
      }
    },
    [guestId, sessionId]
  );

  const cancelChallenge = useCallback(
    (challengeId: string) => {
      updateChallengeStatus(challengeId, "cancelled");
      setOutgoingChallenge(null);
      const socket = socketRef.current;
      if (socket && socket.readyState === WebSocket.OPEN) {
        socket.send(JSON.stringify({ protocol: "v1", type: "CHALLENGE_CANCEL", challengeId, playerId: guestId, sessionId }));
      }
    },
    [guestId, sessionId]
  );

  const acceptChallenge = useCallback(
    (challenge: PvpChallenge, myPet: Creature, myRating = 1000, team: Creature[] = []) => {
      const boundedTeam = (team.length ? team : [myPet]).slice(0, MAX_PVP_SQUAD_SIZE);
      const teamPets = buildSquadPayload(boundedTeam, myPet);
      activePetRef.current = myPet;
      activeTeamRef.current = boundedTeam;
      activeRatingRef.current = myRating;
      updateChallengeStatus(challenge.id, "accepted");
      setIncomingChallenge(null);
      const accepterPet = teamPets[0];
      const socket = socketRef.current;
      if (socket && socket.readyState === WebSocket.OPEN) {
        socket.send(
          JSON.stringify({
            protocol: "v1",
            type: "CHALLENGE_ACCEPT",
            challengeId: challenge.id,
            playerId: guestId,
            sessionId,
            pet: accepterPet,
            team: teamPets,
            squad: teamPets,
            rating: myRating,
          })
        );
      }
    },
    [guestId, sessionId]
  );

  const submitTurnAction = useCallback(
    (skillId: string, targetId?: string) => {
      if (!pvpState || pvpState.isFinished || pvpState.myActionSubmitted) return;

      const payload = buildActionSubmitPayload({
        pvpState,
        sessionId,
        guestId,
        skillId,
        targetId,
      });

      // Send the action only to the authoritative match server.
      if (socketRef.current && socketRef.current.readyState === WebSocket.OPEN) {
        socketRef.current.send(JSON.stringify(payload));
      }

      setPvpState((prev) => (prev ? { ...prev, myActionSubmitted: true } : null));
    },
    [pvpState, sessionId, guestId]
  );

  const refreshLobbyPeers = useCallback(() => {
    publishPresence();
    if (bcRef.current) {
      bcRef.current.postMessage({ type: "BC_PRESENCE_QUERY", sessionId });
    }
  }, [publishPresence, sessionId]);

  const createRoom = useCallback(
    async (
      myPet: Creature,
      myRating = 1000,
      team: Creature[] = [],
      stageId = DEFAULT_PVP_STAGE_ID,
    ): Promise<PvpCustomRoom> => {
      const roomCode = createRoomCode();
      const normalizedStageId = sanitizePvpStageId(stageId);
      const boundedTeam = (team.length ? team : [myPet]).slice(0, MAX_PVP_SQUAD_SIZE);
      const teamPets = buildSquadPayload(boundedTeam, myPet);
      const leadPet = teamPets[0];
      activePetRef.current = myPet;
      activeTeamRef.current = boundedTeam;
      activeRatingRef.current = myRating;
      const room: PvpCustomRoom = {
        roomCode,
        hostSessionId: sessionId,
        hostGuestId: guestId,
        hostName: displayNameRef.current,
        hostRating: myRating,
        hostPet: leadPet,
        hostTeam: teamPets,
        guestSessionId: null,
        guestGuestId: null,
        guestName: null,
        guestRating: null,
        guestPet: null,
        guestTeam: [],
        status: "waiting",
        createdAt: Date.now(),
      };
      saveCustomRoom(room);
      setCurrentRoom(room);

      if (!socketRef.current || socketRef.current.readyState >= WebSocket.CLOSING) {
        await connect();
      }
      const socket = socketRef.current;
      if (socket && socket.readyState === WebSocket.OPEN) {
        socket.send(
          JSON.stringify({
            protocol: "v1",
            type: "ROOM_CREATE",
            sessionId,
            guestId,
            roomCode,
            stageId: normalizedStageId,
            stage_id: normalizedStageId,
            pet: leadPet,
            team: teamPets,
            squad: teamPets,
          })
        );
      }
      if (bcRef.current) {
        bcRef.current.postMessage({ type: "BC_ROOM_CREATE", room });
      }
      return room;
    },
    [connect, guestId, sessionId]
  );

  const inviteToRoom = useCallback(
    async (roomCode: string, targetSessionId: string): Promise<boolean> => {
      if (!currentRoomRef.current || currentRoomRef.current.roomCode !== roomCode) {
        return false;
      }
      const socket = socketRef.current;
      if (socket && socket.readyState === WebSocket.OPEN) {
        socket.send(
          JSON.stringify({
            protocol: "v1",
            type: "ROOM_INVITE",
            sessionId,
            roomCode,
            targetSessionId,
          })
        );
      }
      if (bcRef.current) {
        bcRef.current.postMessage({
          type: "BC_ROOM_INVITE",
          targetSessionId,
          roomCode,
          fromSessionId: sessionId,
          fromName: displayNameRef.current,
          fromRating: activeRatingRef.current,
          fromPet: currentRoomRef.current.hostPet,
        });
      }
      return true;
    },
    [sessionId]
  );

  const joinRoom = useCallback(
    async (roomCode: string, myPet: Creature, myRating = 1000, team: Creature[] = []): Promise<boolean> => {
      const code = roomCode.trim().toUpperCase();
      if (!code) return false;
      const boundedTeam = (team.length ? team : [myPet]).slice(0, MAX_PVP_SQUAD_SIZE);
      const teamPets = buildSquadPayload(boundedTeam, myPet);
      const leadPet = teamPets[0];
      activePetRef.current = myPet;
      activeTeamRef.current = boundedTeam;
      activeRatingRef.current = myRating;

      if (!socketRef.current || socketRef.current.readyState >= WebSocket.CLOSING) {
        await connect();
      }
      const socket = socketRef.current;
      if (socket && socket.readyState === WebSocket.OPEN) {
        socket.send(
          JSON.stringify({
            protocol: "v1",
            type: "ROOM_JOIN",
            sessionId,
            guestId,
            roomCode: code,
            pet: leadPet,
            team: teamPets,
            squad: teamPets,
          })
        );
      }

      // Also support local/BroadcastChannel room join
      const localRoom = getCustomRoom(code);
      if (localRoom) {
        if (localRoom.hostSessionId === sessionId) {
          setRealtimeError("Bạn là chủ phòng này.");
          return false;
        }
        if (localRoom.status !== "waiting") {
          setRealtimeError("Phòng đã đủ người chơi.");
          return false;
        }
        const updatedRoom: PvpCustomRoom = {
          ...localRoom,
          guestSessionId: sessionId,
          guestGuestId: guestId,
          guestName: displayNameRef.current,
          guestRating: myRating,
          guestPet: leadPet,
          guestTeam: teamPets,
          status: "ready",
        };
        saveCustomRoom(updatedRoom);
        setCurrentRoom(updatedRoom);
        if (bcRef.current) {
          bcRef.current.postMessage({
            type: "BC_ROOM_JOIN",
            roomCode: code,
            guestSessionId: sessionId,
            guestGuestId: guestId,
            guestName: displayNameRef.current,
            guestRating: myRating,
            guestPet: leadPet,
            guestTeam: teamPets,
          });
        }
      }
      return true;
    },
    [connect, guestId, sessionId]
  );

  const leaveRoom = useCallback(
    (roomCode?: string) => {
      const code = (roomCode || currentRoomRef.current?.roomCode || "").toUpperCase();
      if (!code) return;
      const socket = socketRef.current;
      if (socket && socket.readyState === WebSocket.OPEN) {
        socket.send(
          JSON.stringify({
            protocol: "v1",
            type: "ROOM_LEAVE",
            sessionId,
            roomCode: code,
          })
        );
      }
      if (bcRef.current) {
        if (currentRoomRef.current?.hostSessionId === sessionId) {
          bcRef.current.postMessage({ type: "BC_ROOM_DISBANDED", roomCode: code });
        } else {
          bcRef.current.postMessage({ type: "BC_ROOM_LEFT", roomCode: code, guestSessionId: sessionId });
        }
      }
      removeCustomRoom(code);
      setCurrentRoom(null);
    },
    [sessionId]
  );

  const startRoomMatch = useCallback(
    (roomCode: string) => {
      const code = roomCode.trim().toUpperCase();
      const socket = socketRef.current;
      if (socket && socket.readyState === WebSocket.OPEN) {
        socket.send(
          JSON.stringify({
            protocol: "v1",
            type: "ROOM_START",
            sessionId,
            roomCode: code,
          })
        );
      } else {
        // Local / BC match start fallback only when WebSocket is unavailable
        const room = currentRoomRef.current;
        if (room && room.roomCode === code && room.guestSessionId && room.guestPet && room.hostPet) {
          if (bcRef.current) {
            bcRef.current.postMessage({ type: "BC_ROOM_START", roomCode: code });
          }
          handleServerMessageRef.current({
            type: "MATCH_FOUND",
            data: {
              roomId: `local_room_${code}`,
              ticket: "local_room",
              opponent: {
                playerId: room.guestSessionId,
                guestId: room.guestGuestId,
                rating: room.guestRating,
                nickname: room.guestName,
                pet: room.guestPet,
                team: room.guestTeam?.length ? room.guestTeam : [room.guestPet],
              },
              yourPet: room.hostPet,
              yourTeam: room.hostTeam?.length ? room.hostTeam : [room.hostPet],
            },
          });
        }
      }
    },
    [sessionId]
  );

  const declineRoomInvite = useCallback(() => {
    setIncomingRoomInvite(null);
  }, []);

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
    sessionId,
    lobbyPeers,
    incomingChallenge,
    outgoingChallenge,
    serverProfile,
    realtimeError,
    dismissRealtimeError: () => setRealtimeError(""),
    connect,
    joinQueue,
    leaveQueue,
    sendChallenge,
    acceptChallenge,
    declineChallenge,
    cancelChallenge,
    submitTurnAction,
    resetMatch,
    currentRoom,
    incomingRoomInvite,
    createRoom,
    inviteToRoom,
    joinRoom,
    leaveRoom,
    startRoomMatch,
    declineRoomInvite,
    refreshLobbyPeers,
  };
}
