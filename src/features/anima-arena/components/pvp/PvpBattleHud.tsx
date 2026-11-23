import {
  Box,
  Button,
  Card,
  Chip,
  CircularProgress,
  TextField,
  Typography,
} from '@mui/material';
import {
  ContentCopy as CopyIcon,
  EmojiEvents as TrophyIcon,
  Refresh as RefreshIcon,
  Wifi as WifiIcon,
  WifiOff as WifiOffIcon,
} from '@mui/icons-material';
import type { ConnectionStatus } from '../../types';
import type { PvpLeaderboardEntry } from '../../api';
import type { PvpEloProfile } from '../../services/pvpEloService';
import { PVP_PALETTE } from './pvpPalette';
import { computeWinRatePercent, resolveConnectionMeta } from './pvpUtils';

export interface PvpProfileBarProps {
  eloProfile: PvpEloProfile;
  connectionStatus: ConnectionStatus;
  sessionId: string;
  nameDraft: string;
  nameLocked: boolean;
  onChangeNameDraft: (val: string) => void;
  onSaveName: () => void;
  onReconnect: () => void;
  onCopyId: () => void;
}

export function PvpProfileBar({
  eloProfile,
  connectionStatus,
  sessionId,
  nameDraft,
  nameLocked,
  onChangeNameDraft,
  onSaveName,
  onReconnect,
  onCopyId,
}: PvpProfileBarProps) {
  const { isConnected, isConnecting, color: connectionColor, label: connectionLabel } =
    resolveConnectionMeta(connectionStatus);
  const winRate = computeWinRatePercent(eloProfile.wins, eloProfile.losses);

  return (
    <Card
      variant="outlined"
      sx={{
        borderRadius: 2.5,
        px: { xs: 1.5, sm: 2 },
        py: 1.2,
        mt: 0.5,
        flexShrink: 0,
        borderColor: PVP_PALETTE.cyanBorder,
        background: PVP_PALETTE.hudPanelBg,
        boxShadow: '0 4px 16px rgba(0,0,0,0.3)',
      }}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1, flexWrap: 'wrap' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
          <Typography
            variant="body2"
            fontWeight={900}
            sx={{ display: 'flex', alignItems: 'center', gap: 0.6, color: PVP_PALETTE.slateTextPrimary }}
          >
            <span style={{ fontSize: '1.25rem' }}>{eloProfile.rankTierIcon}</span>
            {eloProfile.wins === 0 && eloProfile.losses === 0 ? 'Tân Thủ' : eloProfile.rankTier}
          </Typography>
          <Chip
            size="small"
            label={`${eloProfile.rating} Elo`}
            sx={{
              bgcolor: PVP_PALETTE.cyanChipBg,
              color: PVP_PALETTE.cyanAccent,
              fontWeight: 800,
              fontSize: '0.78rem',
              border: `1px solid ${PVP_PALETTE.cyanChipBorder}`,
            }}
          />
          <Typography variant="caption" sx={{ color: PVP_PALETTE.slateTextMuted, fontWeight: 700 }}>
            {eloProfile.wins}T - {eloProfile.losses}B{' '}
            {eloProfile.wins + eloProfile.losses > 0 ? `(${winRate}%)` : '· Khởi điểm 1,000'}
          </Typography>
        </Box>

        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 0.6, flexWrap: 'wrap' }}>
          {isConnected ? (
            <Chip
              size="small"
              icon={<WifiIcon sx={{ fontSize: '14px !important', color: `${PVP_PALETTE.greenReady} !important` }} />}
              label={connectionLabel}
              sx={{
                height: 24,
                fontSize: '0.7rem',
                fontWeight: 800,
                bgcolor: PVP_PALETTE.greenReadyBg,
                color: PVP_PALETTE.greenReady,
              }}
            />
          ) : (
            <Chip
              size="small"
              icon={
                isConnecting ? (
                  <CircularProgress size={12} sx={{ color: `${connectionColor} !important` }} />
                ) : (
                  <WifiOffIcon sx={{ fontSize: '14px !important', color: `${connectionColor} !important` }} />
                )
              }
              label={connectionLabel}
              sx={{
                height: 24,
                fontSize: '0.7rem',
                fontWeight: 800,
                bgcolor: connectionStatus === 'OFFLINE' ? PVP_PALETTE.offlineBg : PVP_PALETTE.neutralChipBg,
                color: connectionColor,
              }}
            />
          )}
          {!isConnected && !isConnecting && (
            <Button
              size="small"
              startIcon={<RefreshIcon />}
              onClick={onReconnect}
              sx={{ minWidth: 0, px: 0.8, textTransform: 'none', fontSize: '0.72rem', whiteSpace: 'nowrap' }}
            >
              Thử lại
            </Button>
          )}
          <TextField
            size="small"
            value={nameDraft}
            disabled={nameLocked}
            onChange={(event) => onChangeNameDraft(event.target.value)}
            onBlur={onSaveName}
            onKeyDown={(event) => {
              if (event.key === 'Enter') onSaveName();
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
            aria-label={`Sao chép mã PvP ${sessionId}`}
            title={`Mã PvP: ${sessionId}`}
            onClick={onCopyId}
            sx={{ minWidth: 0, px: 1, textTransform: 'none', whiteSpace: 'nowrap', fontWeight: 800 }}
          >
            Mã PvP
          </Button>
        </Box>
      </Box>
    </Card>
  );
}

