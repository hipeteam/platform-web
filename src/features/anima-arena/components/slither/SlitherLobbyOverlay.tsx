import { Box, Button, Chip, Paper, TextField, Tooltip, Typography } from '@mui/material';
import {
  Casino as DiceIcon,
  Check as CheckIcon,
  ContentCopy as CopyIcon,
  EmojiEvents as TrophyIcon,
  Speed as BoostIcon,
} from '@mui/icons-material';
import { getRankTier, type PlayerCareerStats } from '../../services/slitherCareerService';
import { SKINS, SLITHER_HUD_COLORS } from './slitherPalette';

export interface SlitherLobbyOverlayProps {
  onlineCount: number;
  copySuccess: boolean;
  careerStats: PlayerCareerStats;
  playerName: string;
  isRollingDice: boolean;
  selectedSkin: string;
  onCopyRoomLink: () => void;
  onOpenCareer: () => void;
  onPlayerNameChange: (value: string) => void;
  onRerollNickname: () => void;
  onSelectSkin: (skinId: string) => void;
  onStartGame: () => void;
}

export function SlitherLobbyOverlay({
  onlineCount,
  copySuccess,
  careerStats,
  playerName,
  isRollingDice,
  selectedSkin,
  onCopyRoomLink,
  onOpenCareer,
  onPlayerNameChange,
  onRerollNickname,
  onSelectSkin,
  onStartGame,
}: SlitherLobbyOverlayProps) {
  const rank = getRankTier(careerStats.highestScore, careerStats.totalKills);
  const unlockedCount = Object.values(careerStats.achievements || {}).filter(Boolean).length;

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
          maxWidth: { xs: '95%', sm: 680, md: 760 },
          width: '100%',
          p: { xs: 2.5, sm: 3.5 },
          bgcolor: SLITHER_HUD_COLORS.modalBg,
          border: '1px solid rgba(56, 189, 248, 0.35)',
          borderRadius: 3.5,
          textAlign: 'center',
          boxShadow: '0 0 50px rgba(56, 189, 248, 0.22)',
        }}
      >
        {/* Live Arena Status Banner */}
        <Box
          sx={{
            mb: 2.5,
            p: 1.8,
            bgcolor: 'rgba(30, 41, 59, 0.75)',
            borderRadius: 2.5,
            border: '1px solid rgba(56, 189, 248, 0.35)',
            boxShadow: '0 4px 20px rgba(0, 0, 0, 0.25)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 1.5,
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.2, flexWrap: 'wrap' }}>
            <Box sx={{ width: 10, height: 10, borderRadius: '50%', bgcolor: '#22c55e', boxShadow: '0 0 10px #22c55e' }} />
            <Chip
              size="small"
              label={`${onlineCount} người`}
              sx={{
                bgcolor: 'rgba(34, 197, 94, 0.2)',
                color: SLITHER_HUD_COLORS.green,
                fontWeight: 800,
                border: '1px solid rgba(34, 197, 94, 0.5)',
                fontSize: '0.8rem',
              }}
            />
          </Box>

          <Button
            size="small"
            variant="outlined"
            startIcon={copySuccess ? <CheckIcon /> : <CopyIcon />}
            onClick={onCopyRoomLink}
            sx={{
              color: copySuccess ? SLITHER_HUD_COLORS.green : SLITHER_HUD_COLORS.cyan,
              borderColor: copySuccess ? SLITHER_HUD_COLORS.green : 'rgba(56, 189, 248, 0.5)',
              bgcolor: 'rgba(56, 189, 248, 0.1)',
              fontSize: '0.8rem',
              fontWeight: 800,
              textTransform: 'none',
              borderRadius: 2,
              px: 1.8,
              py: 0.5,
              '&:hover': {
                borderColor: SLITHER_HUD_COLORS.cyan,
                bgcolor: 'rgba(56, 189, 248, 0.22)',
                color: SLITHER_HUD_COLORS.cyanLight,
              },
            }}
          >
            {copySuccess ? 'Đã copy' : 'Copy link'}
          </Button>
        </Box>

        {/* Career Rank Banner */}
        <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 1.2, mb: 2.5, flexWrap: 'wrap' }}>
          <Chip
            icon={<TrophyIcon sx={{ fontSize: '1rem !important', color: `${rank.color} !important` }} />}
            label={`${rank.tier} (Cấp ${rank.level})`}
            onClick={onOpenCareer}
            sx={{
              bgcolor: `${rank.color}22`,
              color: rank.color,
              fontWeight: 900,
              border: `1px solid ${rank.color}55`,
              cursor: 'pointer',
              '&:hover': { bgcolor: `${rank.color}35` },
            }}
          />
          <Button
            size="small"
            variant="outlined"
            startIcon={<TrophyIcon sx={{ fontSize: '1rem' }} />}
            onClick={onOpenCareer}
            sx={{
              borderRadius: 2,
              py: 0.4,
              px: 1.5,
              fontSize: '0.76rem',
              fontWeight: 800,
              textTransform: 'none',
              color: SLITHER_HUD_COLORS.amber,
              borderColor: 'rgba(251, 191, 36, 0.4)',
              '&:hover': { borderColor: SLITHER_HUD_COLORS.amber, bgcolor: 'rgba(251, 191, 36, 0.1)' },
            }}
          >
            Kỷ lục {careerStats.highestScore} · {unlockedCount}/8
          </Button>
        </Box>

        {/* Name Input + Dice Reroll */}
        <Box sx={{ display: 'flex', gap: 1.2, alignItems: 'center', mb: 2.2 }}>
          <TextField
            fullWidth
            size="small"
            label="Tên"
            inputProps={{ maxLength: 22 }}
            value={playerName}
            onChange={(e) => onPlayerNameChange(e.target.value)}
            placeholder="Tên"
            sx={{
              '& .MuiOutlinedInput-root': {
                color: SLITHER_HUD_COLORS.white,
                fontSize: '0.95rem',
                fontWeight: 700,
                bgcolor: 'rgba(15, 23, 42, 0.65)',
                '& fieldset': { borderColor: 'rgba(56, 189, 248, 0.3)' },
                '&:hover fieldset': { borderColor: SLITHER_HUD_COLORS.cyan },
                '&.Mui-focused fieldset': { borderColor: SLITHER_HUD_COLORS.cyan },
              },
              '& .MuiInputLabel-root': { color: SLITHER_HUD_COLORS.slateText },
            }}
          />
          <Tooltip title="Đổi tên ngẫu nhiên" arrow placement="top">
            <Button
              variant="outlined"
              size="small"
              onClick={onRerollNickname}
              startIcon={
                <DiceIcon
                  sx={{
                    fontSize: '1.25rem',
                    transition: 'transform 0.4s ease',
                    transform: isRollingDice ? 'rotate(360deg) scale(1.18)' : 'none',
                  }}
                />
              }
              sx={{
                height: 40,
                px: 2,
                borderColor: 'rgba(56, 189, 248, 0.5)',
                color: SLITHER_HUD_COLORS.cyan,
                bgcolor: 'rgba(56, 189, 248, 0.1)',
                fontWeight: 800,
                fontSize: '0.86rem',
                textTransform: 'none',
                whiteSpace: 'nowrap',
                borderRadius: 2,
                '&:hover': {
                  borderColor: SLITHER_HUD_COLORS.cyan,
                  bgcolor: 'rgba(56, 189, 248, 0.22)',
                  color: SLITHER_HUD_COLORS.cyanLight,
                },
              }}
            >
              Đổi Tên
            </Button>
          </Tooltip>
        </Box>

        {/* Skin Picker (16 Skins) */}
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1.2 }}>
          <Typography variant="subtitle2" sx={{ color: SLITHER_HUD_COLORS.white, fontWeight: 800, fontSize: '0.9rem' }}>
            Skin
          </Typography>
          <Typography variant="caption" sx={{ color: SLITHER_HUD_COLORS.cyan, fontWeight: 800, fontSize: '0.85rem' }}>
            {SKINS.find((s) => s.id === selectedSkin)?.name}
          </Typography>
        </Box>

        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: 'repeat(2, 1fr)', sm: 'repeat(3, 1fr)', md: 'repeat(4, 1fr)' },
            gap: 1.2,
            mb: 3,
            maxHeight: 240,
            overflowY: 'auto',
            overflowX: 'hidden',
            p: 0.5,
            '&::-webkit-scrollbar': { width: 6 },
            '&::-webkit-scrollbar-track': { bgcolor: 'rgba(15, 23, 42, 0.5)' },
            '&::-webkit-scrollbar-thumb': {
              bgcolor: 'rgba(56, 189, 248, 0.35)',
              borderRadius: 3,
              '&:hover': { bgcolor: 'rgba(56, 189, 248, 0.6)' },
            },
          }}
        >
          {SKINS.map((skin) => {
            const isSelected = selectedSkin === skin.id;
            return (
              <Tooltip key={skin.id} title={skin.name} placement="top" arrow>
                <Box
                  onClick={() => onSelectSkin(skin.id)}
                  sx={{
                    p: 1,
                    borderRadius: 2,
                    border: '2px solid',
                    borderColor: isSelected ? skin.headColor : 'rgba(255,255,255,0.18)',
                    bgcolor: isSelected ? skin.glowColor : 'rgba(30, 41, 59, 0.75)',
                    cursor: 'pointer',
                    transition: 'all 0.18s ease',
                    textAlign: 'left',
                    boxShadow: isSelected ? `0 0 14px ${skin.headColor}55` : 'none',
                    '&:hover': { borderColor: skin.headColor, bgcolor: 'rgba(30, 41, 59, 0.7)' },
                  }}
                >
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mb: 0.5 }}>
                    <Box
                      sx={{
                        width: 10,
                        height: 10,
                        borderRadius: '50%',
                        bgcolor: skin.headColor,
                        border: '1px solid #fff',
                        boxShadow: `0 0 6px ${skin.headColor}`,
                      }}
                    />
                    {skin.bodyColors.slice(0, 3).map((c, i) => (
                      <Box key={i} sx={{ width: 6, height: 6, borderRadius: '50%', bgcolor: c }} />
                    ))}
                  </Box>
                  <Typography
                    variant="caption"
                    sx={{
                      color: isSelected ? SLITHER_HUD_COLORS.white : '#e2e8f0',
                      fontWeight: isSelected ? 800 : 600,
                      fontSize: '0.78rem',
                      display: 'block',
                      lineHeight: 1.25,
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {skin.name}
                  </Typography>
                </Box>
              </Tooltip>
            );
          })}
        </Box>

        <Button
          fullWidth
          variant="contained"
          size="large"
          onClick={onStartGame}
          startIcon={<BoostIcon />}
          sx={{
            py: 1.2,
            bgcolor: '#0284c7',
            backgroundImage: 'linear-gradient(135deg, #0284c7 0%, #38bdf8 100%)',
            fontWeight: 'bold',
            fontSize: '1rem',
            textTransform: 'none',
            borderRadius: 2,
            boxShadow: '0 4px 20px rgba(56, 189, 248, 0.4)',
            '&:hover': { backgroundImage: 'linear-gradient(135deg, #0369a1 0%, #0284c7 100%)' },
          }}
        >
          Vào trận
        </Button>
      </Paper>
    </Box>
  );
}
