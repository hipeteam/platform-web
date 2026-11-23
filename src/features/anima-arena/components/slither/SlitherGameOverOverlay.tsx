import { Box, Button, Chip, Paper, Typography } from '@mui/material';
import { EmojiEvents as TrophyIcon, Refresh as RespawnIcon } from '@mui/icons-material';
import { SLITHER_HUD_COLORS } from './slitherPalette';
import type { EarnedReward } from './slitherTypes';

export interface SlitherGameOverOverlayProps {
  deathReason: string;
  finalScore: number;
  finalKills: number;
  earnedReward: EarnedReward | null;
  isRecordMatch: boolean;
  newBadgeUnlocked: string | null;
  onOpenCareer: () => void;
  onRespawn: () => void;
}

export function SlitherGameOverOverlay({
  deathReason,
  finalScore,
  finalKills,
  earnedReward,
  isRecordMatch,
  newBadgeUnlocked,
  onOpenCareer,
  onRespawn,
}: SlitherGameOverOverlayProps) {
  return (
    <Box
      sx={{
        position: 'absolute',
        inset: 0,
        bgcolor: SLITHER_HUD_COLORS.overlayBackdrop,
        backdropFilter: 'blur(10px)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        p: 3,
        zIndex: 20,
      }}
    >
      <Paper
        elevation={8}
        sx={{
          maxWidth: { xs: '92%', sm: 480 },
          width: '100%',
          p: { xs: 2.5, sm: 3.5 },
          bgcolor: SLITHER_HUD_COLORS.modalBg,
          border: '1px solid rgba(239, 68, 68, 0.45)',
          borderRadius: 3.5,
          textAlign: 'center',
          boxShadow: '0 0 50px rgba(239, 68, 68, 0.28)',
        }}
      >
        <Typography variant="h5" fontWeight="bold" sx={{ color: SLITHER_HUD_COLORS.red, mb: 0.5 }}>
          Thua
        </Typography>
        <Typography variant="body2" sx={{ color: SLITHER_HUD_COLORS.slateText, mb: 2.5 }}>
          {deathReason}
        </Typography>

        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: 1.5,
            mb: 3,
            bgcolor: 'rgba(30, 41, 59, 0.5)',
            p: 2,
            borderRadius: 2,
          }}
        >
          <Box>
            <Typography variant="caption" sx={{ color: SLITHER_HUD_COLORS.slateText }}>Điểm</Typography>
            <Typography variant="h6" fontWeight="bold" sx={{ color: SLITHER_HUD_COLORS.amber }}>{finalScore}</Typography>
          </Box>
          <Box>
            <Typography variant="caption" sx={{ color: SLITHER_HUD_COLORS.slateText }}>Kill</Typography>
            <Typography variant="h6" fontWeight="bold" sx={{ color: SLITHER_HUD_COLORS.cyan }}>{finalKills}</Typography>
          </Box>
        </Box>

        {earnedReward && (
          <Box
            sx={{
              display: 'flex',
              justifyContent: 'center',
              gap: 2,
              mb: 2,
              p: 1.2,
              borderRadius: 2,
              bgcolor: 'rgba(16, 185, 129, 0.12)',
              border: '1px solid rgba(16, 185, 129, 0.3)',
            }}
          >
            <Typography variant="body2" fontWeight={800} sx={{ color: SLITHER_HUD_COLORS.emerald }}>
              🍖 +{earnedReward.food} Thịt
            </Typography>
            <Typography variant="body2" fontWeight={800} sx={{ color: '#fde047' }}>
              🪙 +{earnedReward.gold} Vàng
            </Typography>
          </Box>
        )}

        {isRecordMatch && (
          <Chip label="Kỷ lục mới" color="warning" sx={{ mb: 2, fontWeight: 900, fontSize: '0.78rem' }} />
        )}

        {newBadgeUnlocked && (
          <Chip
            label={`Huy hiệu: ${newBadgeUnlocked}`}
            sx={{ mb: 2, fontWeight: 900, bgcolor: 'rgba(56, 189, 248, 0.2)', color: SLITHER_HUD_COLORS.cyan, border: `1px solid ${SLITHER_HUD_COLORS.cyan}` }}
          />
        )}

        <Box sx={{ display: 'flex', gap: 1.5 }}>
          <Button
            variant="outlined"
            size="large"
            onClick={onOpenCareer}
            startIcon={<TrophyIcon />}
            sx={{
              flex: 1,
              py: 1.2,
              borderColor: 'rgba(251, 191, 36, 0.5)',
              color: SLITHER_HUD_COLORS.amber,
              fontWeight: 800,
              fontSize: '0.9rem',
              textTransform: 'none',
              borderRadius: 2,
              '&:hover': { borderColor: SLITHER_HUD_COLORS.amber, bgcolor: 'rgba(251, 191, 36, 0.1)' },
            }}
          >
            Hồ sơ
          </Button>
          <Button
            variant="contained"
            size="large"
            onClick={onRespawn}
            startIcon={<RespawnIcon />}
            sx={{
              flex: 1.3,
              py: 1.2,
              bgcolor: SLITHER_HUD_COLORS.redStrong,
              backgroundImage: 'linear-gradient(135deg, #ef4444 0%, #f87171 100%)',
              fontWeight: 'bold',
              fontSize: '1rem',
              textTransform: 'none',
              borderRadius: 2,
              boxShadow: '0 4px 20px rgba(239, 68, 68, 0.4)',
              '&:hover': { backgroundImage: 'linear-gradient(135deg, #dc2626 0%, #ef4444 100%)' },
            }}
          >
            Chơi lại
          </Button>
        </Box>
      </Paper>
    </Box>
  );
}
