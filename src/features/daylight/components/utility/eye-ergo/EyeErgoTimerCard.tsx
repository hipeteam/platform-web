import { Box, Button, Typography } from '@mui/material';
import {
  Visibility as EyeIcon,
  Air as BreatheIcon,
  PlayArrow as PlayIcon,
  Stop as StopIcon,
} from '@mui/icons-material';
import type { Language } from '../../../types/daylight.types';
import type { BreathPhase } from './eyeErgoUtils';
import { semantic, text } from '@/lib/design-tokens';

interface EyeCareTimerCardProps {
  lang: Language;
  isDark: boolean;
  eyeSecondsLeft: number;
  eyeBreaksCount: number;
  onStartEyeBreak: () => void;
}

export function EyeCareTimerCard({
  lang,
  isDark,
  eyeSecondsLeft,
  eyeBreaksCount,
  onStartEyeBreak,
}: EyeCareTimerCardProps) {
  const mode = isDark ? 'dark' : 'light';
  const success = semantic('success', mode);

  return (
    <Box
      sx={{
        p: { xs: 2.2, sm: 3 },
        borderRadius: '20px',
        background: 'radial-gradient(circle at 50% 20%, rgba(52, 211, 153, 0.15), rgba(15, 23, 42, 0.6))',
        border: `1px solid ${success.border}`,
        boxShadow: '0 8px 30px rgba(0, 0, 0, 0.3)',
        textAlign: 'center',
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
      }}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 1, mb: 1 }}>
        <EyeIcon sx={{ color: success.text, fontSize: '1.8rem' }} />
        <Typography variant="h6" sx={{ fontWeight: 800, color: text('primary', mode) }}>
          {lang === 'vi' ? 'Quy Tắc 20-20-20 Phục Hồi Mắt' : 'The 20-20-20 Golden Rule'}
        </Typography>
      </Box>

      <Typography variant="body2" sx={{ color: text('secondary', mode), maxWidth: 540, mx: 'auto', mb: 3 }}>
        {lang === 'vi'
          ? 'Mỗi 20 phút nhìn màn hình, phóng tầm mắt ra một điểm cách xa 6m (20 feet) trong 20 giây để buông lỏng cơ điều tiết của mắt.'
          : 'Every 20 minutes, look at an object at least 20 feet (6m) away for 20 seconds to relax ciliary eye muscles.'}
      </Typography>

      {eyeSecondsLeft > 0 ? (
        <Box sx={{ my: 2 }}>
          <Box
            sx={{
              width: 120,
              height: 120,
              borderRadius: '50%',
              mx: 'auto',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              background: 'rgba(52, 211, 153, 0.15)',
              border: '3px solid #34d399',
              boxShadow: '0 0 25px rgba(52, 211, 153, 0.4)',
            }}
          >
            <Typography variant="h3" sx={{ fontWeight: 900, color: '#34d399', lineHeight: 1 }}>
              {eyeSecondsLeft}s
            </Typography>
            <Typography variant="caption" sx={{ color: '#cbd5e1', fontSize: '0.65rem', mt: 0.5 }}>
              {lang === 'vi' ? 'Nhìn xa 6m' : 'Look 20ft away'}
            </Typography>
          </Box>
          <Typography variant="body2" sx={{ color: success.text, fontWeight: 700, mt: 2 }}>
            {lang === 'vi'
              ? '👀 Thả lỏng mi mắt, chớp nhẹ nhàng và hít thở sâu...'
              : '👀 Soften your eyelids, blink gently, and breathe deeply...'}
          </Typography>
        </Box>
      ) : (
        <Button
          variant="contained"
          size="large"
          startIcon={<PlayIcon />}
          onClick={onStartEyeBreak}
          sx={{
            px: 4,
            py: 1.2,
            borderRadius: '14px',
            fontWeight: 800,
            fontSize: '1rem',
            textTransform: 'none',
            bgcolor: '#047857',
            color: '#ffffff',
            boxShadow: '0 4px 20px rgba(4, 120, 87, 0.35)',
            '&:hover': { bgcolor: '#065f46' },
          }}
        >
          {lang === 'vi' ? 'Bắt đầu 20 giây thư giãn mắt' : 'Start 20s Eye Break'}
        </Button>
      )}

      {eyeBreaksCount > 0 && (
        <Typography variant="caption" sx={{ color: text('secondary', mode), display: 'block', mt: 2 }}>
          {lang === 'vi'
            ? `Hôm nay bạn đã thực hiện ${eyeBreaksCount} lần thư giãn mắt. Mắt bạn đang được chăm sóc rất tốt! ✨`
            : `Completed ${eyeBreaksCount} eye breaks today. Great eye hygiene! ✨`}
        </Typography>
      )}
    </Box>
  );
}

interface BreathingTimerCardProps {
  lang: Language;
  isDark: boolean;
  breathActive: boolean;
  breathPhase: BreathPhase;
  breathCountdown: number;
  breathCyclesCompleted: number;
  onToggleBreath: () => void;
}

