import { useEffect, useState, useMemo, useCallback } from 'react';
import {
  Alert,
  Box,
  Button,
  Card,
  CircularProgress,
  Typography,
  Chip,
  TextField,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Snackbar,
  IconButton,
  Divider,
} from '@mui/material';
import {
  Wifi as WifiIcon,
  WifiOff as WifiOffIcon,
  ContentCopy as CopyIcon,
  Add as AddIcon,
  MeetingRoom as RoomIcon,
  Refresh as RefreshIcon,
  PlayArrow as PlayIcon,
  ExitToApp as LeaveIcon,
  Group as GroupIcon,
  CheckCircle as ReadyIcon,
  EmojiEvents as TrophyIcon,
} from '@mui/icons-material';
import { getOrCreateGuestId, resolveTrainerName, setGuestDisplayName } from '../guest-auth';
import { useAuth } from '@/lib/auth-context';
import { fetchPvpLeaderboard, fetchPvpProfile, type PvpLeaderboardEntry } from '../api';
import type { Creature, ElementType, CombatRole } from '../types';
import type { PlayerBeast } from '../types/beast.types';
import { useAnimaRealtime } from '../useAnimaRealtime';
import { PvpDuelArena } from './PvpDuelArena';
import { TacticalFormationBoard } from './TacticalFormationBoard';
import { beastInventoryService } from '../services/beastInventoryService';
import { BEAST_CATALOG } from '../services/beastCatalog';
import { createCombatantState } from '../services/combatDamageEngine';
import { pvpEloService, type PvpEloProfile } from '../services/pvpEloService';
import { DEFAULT_PVP_STAGE_ID } from '../services/pvpProtocol';

