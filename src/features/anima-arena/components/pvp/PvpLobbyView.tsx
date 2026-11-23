import {
  Alert,
  Box,
  Button,
  Card,
  Chip,
  Divider,
  IconButton,
  TextField,
  Typography,
} from '@mui/material';
import {
  Add as AddIcon,
  CheckCircle as ReadyIcon,
  ContentCopy as CopyIcon,
  ExitToApp as LeaveIcon,
  Group as GroupIcon,
  MeetingRoom as RoomIcon,
  PlayArrow as PlayIcon,
  Refresh as RefreshIcon,
} from '@mui/icons-material';
import type { PvpChallenge, PvpCustomRoom, PvpLobbyPeer } from '../../services/pvpLobbyService';
import { PVP_PALETTE } from './pvpPalette';

export interface PvpLobbyViewProps {
  currentRoom: PvpCustomRoom | null;
  sessionId: string;
  livePeers: PvpLobbyPeer[];
  isRealtimeConnected: boolean;
  roomCodeInput: string;
  inviteCode: string;
  outgoingChallenge: PvpChallenge | null;
  onChangeRoomCodeInput: (val: string) => void;
  onChangeInviteCode: (val: string) => void;
  onCreateRoom: () => void;
  onJoinRoom: (code: string) => void;
  onCopyRoomCode: (code: string) => void;
  onStartRoomMatch: (roomCode: string) => void;
  onLeaveRoom: (roomCode: string) => void;
  onInviteToRoom: (targetSessionId: string, peerName?: string) => void;
  onCreateAndInvite: (targetSessionId: string, peerName?: string) => void;
  onInviteTarget: (targetId: string) => void;
  onCancelChallenge: (challengeId: string) => void;
  onRefreshPeers: () => void;
}

