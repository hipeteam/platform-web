import { useEffect, useState } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Box,
  Typography,
  Button,
  IconButton,
  Chip,
  Grid,
  Skeleton,
} from '@mui/material';
import {
  Close as CloseIcon,
  CheckCircle as CheckIcon,
  CardGiftcard as GiftIcon,
  Diamond as GemIcon,
  Paid as GoldIcon,
  Bolt as StaminaIcon,
  Lock as LockIcon,
} from '@mui/icons-material';
import {
  beastInventoryService,
  type DailyCheckInStatus,
  type DailyCheckInReward,
} from '../services/beastInventoryService';
import { combatAudio } from '../services/combatAudio';

interface DailyCheckInModalProps {
  open: boolean;
  onClose: () => void;
  onClaimed?: () => void;
  sfxEnabled?: boolean;
}

export function DailyCheckInModal({
  open,
  onClose,
  onClaimed,
  sfxEnabled = true,
}: DailyCheckInModalProps) {
  const [status, setStatus] = useState<DailyCheckInStatus>(() =>
    beastInventoryService.getDailyCheckInStatus(),
  );
  const [claimedReward, setClaimedReward] = useState<DailyCheckInReward | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (open) {
      setLoading(true);
      const timer = setTimeout(() => {
        setLoading(false);
      }, 200);
      return () => clearTimeout(timer);
    } else {
      setLoading(true);
    }
  }, [open]);

  const handleClaim = () => {
    const result = beastInventoryService.claimDailyCheckIn();
    if (result.success && result.reward) {
      setStatus(result.status);
      setClaimedReward(result.reward);
      if (sfxEnabled) {
        combatAudio.playBuff();
      }
      if (onClaimed) {
        onClaimed();
      }
    }
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="sm"
      fullWidth
      PaperProps={{
        sx: {
          bgcolor: '#090d16',
          backgroundImage: 'radial-gradient(ellipse at top, #1e293b 0%, #090d16 75%)',
          border: '1px solid rgba(56, 189, 248, 0.25)',
          borderRadius: 3,
          boxShadow: '0 20px 45px rgba(0,0,0,0.85), 0 0 25px rgba(56, 189, 248, 0.15)',
          color: '#f8fafc',
          overflow: 'hidden',
        },
      }}
    >
      <DialogTitle
        sx={{
          m: 0,
          p: 2,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          borderBottom: '1px solid rgba(255,255,255,0.08)',
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.2 }}>
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: 38,
              height: 38,
              borderRadius: 2,
              bgcolor: 'rgba(56, 189, 248, 0.15)',
              border: '1px solid rgba(56, 189, 248, 0.35)',
              color: '#38bdf8',
            }}
          >
            <GiftIcon sx={{ fontSize: 22 }} />
          </Box>
          <Box>
            <Typography variant="h6" fontWeight={900} sx={{ lineHeight: 1.2, color: '#f8fafc' }}>
              Điểm Danh 7 Ngày
            </Typography>
            <Typography variant="caption" sx={{ color: '#94a3b8', fontWeight: 600 }}>
              Đăng nhập mỗi ngày nhận Kim Cương & Quà tặng
            </Typography>
          </Box>
        </Box>
        <IconButton
          aria-label="Đóng"
          onClick={onClose}
          size="small"
          sx={{ color: '#94a3b8', '&:hover': { color: '#f8fafc' } }}
        >
          <CloseIcon fontSize="small" />
        </IconButton>
      </DialogTitle>

      <DialogContent
        tabIndex={0}
        aria-label="Danh sách quà điểm danh 7 ngày"
        sx={{ p: { xs: 2, sm: 2.5 } }}
      >
        {loading ? (
          <Box data-testid="checkin-skeleton">
            <Box
              sx={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                mb: 2,
                p: 1.2,
                borderRadius: 2,
                bgcolor: 'rgba(15, 23, 42, 0.6)',
                border: '1px solid rgba(255, 255, 255, 0.06)',
              }}
            >
              <Skeleton variant="text" width={130} height={24} sx={{ bgcolor: 'rgba(255,255,255,0.08)' }} />
              <Skeleton variant="rounded" width={120} height={24} sx={{ borderRadius: 999, bgcolor: 'rgba(255,255,255,0.08)' }} />
            </Box>
            <Grid container spacing={1.2}>
              {[1, 2, 3, 4, 5, 6].map((day) => (
                <Grid item xs={6} sm={4} key={day}>
                  <Skeleton
                    variant="rounded"
                    height={100}
                    sx={{ borderRadius: 2.5, bgcolor: 'rgba(255,255,255,0.06)' }}
                  />
                </Grid>
              ))}
              <Grid item xs={12} key={7}>
                <Skeleton
                  variant="rounded"
                  height={100}
                  sx={{ borderRadius: 2.5, bgcolor: 'rgba(255,255,255,0.06)' }}
                />
              </Grid>
            </Grid>
          </Box>
        ) : (
          <>
            {/* Streak & Status Header */}
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 1,
            mb: 2,
            p: 1.2,
            borderRadius: 2,
            bgcolor: 'rgba(15, 23, 42, 0.6)',
            border: '1px solid rgba(255, 255, 255, 0.06)',
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.8 }}>
            <Typography variant="body2" sx={{ fontWeight: 800, color: '#f59e0b' }}>
              🔥 Chuỗi: {status.streak} ngày
            </Typography>
            <Typography variant="caption" sx={{ color: '#94a3b8' }}>
              · Tổng: {status.totalClaimed} ngày
            </Typography>
          </Box>
          <Chip
            size="small"
            label={status.todayClaimed ? 'Đã điểm danh hôm nay' : 'Chưa nhận quà hôm nay'}
            sx={{
              fontWeight: 800,
              fontSize: '0.72rem',
              bgcolor: status.todayClaimed
                ? 'rgba(148, 163, 184, 0.2)'
                : 'rgba(251, 191, 36, 0.16)',
              color: status.todayClaimed ? '#e2e8f0' : '#fbbf24',
              border: status.todayClaimed
                ? '1px solid rgba(148, 163, 184, 0.35)'
                : '1px solid rgba(251, 191, 36, 0.4)',
            }}
          />
        </Box>

        {/* 7 Days Reward Grid */}
        <Grid container spacing={1.2}>
          {status.schedule.map((reward) => {
            const isDayClaimed =
              status.todayClaimed
                ? reward.day <= status.claimedDays
                : reward.day < status.currentDay;
            const isTodayAvailable = !status.todayClaimed && reward.day === status.currentDay;
            const isDay7 = reward.day === 7;

            return (
              <Grid item xs={isDay7 ? 12 : 6} sm={isDay7 ? 12 : 4} key={reward.day}>
                <Box
                  sx={{
                    position: 'relative',
                    p: 1.5,
                    borderRadius: 2.5,
                    border: '1.5px solid',
                    borderColor: isTodayAvailable
                      ? '#38bdf8'
                      : isDay7
                        ? 'rgba(234, 179, 8, 0.5)'
                        : isDayClaimed
                          ? 'rgba(34, 197, 94, 0.3)'
                          : 'rgba(255, 255, 255, 0.08)',
                    bgcolor: isTodayAvailable
                      ? 'rgba(56, 189, 248, 0.12)'
                      : isDay7
                        ? 'rgba(234, 179, 8, 0.08)'
                        : isDayClaimed
                          ? 'rgba(34, 197, 94, 0.06)'
                          : 'rgba(15, 23, 42, 0.4)',
                    boxShadow: isTodayAvailable
                      ? '0 0 15px rgba(56, 189, 248, 0.25)'
                      : isDay7
                        ? '0 0 12px rgba(234, 179, 8, 0.15)'
                        : 'none',
                    transition: 'all 0.2s ease',
                    display: 'flex',
                    flexDirection: isDay7 ? { xs: 'column', sm: 'row' } : 'column',
                    alignItems: isDay7 ? { xs: 'flex-start', sm: 'center' } : 'flex-start',
                    justifyContent: 'space-between',
                    gap: 1,
                  }}
                >
                  {/* Day Label & Status */}
                  <Box sx={{ width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Typography
                      variant="caption"
                      sx={{
                        fontWeight: 900,
                        color: isDay7 ? '#fde047' : isTodayAvailable ? '#38bdf8' : '#94a3b8',
                        textTransform: 'uppercase',
                        letterSpacing: 0.5,
                      }}
                    >
                      Ngày {reward.day} {isDay7 ? '👑 ĐẠI THƯỞNG' : ''}
                    </Typography>

                    {isDayClaimed ? (
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.3, color: '#4ade80' }}>
                        <CheckIcon sx={{ fontSize: 16 }} />
                        <Typography variant="caption" sx={{ fontWeight: 800 }}>
                          Đã nhận
                        </Typography>
                      </Box>
                    ) : isTodayAvailable ? (
                      <Chip
                        size="small"
                        label="Hôm nay"
                        sx={{
                          height: 20,
                          fontSize: '0.65rem',
                          fontWeight: 900,
                          bgcolor: '#38bdf8',
                          color: '#082f49',
                        }}
                      />
                    ) : (
                      <LockIcon sx={{ fontSize: 14, color: '#475569' }} />
                    )}
                  </Box>

                  {/* Rewards Breakdown */}
                  <Box
                    sx={{
                      display: 'flex',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: 1.2,
                      my: 0.5,
                    }}
                  >
                    {/* Gems */}
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.4 }}>
                      <GemIcon sx={{ fontSize: 18, color: '#38bdf8' }} />
                      <Typography variant="body2" sx={{ fontWeight: 900, color: '#38bdf8' }}>
                        +{reward.gems}
                      </Typography>
                    </Box>

                    {/* Gold */}
                    {reward.gold > 0 && (
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.4 }}>
                        <GoldIcon sx={{ fontSize: 18, color: '#fde047' }} />
                        <Typography variant="body2" sx={{ fontWeight: 900, color: '#fde047' }}>
                          +{reward.gold.toLocaleString()}
                        </Typography>
                      </Box>
                    )}

                    {/* Food */}
                    {reward.foodBait > 0 && (
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.4 }}>
                        <Typography sx={{ fontSize: 15 }}>🥩</Typography>
                        <Typography variant="body2" sx={{ fontWeight: 800, color: '#cbd5e1' }}>
                          +{reward.foodBait}
                        </Typography>
                      </Box>
                    )}

                    {/* Shards */}
                    {reward.shards > 0 && (
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.4 }}>
                        <Typography sx={{ fontSize: 15 }}>🔮</Typography>
                        <Typography variant="body2" sx={{ fontWeight: 800, color: '#c084fc' }}>
                          +{reward.shards}
                        </Typography>
                      </Box>
                    )}

                    {/* Stamina */}
                    {reward.stamina > 0 && (
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.4 }}>
                        <StaminaIcon sx={{ fontSize: 18, color: '#4ade80' }} />
                        <Typography variant="body2" sx={{ fontWeight: 900, color: '#4ade80' }}>
                          +{reward.stamina}
                        </Typography>
                      </Box>
                    )}
                  </Box>

                  {/* Subtitle / Flavor */}
                  <Typography
                    variant="caption"
                    sx={{
                      color: isDayClaimed ? '#64748b' : '#94a3b8',
                      fontSize: '0.7rem',
                      display: 'block',
                    }}
                  >
                    {reward.label}
                  </Typography>
                </Box>
              </Grid>
            );
          })}
        </Grid>

            {/* Claimed banner feedback */}
            {claimedReward && (
              <Box
                sx={{
                  mt: 2,
                  p: 1.2,
                  borderRadius: 2,
                  bgcolor: 'rgba(34, 197, 94, 0.15)',
                  border: '1px solid rgba(34, 197, 94, 0.4)',
                  textAlign: 'center',
                }}
              >
                <Typography variant="body2" sx={{ fontWeight: 900, color: '#4ade80' }}>
                  🎉 Nhận thành công quà Ngày {claimedReward.day}: +{claimedReward.gems}💎 Kim Cương!
                </Typography>
              </Box>
            )}
          </>
        )}
      </DialogContent>

      <DialogActions sx={{ p: 2, borderTop: '1px solid rgba(255,255,255,0.08)' }}>
        <Button
          fullWidth
          variant="contained"
          size="large"
          disabled={!status.canClaim}
          onClick={handleClaim}
          sx={{
            py: 1.2,
            fontWeight: 900,
            fontSize: '0.95rem',
            borderRadius: 2,
            background: status.canClaim
              ? 'linear-gradient(135deg, #0284c7 0%, #38bdf8 100%)'
              : 'rgba(255,255,255,0.1)',
            color: status.canClaim ? '#031627' : '#64748b',
            '&:hover': {
              background: 'linear-gradient(135deg, #0369a1 0%, #0284c7 100%)',
            },
          }}
        >
          {status.canClaim ? `Điểm Danh Ngày ${status.currentDay} Ngay` : 'Đã Điểm Danh Hôm Nay'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
