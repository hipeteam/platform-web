import React, { useState, useEffect, useCallback } from 'react';
import {
  Box,
  Typography,
  useTheme,
  Button,
  IconButton,
  LinearProgress,
  Chip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Tooltip,
} from '@mui/material';
import {
  LocalDrink as WaterIcon,
  Add as AddIcon,
  Remove as RemoveIcon,
  RestartAlt as ResetIcon,
  EmojiEvents as TrophyIcon,
  Spa as HealthIcon,
  SettingsOutlined as SettingsIcon,
  AccountCircle as AccountCircleIcon,
} from '@mui/icons-material';
import { semantic } from '@/lib/design-tokens';
import { Language } from '../../types/daylight.types';
import { useAuth } from '../../../../lib/auth-context';
import {
  DEFAULT_TARGET_ML,
  DEFAULT_CUP_SIZE_ML,
  PRESET_CUPS,
  getTodayKey,
  getStoredWater,
  setStoredWater,
  getStoredCupSize,
  setStoredCupSize,
  getStoredTarget,
  setStoredTarget,
} from '../../services/waterTrackerService';

export interface WaterTrackerViewProps {
  lang: Language;
}

export {
  DEFAULT_TARGET_ML,
  DEFAULT_CUP_SIZE_ML,
  PRESET_CUPS,
  getTodayKey,
  getStoredWater,
  setStoredWater,
  getStoredCupSize,
  setStoredCupSize,
  getStoredTarget,
  setStoredTarget,
};