export function PvpLobbyView({
  currentRoom,
  sessionId,
  livePeers,
  isRealtimeConnected,
  roomCodeInput,
  inviteCode,
  outgoingChallenge,
  onChangeRoomCodeInput,
  onChangeInviteCode,
  onCreateRoom,
  onJoinRoom,
  onCopyRoomCode,
  onStartRoomMatch,
  onLeaveRoom,
  onInviteToRoom,
  onCreateAndInvite,
  onInviteTarget,
  onCancelChallenge,
  onRefreshPeers,
}: PvpLobbyViewProps) {
  return (
    <Card
      variant="outlined"
      sx={{
        p: 1.5,
        borderRadius: 2.5,
        borderColor: PVP_PALETTE.goldBorder,
        background: PVP_PALETTE.goldPanelBg,
        display: 'flex',
        flexDirection: 'column',
        gap: 1.2,
      }}
    >
      {currentRoom ? (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 1 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <RoomIcon sx={{ color: PVP_PALETTE.goldAccent, fontSize: 22 }} />
              <Typography variant="subtitle1" fontWeight={900} sx={{ color: PVP_PALETTE.goldText }}>
                Phòng Đấu: {currentRoom.roomCode}
              </Typography>
              <IconButton
                size="small"
                onClick={() => onCopyRoomCode(currentRoom.roomCode)}
                sx={{ color: PVP_PALETTE.goldAccent, p: 0.5 }}
                title="Sao chép mã phòng"
                aria-label="Sao chép mã phòng"
              >
                <CopyIcon sx={{ fontSize: 16 }} />
              </IconButton>
            </Box>
            {currentRoom.status === 'ready' ? (
              <Chip
                size="small"
                icon={<ReadyIcon sx={{ fontSize: '14px !important', color: `${PVP_PALETTE.greenReady} !important` }} />}
                label="Sẵn sàng quyết đấu"
                color="success"
                sx={{ fontWeight: 800 }}
              />
            ) : (
              <Chip size="small" label="Đang chờ đối thủ..." color="warning" sx={{ fontWeight: 800 }} />
            )}
          </Box>

          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 1 }}>
            <Box
              sx={{
                p: 1.2,
                borderRadius: 1.5,
                border: `1px solid ${PVP_PALETTE.goldSlotBorder}`,
                bgcolor: PVP_PALETTE.goldSlotBg,
              }}
            >
              <Typography variant="caption" sx={{ color: PVP_PALETTE.goldAccent, fontWeight: 800, textTransform: 'uppercase' }}>
                👑 Chủ phòng
              </Typography>
              <Typography variant="body2" fontWeight={800} noWrap>
                {currentRoom.hostName}
              </Typography>
              <Typography variant="caption" color="text.secondary" display="block">
                {currentRoom.hostRating} Elo · {currentRoom.hostPet?.name || 'Linh thú'}
              </Typography>
            </Box>

            <Box
              sx={{
                p: 1.2,
                borderRadius: 1.5,
                border: currentRoom.guestName
                  ? `1px solid ${PVP_PALETTE.greenSlotBorder}`
                  : `1px dashed ${PVP_PALETTE.slateDashedBorder}`,
                bgcolor: currentRoom.guestName ? PVP_PALETTE.greenSlotBg : PVP_PALETTE.slateEmptySlotBg,
              }}
            >
              <Typography
                variant="caption"
                sx={{
                  color: currentRoom.guestName ? PVP_PALETTE.greenReady : PVP_PALETTE.slateTextMuted,
                  fontWeight: 800,
                  textTransform: 'uppercase',
                }}
              >
                ⚔️ Khách mời
              </Typography>
              {currentRoom.guestName ? (
                <>
                  <Typography variant="body2" fontWeight={800} noWrap>
                    {currentRoom.guestName}
                  </Typography>
                  <Typography variant="caption" color="text.secondary" display="block">
                    {currentRoom.guestRating} Elo · {currentRoom.guestPet?.name || 'Linh thú'}
                  </Typography>
                </>
              ) : (
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5, fontStyle: 'italic' }}>
                  Chưa có đối thủ. Bấm mời ở danh sách online bên dưới!
                </Typography>
              )}
            </Box>
          </Box>

          <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
            {currentRoom.hostSessionId === sessionId ? (
              <>
                {currentRoom.status === 'ready' && (
                  <Button
                    fullWidth
                    variant="contained"
                    color="warning"
                    startIcon={<PlayIcon />}
                    onClick={() => onStartRoomMatch(currentRoom.roomCode)}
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
                  onClick={() => onLeaveRoom(currentRoom.roomCode)}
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
                onClick={() => onLeaveRoom(currentRoom.roomCode)}
                sx={{ textTransform: 'none', fontWeight: 800 }}
              >
                Rời phòng
              </Button>
            )}
          </Box>

          <Divider sx={{ borderColor: PVP_PALETTE.slateDivider, my: 0.5 }} />

          <Box>
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 0.8 }}>
              <Typography variant="caption" fontWeight={800} sx={{ color: PVP_PALETTE.slateTextSecondary }}>
                Mời người chơi online vào phòng ({livePeers.length}):
              </Typography>
              <IconButton
                size="small"
                onClick={onRefreshPeers}
                sx={{ color: PVP_PALETTE.slateTextMuted, p: 0.5 }}
                title="Làm mới"
                aria-label="Làm mới danh sách người chơi online"
              >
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
                  {isRealtimeConnected ? (
                    <>
                      Chưa có người chơi PvP khác đang trực tuyến. Chia sẻ mã phòng <b>{currentRoom.roomCode}</b> để mời bạn bè.
                    </>
                  ) : (
                    'Chưa kết nối máy chủ PvP nên danh sách chưa thể cập nhật. Hãy thử kết nối lại.'
                  )}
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
                    border: `1px solid ${PVP_PALETTE.slateItemBorder}`,
                    bgcolor: PVP_PALETTE.slateItemBg,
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
                  {currentRoom.hostSessionId === sessionId && (
                    <Button
                      size="small"
                      variant="contained"
                      color="warning"
                      onClick={() => onInviteToRoom(peer.sessionId, peer.displayName)}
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
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <RoomIcon sx={{ color: PVP_PALETTE.goldAccent, fontSize: 20 }} />
              <Typography variant="subtitle1" fontWeight={900}>
                Tạo phòng & Thách đấu
              </Typography>
            </Box>
            <IconButton
              size="small"
              onClick={onRefreshPeers}
              sx={{ color: PVP_PALETTE.slateTextMuted, p: 0.5 }}
              title="Làm mới danh sách online"
              aria-label="Làm mới danh sách online"
            >
              <RefreshIcon sx={{ fontSize: 16 }} />
            </IconButton>
          </Box>

          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1.2fr' }, gap: 1 }}>
            <Button
              variant="contained"
              color="warning"
              startIcon={<AddIcon />}
              onClick={onCreateRoom}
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
                onChange={(event) => onChangeRoomCodeInput(event.target.value.toUpperCase().slice(0, 16))}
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
                onClick={() => onJoinRoom(roomCodeInput)}
                sx={{ textTransform: 'none', fontWeight: 800, whiteSpace: 'nowrap' }}
              >
                Vào
              </Button>
            </Box>
          </Box>

          <Box sx={{ display: 'flex', gap: 0.8 }}>
            <TextField
              size="small"
              fullWidth
              placeholder="Mã phiên đối thủ để mời trực tiếp"
              value={inviteCode}
              onChange={(event) => onChangeInviteCode(event.target.value)}
              inputProps={{ 'aria-label': 'Mã phiên PvP đối thủ' }}
              sx={{ '& .MuiInputBase-input': { py: 0.6, fontSize: '0.8rem' } }}
            />
            <Button
              variant="outlined"
              disabled={!inviteCode.trim()}
              onClick={() => onInviteTarget(inviteCode)}
              sx={{ textTransform: 'none', fontWeight: 800, whiteSpace: 'nowrap' }}
            >
              Mời
            </Button>
          </Box>

          {outgoingChallenge && (
            <Alert
              severity="info"
              sx={{ py: 0 }}
              action={
                <Button
                  color="inherit"
                  size="small"
                  onClick={() => onCancelChallenge(outgoingChallenge.id)}
                  sx={{ textTransform: 'none' }}
                >
                  Hủy
                </Button>
              }
            >
              Chờ {outgoingChallenge.toSessionId.slice(0, 8)}…
            </Alert>
          )}

          <Divider sx={{ borderColor: PVP_PALETTE.slateDivider, my: 0.2 }} />

          <Box>
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 0.8 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.8 }}>
                <GroupIcon sx={{ fontSize: 16, color: PVP_PALETTE.cyanAccent }} />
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
                    border: `1px solid ${PVP_PALETTE.slateItemBorder}`,
                    bgcolor: PVP_PALETTE.slateItemBg,
                    minWidth: 0,
                  }}
                >
                  <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.6 }}>
                      <Typography variant="body2" fontWeight={800} noWrap>
                        {peer.displayName}
                      </Typography>
                      <Chip size="small" label="Online" color="success" sx={{ height: 18, fontSize: '0.62rem', fontWeight: 800 }} />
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
                      onClick={() => onCreateAndInvite(peer.sessionId, peer.displayName)}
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
                      onClick={() => onInviteTarget(peer.sessionId)}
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
}
