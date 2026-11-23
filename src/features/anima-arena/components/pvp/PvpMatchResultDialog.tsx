import {
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Snackbar,
  Typography,
} from '@mui/material';
import { MeetingRoom as RoomIcon } from '@mui/icons-material';
import type { PvpChallenge, PvpChallengePet } from '../../services/pvpLobbyService';
import { PVP_PALETTE } from './pvpPalette';

export interface IncomingRoomInvite {
  roomCode: string;
  fromName: string;
  fromRating: number;
  fromSessionId: string;
  fromPet?: PvpChallengePet;
}

export interface PvpMatchDialogsProps {
  inMatch: boolean;
  hasSelectedCreature: boolean;
  incomingChallenge: PvpChallenge | null;
  incomingRoomInvite: IncomingRoomInvite | null;
  copied: boolean;
  inviteHint: string;
  realtimeError: string;
  onDeclineChallenge: (challengeId: string) => void;
  onAcceptChallenge: (challenge: PvpChallenge) => void;
  onDeclineRoomInvite: () => void;
  onAcceptRoomInvite: (roomCode: string) => void;
  onCloseCopied: () => void;
  onCloseInviteHint: () => void;
  onDismissRealtimeError: () => void;
}

export function PvpMatchResultDialog({
  inMatch,
  hasSelectedCreature,
  incomingChallenge,
  incomingRoomInvite,
  copied,
  inviteHint,
  realtimeError,
  onDeclineChallenge,
  onAcceptChallenge,
  onDeclineRoomInvite,
  onAcceptRoomInvite,
  onCloseCopied,
  onCloseInviteHint,
  onDismissRealtimeError,
}: PvpMatchDialogsProps) {
  return (
    <>
      <Dialog open={Boolean(incomingChallenge && !inMatch)} maxWidth="xs" fullWidth>
        <DialogTitle sx={{ fontWeight: 900, pb: 0.5 }}>Thách đấu trực tiếp</DialogTitle>
        <DialogContent>
          <Typography variant="body2">
            <b>{incomingChallenge?.fromName}</b> · {incomingChallenge?.fromRating} Elo
          </Typography>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button
            onClick={() => incomingChallenge && onDeclineChallenge(incomingChallenge.id)}
            sx={{ textTransform: 'none' }}
          >
            Từ chối
          </Button>
          <Button
            variant="contained"
            disabled={!hasSelectedCreature}
            onClick={() => {
              if (incomingChallenge && hasSelectedCreature) {
                onAcceptChallenge(incomingChallenge);
              }
            }}
            sx={{ textTransform: 'none', fontWeight: 800 }}
          >
            Nhận đấu
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={Boolean(incomingRoomInvite && !inMatch)} maxWidth="xs" fullWidth>
        <DialogTitle sx={{ fontWeight: 900, pb: 0.5, display: 'flex', alignItems: 'center', gap: 1 }}>
          <RoomIcon sx={{ color: PVP_PALETTE.goldAccent }} /> Lời mời vào phòng PvP
        </DialogTitle>
        <DialogContent>
          <Typography variant="body2" sx={{ mb: 1 }}>
            Huấn luyện viên <b>{incomingRoomInvite?.fromName}</b> ({incomingRoomInvite?.fromRating} Elo) mời bạn tham gia
            phòng đấu <b>{incomingRoomInvite?.roomCode}</b>!
          </Typography>
          {incomingRoomInvite?.fromPet && (
            <Chip
              size="small"
              label={`Linh thú: ${incomingRoomInvite.fromPet.name} (${incomingRoomInvite.fromPet.element})`}
              color="warning"
              variant="outlined"
              sx={{ fontWeight: 700 }}
            />
          )}
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={onDeclineRoomInvite} sx={{ textTransform: 'none' }}>
            Từ chối
          </Button>
          <Button
            variant="contained"
            color="warning"
            disabled={!hasSelectedCreature}
            onClick={() => {
              if (incomingRoomInvite && hasSelectedCreature) {
                onAcceptRoomInvite(incomingRoomInvite.roomCode);
              }
            }}
            sx={{ textTransform: 'none', fontWeight: 800 }}
          >
            Vào phòng đấu
          </Button>
        </DialogActions>
      </Dialog>

      <Snackbar open={copied} autoHideDuration={1600} onClose={onCloseCopied} message="Đã copy" />
      <Snackbar open={Boolean(inviteHint)} autoHideDuration={2800} onClose={onCloseInviteHint} message={inviteHint} />
      <Snackbar
        open={Boolean(realtimeError)}
        autoHideDuration={5000}
        onClose={onDismissRealtimeError}
        message={realtimeError}
      />
    </>
  );
}
