import { useEffect, useState, useMemo, useCallback, useRef } from 'react';
import { Box, CircularProgress } from '@mui/material';
import { getOrCreateGuestId, resolveTrainerName, setGuestDisplayName } from '../guest-auth';
import { useAuth } from '@/lib/auth-context';
import { fetchPvpLeaderboard, fetchPvpProfile, type PvpLeaderboardEntry } from '../api';
import type { Creature } from '../types';
import type { PlayerBeast } from '../types/beast.types';
import { useAnimaRealtime } from '../useAnimaRealtime';
import { PvpDuelArena } from './PvpDuelArena';
import { TacticalFormationBoard } from './TacticalFormationBoard';
import { beastInventoryService } from '../services/beastInventoryService';
import { BEAST_CATALOG } from '../services/beastCatalog';
import { pvpEloService, type PvpEloProfile } from '../services/pvpEloService';
import { DEFAULT_PVP_STAGE_ID } from '../services/pvpProtocol';
import { playerBeastToCreature } from './pvp/pvpUtils';
import { PvpLobbyView } from './pvp/PvpLobbyView';
import { PvpLeaderboardCard, PvpProfileBar } from './pvp/PvpBattleHud';
import { PvpMatchResultDialog } from './pvp/PvpMatchResultDialog';

export { playerBeastToCreature };