export function BreathingTimerCard({
  lang,
  isDark,
  breathActive,
  breathPhase,
  breathCountdown,
  breathCyclesCompleted,
  onToggleBreath,
}: BreathingTimerCardProps) {
  const mode = isDark ? 'dark' : 'light';
  const info = semantic('info', mode);

  return (
    <Box
      sx={{
        p: { xs: 2.2, sm: 3 },
        borderRadius: '20px',
        background: 'radial-gradient(circle at 50% 20%, rgba(56, 189, 248, 0.15), rgba(15, 23, 42, 0.6))',
        border: `1px solid ${info.border}`,
        boxShadow: '0 8px 30px rgba(0, 0, 0, 0.3)',
        textAlign: 'center',
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
      }}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 1, mb: 1 }}>
        <BreatheIcon sx={{ color: info.text, fontSize: '1.8rem' }} />
        <Typography variant="h6" sx={{ fontWeight: 800, color: text('primary', mode) }}>
          {lang === 'vi' ? 'Kỹ Thuật Thở 4-7-8 Xua Tan Căng Thẳng' : '4-7-8 Relaxing Breath Technique'}
        </Typography>
      </Box>

      <Typography variant="body2" sx={{ color: text('secondary', mode), maxWidth: 540, mx: 'auto', mb: 3 }}>
        {lang === 'vi'
          ? 'Phương pháp từ Tiến sĩ Andrew Weil: Kích hoạt hệ thần kinh phó giao cảm, hạ nhịp tim và làm dịu ngay cơn bốc hỏa, stress công việc.'
          : 'Dr. Andrew Weil method: Activates parasympathetic nervous system, lowering heart rate and soothing workday stress.'}
      </Typography>

      <Box sx={{ my: 2 }}>
        <Box
          sx={{
            width: breathPhase === 'inhale' || breathPhase === 'hold' ? 140 : 100,
            height: breathPhase === 'inhale' || breathPhase === 'hold' ? 140 : 100,
            borderRadius: '50%',
            mx: 'auto',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            background:
              breathPhase === 'inhale'
                ? 'rgba(56, 189, 248, 0.25)'
                : breathPhase === 'hold'
                  ? 'rgba(251, 191, 36, 0.25)'
                  : 'rgba(52, 211, 153, 0.25)',
            border: `3px solid ${
              breathPhase === 'inhale' ? '#38bdf8' : breathPhase === 'hold' ? '#fbbf24' : '#34d399'
            }`,
            boxShadow: `0 0 30px ${
              breathPhase === 'inhale'
                ? 'rgba(56, 189, 248, 0.5)'
                : breathPhase === 'hold'
                  ? 'rgba(251, 191, 36, 0.5)'
                  : 'rgba(52, 211, 153, 0.5)'
            }`,
            transition: 'all 0.8s cubic-bezier(0.4, 0, 0.2, 1)',
            '@media (prefers-reduced-motion: reduce)': { transition: 'none' },
          }}
        >
          <Typography variant="h3" sx={{ fontWeight: 900, color: '#ffffff', lineHeight: 1 }}>
            {breathCountdown}s
          </Typography>
          <Typography variant="caption" sx={{ color: '#ffffff', fontWeight: 800, mt: 0.5, fontSize: '0.75rem' }}>
            {breathPhase === 'inhale'
              ? lang === 'vi'
                ? 'HÍT VÀO (4s)'
                : 'INHALE'
              : breathPhase === 'hold'
                ? lang === 'vi'
                  ? 'GIỮ HƠI (7s)'
                  : 'HOLD'
                : lang === 'vi'
                  ? 'THỞ RA CHẬM (8s)'
                  : 'EXHALE'}
          </Typography>
        </Box>
      </Box>

      <Button
        variant="contained"
        size="large"
        startIcon={breathActive ? <StopIcon /> : <PlayIcon />}
        onClick={onToggleBreath}
        sx={{
          px: 4,
          py: 1.2,
          borderRadius: '14px',
          fontWeight: 800,
          fontSize: '1rem',
          textTransform: 'none',
          bgcolor: breathActive ? '#b91c1c' : '#0369a1',
          color: '#ffffff',
          boxShadow: '0 4px 20px rgba(2, 132, 199, 0.35)',
          '&:hover': { bgcolor: breathActive ? '#991b1b' : '#075985' },
        }}
      >
        {breathActive
          ? lang === 'vi'
            ? 'Dừng bài tập thở'
            : 'Stop Breathing'
          : lang === 'vi'
            ? 'Bắt đầu bài thở 4-7-8'
            : 'Start 4-7-8 Breathing'}
      </Button>

      {breathCyclesCompleted > 0 && (
        <Typography variant="caption" sx={{ color: text('secondary', mode), display: 'block', mt: 2 }}>
          {lang === 'vi'
            ? `Đã hoàn tất ${breathCyclesCompleted} chu kỳ thở sâu. Tâm trí bạn đang trở nên sáng suốt và bình tĩnh hơn!`
            : `Completed ${breathCyclesCompleted} breathing cycles. Mind is now peaceful and centered!`}
        </Typography>
      )}
    </Box>
  );
}
