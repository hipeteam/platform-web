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
  CheckCircle as SelectedIcon,
} from '@mui/icons-material';
import { getGuestProfile, getOrCreateGuestId, setGuestDisplayName } from '../guest-auth';
import type { Creature, ElementType, CombatRole } from '../types';
import type { PlayerBeast } from '../types/beast.types';
import { useAnimaRealtime } from '../useAnimaRealtime';
import { PvpDuelArena } from './PvpDuelArena';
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
    attack: Math.round(species.baseStats.atk * (1 + (beast.level - 1) * 0.04) * (1 + (beast.stars - 1) * 0.15)),
    defense: Math.round(species.baseStats.def * (1 + (beast.level - 1) * 0.04) * (1 + (beast.stars - 1) * 0.15)),
    speed: Math.round(species.baseStats.spd + beast.level * 2),
    bond: beast.bond,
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
  team?: PlayerBeast[];
  onUpdateTeam?: (teamIds: string[]) => void;
}) {
  const [guestId] = useState(getOrCreateGuestId);
  const [displayName, setDisplayName] = useState(() => getGuestProfile().displayName);
  const [nameDraft, setNameDraft] = useState(() => getGuestProfile().displayName);
  const [localTeam, setLocalTeam] = useState<PlayerBeast[]>([]);
  const [allBeasts, setAllBeasts] = useState<PlayerBeast[]>([]);
  const [selectedBeastId, setSelectedBeastId] = useState<string>('');
  const [eloProfile, setEloProfile] = useState<PvpEloProfile>(() => pvpEloService.getProfile(guestId));
  const [loading, setLoading] = useState(true);
  const [inviteCode, setInviteCode] = useState('');
  const [copied, setCopied] = useState(false);
  const [inviteHint, setInviteHint] = useState('');
  const [pickingSlot, setPickingSlot] = useState<number | null>(null);

  const activeTeam = teamProp && teamProp.length > 0 ? teamProp : localTeam;
  const roster = beastsProp && beastsProp.length > 0 ? beastsProp : allBeasts;

  const selectedPetName = useMemo(() => {
    const beast = activeTeam.find((item) => item.instanceId === selectedBeastId) || activeTeam[0];
    if (!beast) return '';
    const species = BEAST_CATALOG[beast.speciesId];
    return beast.nickname || species?.name || '';
  }, [activeTeam, selectedBeastId]);

  const realtime = useAnimaRealtime({
    guestId,
    displayName,
    rating: eloProfile.rating,
    petName: selectedPetName,
  });

  useEffect(() => {
    const team = teamProp && teamProp.length > 0 ? teamProp : beastInventoryService.getActiveTeam();
    const beasts = beastsProp && beastsProp.length > 0 ? beastsProp : beastInventoryService.getBeasts();
    setLocalTeam(team);
    setAllBeasts(beasts);
    if (team.length > 0 && !selectedBeastId) {
      setSelectedBeastId(team[0].instanceId);
    }
    setEloProfile(pvpEloService.getProfile(guestId));
    setLoading(false);
  }, [guestId, selectedBeastId, teamProp, beastsProp]);

  useEffect(() => {
    if (realtime.pvpState?.isFinished) {
      setEloProfile(pvpEloService.getProfile(guestId));
    }
  }, [realtime.pvpState?.isFinished, guestId]);

  const teamCreatures: Creature[] = useMemo(() => activeTeam.map(playerBeastToCreature), [activeTeam]);

  const selectedCreature = useMemo(() => {
    if (!teamCreatures.length) return null;
    return teamCreatures.find((creature) => creature.id === selectedBeastId) || teamCreatures[0];
  }, [teamCreatures, selectedBeastId]);

  const livePeers = realtime.lobbyPeers;

  const applyTeam = (ids: string[]) => {
    if (onUpdateTeam) {
      onUpdateTeam(ids);
      return;
    }
    beastInventoryService.saveActiveTeam(ids);
    setLocalTeam(beastInventoryService.getActiveTeam());
  };

  const placeBeastInSlot = (slotIdx: number, instanceId: string) => {
    const ids = [0, 1, 2].map((idx) => activeTeam[idx]?.instanceId).filter(Boolean) as string[];
    while (ids.length < 3) ids.push('');
    const fromIdx = ids.indexOf(instanceId);
    if (fromIdx === slotIdx) {
      setSelectedBeastId(instanceId);
      setPickingSlot(null);
      return;
    }
    if (fromIdx >= 0) {
      const swapped = ids[slotIdx];
      ids[slotIdx] = instanceId;
      ids[fromIdx] = swapped;
    } else {
      ids[slotIdx] = instanceId;
    }
    applyTeam(ids.filter(Boolean).slice(0, 3));
    setSelectedBeastId(instanceId);
    setPickingSlot(null);
  };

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
        setInviteHint('Người này không online trên sảnh PvP. Chỉ mời được phiên đang mở tab PvP.');
        return;
      }
      setInviteHint('Đã gửi lời mời. Đối thủ sẽ thấy hộp thoại nhận đấu.');
      setInviteCode('');
    },
    [eloProfile.rating, realtime, selectedCreature, teamCreatures],
  );

  const copyId = async () => {
    try {
      await navigator.clipboard.writeText(realtime.sessionId);
      setCopied(true);
    } catch {
      setInviteHint('Copy tay mã phiên.');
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

  const winRate =
    eloProfile.wins + eloProfile.losses > 0
      ? Math.round((eloProfile.wins / (eloProfile.wins + eloProfile.losses)) * 100)
      : 0;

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
            placeholder="Mã phiên"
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
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.2, height: '100%', minHeight: 0 }}>
      {!realtime.pvpState && (
        <Card
          variant="outlined"
          sx={{
            borderRadius: 2.5,
            px: 1.5,
            py: 1.1,
            borderColor: 'rgba(56,189,248,0.28)',
            background: 'rgba(15,23,42,0.88)',
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1, flexWrap: 'wrap' }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.2 }}>
              <Typography sx={{ fontSize: 28, lineHeight: 1 }}>{eloProfile.rankTierIcon}</Typography>
              <Box>
                <Typography variant="caption" color="text.secondary" fontWeight={800}>
                  {eloProfile.rankTier} · {eloProfile.rating} Elo
                </Typography>
                <Typography variant="body2" fontWeight={800}>
                  {eloProfile.wins} thắng / {eloProfile.losses} thua
                  {winRate > 0 ? ` · ${winRate}%` : ''}
                  {eloProfile.streak > 1 ? ` · chuỗi ${eloProfile.streak}` : ''}
                </Typography>
              </Box>
            </Box>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
              <Chip
                size="small"
                icon={realtime.connectionStatus === 'CONNECTED' ? <WifiIcon /> : <WifiOffIcon />}
                label={
                  realtime.connectionStatus === 'CONNECTED'
                    ? 'Realtime'
                    : realtime.connectionStatus === 'OFFLINE'
                      ? 'Nội bộ / 2 tab'
                      : 'Đang nối…'
                }
                color={realtime.connectionStatus === 'CONNECTED' ? 'success' : 'default'}
                variant="outlined"
                sx={{ fontWeight: 700 }}
              />
              <TextField
                size="small"
                value={nameDraft}
                onChange={(event) => setNameDraft(event.target.value)}
                onBlur={saveName}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') saveName();
                }}
                inputProps={{ 'aria-label': 'Tên huấn luyện viên', maxLength: 24 }}
                sx={{ width: 140, '& .MuiInputBase-input': { fontWeight: 800, py: 0.6 } }}
              />
              <Box sx={{ display: 'flex', alignItems: 'center' }}>
                <Typography variant="caption" color="text.secondary" sx={{ mr: 0.3 }}>
                  {realtime.sessionId.slice(0, 14)}
                </Typography>
                <IconButton size="small" aria-label="Sao chép mã phiên PvP" onClick={() => void copyId()}>
                  <CopyIcon sx={{ fontSize: 16 }} />
                </IconButton>
              </Box>
            </Box>
          </Box>
        </Card>
      )}

      {!realtime.pvpState && !realtime.isQueueing && (
        <Card variant="outlined" sx={{ p: 1.2, borderRadius: 2, bgcolor: 'rgba(15,23,42,0.72)' }}>
          {activeTeam.length === 0 && (
            <Alert severity="info" sx={{ mb: 1 }}>Chưa có thú. Mở tab Thú.</Alert>
          )}
          <Box sx={{ display: 'flex', gap: 0.8, flexWrap: 'wrap' }}>
            {[0, 1, 2].map((idx) => {
              const beast = activeTeam[idx];
              const species = beast ? BEAST_CATALOG[beast.speciesId] || BEAST_CATALOG.ember_lizard : null;
              const isSelected = Boolean(beast && (selectedCreature?.id || activeTeam[0]?.instanceId) === beast.instanceId);
              return (
                <Card
                  key={beast?.instanceId || `empty-${idx}`}
                  onClick={() => {
                    if (beast) setSelectedBeastId(beast.instanceId);
                    setPickingSlot(pickingSlot === idx ? null : idx);
                  }}
                  variant="outlined"
                  sx={{
                    cursor: 'pointer',
                    px: 1.2,
                    py: 0.9,
                    minWidth: 150,
                    flex: '1 1 150px',
                    borderRadius: 2,
                    borderColor: pickingSlot === idx ? 'warning.main' : isSelected ? 'primary.main' : 'divider',
                    borderWidth: isSelected || pickingSlot === idx ? 2 : 1,
                    bgcolor: isSelected ? 'rgba(56,189,248,0.1)' : 'rgba(15,23,42,0.7)',
                  }}
                >
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.6 }}>
                    <Typography variant="caption" fontWeight={800} color="text.secondary">
                      {idx + 1}
                    </Typography>
                    {isSelected && <SelectedIcon color="primary" sx={{ fontSize: 16 }} />}
                  </Box>
                  <Typography variant="body2" fontWeight={800} noWrap>
                    {beast ? beast.nickname || species?.name : 'Trống — chọn thú'}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {beast ? `Lv.${beast.level} · ${species?.element}` : 'Bấm để xếp'}
                  </Typography>
                </Card>
              );
            })}
          </Box>
          {pickingSlot !== null && (
            <Box sx={{ display: 'flex', gap: 0.6, overflowX: 'auto', mt: 1, pb: 0.3 }}>
              {roster.map((beast) => {
                const species = BEAST_CATALOG[beast.speciesId] || BEAST_CATALOG.ember_lizard;
                const inTeam = activeTeam.some((member) => member.instanceId === beast.instanceId);
                return (
                  <Chip
                    key={beast.instanceId}
                    clickable
                    color={inTeam ? 'primary' : 'default'}
                    variant={inTeam ? 'filled' : 'outlined'}
                    label={`${beast.nickname || species.name} Lv.${beast.level}`}
                    onClick={() => placeBeastInSlot(pickingSlot, beast.instanceId)}
                    sx={{ fontWeight: 800 }}
                  />
                );
              })}
            </Box>
          )}
        </Card>
      )}

      <Box sx={{ flex: 1, minHeight: 0 }}>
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
    </Box>
  );
}
