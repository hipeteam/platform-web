import { useState, useEffect, useRef, useCallback } from "react";
import type { ConnectionStatus, Creature, PvpDuelState, TurnCombatEvent, PvpMatchResult, ElementType } from "./types";
import { fetchRealtimeTicket } from "./api";
import { resolveRealtimeWebSocketUrl } from "./services/realtimeWebSocketUrl";
import { pvpEloService, type PvpEloProfile } from "./services/pvpEloService";
import { getGuestProfile } from "./guest-auth";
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

function creatureToChallengePet(pet: Creature & { formationSlot?: number }): PvpChallengePet {
  return {
    petId: pet.id,
    speciesId: pet.species_id,
    name: pet.nickname || pet.name,
    level: pet.level,
    stars: pet.stars || 1,
    bond: pet.bond,
    isShiny: Boolean(pet.is_shiny),
    equippedRune: pet.equipped_rune,
    element: pet.element,
    maxHp: pet.max_hp,
    currentHp: pet.current_hp,
    atk: pet.attack,
    def: pet.defense,
    spd: pet.speed,
    formationSlot: pet.formationSlot,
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
  const presenceTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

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
        const roomId = (data.roomId as string) || `pvp_${Date.now()}`;
        const ticket = (data.ticket as string) || "live_ticket";
        const oppData = data.opponent as {
          playerId?: string;
          guestId?: string;
          rating?: number;
          nickname?: string;
          pet?: {
            petId?: string;
            speciesId?: string;
            name?: string;
            level?: number;
            stars?: number;
            bond?: number;
            isShiny?: boolean;
            equippedRune?: string;
            element?: ElementType;
            maxHp?: number;
            currentHp?: number;
            atk?: number;
            def?: number;
            spd?: number;
            skills?: Array<{ id: string; name?: string; power?: number }>;
          };
        };

        const oppId = oppData?.playerId || "opponent_tamer";
        const oppRating = oppData?.rating || 1000;
        const oppPetRaw = oppData?.pet;

        const opponentPet = {
          petId: oppPetRaw?.petId || `pet_${oppId}`,
          speciesId: oppPetRaw?.speciesId || "",
          name: oppPetRaw?.name || oppData?.nickname || "Linh thú đối thủ",
          level: oppPetRaw?.level || 1,
          stars: oppPetRaw?.stars || 1,
          bond: oppPetRaw?.bond || 0,
          isShiny: Boolean(oppPetRaw?.isShiny),
          equippedRune: oppPetRaw?.equippedRune,
          element: oppPetRaw?.element || ("fire" as ElementType),
          maxHp: oppPetRaw?.maxHp || 1000,
          currentHp: oppPetRaw?.currentHp || 1000,
          atk: oppPetRaw?.atk || 120,
          def: oppPetRaw?.def || 60,
          spd: oppPetRaw?.spd || 100,
          skills: oppPetRaw?.skills,
        };
        const myPetRaw = data.yourPet as typeof oppPetRaw | undefined;
        const localMyPet = activePetRef.current;
        const authoritativeMyPet = localMyPet && myPetRaw ? {
          ...localMyPet,
          species_id: myPetRaw.speciesId || localMyPet.species_id,
          name: myPetRaw.name || localMyPet.name,
          element: (myPetRaw.element || localMyPet.element) as ElementType,
          max_hp: myPetRaw.maxHp || localMyPet.max_hp,
          current_hp: myPetRaw.currentHp || myPetRaw.maxHp || localMyPet.current_hp,
          attack: myPetRaw.atk || localMyPet.attack,
          defense: myPetRaw.def || localMyPet.defense,
          speed: myPetRaw.spd || localMyPet.speed,
          skills: myPetRaw.skills?.map((skill) => ({
            id: skill.id,
            name: skill.name || skill.id,
            type: "physical",
            power: skill.power || 0,
            energyCost: 0,
          })) || localMyPet.skills,
        } : localMyPet;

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

        opponentGuestIdRef.current = String(oppData?.guestId || "");

        const rawOppTeam = ((oppData as { team?: Array<Record<string, unknown>> })?.team || (data as { opponentTeam?: Array<Record<string, unknown>> })?.opponentTeam);
        const opponentTeam = Array.isArray(rawOppTeam) && rawOppTeam.length > 0
          ? rawOppTeam.map((item, idx) => ({
              petId: String(item.petId || item.id || `opp_pet_${idx}`),
              speciesId: String(item.speciesId || item.species_id || ""),
              name: String(item.name || "Linh thú"),
              element: String(item.element || "fire"),
              maxHp: Number(item.maxHp || item.max_hp || 1000),
              currentHp: Number(item.currentHp ?? item.current_hp ?? item.maxHp ?? item.max_hp ?? 1000),
              atk: Number(item.atk || item.attack || 100),
              def: Number(item.def || item.defense || 50),
              spd: Number(item.spd || item.speed || 100),
              skills: Array.isArray(item.skills) ? (item.skills as Array<{ id: string; name?: string; power?: number }>) : undefined,
              formationSlot: typeof item.formationSlot === "number" ? item.formationSlot : idx,
              level: Number(item.level || 1),
              stars: Number(item.stars || 1),
            }))
          : [{
              ...opponentPet,
              formationSlot: 0,
            }];

        const currentActiveTeam = activeTeamRef.current;
        const myTeam = currentActiveTeam && currentActiveTeam.length > 0
          ? currentActiveTeam
          : [authoritativeMyPet!];

        setPvpState({
          roomId,
          ticket,
          currentTurn: 1,
          turnDeadline: new Date(Date.now() + 15000).toISOString(),
          myPlayerId: sessionId,
          opponentPlayerId: oppId,
          opponentRating: oppRating,
          myPet: authoritativeMyPet!,
          opponentPet,
          myTeam,
          opponentTeam,
          myActionSubmitted: false,
          recentEvents: [],
          combatLogs: [`⚔️ Ghép trận thành công! Đối thủ: ${oppData?.nickname || oppId} (${oppRating} Elo)`],
          isFinished: false,
          opponentDisconnected: false,
          disconnectGraceSeconds: 60,
        });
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
        const turn = (data.turn as number) || (pvpStateRef.current?.currentTurn ?? 1);
        const events = (data.events as TurnCombatEvent[]) || [];
        const isFinished = Boolean(data.isFinished);
        const result = data.result as PvpMatchResult | undefined;

        setPvpState((prev) => {
          if (!prev) return null;

          let updatedMyTeam = prev.myTeam ?? [prev.myPet];
          let updatedOpponentTeam = prev.opponentTeam ?? [prev.opponentPet];
          const newLogs: string[] = [];

          for (const ev of events) {
            const isMe = ev.actorId === sessionId || ev.actorId === guestId;
            const actorName = isMe
              ? (updatedMyTeam.find((pet) => pet.id === ev.actorPetId)?.nickname || prev.myPet.name)
              : (updatedOpponentTeam.find((pet) => pet.petId === ev.actorPetId)?.name || prev.opponentPet.name);

            const isHeal = ev.actionType === "heal" || (typeof ev.healAmount === "number" && ev.healAmount > 0 && ev.damageDealt === 0);
            const isSupport = ev.actionType === "support";

            if (isHeal) {
              const targetName = isMe
                ? (updatedMyTeam.find((pet) => pet.id === ev.targetPetId)?.nickname || "đồng minh")
                : (updatedOpponentTeam.find((pet) => pet.petId === ev.targetPetId)?.name || "đồng minh");
              newLogs.push(`${actorName} sử dụng thảo dược/kỹ năng trị liệu! Hồi ${ev.healAmount ?? 0} máu cho ${targetName}! 💚`);
            } else if (isSupport) {
              newLogs.push(`${actorName} kích hoạt hiệu ứng hỗ trợ phòng thủ! 🛡️`);
            } else {
              const critText = ev.isCrit ? " [CHÍ MẠNG! 🔥]" : "";
              const elemText = ev.elementMultiplier && ev.elementMultiplier > 1.0
                ? " 🔥 [KHẮC HỆ (x1.4)!]"
                : ev.elementMultiplier && ev.elementMultiplier < 1.0
                ? " 🛡️ [BỊ KHÁNG (x0.75)!]"
                : "";
              const hybridHealText = ev.healAmount && ev.healAmount > 0 ? ` (Đồng thời hồi ${ev.healAmount} HP cho đồng minh!)` : "";
              newLogs.push(`${actorName} tung chiêu! Gây ${ev.damageDealt} sát thương!${critText}${elemText}${hybridHealText}`);
            }

            if (isHeal || isSupport) {
              if (isMe) {
                updatedMyTeam = updatedMyTeam.map((pet) => (
                  pet.id === ev.targetPetId ? { ...pet, current_hp: ev.targetHpRemaining } : pet
                ));
              } else {
                updatedOpponentTeam = updatedOpponentTeam.map((pet) => (
                  pet.petId === ev.targetPetId ? { ...pet, currentHp: ev.targetHpRemaining } : pet
                ));
              }
            } else {
              if (isMe) {
                updatedOpponentTeam = updatedOpponentTeam.map((pet) => (
                  pet.petId === ev.targetPetId ? { ...pet, currentHp: ev.targetHpRemaining } : pet
                ));
              } else {
                updatedMyTeam = updatedMyTeam.map((pet) => (
                  pet.id === ev.targetPetId ? { ...pet, current_hp: ev.targetHpRemaining } : pet
                ));
              }
            }
          }

          const activeMyPet = updatedMyTeam.find((pet) => pet.current_hp > 0) ?? updatedMyTeam[0] ?? prev.myPet;
          const updatedOpponentPet = updatedOpponentTeam.find((pet) => pet.petId === prev.opponentPet.petId)
            ?? updatedOpponentTeam.find((pet) => pet.currentHp > 0)
            ?? prev.opponentPet;

          if (!isFinished) {
            newLogs.push(`--- LƯỢT ${turn + 1} BẮT ĐẦU ---`);
          }

          return {
            ...prev,
            currentTurn: Math.max(prev.currentTurn + (isFinished ? 0 : 1), turn + 1),
            myActionSubmitted: false,
            myPet: activeMyPet,
            opponentPet: updatedOpponentPet,
            myTeam: updatedMyTeam,
            opponentTeam: updatedOpponentTeam,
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

      // Attempt to obtain ticket from backend
      const ticketRes = await fetchRealtimeTicket(guestId);
      const wsUrl = ticketRes.ws_url || targetWsUrlRef.current || "/api/battle-pets/ws/pvp/lobby";
      targetWsUrlRef.current = wsUrl;

      const normalizedWsUrl = resolveRealtimeWebSocketUrl(
        wsUrl,
        window.location.origin,
        import.meta.env.VITE_API_URL,
        import.meta.env.DEV,
        import.meta.env.VITE_WS_HOST,
      );
      const ws = new WebSocket(normalizedWsUrl);
      socketRef.current = ws;

      ws.onopen = () => {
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
      };

      ws.onerror = () => {
        setConnectionStatus("OFFLINE");
        setRealtimeError("Không thể kết nối WebSocket PvP. Hãy kiểm tra API URL và CORS_ORIGINS trên backend.");
      };
    } catch (error) {
      setConnectionStatus("OFFLINE");
      setRealtimeError(error instanceof Error ? error.message : "Không thể kết nối máy chủ PvP.");
    }
  }, [guestId, sessionId]);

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
    async (myPet: Creature, rating = 1000, team: Creature[] = []) => {
      activePetRef.current = myPet;
      activeTeamRef.current = team.length > 0 ? team : [myPet];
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
            team: (activeTeamRef.current.length > 0 ? activeTeamRef.current : [myPet]).map(creatureToChallengePet),
            pet: {
              petId: myPet.id,
              speciesId: myPet.species_id,
              name: myPet.nickname || myPet.name,
              level: myPet.level,
              stars: myPet.stars || 1,
              bond: myPet.bond,
              isShiny: Boolean(myPet.is_shiny),
              equippedRune: myPet.equipped_rune,
              element: myPet.element.toUpperCase(),
              maxHp: myPet.max_hp,
              currentHp: myPet.current_hp,
              atk: myPet.attack,
              def: myPet.defense,
              spd: myPet.speed,
              skills: myPet.skills.map((s) => ({
                id: s.id,
                name: s.name,
                power: s.power,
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
          playerId: sessionId,
          sessionId,
        })
      );
    }
    setIsQueueing(false);
  }, [sessionId]);

  const sendChallenge = useCallback(
    async (targetCode: string, myPet: Creature, myRating = 1000, team: Creature[] = []) => {
      const live = listLivePeers(Date.now(), sessionId, guestId);
      const target = resolveInviteTarget(targetCode, live, sessionId, guestId);
      if (!target) return false;
      const teamPets = (team.length ? team : [myPet]).slice(0, 6).map(creatureToChallengePet);
      const leadPet = creatureToChallengePet(myPet);
      activePetRef.current = myPet;
      activeTeamRef.current = team.length > 0 ? team : [myPet];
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
      const teamPets = (team.length ? team : [myPet]).slice(0, 6).map(creatureToChallengePet);
      activePetRef.current = myPet;
      activeTeamRef.current = team.length > 0 ? team : [myPet];
      activeRatingRef.current = myRating;
      updateChallengeStatus(challenge.id, "accepted");
      setIncomingChallenge(null);
      const accepterPet = creatureToChallengePet(myPet);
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
            rating: myRating,
          })
        );
      }
    },
    [guestId, sessionId]
  );

  const submitTurnAction = useCallback(
    (skillId: string, targetId: string) => {
      if (!pvpState || pvpState.isFinished || pvpState.myActionSubmitted) return;

      // Send the action only to the authoritative match server.
      if (socketRef.current && socketRef.current.readyState === WebSocket.OPEN) {
        socketRef.current.send(
          JSON.stringify({
            protocol: "v1",
            type: "ACTION_SUBMIT",
            roomId: pvpState.roomId,
            turnId: pvpState.currentTurn,
            sessionId,
            petInstanceId: pvpState.myPet.id,
            skillId,
            targetId,
          })
        );
      }

      setPvpState((prev) => (prev ? { ...prev, myActionSubmitted: true } : null));

    },
    [pvpState, sessionId]
  );

  const refreshLobbyPeers = useCallback(() => {
    publishPresence();
    if (bcRef.current) {
      bcRef.current.postMessage({ type: "BC_PRESENCE_QUERY", sessionId });
    }
  }, [publishPresence, sessionId]);

  const createRoom = useCallback(
    async (myPet: Creature, myRating = 1000, team: Creature[] = []): Promise<PvpCustomRoom> => {
      const roomCode = createRoomCode();
      const leadPet = creatureToChallengePet(myPet);
      const teamPets = (team.length ? team : [myPet]).slice(0, 6).map(creatureToChallengePet);
      activePetRef.current = myPet;
      activeTeamRef.current = team.length > 0 ? team : [myPet];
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
            pet: leadPet,
            team: teamPets,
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
      const leadPet = creatureToChallengePet(myPet);
      const teamPets = (team.length ? team : [myPet]).slice(0, 6).map(creatureToChallengePet);
      activePetRef.current = myPet;
      activeTeamRef.current = team.length > 0 ? team : [myPet];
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
