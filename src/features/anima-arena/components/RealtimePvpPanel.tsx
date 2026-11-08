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
} from '@mui/material';
import {
  Wifi as WifiIcon,
  WifiOff as WifiOffIcon,
  ContentCopy as CopyIcon,
  PersonSearch as InviteIcon,
} from '@mui/icons-material';
import { getOrCreateGuestId, resolveTrainerName, setGuestDisplayName } from '../guest-auth';
import { useAuth } from '@/lib/auth-context';
import type { Creature, ElementType, CombatRole } from '../types';
import type { PlayerBeast } from '../types/beast.types';
import { useAnimaRealtime } from '../useAnimaRealtime';
import { PvpDuelArena } from './PvpDuelArena';
import { TacticalFormationBoard } from './TacticalFormationBoard';
import { beastInventoryService } from '../services/beastInventoryService';
import { BEAST_CATALOG } from '../services/beastCatalog';
import { createCombatantState } from '../services/combatDamageEngine';
import { pvpEloService, type PvpEloProfile } from '../services/pvpEloService';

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
  const [guestId] = useState(getOrCreateGuestId);
  const [displayName, setDisplayName] = useState(() => resolveTrainerName(user?.displayName));
  const [nameDraft, setNameDraft] = useState(() => resolveTrainerName(user?.displayName));
  const [localTeam, setLocalTeam] = useState<(PlayerBeast | null)[]>([]);
  const [allBeasts, setAllBeasts] = useState<PlayerBeast[]>([]);
  const [selectedBeastId, setSelectedBeastId] = useState<string>('');
  const [eloProfile, setEloProfile] = useState<PvpEloProfile>(() => pvpEloService.getProfile(guestId));
  const [loading, setLoading] = useState(true);
  const [inviteCode, setInviteCode] = useState('');
  const [copied, setCopied] = useState(false);
  const [inviteHint, setInviteHint] = useState('');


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
      // Must keep at least 1 beast in formation
      return;
    }
    const current = formation.map((b) => (b?.instanceId === instanceId ? null : b));
    setLocalTeam(current);
    const ids = current.map((b) => b?.instanceId || '');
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
  const teamCreatures: Creature[] = activeTeam.map((beast) => playerBeastToCreature(beast));

  const livePeers = realtime.lobbyPeers;

  void onUpdateTeam;

  const handleJoinQueue = useCallback(
    (pet: Creature) => {
      void realtime.joinQueue(pet, eloProfile.rating);
    },
    [realtime, eloProfile.rating],
  );

  const inviteTarget = useCallback(
    async (targetId: string) => {
      if (!selectedCreature) {
        setInviteHint('Chọn linh thú trước khi mời.');
        return;
      }
      const sent = await realtime.sendChallenge(targetId, selectedCreature, eloProfile.rating, teamCreatures);
      if (!sent) {
        setInviteHint('Người chơi chưa mở sảnh PvP. Hãy thử lại khi họ online.');
        return;
      }
      setInviteHint('Đã gửi lời mời PvP.');
      setInviteCode('');
    },
    [eloProfile.rating, realtime, selectedCreature, teamCreatures],
  );

  const copyId = async () => {
    try {
      await navigator.clipboard.writeText(realtime.sessionId);
      setCopied(true);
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

  const inviteSlot =
    realtime.pvpState || realtime.isQueueing ? null : (
      <Card
        variant="outlined"
        sx={{
          p: 2,
          borderRadius: 2.5,
          borderColor: 'rgba(234,179,8,0.35)',
          background: 'linear-gradient(180deg, rgba(30,24,12,0.92) 0%, rgba(12,10,6,0.96) 100%)',
          minHeight: 240,
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
          <InviteIcon sx={{ color: '#fbbf24', fontSize: 18 }} />
          <Typography variant="subtitle1" fontWeight={900}>
            Mời
          </Typography>
        </Box>

        <Box sx={{ display: 'flex', gap: 0.8, mb: 1.2 }}>
          <TextField
            size="small"
            fullWidth
          placeholder="Mã phiên đối thủ"
            value={inviteCode}
            onChange={(event) => setInviteCode(event.target.value)}
            inputProps={{ 'aria-label': 'Mã phiên PvP đối thủ' }}
          />
          <Button
            variant="contained"
            color="warning"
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
            sx={{ mb: 1.2, py: 0 }}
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

        <Box sx={{ maxHeight: 220, overflowY: 'auto', display: 'grid', gap: 0.8 }}>
          {livePeers.length === 0 && (
            <Typography variant="body2" color="text.secondary">
              Chưa có ai online.
            </Typography>
          )}
          {livePeers.map((peer) => (
            <Box
              key={peer.sessionId}
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: 1,
                p: 1,
                borderRadius: 1.5,
                border: '1px solid rgba(148,163,184,0.25)',
                bgcolor: 'rgba(15,23,42,0.45)',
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
                  {peer.rating} Elo{peer.petName ? ` · ${peer.petName}` : ''}
                </Typography>
              </Box>
              <Button
                size="small"
                variant="outlined"
                onClick={() => void inviteTarget(peer.sessionId)}
                sx={{ textTransform: 'none', fontWeight: 800, flexShrink: 0 }}
              >
                Thách đấu
              </Button>
            </Box>
          ))}
        </Box>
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

            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.6 }}>
              {realtime.connectionStatus === 'CONNECTED' ? (
                <Chip
                  size="small"
                  icon={<WifiIcon sx={{ fontSize: '14px !important', color: '#4ade80 !important' }} />}
                  label="Online"
                  sx={{ height: 24, fontSize: '0.7rem', fontWeight: 800, bgcolor: 'rgba(74,222,128,0.12)', color: '#4ade80' }}
                />
              ) : (
                <Chip
                  size="small"
                  icon={<WifiOffIcon sx={{ fontSize: '14px !important', color: '#94a3b8 !important' }} />}
                  label="Offline"
                  sx={{ height: 24, fontSize: '0.7rem', fontWeight: 800, bgcolor: 'rgba(148,163,184,0.12)', color: '#94a3b8' }}
                />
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
                inputProps={{ 'aria-label': 'Tên huấn luyện viên', maxLength: 24 }}
                sx={{ width: 130, '& .MuiInputBase-input': { fontWeight: 800, py: 0.4, fontSize: '0.8rem' } }}
              />
              <IconButton size="small" aria-label="Sao chép mã phiên PvP" onClick={() => void copyId()} sx={{ color: '#94a3b8', '&:hover': { color: '#38bdf8' } }}>
                <CopyIcon sx={{ fontSize: 16 }} />
              </IconButton>
            </Box>
          </Box>
        </Card>
      )}

      {/* MATCHMAKING & LOBBY (PRIORITY AT TOP FOR INSTANT ACTION) */}
      <Box sx={{ flex: 'none', display: 'flex' }}>
        <PvpDuelArena
          myPet={selectedCreature}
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

      {/* TACTICAL FORMATION BOARD (STRATEGY & PET BENCH DIRECTLY UNDERNEATH) */}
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
            compact={false}
          />
        </Box>
      )}

      <Dialog open={Boolean(realtime.incomingChallenge && !realtime.pvpState)} maxWidth="xs" fullWidth>
        <DialogTitle sx={{ fontWeight: 900, pb: 0.5 }}>Thách đấu</DialogTitle>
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
