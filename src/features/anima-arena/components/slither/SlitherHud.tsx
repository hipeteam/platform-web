import { Box, Button, Chip, IconButton, Paper, Tooltip, Typography } from '@mui/material';
import {
  Bolt as BoltIcon,
  EmojiEvents as TrophyIcon,
  ExitToApp as ExitIcon,
  Fullscreen as FullscreenIcon,
  VolumeOff as SoundOffIcon,
  VolumeUp as SoundOnIcon,
} from '@mui/icons-material';
import { SLITHER_HUD_COLORS } from './slitherPalette';
import type { KillFeedEntry, LeaderboardEntry, SlitherQualityMode } from './slitherTypes';

export interface SlitherHudProps {
  isPlaying: boolean;
  isWsConnected: boolean;
  onlineCount: number;
  playerStats: { length: number; score: number; kills: number };
  leaderboard: LeaderboardEntry[];
  killFeed: KillFeedEntry[];
  qualityMode: SlitherQualityMode;
  soundEnabled: boolean;
  onCopyRoomLink: () => void;
  onOpenCareer: () => void;
  onToggleQuality: () => void;
  onToggleSound: () => void;
  onToggleFullscreen: () => void;
  onExitGame: () => void;
}

export function SlitherHud({
  isPlaying,
  isWsConnected,
  onlineCount,
  playerStats,
  leaderboard,
  killFeed,
  qualityMode,
  soundEnabled,
  onCopyRoomLink,
  onOpenCareer,
  onToggleQuality,
  onToggleSound,
  onToggleFullscreen,
  onExitGame,
}: SlitherHudProps) {
  return (
    <>
      {/* Top Left: Online Status & Player Stats */}
      <Box
        sx={{
          position: 'absolute',
          top: 14,
          left: 16,
          display: 'flex',
          alignItems: 'center',
          gap: 1.5,
          zIndex: 10,
        }}
      >
        <Chip
          icon={
            <Box
              sx={{
                width: 8,
                height: 8,
                borderRadius: '50%',
                bgcolor: isWsConnected ? '#22c55e' : SLITHER_HUD_COLORS.cyan,
                boxShadow: `0 0 8px ${isWsConnected ? '#22c55e' : SLITHER_HUD_COLORS.cyan}`,
                ml: 0.8,
              }}
            />
          }
          label={isWsConnected ? `${onlineCount} người` : `Nội bộ · ${onlineCount}`}
          size="small"
          onClick={onCopyRoomLink}
          title="Copy link"
          sx={{
            bgcolor: 'rgba(34, 197, 94, 0.18)',
            color: SLITHER_HUD_COLORS.green,
            fontWeight: 800,
            border: '1px solid rgba(34, 197, 94, 0.45)',
            cursor: 'pointer',
            '&:hover': { bgcolor: 'rgba(34, 197, 94, 0.3)' },
          }}
        />
        {isPlaying && (
          <Paper
            elevation={0}
            sx={{
              px: 1.5,
              py: 0.5,
              bgcolor: SLITHER_HUD_COLORS.hudSurface,
              backdropFilter: 'blur(8px)',
              border: `1px solid ${SLITHER_HUD_COLORS.hudBorder}`,
              borderRadius: 2,
              display: 'flex',
              alignItems: 'center',
              gap: 2,
            }}
          >
            <Typography variant="caption" sx={{ color: SLITHER_HUD_COLORS.cyan, fontWeight: 'bold' }}>
              Điểm: <b>{playerStats.score}</b>
            </Typography>
            <Typography variant="caption" sx={{ color: SLITHER_HUD_COLORS.green, fontWeight: 'bold' }}>
              Hạ gục: <b>{playerStats.kills}</b>
            </Typography>
            <Typography variant="caption" sx={{ color: SLITHER_HUD_COLORS.yellow, fontWeight: 'bold' }}>
              Độ dài: <b>{playerStats.length}</b>
            </Typography>
          </Paper>
        )}
      </Box>

      {/* Top Right: Actions & Live Leaderboard */}
      <Box
        sx={{
          position: 'absolute',
          top: 14,
          right: 16,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'flex-end',
          gap: 1,
          zIndex: 10,
        }}
      >
        <Box sx={{ display: 'flex', gap: 0.8, alignItems: 'center' }}>
          <Tooltip title="Hồ sơ & kỷ lục">
            <Button
              size="small"
              onClick={onOpenCareer}
              startIcon={<TrophyIcon sx={{ color: `${SLITHER_HUD_COLORS.amber} !important` }} />}
              sx={{
                bgcolor: 'rgba(251, 191, 36, 0.15)',
                color: SLITHER_HUD_COLORS.amber,
                border: '1px solid rgba(251, 191, 36, 0.4)',
                borderRadius: 2,
                py: 0.3,
                px: 1.2,
                fontSize: '0.75rem',
                fontWeight: 800,
                textTransform: 'none',
                '&:hover': { bgcolor: 'rgba(251, 191, 36, 0.28)' },
              }}
            >
              Hồ Sơ
            </Button>
          </Tooltip>
          <Tooltip title={qualityMode === 'smooth' ? 'Đang bật siêu mượt · nhấn để đổi' : 'Đang bật đồ họa cao · nhấn để đổi'}>
            <Button
              size="small"
              onClick={onToggleQuality}
              startIcon={<BoltIcon fontSize="small" />}
              sx={{
                bgcolor: qualityMode === 'smooth' ? 'rgba(52, 211, 153, 0.18)' : 'rgba(56, 189, 248, 0.18)',
                color: qualityMode === 'smooth' ? SLITHER_HUD_COLORS.emerald : SLITHER_HUD_COLORS.cyan,
                border: `1px solid ${qualityMode === 'smooth' ? 'rgba(52, 211, 153, 0.4)' : 'rgba(56, 189, 248, 0.4)'}`,
                borderRadius: 2,
                py: 0.3,
                px: 1.2,
                fontSize: '0.75rem',
                fontWeight: 800,
                textTransform: 'none',
                '&:hover': {
                  bgcolor: qualityMode === 'smooth' ? 'rgba(52, 211, 153, 0.3)' : 'rgba(56, 189, 248, 0.3)',
                },
              }}
            >
              {qualityMode === 'smooth' ? '⚡ Siêu mượt' : '✨ Đồ họa cao'}
            </Button>
          </Tooltip>

          <Tooltip title={soundEnabled ? 'Tắt âm thanh' : 'Bật âm thanh'}>
            <IconButton
              size="small"
              aria-label={soundEnabled ? 'Tắt âm thanh' : 'Bật âm thanh'}
              onClick={onToggleSound}
              sx={{ bgcolor: 'rgba(15, 23, 42, 0.7)', color: '#e2e8f0', '&:hover': { bgcolor: 'rgba(30, 41, 59, 0.9)' } }}
            >
              {soundEnabled ? <SoundOnIcon fontSize="small" /> : <SoundOffIcon fontSize="small" />}
            </IconButton>
          </Tooltip>
          <Tooltip title="Toàn màn hình">
            <IconButton
              size="small"
              aria-label="Toàn màn hình"
              onClick={onToggleFullscreen}
              sx={{ bgcolor: 'rgba(15, 23, 42, 0.7)', color: '#e2e8f0', '&:hover': { bgcolor: 'rgba(30, 41, 59, 0.9)' } }}
            >
              <FullscreenIcon fontSize="small" />
            </IconButton>
          </Tooltip>

          {isPlaying && (
            <Tooltip title="Thoát về sảnh (Phím Esc)">
              <IconButton
                size="small"
                aria-label="Thoát về sảnh"
                onClick={onExitGame}
                sx={{
                  bgcolor: 'rgba(239, 68, 68, 0.2)',
                  color: SLITHER_HUD_COLORS.red,
                  border: '1px solid rgba(239, 68, 68, 0.4)',
                  '&:hover': { bgcolor: 'rgba(239, 68, 68, 0.35)', color: '#fca5a5' },
                }}
              >
                <ExitIcon fontSize="small" />
              </IconButton>
            </Tooltip>
          )}
        </Box>

        {/* Live Leaderboard */}
        <Paper
          elevation={0}
          sx={{
            width: 190,
            p: 1.2,
            bgcolor: 'rgba(15, 23, 42, 0.8)',
            backdropFilter: 'blur(8px)',
            border: `1px solid ${SLITHER_HUD_COLORS.hudBorderSubtle}`,
            borderRadius: 2,
            maxHeight: 220,
            overflow: 'hidden',
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.8, mb: 0.8 }}>
            <TrophyIcon sx={{ fontSize: 16, color: '#f59e0b' }} />
            <Typography variant="caption" fontWeight="bold" sx={{ color: '#f8fafc' }}>
              Bảng Xếp Hạng Top 10
            </Typography>
          </Box>
          {leaderboard.map((item, idx) => (
            <Box
              key={idx}
              sx={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                py: 0.2,
                px: 0.5,
                borderRadius: 1,
                bgcolor: item.isMe ? 'rgba(56, 189, 248, 0.2)' : 'transparent',
              }}
            >
              <Typography
                variant="caption"
                sx={{
                  color: item.isMe ? SLITHER_HUD_COLORS.cyan : idx === 0 ? SLITHER_HUD_COLORS.amber : SLITHER_HUD_COLORS.slateText,
                  fontWeight: item.isMe ? 'bold' : 'normal',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                  maxWidth: 110,
                }}
              >
                #{idx + 1} {item.name}
              </Typography>
              <Typography
                variant="caption"
                sx={{
                  color: item.isMe ? SLITHER_HUD_COLORS.cyan : SLITHER_HUD_COLORS.slateLight,
                  fontWeight: 'bold',
                  fontSize: '0.7rem',
                }}
              >
                {item.score}
              </Typography>
            </Box>
          ))}
        </Paper>
      </Box>

      {/* Kill Feed */}
      {isPlaying && killFeed.length > 0 && (
        <Box
          sx={{
            position: 'absolute',
            top: { xs: 76, md: 62 },
            left: 16,
            display: 'flex',
            flexDirection: 'column',
            gap: 0.35,
            alignItems: 'flex-start',
            pointerEvents: 'none',
            zIndex: 15,
            maxWidth: 'min(340px, 52vw)',
          }}
        >
          {killFeed.map((item) => (
            <Chip
              key={item.id}
              label={item.text}
              size="small"
              sx={{
                maxWidth: '100%',
                height: 25,
                bgcolor: SLITHER_HUD_COLORS.hudSurfaceStrong,
                color: item.text.startsWith('⚔️') ? '#86efac' : '#fca5a5',
                border: '1px solid rgba(148, 163, 184, 0.35)',
                fontWeight: 800,
                fontSize: '0.72rem',
                backdropFilter: 'blur(8px)',
                '& .MuiChip-label': { overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' },
              }}
            />
          ))}
        </Box>
      )}

      {/* Control Tips */}
      {isPlaying && (
        <Box
          sx={{
            position: 'absolute',
            bottom: 16,
            right: 16,
            bgcolor: SLITHER_HUD_COLORS.hudSurface,
            backdropFilter: 'blur(6px)',
            px: 2,
            py: 0.8,
            borderRadius: 2,
            border: '1px solid rgba(255, 255, 255, 0.1)',
            display: 'flex',
            alignItems: 'center',
            gap: 1.5,
            pointerEvents: 'none',
          }}
        >
          <Typography variant="caption" sx={{ color: SLITHER_HUD_COLORS.slateText }}>
            Chuột · Space tăng tốc · Esc
          </Typography>
        </Box>
      )}
    </>
  );
}