export const WaterTrackerView: React.FC<WaterTrackerViewProps> = ({ lang }) => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const { user } = useAuth();
  const userId = user?.id || 'guest';
  const userDisplayName = user?.displayName || user?.username || (lang === 'vi' ? 'Khách' : 'Guest');

  // 1. Custom Cup Size & Target Configuration per user
  const [cupSizeMl, setCupSizeMl] = useState<number>(() => getStoredCupSize(userId));
  const [waterTargetMl, setWaterTargetMl] = useState<number>(() => getStoredTarget(userId));

  // Settings Dialog State
  const [openSettings, setOpenSettings] = useState(false);
  const [tempCupSize, setTempCupSize] = useState<number>(cupSizeMl);
  const [tempTarget, setTempTarget] = useState<number>(waterTargetMl);

  // 2. Daily Consumed Water State per user (resets to 0 for a new day)
  const [waterMl, setWaterMl] = useState<number>(() => getStoredWater(userId));

  // Re-sync states whenever the active user switches (login / logout / change user)
  useEffect(() => {
    setCupSizeMl(getStoredCupSize(userId));
    setWaterTargetMl(getStoredTarget(userId));
    setWaterMl(getStoredWater(userId));
  }, [userId]);

  // Midnight / Day rollover detector: resets to 0 if date changes during session
  useEffect(() => {
    const checkDayReset = () => {
      const today = getTodayKey();
      const currentStored = getStoredWater(userId, today);
      setWaterMl(currentStored);
    };

    window.addEventListener('focus', checkDayReset);
    const interval = setInterval(checkDayReset, 30000); // Check every 30 seconds
    return () => {
      window.removeEventListener('focus', checkDayReset);
      clearInterval(interval);
    };
  }, [userId]);

  const saveWater = useCallback(
    (newMl: number) => {
      const val = setStoredWater(userId, newMl);
      setWaterMl(val);
    },
    [userId]
  );

  const handleSaveSettings = () => {
    const validCup = Math.max(50, Math.min(1500, tempCupSize || 250));
    const validTarget = Math.max(500, Math.min(6000, tempTarget || 2000));
    setCupSizeMl(validCup);
    setWaterTargetMl(validTarget);
    setStoredCupSize(userId, validCup);
    setStoredTarget(userId, validTarget);
    setOpenSettings(false);
  };

  // Re-calculate total cups and progress dynamically based on user's custom cup size
  const totalCups = Math.max(1, Math.ceil(waterTargetMl / cupSizeMl));
  const currentCups = Math.floor(waterMl / cupSizeMl);
  const waterProgress = Math.min(100, Math.round((waterMl / waterTargetMl) * 100));
  const isGoalReached = waterProgress >= 100;

  return (
    <Box sx={{ p: { xs: 2, sm: 2.2 }, height: '100%', display: 'flex', flexDirection: 'column' }}>
      {/* Header */}
      <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', mb: 2, flexWrap: 'nowrap', gap: 1.5 }}>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
            <Typography variant="subtitle1" sx={{ fontWeight: 800, color: isDark ? '#ffffff' : '#0f172a', letterSpacing: '-0.01em' }}>
              {lang === 'vi' ? 'Nhật Ký Uống Nước Mỗi Ngày' : 'Daily Hydration Tracker'}
            </Typography>
            <Chip
              icon={
                <AccountCircleIcon
                  sx={{
                    fontSize: '0.9rem !important',
                    color: `${semantic(user ? 'info' : 'neutral', isDark ? 'dark' : 'light').text} !important`,
                  }}
                />
              }
              label={userDisplayName}
              size="small"
              sx={{
                bgcolor: semantic(user ? 'info' : 'neutral', isDark ? 'dark' : 'light').bg,
                border: `1px solid ${semantic(user ? 'info' : 'neutral', isDark ? 'dark' : 'light').border}`,
                color: semantic(user ? 'info' : 'neutral', isDark ? 'dark' : 'light').text,
                fontWeight: 700,
                fontSize: '0.72rem',
              }}
            />
            <Chip
              label={`${cupSizeMl}ml / ${lang === 'vi' ? 'ly' : 'cup'}`}
              size="small"
              onClick={() => {
                setTempCupSize(cupSizeMl);
                setTempTarget(waterTargetMl);
                setOpenSettings(true);
              }}
              clickable
              sx={{
                bgcolor: semantic('info', isDark ? 'dark' : 'light').bg,
                border: `1px solid ${semantic('info', isDark ? 'dark' : 'light').border}`,
                color: semantic('info', isDark ? 'dark' : 'light').text,
                fontWeight: 800,
                fontSize: '0.72rem',
                cursor: 'pointer',
              }}
            />
            {isGoalReached && (
              <Chip
                icon={<TrophyIcon sx={{ fontSize: '0.85rem !important', color: `${semantic('success', isDark ? 'dark' : 'light').text} !important` }} />}
                label={lang === 'vi' ? `Đạt mục tiêu ${(waterTargetMl / 1000).toFixed(1)}L! 🎉` : `Goal Reached! 🎉`}
                size="small"
                sx={{
                  bgcolor: semantic('success', isDark ? 'dark' : 'light').bg,
                  border: `1px solid ${semantic('success', isDark ? 'dark' : 'light').border}`,
                  color: semantic('success', isDark ? 'dark' : 'light').text,
                  fontWeight: 800,
                  fontSize: '0.72rem',
                }}
              />
            )}
          </Box>
          <Typography variant="caption" sx={{ color: isDark ? '#94a3b8' : '#475569', display: 'block', whiteSpace: { sm: 'nowrap' }, overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {lang === 'vi'
              ? `Mục tiêu ${waterTargetMl}ml (~${totalCups} ly ${cupSizeMl}ml) giúp thanh lọc cơ thể, tăng tỉnh táo và năng lượng cả ngày.`
              : `Target ${waterTargetMl}ml (~${totalCups} glasses of ${cupSizeMl}ml) to keep you hydrated, energetic, and sharp.`}
          </Typography>
        </Box>

        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
          <Tooltip title={lang === 'vi' ? 'Tùy chỉnh dung tích ly & mục tiêu' : 'Customize cup size & target'}>
            <IconButton
              size="small"
              onClick={() => {
                setTempCupSize(cupSizeMl);
                setTempTarget(waterTargetMl);
                setOpenSettings(true);
              }}
              sx={{ color: '#38bdf8', bgcolor: 'rgba(56, 189, 248, 0.1)', '&:hover': { bgcolor: 'rgba(56, 189, 248, 0.2)' } }}
            >
              <SettingsIcon fontSize="small" />
            </IconButton>
          </Tooltip>
          <Tooltip title={lang === 'vi' ? 'Đặt lại bộ đếm hôm nay' : 'Reset tracker'}>
            <IconButton
              size="small"
              onClick={() => saveWater(0)}
              sx={{ color: isDark ? '#94a3b8' : '#64748b' }}
            >
              <ResetIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        </Box>
      </Box>

      {/* Main Hydration Display Card */}
      <Box
        sx={{
          p: { xs: 2.2, sm: 3 },
          borderRadius: '20px',
          background: isDark
            ? 'radial-gradient(circle at 50% 20%, rgba(56, 189, 248, 0.15), rgba(15, 23, 42, 0.6))'
            : 'radial-gradient(circle at 50% 20%, rgba(56, 189, 248, 0.15), rgba(240, 249, 255, 0.9))',
          border: `1px solid ${isDark ? 'rgba(56, 189, 248, 0.25)' : 'rgba(56, 189, 248, 0.4)'}`,
          boxShadow: isDark ? '0 8px 30px rgba(0, 0, 0, 0.3)' : '0 8px 24px rgba(56, 189, 248, 0.1)',
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
        }}
      >
        {/* Big Volume & Percentage */}
        <Box sx={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', mb: 1.5, flexWrap: 'wrap', gap: 1 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.2 }}>
            <WaterIcon sx={{ color: isDark ? '#38bdf8' : '#0284c7', fontSize: '2rem' }} />
            <Typography variant="h3" sx={{ fontWeight: 900, color: isDark ? '#ffffff' : '#0f172a' }}>
              {waterMl} <Typography component="span" variant="h5" sx={{ color: isDark ? '#38bdf8' : '#0284c7', fontWeight: 800 }}>/ {waterTargetMl} ml</Typography>
            </Typography>
          </Box>
          <Box sx={{ textAlign: 'right' }}>
            <Typography variant="h5" sx={{ fontWeight: 900, color: isGoalReached ? (isDark ? '#4ade80' : '#16a34a') : (isDark ? '#38bdf8' : '#0284c7') }}>
              {waterProgress}%
            </Typography>
            <Typography variant="caption" sx={{ color: isDark ? '#94a3b8' : '#64748b', display: 'block', fontWeight: 700 }}>
              {currentCups} / {totalCups} {lang === 'vi' ? 'ly nước' : 'glasses'}
            </Typography>
          </Box>
        </Box>

        {/* Progress Bar */}
        <LinearProgress
          variant="determinate"
          value={waterProgress}
          aria-label={lang === 'vi' ? 'Tiến độ uống nước hôm nay' : 'Daily hydration progress'}
          sx={{
            height: 10,
            borderRadius: 5,
            backgroundColor: isDark ? 'rgba(255, 255, 255, 0.1)' : '#e2e8f0',
            mb: 2.5,
            '& .MuiLinearProgress-bar': {
              borderRadius: 5,
              background: isGoalReached
                ? (isDark ? 'linear-gradient(90deg, #38bdf8, #4ade80)' : 'linear-gradient(90deg, #0284c7, #16a34a)')
                : (isDark ? 'linear-gradient(90deg, #38bdf8, #818cf8)' : 'linear-gradient(90deg, #0284c7, #6366f1)'),
            },
          }}
        />

        {/* Dynamic Clickable Glasses calculated based on user's custom cup size */}
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: {
              xs: `repeat(${Math.min(5, totalCups)}, 1fr)`,
              sm: `repeat(${Math.min(10, totalCups)}, 1fr)`,
            },
            gap: { xs: 0.8, sm: 1.2 },
            my: 2,
          }}
        >
          {Array.from({ length: totalCups }).map((_, i) => {
            const isFilled = i < currentCups;
            return (
              <Box
                key={i}
                onClick={() => saveWater((i + 1) * cupSizeMl)}
                title={lang === 'vi' ? `Ly #${i + 1}: ${(i + 1) * cupSizeMl}ml` : `Cup #${i + 1}: ${(i + 1) * cupSizeMl}ml`}
                sx={{
                  height: { xs: '54px', sm: '65px' },
                  borderRadius: '12px',
                  cursor: 'pointer',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: { xs: '1.2rem', sm: '1.5rem' },
                  backgroundColor: isFilled
                    ? 'rgba(56, 189, 248, 0.3)'
                    : (isDark ? 'rgba(255, 255, 255, 0.05)' : '#f8fafc'),
                  border: isFilled
                    ? '1.5px solid rgba(56, 189, 248, 0.8)'
                    : (isDark ? '1px solid rgba(255, 255, 255, 0.12)' : '1px solid #cbd5e1'),
                  transition: 'all 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
                  '&:hover': {
                    transform: 'translateY(-3px) scale(1.05)',
                    backgroundColor: 'rgba(56, 189, 248, 0.45)',
                    borderColor: '#38bdf8',
                  },
                }}
              >
                {isFilled ? '💧' : '🥛'}
                <Typography variant="caption" sx={{ fontSize: '0.62rem', fontWeight: 700, color: isFilled ? '#38bdf8' : '#64748b', mt: 0.3 }}>
                  #{i + 1}
                </Typography>
              </Box>
            );
          })}
        </Box>

        {/* Current Tip & Quick Cup Size Switch */}
        <Box sx={{ p: 1.4, borderRadius: '12px', bgcolor: isDark ? 'rgba(255, 255, 255, 0.04)' : '#f1f5f9', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1.2, mb: 2, flexWrap: 'nowrap' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flex: 1, minWidth: 0 }}>
            <HealthIcon sx={{ color: '#38bdf8', fontSize: '1.2rem', flexShrink: 0 }} />
            <Typography variant="body2" sx={{ color: isDark ? '#cbd5e1' : '#334155', fontSize: '0.82rem', whiteSpace: { sm: 'nowrap' }, overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {isGoalReached
                ? (lang === 'vi' ? '🎉 Tuyệt vời! Bạn đã hoàn thành mục tiêu uống nước hôm nay!' : '🎉 Awesome! You hit your hydration goal today!')
                : (lang === 'vi' ? `Đang dùng ly ${cupSizeMl}ml • Còn thiếu ${Math.max(0, waterTargetMl - waterMl)}ml nữa!` : `Using ${cupSizeMl}ml cup • ${Math.max(0, waterTargetMl - waterMl)}ml left!`)}
            </Typography>
          </Box>
          <Button
            size="small"
            onClick={() => {
              setTempCupSize(cupSizeMl);
              setTempTarget(waterTargetMl);
              setOpenSettings(true);
            }}
            sx={{ color: '#38bdf8', textTransform: 'none', fontWeight: 700, fontSize: '0.78rem', flexShrink: 0, whiteSpace: 'nowrap' }}
          >
            {lang === 'vi' ? 'Đổi cỡ ly' : 'Change cup size'}
          </Button>
        </Box>

        {/* Action Controls */}
        <Box sx={{ display: 'flex', gap: 1.5 }}>
          <Button
            variant="contained"
            size="large"
            startIcon={<AddIcon />}
            onClick={() => {
              const current = getStoredWater(userId);
              saveWater(current + cupSizeMl);
            }}
            sx={{
              flex: 1,
              py: 1.1,
              borderRadius: '12px',
              bgcolor: '#38bdf8',
              color: '#0f172a',
              fontWeight: 800,
              fontSize: '0.95rem',
              textTransform: 'none',
              '&:hover': { bgcolor: '#0284c7', color: '#ffffff' },
            }}
          >
            + 1 {lang === 'vi' ? `Ly (${cupSizeMl}ml)` : `Cup (${cupSizeMl}ml)`}
          </Button>
          <Button
            variant="outlined"
            size="large"
            startIcon={<RemoveIcon />}
            disabled={waterMl <= 0}
            onClick={() => {
              const current = getStoredWater(userId);
              saveWater(current - cupSizeMl);
            }}
            sx={{
              py: 1.1,
              px: 2.5,
              borderRadius: '12px',
              borderColor: 'rgba(255, 255, 255, 0.2)',
              color: '#e2e8f0',
              fontWeight: 700,
              textTransform: 'none',
              '&:hover': { borderColor: '#ffffff' },
            }}
          >
            - 1 {lang === 'vi' ? 'Ly' : 'Cup'}
          </Button>
        </Box>
      </Box>

      {/* Settings Dialog for Custom Cup Size and Target */}
      <Dialog
        open={openSettings}
        onClose={() => setOpenSettings(false)}
        maxWidth="xs"
        fullWidth
        PaperProps={{
          sx: {
            borderRadius: '20px',
            bgcolor: '#0f172a',
            border: '1px solid rgba(56, 189, 248, 0.3)',
            p: 1,
          },
        }}
      >
        <DialogTitle sx={{ color: '#ffffff', fontWeight: 800, pb: 1 }}>
          ⚙️ {lang === 'vi' ? 'Tùy Chỉnh Ly Nước & Mục Tiêu' : 'Customize Cup Size & Goal'}
        </DialogTitle>
        <DialogContent sx={{ pt: '10px !important' }}>
          <Typography variant="body2" sx={{ color: '#94a3b8', mb: 2 }}>
            {lang === 'vi'
              ? 'Mỗi người có bình nước hoặc ly uống kích cỡ khác nhau (ly sứ 200ml, ly giữ nhiệt 500ml,...). Hãy chọn cỡ ly của bạn để hệ thống tự chia số ly chuẩn xác.'
              : 'Everyone uses different water tumblers or cups. Set your cup capacity to calculate your daily progress accurately.'}
          </Typography>

          {/* Quick Presets */}
          <Typography variant="caption" sx={{ color: '#38bdf8', fontWeight: 700, display: 'block', mb: 1 }}>
            {lang === 'vi' ? 'Cỡ ly phổ biến:' : 'Quick Presets:'}
          </Typography>
          <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mb: 2.5 }}>
            {PRESET_CUPS.map((preset) => (
              <Chip
                key={preset}
                label={`${preset}ml`}
                size="small"
                clickable
                color={tempCupSize === preset ? 'primary' : 'default'}
                variant={tempCupSize === preset ? 'filled' : 'outlined'}
                onClick={() => setTempCupSize(preset)}
                sx={{ fontWeight: 700 }}
              />
            ))}
          </Box>

          {/* Custom Input */}
          <TextField
            label={lang === 'vi' ? 'Dung tích ly nước của bạn (ml)' : 'Your Cup Capacity (ml)'}
            type="number"
            fullWidth
            size="small"
            value={tempCupSize}
            onChange={(e) => setTempCupSize(parseInt(e.target.value, 10) || 0)}
            sx={{ mb: 2 }}
            inputProps={{ min: 50, max: 1500, step: 25 }}
            helperText={lang === 'vi' ? `Tương đương ~${Math.ceil(tempTarget / (tempCupSize || 250))} ly để đạt mục tiêu` : `Equal to ~${Math.ceil(tempTarget / (tempCupSize || 250))} cups to complete`}
          />

          <TextField
            label={lang === 'vi' ? 'Mục tiêu uống cả ngày (ml)' : 'Daily Target (ml)'}
            type="number"
            fullWidth
            size="small"
            value={tempTarget}
            onChange={(e) => setTempTarget(parseInt(e.target.value, 10) || 0)}
            inputProps={{ min: 500, max: 6000, step: 100 }}
          />
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setOpenSettings(false)} sx={{ color: '#94a3b8', textTransform: 'none' }}>
            {lang === 'vi' ? 'Hủy' : 'Cancel'}
          </Button>
          <Button
            variant="contained"
            onClick={handleSaveSettings}
            sx={{
              bgcolor: '#38bdf8',
              color: '#0f172a',
              fontWeight: 800,
              textTransform: 'none',
              borderRadius: '10px',
              px: 2.5,
              '&:hover': { bgcolor: '#0284c7', color: '#ffffff' },
            }}
          >
            {lang === 'vi' ? 'Lưu Thay Đổi' : 'Save Changes'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};
export default WaterTrackerView;