export function RealtimePvpPanel({
  onOpenAiChallenges,
  beasts: beastsProp,
  team: teamProp,
  onUpdateTeam,
}: {
  onOpenAiChallenges: () => void;
  beasts?: PlayerBeast[];
  team?: (PlayerBeast | null)[];
  onUpdateTeam?: (teamIds: string[]) => void;
}) {
  const { user } = useAuth();
  const guestId = useMemo(() => user?.id || getOrCreateGuestId(), [user?.id]);
  const [displayName, setDisplayName] = useState(() => resolveTrainerName(user?.displayName));
  const [nameDraft, setNameDraft] = useState(() => resolveTrainerName(user?.displayName));
  const [localTeam, setLocalTeam] = useState<(PlayerBeast | null)[]>([]);
  const [allBeasts, setAllBeasts] = useState<PlayerBeast[]>([]);
  const [selectedBeastId, setSelectedBeastId] = useState<string>('');
  const [eloProfile, setEloProfile] = useState<PvpEloProfile>(() => pvpEloService.getProfile(guestId));
  const [loading, setLoading] = useState(true);
  const [inviteCode, setInviteCode] = useState('');
  const [roomCodeInput, setRoomCodeInput] = useState('');
  const [copied, setCopied] = useState(false);
  const [inviteHint, setInviteHint] = useState('');
  const [selectedStageId, setSelectedStageId] = useState<string>(DEFAULT_PVP_STAGE_ID);
  const [leaderboard, setLeaderboard] = useState<PvpLeaderboardEntry[]>([]);
  const [leaderboardTotalPlayers, setLeaderboardTotalPlayers] = useState<number>(0);
  const [leaderboardLoading, setLeaderboardLoading] = useState<boolean>(false);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const formation = teamProp && teamProp.length > 0 ? teamProp : localTeam;
  const activeTeam = formation.filter((beast): beast is PlayerBeast => Boolean(beast));
  const roster = beastsProp && beastsProp.length > 0 ? beastsProp : allBeasts;

  const commitFormation = (next: (PlayerBeast | null)[]) => {
    setLocalTeam(next);
    const ids = next.map((beast) => beast?.instanceId || '');
    beastInventoryService.saveActiveTeam(ids);
    onUpdateTeam?.(ids);
  };

  const handleReorderFormation = (fromSlot: number, toSlot: number) => {
    if (fromSlot === toSlot) return;
    const current = [...formation];
    while (current.length < 8) current.push(null);
    const moved = current[fromSlot];
    current[fromSlot] = current[toSlot] || null;
    current[toSlot] = moved || null;
    commitFormation(current);
  };

  const handlePlaceBeastInFormation = (beastId: string, targetSlot: number) => {
    const beast = roster.find((b) => b.instanceId === beastId);
    if (!beast) return;
    const current = [...formation];
    while (current.length < 8) current.push(null);
    const existingIdx = current.findIndex((b) => b?.instanceId === beastId);
    if (existingIdx >= 0) {
      current[existingIdx] = null;
    } else {
      const activeCount = current.filter(Boolean).length;
      if (activeCount >= 4 && !current[targetSlot]) return;
    }
    current[targetSlot] = beast;
    commitFormation(current);
  };

  const handleRemoveFromFormation = (instanceId: string) => {
    if (formation.filter(Boolean).length <= 1) return;
    commitFormation(formation.map((b) => (b?.instanceId === instanceId ? null : b)));
  };

  const selectedPetName = useMemo(() => {
    const beast = roster.find((item) => item.instanceId === selectedBeastId) || roster[0] || activeTeam[0];
    if (!beast) return '';
    const species = BEAST_CATALOG[beast.speciesId];
    return beast.nickname || species?.name || '';
  }, [activeTeam, roster, selectedBeastId]);

  const realtime = useAnimaRealtime({
    guestId,
    displayName,
    rating: eloProfile.rating,
    petName: selectedPetName,
  });

  useEffect(() => {
    const team = teamProp && teamProp.length > 0 ? teamProp : beastInventoryService.getActiveTeamSlots();
    const beasts = beastsProp && beastsProp.length > 0 ? beastsProp : beastInventoryService.getBeasts();
    setLocalTeam(team);
    setAllBeasts(beasts);
    if (!selectedBeastId) {
      const front = team.slice(0, 3).find((beast) => beast);
      const first = front || team.find((beast) => beast);
      if (first) setSelectedBeastId(first.instanceId);
    }
    setEloProfile(pvpEloService.getProfile(guestId));
    setLoading(false);
  }, [guestId, selectedBeastId, teamProp, beastsProp]);

  const refreshServerPvpData = useCallback(async () => {
    setLeaderboardLoading(true);
    const [lbResult, profileResult] = await Promise.allSettled([
      fetchPvpLeaderboard(20),
      fetchPvpProfile(guestId),
    ]);
    if (!mountedRef.current) return;
    if (lbResult.status === 'fulfilled') {
      setLeaderboard(Array.isArray(lbResult.value.entries) ? lbResult.value.entries : []);
      setLeaderboardTotalPlayers(Number(lbResult.value.total_players || 0));
    }
    if (profileResult.status === 'fulfilled') {
      setEloProfile(
        pvpEloService.syncFromServer(guestId, {
          rating: Number(profileResult.value.rating || 1000),
          wins: Number(profileResult.value.wins || 0),
          losses: Number(profileResult.value.losses || 0),
          streak: Number(profileResult.value.streak || 0),
        }),
      );
    }
    setLeaderboardLoading(false);
  }, [guestId]);

  useEffect(() => {
    void refreshServerPvpData();
  }, [refreshServerPvpData, realtime.pvpState?.isFinished]);

  useEffect(() => {
    if (realtime.pvpState?.isFinished) {
      setEloProfile(pvpEloService.getProfile(guestId));
    }
  }, [realtime.pvpState?.isFinished, guestId]);

  useEffect(() => {
    if (realtime.serverProfile) setEloProfile(realtime.serverProfile);
  }, [realtime.serverProfile]);

  useEffect(() => {
    if (!user?.displayName) return;
    const next = resolveTrainerName(user.displayName);
    setDisplayName(next);
    setNameDraft(next);
  }, [user?.displayName]);

  const selectedBeast =
    roster.find((beast) => beast.instanceId === selectedBeastId) || roster[0] || activeTeam[0];
  const selectedCreature = selectedBeast ? playerBeastToCreature(selectedBeast) : null;
  const teamCreatures: Creature[] = formation.flatMap((beast, slot) => {
    if (!beast) return [];
    return [{ ...playerBeastToCreature(beast), formationSlot: slot }];
  });

  const handleJoinQueue = useCallback(
    (pet: Creature, stageIdOverride?: string) => {
      void realtime.joinQueue(pet, eloProfile.rating, teamCreatures, stageIdOverride || selectedStageId);
    },
    [realtime, eloProfile.rating, teamCreatures, selectedStageId],
  );

  const inviteTarget = useCallback(
    async (targetId: string) => {
      if (!selectedCreature) {
        setInviteHint('Chọn linh thú trước khi mời.');
        return;
      }
      const sent = await realtime.sendChallenge(
        targetId,
        selectedCreature,
        eloProfile.rating,
        teamCreatures,
        selectedStageId,
      );
      if (!mountedRef.current) return;
      if (!sent) {
        setInviteHint('Người chơi chưa mở sảnh PvP. Hãy thử lại khi họ online.');
        return;
      }
      setInviteHint('Đã gửi lời mời PvP.');
      setInviteCode('');
    },
    [eloProfile.rating, realtime, selectedCreature, teamCreatures, selectedStageId],
  );

  const handleCreateRoom = async () => {
    if (!selectedCreature) {
      setInviteHint('Chọn linh thú trước khi tạo phòng.');
      return;
    }
    const room = await realtime.createRoom(selectedCreature, eloProfile.rating, teamCreatures, selectedStageId);
    if (!mountedRef.current) return;
    setInviteHint(`Đã tạo phòng ${room.roomCode}! Hãy chia sẻ mã hoặc mời bạn bè.`);
  };

  const handleJoinRoom = async (codeToJoin: string) => {
    if (!codeToJoin.trim()) return;
    if (!selectedCreature) {
      setInviteHint('Chọn linh thú trước khi vào phòng.');
      return;
    }
    const ok = await realtime.joinRoom(codeToJoin, selectedCreature, eloProfile.rating, teamCreatures);
    if (!mountedRef.current) return;
    if (ok) {
      setInviteHint(`Đang tham gia phòng ${codeToJoin.trim().toUpperCase()}...`);
      setRoomCodeInput('');
    }
  };

  const handleInviteToRoom = async (targetSessionId: string, peerName?: string) => {
    if (!realtime.currentRoom) return;
    await realtime.inviteToRoom(realtime.currentRoom.roomCode, targetSessionId);
    if (!mountedRef.current) return;
    setInviteHint(`Đã gửi lời mời vào phòng ${realtime.currentRoom.roomCode} tới ${peerName || 'đối thủ'}!`);
  };

  const handleCreateAndInvite = async (targetSessionId: string, peerName?: string) => {
    if (!selectedCreature) {
      setInviteHint('Chọn linh thú trước khi mời.');
      return;
    }
    const room = await realtime.createRoom(selectedCreature, eloProfile.rating, teamCreatures, selectedStageId);
    await realtime.inviteToRoom(room.roomCode, targetSessionId);
    if (!mountedRef.current) return;
    setInviteHint(`Đã tạo phòng ${room.roomCode} và gửi lời mời đến ${peerName || 'đối thủ'}!`);
  };

  const copyRoomCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      if (!mountedRef.current) return;
      setCopied(true);
      setInviteHint(`Đã copy mã phòng: ${code}`);
    } catch {
      if (mountedRef.current) setInviteHint(`Mã phòng: ${code}`);
    }
  };

  const copyId = async () => {
    try {
      await navigator.clipboard.writeText(realtime.sessionId);
      if (!mountedRef.current) return;
      setCopied(true);
      setInviteHint(`Đã sao chép mã PvP: ${realtime.sessionId}`);
    } catch {
      if (mountedRef.current) setInviteHint('Không sao chép được; hãy chép mã thủ công.');
    }
  };

  const saveName = () => {
    const result = setGuestDisplayName(nameDraft);
    setInviteHint(result.message);
    if (result.success) setDisplayName(result.displayName);
  };

  if (loading) {
    return (
      <Box role="status" sx={{ minHeight: 220, display: 'grid', placeItems: 'center' }}>
        <CircularProgress />
      </Box>
    );
  }

  const inviteSlot =
    realtime.pvpState || realtime.isQueueing ? null : (
      <PvpLobbyView
        currentRoom={realtime.currentRoom}
        sessionId={realtime.sessionId}
        livePeers={realtime.lobbyPeers}
        isRealtimeConnected={realtime.connectionStatus === 'CONNECTED'}
        roomCodeInput={roomCodeInput}
        inviteCode={inviteCode}
        outgoingChallenge={realtime.outgoingChallenge}
        onChangeRoomCodeInput={setRoomCodeInput}
        onChangeInviteCode={setInviteCode}
        onCreateRoom={() => void handleCreateRoom()}
        onJoinRoom={(code) => void handleJoinRoom(code)}
        onCopyRoomCode={(code) => void copyRoomCode(code)}
        onStartRoomMatch={realtime.startRoomMatch}
        onLeaveRoom={realtime.leaveRoom}
        onInviteToRoom={(sid, name) => void handleInviteToRoom(sid, name)}
        onCreateAndInvite={(sid, name) => void handleCreateAndInvite(sid, name)}
        onInviteTarget={(targetId) => void inviteTarget(targetId)}
        onCancelChallenge={realtime.cancelChallenge}
        onRefreshPeers={realtime.refreshLobbyPeers}
      />
    );

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5, pb: 3, minHeight: '100%' }}>
      {!realtime.pvpState && (
        <PvpProfileBar
          eloProfile={eloProfile}
          connectionStatus={realtime.connectionStatus}
          sessionId={realtime.sessionId}
          nameDraft={nameDraft}
          nameLocked={Boolean(user?.displayName)}
          onChangeNameDraft={setNameDraft}
          onSaveName={saveName}
          onReconnect={() => void realtime.connect()}
          onCopyId={() => void copyId()}
        />
      )}

      <Box sx={{ flex: 'none', display: 'flex', width: '100%', minWidth: 0 }}>
        <PvpDuelArena
          myPet={selectedCreature}
          myTeam={teamCreatures}
          formation={formation}
          guestId={guestId}
          stageId={selectedStageId}
          onChangeStageId={setSelectedStageId}
          isQueueing={realtime.isQueueing}
          pvpState={realtime.pvpState}
          turnSecondsLeft={realtime.turnSecondsLeft}
          reconnectCountdown={realtime.reconnectCountdown}
          onJoinQueue={handleJoinQueue}
          onLeaveQueue={realtime.leaveQueue}
          onSubmitAction={realtime.submitTurnAction}
          onResetMatch={realtime.resetMatch}
          onOpenAiChallenges={onOpenAiChallenges}
          inviteSlot={inviteSlot}
        />
      </Box>

      {!realtime.pvpState && !realtime.isQueueing && (
        <Box sx={{ display: 'grid', gap: 1.2 }}>
          <TacticalFormationBoard
            teamSlots={formation}
            beasts={roster}
            selectedSlot={null}
            onSelectBeast={(b) => setSelectedBeastId(b.instanceId)}
            onReorderSlots={handleReorderFormation}
            onPlaceBeast={handlePlaceBeastInFormation}
            onRemoveFromTeam={handleRemoveFromFormation}
            onAutoArrange={commitFormation}
            compact={false}
          />
        </Box>
      )}

      {!realtime.pvpState && !realtime.isQueueing && (
        <PvpLeaderboardCard
          leaderboard={leaderboard}
          totalPlayers={leaderboardTotalPlayers}
          loading={leaderboardLoading}
          guestId={guestId}
          onRefresh={() => void refreshServerPvpData()}
        />
      )}

      <PvpMatchResultDialog
        inMatch={Boolean(realtime.pvpState)}
        hasSelectedCreature={Boolean(selectedCreature)}
        incomingChallenge={realtime.incomingChallenge}
        incomingRoomInvite={realtime.incomingRoomInvite}
        copied={copied}
        inviteHint={inviteHint}
        realtimeError={realtime.realtimeError}
        onDeclineChallenge={realtime.declineChallenge}
        onAcceptChallenge={(challenge) => {
          if (selectedCreature) {
            realtime.acceptChallenge(challenge, selectedCreature, eloProfile.rating, teamCreatures);
          }
        }}
        onDeclineRoomInvite={realtime.declineRoomInvite}
        onAcceptRoomInvite={(code) => {
          realtime.declineRoomInvite();
          void handleJoinRoom(code);
        }}
        onCloseCopied={() => setCopied(false)}
        onCloseInviteHint={() => setInviteHint('')}
        onDismissRealtimeError={realtime.dismissRealtimeError}
      />
    </Box>
  );
}