export function playerBeastToCreature(beast: PlayerBeast): Creature {
  const species = BEAST_CATALOG[beast.speciesId] || BEAST_CATALOG.ember_lizard;
  const combatUnit = createCombatantState(beast);
  return {
    id: beast.instanceId,
    species_id: beast.speciesId,
    name: species.name,
    title: species.title,
    nickname: beast.nickname || species.name,
    element: species.element as ElementType,
    role: species.role as CombatRole,
    level: beast.level,
    xp: beast.xp,
    evolution_tier: species.stage,
    evolution_line: [species.name],
    max_hp: combatUnit.maxHp,
    current_hp: combatUnit.currentHp,
    attack: Math.round(species.baseStats.atk * (1 + (beast.level - 1) * 0.04) * (1 + (beast.stars - 1) * 0.15) * (1 + (beast.bond / 100) * 0.10) * (beast.isShiny ? 1.15 : 1.0) * (beast.equippedRune === 'fury' ? 1.25 : beast.equippedRune === 'vampire' ? 1.1 : 1)),
    defense: Math.round(species.baseStats.def * (1 + (beast.level - 1) * 0.04) * (1 + (beast.stars - 1) * 0.15) * (1 + (beast.bond / 100) * 0.10) * (beast.isShiny ? 1.15 : 1.0) * (beast.equippedRune === 'vitality' ? 1.15 : 1)),
    speed: Math.round((species.baseStats.spd + beast.level * 2 + (beast.equippedRune === 'swift' ? 22 : 0)) * (beast.isShiny ? 1.05 : 1)),
    bond: beast.bond,
    stars: beast.stars,
    is_shiny: beast.isShiny,
    equipped_rune: beast.equippedRune,
    is_in_team: true,
    skills: species.skills.map((s) => ({
      id: s.id,
      name: s.name,
      type: s.category,
      power: s.power,
      energyCost: s.energyCost,
      desc: s.description,
    })),
  };
}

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

  const handleReorderFormation = (fromSlot: number, toSlot: number) => {
    if (fromSlot === toSlot) return;
    const current = [...formation];
    while (current.length < 8) current.push(null);
    const moved = current[fromSlot];
    current[fromSlot] = current[toSlot] || null;
    current[toSlot] = moved || null;
    setLocalTeam(current);
    const ids = current.map((b) => b?.instanceId || '');
    beastInventoryService.saveActiveTeam(ids);
    onUpdateTeam?.(ids);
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
      if (activeCount >= 4 && !current[targetSlot]) {
        return; // Team limit of 4 beasts reached
      }
    }
    current[targetSlot] = beast;
    setLocalTeam(current);
    const ids = current.map((b) => b?.instanceId || '');
    beastInventoryService.saveActiveTeam(ids);
    onUpdateTeam?.(ids);
  };

  const handleRemoveFromFormation = (instanceId: string) => {
    const activeCount = formation.filter(Boolean).length;
    if (activeCount <= 1) {
      return;
    }
    const current = formation.map((b) => (b?.instanceId === instanceId ? null : b));
    setLocalTeam(current);
    const ids = current.map((b) => b?.instanceId || '');
    beastInventoryService.saveActiveTeam(ids);
    onUpdateTeam?.(ids);
  };

  const handleAutoArrangeFormation = (arranged: (PlayerBeast | null)[]) => {
    setLocalTeam(arranged);
    const ids = arranged.map((beast) => beast?.instanceId || '');
    beastInventoryService.saveActiveTeam(ids);
    onUpdateTeam?.(ids);
  };

  const formation = teamProp && teamProp.length > 0 ? teamProp : localTeam;
  const activeTeam = formation.filter((beast): beast is PlayerBeast => Boolean(beast));
  const roster = beastsProp && beastsProp.length > 0 ? beastsProp : allBeasts;

  const selectedPetName = useMemo(() => {
    const beast =
      roster.find((item) => item.instanceId === selectedBeastId) || roster[0] || activeTeam[0];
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
    let cancelled = false;
    void (async () => {
      setLeaderboardLoading(true);
      const [lbResult, profileResult] = await Promise.allSettled([
        fetchPvpLeaderboard(20),
        fetchPvpProfile(guestId),
      ]);
      if (cancelled) return;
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
    })();
    return () => {
      cancelled = true;
    };
  }, [guestId, realtime.pvpState?.isFinished]);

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
    const creature = playerBeastToCreature(beast);
    return [{ ...creature, formationSlot: slot }];
  });

  const livePeers = realtime.lobbyPeers;
  const isRealtimeConnected = realtime.connectionStatus === 'CONNECTED';
  const isRealtimeConnecting = realtime.connectionStatus === 'CONNECTING';
  const connectionColor = realtime.connectionStatus === 'OFFLINE' ? '#fb7185' : '#94a3b8';
  const connectionLabel = isRealtimeConnected
    ? 'PvP đã kết nối'
    : isRealtimeConnecting
      ? 'Đang kết nối PvP'
      : realtime.connectionStatus === 'OFFLINE'
        ? 'Lỗi kết nối PvP'
        : 'Chưa kết nối PvP';

  void onUpdateTeam;

  const handleJoinQueue = useCallback(
    (pet: Creature, stageIdOverride?: string) => {
      void realtime.joinQueue(
        pet,
        eloProfile.rating,
        teamCreatures,
        stageIdOverride || selectedStageId,
      );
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
    const room = await realtime.createRoom(
      selectedCreature,
      eloProfile.rating,
      teamCreatures,
      selectedStageId,
    );
    setInviteHint(`Đã tạo phòng ${room.roomCode}! Hãy chia sẻ mã hoặc mời bạn bè.`);
  };

  const handleJoinRoom = async (codeToJoin: string) => {
    if (!codeToJoin.trim()) return;
    if (!selectedCreature) {
      setInviteHint('Chọn linh thú trước khi vào phòng.');
      return;
    }
    const ok = await realtime.joinRoom(codeToJoin, selectedCreature, eloProfile.rating, teamCreatures);
    if (ok) {
      setInviteHint(`Đang tham gia phòng ${codeToJoin.trim().toUpperCase()}...`);
      setRoomCodeInput('');
    }
  };

  const handleInviteToRoom = async (targetSessionId: string, peerName?: string) => {
    if (!realtime.currentRoom) return;
    await realtime.inviteToRoom(realtime.currentRoom.roomCode, targetSessionId);
    setInviteHint(`Đã gửi lời mời vào phòng ${realtime.currentRoom.roomCode} tới ${peerName || 'đối thủ'}!`);
  };

  const handleCreateAndInvite = async (targetSessionId: string, peerName?: string) => {
    if (!selectedCreature) {
      setInviteHint('Chọn linh thú trước khi mời.');
      return;
    }
    const room = await realtime.createRoom(
      selectedCreature,
      eloProfile.rating,
      teamCreatures,
      selectedStageId,
    );
    await realtime.inviteToRoom(room.roomCode, targetSessionId);
    setInviteHint(`Đã tạo phòng ${room.roomCode} và gửi lời mời đến ${peerName || 'đối thủ'}!`);
  };

  const copyRoomCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setInviteHint(`Đã copy mã phòng: ${code}`);
    } catch {
      setInviteHint(`Mã phòng: ${code}`);
    }
  };

  const copyId = async () => {
    try {
      await navigator.clipboard.writeText(realtime.sessionId);
      setCopied(true);
      setInviteHint(`Đã sao chép mã PvP: ${realtime.sessionId}`);
    } catch {
      setInviteHint('Không sao chép được; hãy chép mã thủ công.');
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

  // --------------------------------------------------------------------------
  // ROOM LOBBY OR ROOM ACTIONS PANEL
  // --------------------------------------------------------------------------
  const inviteSlot =
    realtime.pvpState || realtime.isQueueing ? null : (
      <Card
        variant="outlined"
        sx={{
          p: 1.5,
          borderRadius: 2.5,
          borderColor: 'rgba(234,179,8,0.35)',
          background: 'linear-gradient(180deg, rgba(30,24,12,0.95) 0%, rgba(12,10,6,0.98) 100%)',
          display: 'flex',
          flexDirection: 'column',
          gap: 1.2,
        }}
      >
        {realtime.currentRoom ? (
          // VIEW A: Currently inside a Custom Room
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 1 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <RoomIcon sx={{ color: '#fbbf24', fontSize: 22 }} />
                <Typography variant="subtitle1" fontWeight={900} sx={{ color: '#fef08a' }}>
                  Phòng Đấu: {realtime.currentRoom.roomCode}
                </Typography>
                <IconButton
                  size="small"
                  onClick={() => void copyRoomCode(realtime.currentRoom!.roomCode)}
                  sx={{ color: '#fbbf24', p: 0.5 }}
                  title="Sao chép mã phòng"
                >
                  <CopyIcon sx={{ fontSize: 16 }} />
                </IconButton>
              </Box>
              {realtime.currentRoom.status === 'ready' ? (
                <Chip
                  size="small"
                  icon={<ReadyIcon sx={{ fontSize: '14px !important', color: '#4ade80 !important' }} />}
                  label="Sẵn sàng quyết đấu"
                  color="success"
                  sx={{ fontWeight: 800 }}
                />
              ) : (
                <Chip
                  size="small"
                  label="Đang chờ đối thủ..."
                  color="warning"
                  sx={{ fontWeight: 800 }}
                />
              )}
            </Box>

            {/* Two player matchup cards */}
            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 1 }}>
              {/* Host Slot */}
              <Box
                sx={{
                  p: 1.2,
                  borderRadius: 1.5,
                  border: '1px solid rgba(234,179,8,0.4)',
                  bgcolor: 'rgba(234,179,8,0.08)',
                }}
              >
                <Typography variant="caption" sx={{ color: '#fbbf24', fontWeight: 800, textTransform: 'uppercase' }}>
                  👑 Chủ phòng
                </Typography>
                <Typography variant="body2" fontWeight={800} noWrap>
                  {realtime.currentRoom.hostName}
                </Typography>
                <Typography variant="caption" color="text.secondary" display="block">
                  {realtime.currentRoom.hostRating} Elo · {realtime.currentRoom.hostPet?.name || 'Linh thú'}
                </Typography>
              </Box>

              {/* Guest Slot */}
              <Box
                sx={{
                  p: 1.2,
                  borderRadius: 1.5,
                  border: realtime.currentRoom.guestName
                    ? '1px solid rgba(74,222,128,0.4)'
                    : '1px dashed rgba(148,163,184,0.3)',
                  bgcolor: realtime.currentRoom.guestName ? 'rgba(74,222,128,0.08)' : 'rgba(15,23,42,0.4)',
                }}
              >
                <Typography
                  variant="caption"
                  sx={{ color: realtime.currentRoom.guestName ? '#4ade80' : '#94a3b8', fontWeight: 800, textTransform: 'uppercase' }}
                >
                  ⚔️ Khách mời
                </Typography>
                {realtime.currentRoom.guestName ? (
                  <>
                    <Typography variant="body2" fontWeight={800} noWrap>
                      {realtime.currentRoom.guestName}
                    </Typography>
                    <Typography variant="caption" color="text.secondary" display="block">
                      {realtime.currentRoom.guestRating} Elo · {realtime.currentRoom.guestPet?.name || 'Linh thú'}
                    </Typography>
                  </>
                ) : (
                  <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5, fontStyle: 'italic' }}>
                    Chưa có đối thủ. Bấm mời ở danh sách online bên dưới!
                  </Typography>
                )}
              </Box>
            </Box>

            {/* Room action buttons */}
            <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
              {realtime.currentRoom.hostSessionId === realtime.sessionId ? (
                <>
                  {realtime.currentRoom.status === 'ready' && (
                    <Button
                      fullWidth
                      variant="contained"
                      color="warning"
                      startIcon={<PlayIcon />}
                      onClick={() => realtime.startRoomMatch(realtime.currentRoom!.roomCode)}
                      sx={{ fontWeight: 900, textTransform: 'none', py: 1 }}
                    >
                      Bắt đầu trận đấu
                    </Button>
                  )}
                  <Button
                    size="small"
                    variant="outlined"
                    color="error"
                    startIcon={<LeaveIcon />}
                    onClick={() => realtime.leaveRoom(realtime.currentRoom!.roomCode)}
                    sx={{ textTransform: 'none', fontWeight: 800 }}
                  >
                    Giải tán phòng
                  </Button>
                </>
              ) : (
                <Button
                  size="small"
                  variant="outlined"
                  color="error"
                  startIcon={<LeaveIcon />}
                  onClick={() => realtime.leaveRoom(realtime.currentRoom!.roomCode)}
                  sx={{ textTransform: 'none', fontWeight: 800 }}
                >
                  Rời phòng
                </Button>
              )}
            </Box>

            <Divider sx={{ borderColor: 'rgba(148,163,184,0.15)', my: 0.5 }} />

            {/* Online players list inside room to invite */}
            <Box>
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 0.8 }}>
                <Typography variant="caption" fontWeight={800} sx={{ color: '#cbd5e1' }}>
                  Mời người chơi online vào phòng ({livePeers.length}):
                </Typography>
                <IconButton size="small" onClick={realtime.refreshLobbyPeers} sx={{ color: '#94a3b8', p: 0.5 }} title="Làm mới">
                  <RefreshIcon sx={{ fontSize: 16 }} />
                </IconButton>
              </Box>
              <Box
                role="list"
                aria-label="Người chơi PvP đang trực tuyến"
                sx={{ maxHeight: 200, overflowY: 'auto', overscrollBehavior: 'contain', display: 'grid', gap: 0.8, pr: 0.3 }}
              >
                {livePeers.length === 0 && (
                  <Typography variant="caption" color="text.secondary">
                    {isRealtimeConnected
                      ? <>Chưa có người chơi PvP khác đang trực tuyến. Chia sẻ mã phòng <b>{realtime.currentRoom.roomCode}</b> để mời bạn bè.</>
                      : 'Chưa kết nối máy chủ PvP nên danh sách chưa thể cập nhật. Hãy thử kết nối lại.'}
                  </Typography>
                )}
                {livePeers.map((peer) => (
                  <Box
                    key={peer.sessionId}
                    role="listitem"
                    sx={{
                      display: 'flex',
                      flexDirection: { xs: 'column', sm: 'row' },
                      alignItems: 'center',
                      gap: 1,
                      p: 0.8,
                      borderRadius: 1.5,
                      border: '1px solid rgba(148,163,184,0.25)',
                      bgcolor: 'rgba(15,23,42,0.45)',
                      minWidth: 0,
                    }}
                  >
                    <Box sx={{ flex: 1, minWidth: 0 }}>
                      <Typography variant="body2" fontWeight={800} noWrap>
                        {peer.displayName}
                      </Typography>
                      <Typography variant="caption" color="text.secondary" noWrap>
                        {peer.rating} Elo{peer.petName ? ` · Linh thú: ${peer.petName}` : ''}
                      </Typography>
                    </Box>
                    {realtime.currentRoom?.hostSessionId === realtime.sessionId && (
                      <Button
                        size="small"
                        variant="contained"
                        color="warning"
                        onClick={() => void handleInviteToRoom(peer.sessionId, peer.displayName)}
                        sx={{
                          textTransform: 'none',
                          fontWeight: 800,
                          flexShrink: 0,
                          py: 0.4,
                          px: 1,
                          fontSize: '0.75rem',
                          width: { xs: '100%', sm: 'auto' },
                          minWidth: 0,
                          whiteSpace: 'normal',
                          lineHeight: 1.2,
                        }}
                      >
                        Mời vào phòng
                      </Button>
                    )}
                  </Box>
                ))}
              </Box>
            </Box>
          </Box>
        ) : (
          // VIEW B: Lobby - Create Room, Join Room, or Direct Challenge
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <RoomIcon sx={{ color: '#fbbf24', fontSize: 20 }} />
                <Typography variant="subtitle1" fontWeight={900}>
                  Tạo phòng & Thách đấu
                </Typography>
              </Box>
              <IconButton size="small" onClick={realtime.refreshLobbyPeers} sx={{ color: '#94a3b8', p: 0.5 }} title="Làm mới danh sách online">
                <RefreshIcon sx={{ fontSize: 16 }} />
              </IconButton>
            </Box>

            {/* Room Creation & Join Controls */}
            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1.2fr' }, gap: 1 }}>
              <Button
                variant="contained"
                color="warning"
                startIcon={<AddIcon />}
                onClick={() => void handleCreateRoom()}
                sx={{ textTransform: 'none', fontWeight: 800, py: 0.8 }}
              >
                Tạo phòng mới
              </Button>

              <Box sx={{ display: 'flex', gap: 0.6 }}>
                <TextField
                  size="small"
                  fullWidth
                  placeholder="Mã phòng (vd: K9W4B)"
                  value={roomCodeInput}
                  onChange={(event) => setRoomCodeInput(event.target.value.toUpperCase().slice(0, 16))}
                  inputProps={{ 'aria-label': 'Mã phòng PvP' }}
                  sx={{
                    '& .MuiInputBase-input': {
                      py: 0.7,
                      fontSize: '0.85rem',
                      fontWeight: 700,
                      letterSpacing: '0.08em',
                    },
                  }}
                />
                <Button
                  variant="outlined"
                  color="warning"
                  disabled={!roomCodeInput.trim()}
                  onClick={() => void handleJoinRoom(roomCodeInput)}
                  sx={{ textTransform: 'none', fontWeight: 800, whiteSpace: 'nowrap' }}
                >
                  Vào
                </Button>
              </Box>
            </Box>

            {/* Quick direct challenge by ID */}
            <Box sx={{ display: 'flex', gap: 0.8 }}>
              <TextField
                size="small"
                fullWidth
                placeholder="Mã phiên đối thủ để mời trực tiếp"
                value={inviteCode}
                onChange={(event) => setInviteCode(event.target.value)}
                inputProps={{ 'aria-label': 'Mã phiên PvP đối thủ' }}
                sx={{ '& .MuiInputBase-input': { py: 0.6, fontSize: '0.8rem' } }}
              />
              <Button
                variant="outlined"
                disabled={!inviteCode.trim()}
                onClick={() => void inviteTarget(inviteCode)}
                sx={{ textTransform: 'none', fontWeight: 800, whiteSpace: 'nowrap' }}
              >
                Mời
              </Button>
            </Box>

            {realtime.outgoingChallenge && (
              <Alert
                severity="info"
                sx={{ py: 0 }}
                action={
                  <Button
                    color="inherit"
                    size="small"
                    onClick={() => realtime.cancelChallenge(realtime.outgoingChallenge!.id)}
                    sx={{ textTransform: 'none' }}
                  >
                    Hủy
                  </Button>
                }
              >
                Chờ {realtime.outgoingChallenge.toSessionId.slice(0, 8)}…
              </Alert>
            )}

            <Divider sx={{ borderColor: 'rgba(148,163,184,0.15)', my: 0.2 }} />

            {/* Online Tamers List */}
            <Box>
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 0.8 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.8 }}>
                  <GroupIcon sx={{ fontSize: 16, color: '#38bdf8' }} />
                  <Typography variant="body2" fontWeight={800}>
                    Người chơi online ({livePeers.length})
                  </Typography>
                </Box>
              </Box>

              <Box
                role="list"
                aria-label="Người chơi PvP đang trực tuyến"
                sx={{ maxHeight: 240, overflowY: 'auto', overscrollBehavior: 'contain', display: 'grid', gap: 0.8, pr: 0.3 }}
              >
                {livePeers.length === 0 && (
                  <Typography variant="body2" color="text.secondary">
                    {isRealtimeConnected
                      ? 'Chưa có người chơi PvP khác đang trực tuyến. Hãy mời bạn bè bằng mã PvP hoặc mã phòng.'
                      : 'Chưa kết nối máy chủ PvP nên danh sách chưa thể cập nhật. Hãy thử kết nối lại.'}
                  </Typography>
                )}
                {livePeers.map((peer) => (
                  <Box
                    key={peer.sessionId}
                    role="listitem"
                    sx={{
                      display: 'flex',
                      flexDirection: { xs: 'column', sm: 'row' },
                      alignItems: 'center',
                      gap: 1,
                      p: 1,
                      borderRadius: 1.5,
                      border: '1px solid rgba(148,163,184,0.25)',
                      bgcolor: 'rgba(15,23,42,0.45)',
                      minWidth: 0,
                    }}
                  >
                    <Box sx={{ flex: 1, minWidth: 0 }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.6 }}>
                        <Typography variant="body2" fontWeight={800} noWrap>
                          {peer.displayName}
                        </Typography>
                        <Chip
                          size="small"
                          label="Online"
                          color="success"
                          sx={{ height: 18, fontSize: '0.62rem', fontWeight: 800 }}
                        />
                      </Box>
                      <Typography variant="caption" color="text.secondary" noWrap>
                        {peer.rating} Elo{peer.petName ? ` · Linh thú: ${peer.petName}` : ''}
                      </Typography>
                    </Box>
                    <Box sx={{ display: 'flex', gap: 0.5, flexShrink: 0, width: { xs: '100%', sm: 'auto' }, minWidth: 0 }}>
                      <Button
                        size="small"
                        variant="contained"
                        color="warning"
                        onClick={() => void handleCreateAndInvite(peer.sessionId, peer.displayName)}
                        sx={{
                          textTransform: 'none',
                          fontWeight: 800,
                          fontSize: '0.75rem',
                          px: 1,
                          py: 0.4,
                          flex: { xs: 1, sm: 'initial' },
                          minWidth: 0,
                          whiteSpace: 'normal',
                          lineHeight: 1.2,
                        }}
                      >
                        Tạo phòng & Mời
                      </Button>
                      <Button
                        size="small"
                        variant="outlined"
                        onClick={() => void inviteTarget(peer.sessionId)}
                        sx={{
                          textTransform: 'none',
                          fontWeight: 800,
                          fontSize: '0.75rem',
                          px: 1,
                          py: 0.4,
                          flex: { xs: 1, sm: 'initial' },
                          minWidth: 0,
                          whiteSpace: 'normal',
                          lineHeight: 1.2,
                        }}
                      >
                        Thách đấu
                      </Button>
                    </Box>
                  </Box>
                ))}
              </Box>
            </Box>
          </Box>
        )}
      </Card>
    );

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5, pb: 3, minHeight: '100%' }}>
      {!realtime.pvpState && (
        <Card
          variant="outlined"
          sx={{
            borderRadius: 2.5,
            px: { xs: 1.5, sm: 2 },
            py: 1.2,
            mt: 0.5,
            flexShrink: 0,
            borderColor: 'rgba(56,189,248,0.28)',
            background: 'linear-gradient(180deg, rgba(15,23,42,0.95) 0%, rgba(10,16,30,0.98) 100%)',
            boxShadow: '0 4px 16px rgba(0,0,0,0.3)',
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1, flexWrap: 'wrap' }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
              <Typography variant="body2" fontWeight={900} sx={{ display: 'flex', alignItems: 'center', gap: 0.6, color: '#f8fafc' }}>
                <span style={{ fontSize: '1.25rem' }}>{eloProfile.rankTierIcon}</span>
                {eloProfile.wins === 0 && eloProfile.losses === 0 ? 'Tân Thủ' : eloProfile.rankTier}
              </Typography>
              <Chip
                size="small"
                label={`${eloProfile.rating} Elo`}
                sx={{
                  bgcolor: 'rgba(56,189,248,0.18)',
                  color: '#38bdf8',
                  fontWeight: 800,
                  fontSize: '0.78rem',
                  border: '1px solid rgba(56,189,248,0.35)',
                }}
              />
              <Typography variant="caption" sx={{ color: '#94a3b8', fontWeight: 700 }}>
                {eloProfile.wins}T - {eloProfile.losses}B {eloProfile.wins + eloProfile.losses > 0 ? `(${Math.round((eloProfile.wins / (eloProfile.wins + eloProfile.losses)) * 100)}%)` : '· Khởi điểm 1,000'}
              </Typography>
            </Box>

            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 0.6, flexWrap: 'wrap' }}>
              {isRealtimeConnected ? (
                <Chip
                  size="small"
                  icon={<WifiIcon sx={{ fontSize: '14px !important', color: '#4ade80 !important' }} />}
                  label={connectionLabel}
                  sx={{ height: 24, fontSize: '0.7rem', fontWeight: 800, bgcolor: 'rgba(74,222,128,0.12)', color: '#4ade80' }}
                />
              ) : (
                <Chip
                  size="small"
                  icon={isRealtimeConnecting
                    ? <CircularProgress size={12} sx={{ color: `${connectionColor} !important` }} />
                    : <WifiOffIcon sx={{ fontSize: '14px !important', color: `${connectionColor} !important` }} />}
                  label={connectionLabel}
                  sx={{
                    height: 24,
                    fontSize: '0.7rem',
                    fontWeight: 800,
                    bgcolor: realtime.connectionStatus === 'OFFLINE' ? 'rgba(251,113,133,0.12)' : 'rgba(148,163,184,0.12)',
                    color: connectionColor,
                  }}
                />
              )}
              {!isRealtimeConnected && !isRealtimeConnecting && (
                <Button
                  size="small"
                  startIcon={<RefreshIcon />}
                  onClick={() => void realtime.connect()}
                  sx={{ minWidth: 0, px: 0.8, textTransform: 'none', fontSize: '0.72rem', whiteSpace: 'nowrap' }}
                >
                  Thử lại
                </Button>
              )}
              <TextField
                size="small"
                value={nameDraft}
                disabled={Boolean(user?.displayName)}
                onChange={(event) => setNameDraft(event.target.value)}
                onBlur={saveName}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') saveName();
                }}
                label="Tên hiển thị"
                inputProps={{ maxLength: 24 }}
                sx={{
                  width: { xs: 145, sm: 155 },
                  '& .MuiInputBase-input': { fontWeight: 800, py: 0.7, fontSize: '0.8rem' },
                  '& .MuiInputLabel-root': { fontSize: '0.78rem' },
                }}
              />
              <Button
                size="small"
                variant="outlined"
                startIcon={<CopyIcon />}
                aria-label={`Sao chép mã PvP ${realtime.sessionId}`}
                title={`Mã PvP: ${realtime.sessionId}`}
                onClick={() => void copyId()}
                sx={{ minWidth: 0, px: 1, textTransform: 'none', whiteSpace: 'nowrap', fontWeight: 800 }}
              >
                Mã PvP
              </Button>
            </Box>
          </Box>
        </Card>
      )}

      {/* MATCHMAKING & LOBBY */}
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

      {/* TACTICAL FORMATION BOARD */}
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
            onAutoArrange={handleAutoArrangeFormation}
            compact={false}
          />
        </Box>
      )}

      {/* AUTHORITATIVE ELO LEADERBOARD */}
      {!realtime.pvpState && !realtime.isQueueing && (
        <Card
          data-testid="pvp-elo-leaderboard"
          variant="outlined"
          sx={{
            p: { xs: 1.4, sm: 2 },
            borderRadius: 2.5,
            borderColor: 'rgba(250,204,21,0.28)',
            background: 'linear-gradient(180deg, rgba(15,23,42,0.92) 0%, rgba(9,13,24,0.96) 100%)',
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1, mb: 1.2, flexWrap: 'wrap' }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.8 }}>
              <TrophyIcon sx={{ color: '#fbbf24', fontSize: 20 }} />
              <Typography variant="subtitle2" fontWeight={900} sx={{ color: '#f8fafc' }}>
                Bảng xếp hạng Elo PvP
              </Typography>
              {leaderboardTotalPlayers > 0 && (
                <Chip
                  size="small"
                  label={`${leaderboardTotalPlayers} đấu sĩ`}
                  sx={{ height: 20, fontSize: '0.68rem', fontWeight: 800, bgcolor: 'rgba(250,204,21,0.14)', color: '#fde047' }}
                />
              )}
            </Box>
            <Button
              size="small"
              startIcon={<RefreshIcon />}
              disabled={leaderboardLoading}
              onClick={() => void refreshServerPvpData()}
              sx={{ minWidth: 0, textTransform: 'none', fontWeight: 700, fontSize: '0.74rem' }}
            >
              Làm mới
            </Button>
          </Box>

          {leaderboardLoading && leaderboard.length === 0 ? (
            <Box sx={{ py: 2, display: 'flex', justifyContent: 'center' }}>
              <CircularProgress size={20} />
            </Box>
          ) : leaderboard.length === 0 ? (
            <Typography variant="caption" color="text.secondary">
              Chưa có dữ liệu xếp hạng từ máy chủ hoặc đang ngoại tuyến.
            </Typography>
          ) : (
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.7 }}>
              {leaderboard.slice(0, 10).map((entry) => {
                const isSelf = entry.guest_id === guestId;
                return (
                  <Box
                    key={`${entry.rank}-${entry.guest_id}`}
                    sx={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 1,
                      flexWrap: 'wrap',
                      px: 1.2,
                      py: 0.7,
                      borderRadius: 1.5,
                      bgcolor: isSelf ? 'rgba(56,189,248,0.14)' : 'rgba(255,255,255,0.03)',
                      border: isSelf ? '1px solid rgba(56,189,248,0.45)' : '1px solid rgba(255,255,255,0.08)',
                    }}
                  >
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.9, minWidth: 0 }}>
                      <Typography
                        variant="caption"
                        sx={{
                          fontWeight: 900,
                          minWidth: 24,
                          color: entry.rank === 1 ? '#fbbf24' : entry.rank === 2 ? '#cbd5e1' : entry.rank === 3 ? '#f97316' : '#94a3b8',
                        }}
                      >
                        #{entry.rank}
                      </Typography>
                      <Typography variant="body2" fontWeight={800} noWrap sx={{ color: '#f8fafc', maxWidth: { xs: 140, sm: 220 } }}>
                        {entry.display_name || entry.guest_id}
                        {isSelf ? ' (Bạn)' : ''}
                      </Typography>
                    </Box>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.8 }}>
                      <Typography variant="caption" sx={{ color: '#94a3b8', fontWeight: 700 }}>
                        {entry.wins}T-{entry.losses}B
                        {entry.streak > 1 ? ` · 🔥${entry.streak}` : ''}
                      </Typography>
                      <Chip
                        size="small"
                        label={`${entry.rating} Elo`}
                        sx={{
                          height: 22,
                          fontWeight: 900,
                          fontSize: '0.72rem',
                          bgcolor: 'rgba(56,189,248,0.16)',
                          color: '#38bdf8',
                        }}
                      />
                    </Box>
                  </Box>
                );
              })}
            </Box>
          )}
        </Card>
      )}

      {/* Quick Challenge Dialog */}
      <Dialog open={Boolean(realtime.incomingChallenge && !realtime.pvpState)} maxWidth="xs" fullWidth>
        <DialogTitle sx={{ fontWeight: 900, pb: 0.5 }}>Thách đấu trực tiếp</DialogTitle>
        <DialogContent>
          <Typography variant="body2">
            <b>{realtime.incomingChallenge?.fromName}</b> · {realtime.incomingChallenge?.fromRating} Elo
          </Typography>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button
            onClick={() => realtime.incomingChallenge && realtime.declineChallenge(realtime.incomingChallenge.id)}
            sx={{ textTransform: 'none' }}
          >
            Từ chối
          </Button>
          <Button
            variant="contained"
            disabled={!selectedCreature}
            onClick={() => {
              if (realtime.incomingChallenge && selectedCreature) {
                realtime.acceptChallenge(realtime.incomingChallenge, selectedCreature, eloProfile.rating, teamCreatures);
              }
            }}
            sx={{ textTransform: 'none', fontWeight: 800 }}
          >
            Nhận đấu
          </Button>
        </DialogActions>
      </Dialog>

      {/* Room Invitation Dialog */}
      <Dialog open={Boolean(realtime.incomingRoomInvite && !realtime.pvpState)} maxWidth="xs" fullWidth>
        <DialogTitle sx={{ fontWeight: 900, pb: 0.5, display: 'flex', alignItems: 'center', gap: 1 }}>
          <RoomIcon sx={{ color: '#fbbf24' }} /> Lời mời vào phòng PvP
        </DialogTitle>
        <DialogContent>
          <Typography variant="body2" sx={{ mb: 1 }}>
            Huấn luyện viên <b>{realtime.incomingRoomInvite?.fromName}</b> ({realtime.incomingRoomInvite?.fromRating} Elo) mời bạn tham gia phòng đấu <b>{realtime.incomingRoomInvite?.roomCode}</b>!
          </Typography>
          {realtime.incomingRoomInvite?.fromPet && (
            <Chip
              size="small"
              label={`Linh thú: ${realtime.incomingRoomInvite.fromPet.name} (${realtime.incomingRoomInvite.fromPet.element})`}
              color="warning"
              variant="outlined"
              sx={{ fontWeight: 700 }}
            />
          )}
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button
            onClick={realtime.declineRoomInvite}
            sx={{ textTransform: 'none' }}
          >
            Từ chối
          </Button>
          <Button
            variant="contained"
            color="warning"
            disabled={!selectedCreature}
            onClick={() => {
              if (realtime.incomingRoomInvite && selectedCreature) {
                const code = realtime.incomingRoomInvite.roomCode;
                realtime.declineRoomInvite();
                void handleJoinRoom(code);
              }
            }}
            sx={{ textTransform: 'none', fontWeight: 800 }}
          >
            Vào phòng đấu
          </Button>
        </DialogActions>
      </Dialog>

      <Snackbar open={copied} autoHideDuration={1600} onClose={() => setCopied(false)} message="Đã copy" />
      <Snackbar open={Boolean(inviteHint)} autoHideDuration={2800} onClose={() => setInviteHint('')} message={inviteHint} />
      <Snackbar
        open={Boolean(realtime.realtimeError)}
        autoHideDuration={5000}
        onClose={realtime.dismissRealtimeError}
        message={realtime.realtimeError}
      />
    </Box>
  );
}