export interface PvpLeaderboardCardProps {
  leaderboard: PvpLeaderboardEntry[];
  totalPlayers: number;
  loading: boolean;
  guestId: string;
  onRefresh: () => void;
}

export function PvpLeaderboardCard({
  leaderboard,
  totalPlayers,
  loading,
  guestId,
  onRefresh,
}: PvpLeaderboardCardProps) {
  return (
    <Card
      data-testid="pvp-elo-leaderboard"
      variant="outlined"
      sx={{
        p: { xs: 1.4, sm: 2 },
        borderRadius: 2.5,
        borderColor: PVP_PALETTE.leaderboardBorder,
        background: PVP_PALETTE.leaderboardBg,
      }}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1, mb: 1.2, flexWrap: 'wrap' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.8 }}>
          <TrophyIcon sx={{ color: PVP_PALETTE.goldAccent, fontSize: 20 }} />
          <Typography variant="subtitle2" fontWeight={900} sx={{ color: PVP_PALETTE.slateTextPrimary }}>
            Bảng xếp hạng Elo PvP
          </Typography>
          {totalPlayers > 0 && (
            <Chip
              size="small"
              label={`${totalPlayers} đấu sĩ`}
              sx={{
                height: 20,
                fontSize: '0.68rem',
                fontWeight: 800,
                bgcolor: PVP_PALETTE.goldChipBg,
                color: PVP_PALETTE.goldChipText,
              }}
            />
          )}
        </Box>
        <Button
          size="small"
          startIcon={<RefreshIcon />}
          disabled={loading}
          onClick={onRefresh}
          sx={{ minWidth: 0, textTransform: 'none', fontWeight: 700, fontSize: '0.74rem' }}
        >
          Làm mới
        </Button>
      </Box>

      {loading && leaderboard.length === 0 ? (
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
                  bgcolor: isSelf ? PVP_PALETTE.cyanSelfBg : PVP_PALETTE.leaderboardRowBg,
                  border: isSelf
                    ? `1px solid ${PVP_PALETTE.cyanSelfBorder}`
                    : `1px solid ${PVP_PALETTE.leaderboardRowBorder}`,
                }}
              >
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.9, minWidth: 0 }}>
                  <Typography
                    variant="caption"
                    sx={{
                      fontWeight: 900,
                      minWidth: 24,
                      color:
                        entry.rank === 1
                          ? PVP_PALETTE.rank1
                          : entry.rank === 2
                            ? PVP_PALETTE.rank2
                            : entry.rank === 3
                              ? PVP_PALETTE.rank3
                              : PVP_PALETTE.rankDefault,
                    }}
                  >
                    #{entry.rank}
                  </Typography>
                  <Typography
                    variant="body2"
                    fontWeight={800}
                    noWrap
                    sx={{ color: PVP_PALETTE.slateTextPrimary, maxWidth: { xs: 140, sm: 220 } }}
                  >
                    {entry.display_name || entry.guest_id}
                    {isSelf ? ' (Bạn)' : ''}
                  </Typography>
                </Box>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.8 }}>
                  <Typography variant="caption" sx={{ color: PVP_PALETTE.slateTextMuted, fontWeight: 700 }}>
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
                      bgcolor: PVP_PALETTE.cyanEloBg,
                      color: PVP_PALETTE.cyanAccent,
                    }}
                  />
                </Box>
              </Box>
            );
          })}
        </Box>
      )}
    </Card>
  );
}
