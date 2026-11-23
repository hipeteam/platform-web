import { useState, useEffect, useRef } from 'react';
import {
  Box,
  Typography,
  useTheme,
  Button,
  Paper,
  Chip,
  LinearProgress,
  Tooltip,
  IconButton,
} from '@mui/material';
import {
  Visibility as EyeIcon,
  Air as BreatheIcon,
  SelfImprovement as StretchIcon,
  AirlineSeatReclineNormal as PostureIcon,
  PlayArrow as PlayIcon,
  Stop as StopIcon,
  NotificationsActive as AlertIcon,
  FitnessCenter as ErgonomicsIcon,
  Refresh as RefreshIcon,
} from '@mui/icons-material';
import { Language } from '../../types/daylight.types';
import { getTodayKey } from '../../services/waterTrackerService';
import { semantic, text } from '@/lib/design-tokens';

interface EyeErgoViewProps {
  lang: Language;
}

type HealthSubMode = 'eye' | 'breathing' | 'stretch' | 'posture';

const playGentleBell = (frequency: number = 528) => {
  try {
    const AudioContextClass =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextClass) return;
    const ctx = new AudioContextClass();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(frequency, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(frequency * 1.5, ctx.currentTime + 0.5);

    gain.gain.setValueAtTime(0.12, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 1.2);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 1.25);
    setTimeout(() => {
      try {
        void ctx.close();
      } catch {
        // ignore
      }
    }, 1350);
  } catch {
    // Ignore audio permission errors
  }
};

export const EyeErgoView: React.FC<EyeErgoViewProps> = ({ lang }) => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const [activeMode, setActiveMode] = useState<HealthSubMode>('eye');

  // 1. Eye 20-20-20 State
  const [eyeSecondsLeft, setEyeSecondsLeft] = useState<number>(0);
  const [eyeBreaksCount, setEyeBreaksCount] = useState<number>(() => {
    try {
      const raw = localStorage.getItem('daylight_eye_breaks_today');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed.date === getTodayKey()) {
          return parsed.count || 0;
        }
      }
    } catch {
      // ignore
    }
    return 0;
  });

  // 2. 4-7-8 Deep Breathing State (Inhale 4s -> Hold 7s -> Exhale 8s)
  const [breathActive, setBreathActive] = useState<boolean>(false);
  const [breathPhase, setBreathPhase] = useState<'inhale' | 'hold' | 'exhale'>('inhale');
  const [breathCountdown, setBreathCountdown] = useState<number>(4);
  const [breathCyclesCompleted, setBreathCyclesCompleted] = useState<number>(0);

  // 3. Desk Stretches State (6 quick desk stretch steps)
  const [stretchIndex, setStretchIndex] = useState<number>(0);

  // -------------------------------------------------------------
  // Timers
  // -------------------------------------------------------------
  const eyeTimerRef = useRef<number | null>(null);

  // Eye 20-20-20 countdown
  useEffect(() => {
    if (eyeSecondsLeft > 0) {
      eyeTimerRef.current = window.setTimeout(() => {
        setEyeSecondsLeft((prev) => {
          if (prev <= 1) {
            playGentleBell(659);
            const nextCount = eyeBreaksCount + 1;
            setEyeBreaksCount(nextCount);
            try {
              localStorage.setItem(
                'daylight_eye_breaks_today',
                JSON.stringify({ date: getTodayKey(), count: nextCount })
              );
            } catch {
              // ignore
            }
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => {
      if (eyeTimerRef.current) clearTimeout(eyeTimerRef.current);
    };
  }, [eyeSecondsLeft, eyeBreaksCount]);

  // 4-7-8 Breathing Loop
  useEffect(() => {
    let breathTimer: number;
    if (breathActive) {
      breathTimer = window.setTimeout(() => {
        if (breathCountdown <= 1) {
          if (breathPhase === 'inhale') {
            setBreathPhase('hold');
            setBreathCountdown(7);
            playGentleBell(432);
          } else if (breathPhase === 'hold') {
            setBreathPhase('exhale');
            setBreathCountdown(8);
            playGentleBell(396);
          } else {
            setBreathPhase('inhale');
            setBreathCountdown(4);
            setBreathCyclesCompleted((c) => c + 1);
            playGentleBell(528);
          }
        } else {
          setBreathCountdown((prev) => prev - 1);
        }
      }, 1000);
    }
    return () => clearTimeout(breathTimer);
  }, [breathActive, breathPhase, breathCountdown]);

  const toggleBreath = () => {
    if (breathActive) {
      setBreathActive(false);
      setBreathPhase('inhale');
      setBreathCountdown(4);
    } else {
      setBreathActive(true);
      setBreathPhase('inhale');
      setBreathCountdown(4);
      playGentleBell(528);
    }
  };

  // Stretch routines
  const STRETCHES = [
    {
      titleVi: '1. Nghiêng Cổ Nhẹ Nhàng',
      titleEn: '1. Gentle Neck Side Tilt',
      descVi: 'Nghiêng đầu sang phải 10s rồi sang trái 10s. Giải tỏa áp lực cơ thang sau gáy.',
      descEn: 'Tilt head slowly right for 10s, then left. Relieves trapezoid muscle tension.',
      icon: '🧘',
      target: 'Cổ & Vai (Neck & Traps)',
    },
    {
      titleVi: '2. Xoay Tròn Bả Vai',
      titleEn: '2. Shoulder Blade Circles',
      descVi: 'Xoay tròn hai vai về phía sau 5 vòng thật chậm rãi, mở rộng lồng ngực.',
      descEn: 'Roll both shoulders backwards in 5 slow circles, expanding your chest.',
      icon: '🔄',
      target: 'Bả vai & Khớp ngực (Shoulders & Chest)',
    },
    {
      titleVi: '3. Giãn Cổ Tay Dân Gõ Phím',
      titleEn: '3. Typing Wrist Extension',
      descVi: 'Duỗi thẳng cánh tay, dùng tay còn lại kéo nhẹ các ngón tay về sau trong 15s để chống hội chứng ống cổ tay.',
      descEn: 'Extend arm forward, gently pull fingers backward for 15s to prevent carpal tunnel syndrome.',
      icon: '🖐️',
      target: 'Cổ tay & Ngón tay (Wrists & Forearms)',
    },
    {
      titleVi: '4. Vặn Mình Khử Mỏi Thắt Lưng',
      titleEn: '4. Seated Torso Twist',
      descVi: 'Ngồi thẳng lưng trên ghế, xoay thân trên sang phải bám vào thành ghế 10s rồi đổi bên.',
      descEn: 'Sit tall, gently twist torso right holding chair back for 10s, then repeat left.',
      icon: '🪑',
      target: 'Thắt lưng & Cột sống (Lower Back & Spine)',
    },
    {
      titleVi: '5. Nhón Gót Chân Chống Máu Đông',
      titleEn: '5. Seated Calf Raises',
      descVi: 'Nhấc cao gót chân giữ 3 giây rồi hạ xuống. Lặp lại 15 lần để kích thích tuần hoàn tĩnh mạch chân.',
      descEn: 'Lift heels high, hold 3s and lower. Repeat 15 times to stimulate leg blood flow.',
      icon: '🦶',
      target: 'Bắp chân & Tĩnh mạch (Calves & Veins)',
    },
  ];

  return (
    <Box sx={{ p: { xs: 2, sm: 2.2 }, height: '100%', display: 'flex', flexDirection: 'column' }}>
      {/* Header with Title and Mode Badges */}
      <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', mb: 2, flexWrap: 'nowrap', gap: 1.5 }}>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
            <Typography variant="subtitle1" sx={{ fontWeight: 800, color: isDark ? '#ffffff' : '#0f172a', letterSpacing: '-0.01em', display: 'flex', alignItems: 'center', gap: 0.8 }}>
              <ErgonomicsIcon sx={{ color: '#34d399', fontSize: '1.25rem' }} />
              {lang === 'vi' ? 'Trạm Phục Hồi Sức Khỏe Công Sở' : 'Desk Wellness & Recovery Hub'}
            </Typography>
            <Chip
              label={
                activeMode === 'eye'
                  ? (lang === 'vi' ? 'Quy Tắc 20-20-20' : '20-20-20 Rule')
                  : activeMode === 'breathing'
                  ? (lang === 'vi' ? 'Hít Thở 4-7-8' : '4-7-8 Breath')
                  : activeMode === 'stretch'
                  ? (lang === 'vi' ? 'Giãn Cơ Tại Ghế' : 'Desk Stretches')
                  : (lang === 'vi' ? 'Chuẩn Công Thái Học' : 'Ergonomics')
              }
              size="small"
              sx={{
                bgcolor: semantic('success', isDark ? 'dark' : 'light').bg,
                border: `1px solid ${semantic('success', isDark ? 'dark' : 'light').border}`,
                color: semantic('success', isDark ? 'dark' : 'light').text,
                fontWeight: 800,
                fontSize: '0.72rem',
              }}
            />
          </Box>
          <Typography variant="caption" sx={{ color: isDark ? '#94a3b8' : '#475569', display: 'block', whiteSpace: { sm: 'nowrap' }, overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {lang === 'vi'
              ? 'Bảo vệ thị lực, giảm căng, và buông mỏi cổ vai khi ngồi máy lâu.'
              : 'Protect your eyes and ease neck and shoulder stiffness after a long time at a screen.'}
          </Typography>
        </Box>
        <Tooltip title={lang === 'vi' ? 'Đặt lại số lần nghỉ mắt hôm nay' : 'Reset eye breaks count'}>
          <IconButton
            size="small"
            onClick={() => {
              setEyeBreaksCount(0);
              localStorage.setItem('daylight_eye_breaks_today', '0');
            }}
            sx={{
              color: isDark ? '#94a3b8' : '#64748b',
              bgcolor: isDark ? 'rgba(255, 255, 255, 0.05)' : 'rgba(15, 23, 42, 0.05)',
              borderRadius: '8px',
              p: 0.8,
              '&:hover': { color: '#f87171', bgcolor: 'rgba(239, 68, 68, 0.15)' },
            }}
          >
            <RefreshIcon fontSize="small" />
          </IconButton>
        </Tooltip>
      </Box>

      {/* Wellness Mode Quick Pill Buttons (Không dùng Tabs) */}
      <Box sx={{ mb: 2.5, display: 'flex', flexWrap: 'wrap', gap: 1 }}>
        {[
          {
            key: 'eye' as const,
            icon: <EyeIcon sx={{ fontSize: '1.05rem' }} />,
            label: lang === 'vi' ? 'Nghỉ Mắt 20-20-20' : 'Eye Care (20-20-20)',
            color: '#34d399',
            activeBg: 'rgba(52, 211, 153, 0.18)',
          },
          {
            key: 'breathing' as const,
            icon: <BreatheIcon sx={{ fontSize: '1.05rem' }} />,
            label: lang === 'vi' ? 'Hít Thở 4-7-8' : '4-7-8 Breath',
            color: '#38bdf8',
            activeBg: 'rgba(56, 189, 248, 0.18)',
          },
          {
            key: 'stretch' as const,
            icon: <StretchIcon sx={{ fontSize: '1.05rem' }} />,
            label: lang === 'vi' ? 'Giãn Cơ Tại Ghế' : 'Desk Stretches',
            color: '#f59e0b',
            activeBg: 'rgba(245, 158, 11, 0.18)',
          },
          {
            key: 'posture' as const,
            icon: <PostureIcon sx={{ fontSize: '1.05rem' }} />,
            label: lang === 'vi' ? 'Công Thái Học' : 'Ergonomics',
            color: '#c084fc',
            activeBg: 'rgba(168, 85, 247, 0.18)',
          },
        ].map((item) => {
          const isActive = activeMode === item.key;
          return (
            <Button
              key={item.key}
              onClick={() => setActiveMode(item.key)}
              startIcon={item.icon}
              size="small"
              sx={{
                py: 0.6,
                px: { xs: 1.2, sm: 1.5 },
                fontWeight: 700,
                fontSize: '0.78rem',
                whiteSpace: 'nowrap',
                textTransform: 'none',
                borderRadius: '12px',
                border: `1px solid ${isActive ? item.color : (isDark ? 'rgba(255, 255, 255, 0.08)' : '#cbd5e1')}`,
                bgcolor: isActive ? item.activeBg : (isDark ? 'rgba(255, 255, 255, 0.03)' : '#f8fafc'),
                color: isActive ? item.color : (isDark ? '#94a3b8' : '#475569'),
                boxShadow: isActive ? `0 0 16px ${item.activeBg}` : 'none',
                transition: 'all 0.2s ease',
                '&:hover': {
                  bgcolor: isActive ? item.activeBg : 'rgba(255, 255, 255, 0.07)',
                  borderColor: item.color,
                },
              }}
            >
              {item.label}
            </Button>
          );
        })}
      </Box>

      {/* ------------------------------------------------------------- */}
      {/* MODE 1: 20-20-20 EYE CARE */}
      {/* ------------------------------------------------------------- */}
      {activeMode === 'eye' && (
        <Box
          sx={{
            p: { xs: 2.2, sm: 3 },
            borderRadius: '20px',
            background: 'radial-gradient(circle at 50% 20%, rgba(52, 211, 153, 0.15), rgba(15, 23, 42, 0.6))',
            border: '1px solid rgba(52, 211, 153, 0.25)',
            boxShadow: '0 8px 30px rgba(0, 0, 0, 0.3)',
            textAlign: 'center',
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 1, mb: 1 }}>
            <EyeIcon sx={{ color: '#34d399', fontSize: '1.8rem' }} />
            <Typography variant="h6" sx={{ fontWeight: 800, color: isDark ? '#ffffff' : '#0f172a' }}>
              {lang === 'vi' ? 'Quy Tắc 20-20-20 Phục Hồi Mắt' : 'The 20-20-20 Golden Rule'}
            </Typography>
          </Box>

          <Typography variant="body2" sx={{ color: text('secondary', isDark ? 'dark' : 'light'), maxWidth: 540, mx: 'auto', mb: 3 }}>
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
              <Typography variant="body2" sx={{ color: '#34d399', fontWeight: 700, mt: 2 }}>
                {lang === 'vi' ? '👀 Thả lỏng mi mắt, chớp nhẹ nhàng và hít thở sâu...' : '👀 Soften your eyelids, blink gently, and breathe deeply...'}
              </Typography>
            </Box>
          ) : (
            <Button
              variant="contained"
              size="large"
              startIcon={<PlayIcon />}
              onClick={() => {
                setEyeSecondsLeft(20);
                playGentleBell(528);
              }}
              sx={{
                px: 4,
                py: 1.2,
                borderRadius: '14px',
                fontWeight: 800,
                fontSize: '1rem',
                textTransform: 'none',
                bgcolor: '#10b981',
                color: '#ffffff',
                boxShadow: '0 4px 20px rgba(16, 185, 129, 0.35)',
                '&:hover': { bgcolor: '#059669' },
              }}
            >
              {lang === 'vi' ? 'Bắt đầu 20 giây thư giãn mắt' : 'Start 20s Eye Break'}
            </Button>
          )}

          {eyeBreaksCount > 0 && (
            <Typography variant="caption" sx={{ color: '#94a3b8', display: 'block', mt: 2 }}>
              {lang === 'vi'
                ? `Hôm nay bạn đã thực hiện ${eyeBreaksCount} lần thư giãn mắt. Mắt bạn đang được chăm sóc rất tốt! ✨`
                : `Completed ${eyeBreaksCount} eye breaks today. Great eye hygiene! ✨`}
            </Typography>
          )}
        </Box>
      )}

      {/* ------------------------------------------------------------- */}
      {/* MODE 2: 4-7-8 CALMING BREATH */}
      {/* ------------------------------------------------------------- */}
      {activeMode === 'breathing' && (
        <Box
          sx={{
            p: { xs: 2.2, sm: 3 },
            borderRadius: '20px',
            background: 'radial-gradient(circle at 50% 20%, rgba(56, 189, 248, 0.15), rgba(15, 23, 42, 0.6))',
            border: '1px solid rgba(56, 189, 248, 0.25)',
            boxShadow: '0 8px 30px rgba(0, 0, 0, 0.3)',
            textAlign: 'center',
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 1, mb: 1 }}>
            <BreatheIcon sx={{ color: '#38bdf8', fontSize: '1.8rem' }} />
            <Typography variant="h6" sx={{ fontWeight: 800, color: isDark ? '#ffffff' : '#0f172a' }}>
              {lang === 'vi' ? 'Kỹ Thuật Thở 4-7-8 Xua Tan Căng Thẳng' : '4-7-8 Relaxing Breath Technique'}
            </Typography>
          </Box>

          <Typography variant="body2" sx={{ color: text('secondary', isDark ? 'dark' : 'light'), maxWidth: 540, mx: 'auto', mb: 3 }}>
            {lang === 'vi'
              ? 'Phương pháp từ Tiến sĩ Andrew Weil: Kích hoạt hệ thần kinh phó giao cảm, hạ nhịp tim và làm dịu ngay cơn bốc hỏa, stress công việc.'
              : 'Dr. Andrew Weil method: Activates parasympathetic nervous system, lowering heart rate and soothing workday stress.'}
          </Typography>

          {/* Animated Breath Bubble */}
          <Box sx={{ my: 2 }}>
            <Box
              sx={{
                width: breathPhase === 'inhale' ? 140 : breathPhase === 'hold' ? 140 : 100,
                height: breathPhase === 'inhale' ? 140 : breathPhase === 'hold' ? 140 : 100,
                borderRadius: '50%',
                mx: 'auto',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                background: breathPhase === 'inhale'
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
              }}
            >
              <Typography variant="h3" sx={{ fontWeight: 900, color: '#ffffff', lineHeight: 1 }}>
                {breathCountdown}s
              </Typography>
              <Typography variant="caption" sx={{ color: '#ffffff', fontWeight: 800, mt: 0.5, fontSize: '0.75rem' }}>
                {breathPhase === 'inhale'
                  ? (lang === 'vi' ? 'HÍT VÀO (4s)' : 'INHALE')
                  : breathPhase === 'hold'
                  ? (lang === 'vi' ? 'GIỮ HƠI (7s)' : 'HOLD')
                  : (lang === 'vi' ? 'THỞ RA CHẬM (8s)' : 'EXHALE')}
              </Typography>
            </Box>
          </Box>

          <Button
            variant="contained"
            size="large"
            startIcon={breathActive ? <StopIcon /> : <PlayIcon />}
            onClick={toggleBreath}
            sx={{
              px: 4,
              py: 1.2,
              borderRadius: '14px',
              fontWeight: 800,
              fontSize: '1rem',
              textTransform: 'none',
              bgcolor: breathActive ? '#ef4444' : '#0284c7',
              color: '#ffffff',
              boxShadow: '0 4px 20px rgba(2, 132, 199, 0.35)',
              '&:hover': { bgcolor: breathActive ? '#dc2626' : '#0369a1' },
            }}
          >
            {breathActive
              ? (lang === 'vi' ? 'Dừng bài tập thở' : 'Stop Breathing')
              : (lang === 'vi' ? 'Bắt đầu bài thở 4-7-8' : 'Start 4-7-8 Breathing')}
          </Button>

          {breathCyclesCompleted > 0 && (
            <Typography variant="caption" sx={{ color: '#94a3b8', display: 'block', mt: 2 }}>
              {lang === 'vi'
                ? `Đã hoàn tất ${breathCyclesCompleted} chu kỳ thở sâu. Tâm trí bạn đang trở nên sáng suốt và bình tĩnh hơn!`
                : `Completed ${breathCyclesCompleted} breathing cycles. Mind is now peaceful and centered!`}
            </Typography>
          )}
        </Box>
      )}

      {/* ------------------------------------------------------------- */}
      {/* MODE 3: DESK STRETCHES CAROUSEL */}
      {/* ------------------------------------------------------------- */}
      {activeMode === 'stretch' && (
        <Box
          sx={{
            p: { xs: 2.2, sm: 3 },
            borderRadius: '20px',
            background: 'radial-gradient(circle at 50% 20%, rgba(245, 158, 11, 0.15), rgba(15, 23, 42, 0.6))',
            border: '1px solid rgba(245, 158, 11, 0.25)',
            boxShadow: '0 8px 30px rgba(0, 0, 0, 0.3)',
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2, flexWrap: 'wrap', gap: 1 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <Typography variant="h4">{STRETCHES[stretchIndex].icon}</Typography>
              <Box>
                <Typography variant="subtitle1" sx={{ fontWeight: 800, color: isDark ? '#ffffff' : '#0f172a' }}>
                  {lang === 'vi' ? STRETCHES[stretchIndex].titleVi : STRETCHES[stretchIndex].titleEn}
                </Typography>
                <Typography variant="caption" sx={{ color: '#f59e0b', fontWeight: 700 }}>
                  {lang === 'vi' ? `Nhóm cơ: ${STRETCHES[stretchIndex].target}` : `Target: ${STRETCHES[stretchIndex].target}`}
                </Typography>
              </Box>
            </Box>
            <Chip
              label={`${stretchIndex + 1} / ${STRETCHES.length}`}
              size="small"
              sx={{ bgcolor: 'rgba(245, 158, 11, 0.2)', color: '#fbbf24', fontWeight: 800 }}
            />
          </Box>

          <Typography variant="body2" sx={{ color: '#cbd5e1', mb: 3, minHeight: '44px', lineHeight: 1.6 }}>
            {lang === 'vi' ? STRETCHES[stretchIndex].descVi : STRETCHES[stretchIndex].descEn}
          </Typography>

          <LinearProgress
            variant="determinate"
            value={((stretchIndex + 1) / STRETCHES.length) * 100}
            sx={{
              height: 6,
              borderRadius: 3,
              backgroundColor: 'rgba(255, 255, 255, 0.1)',
              mb: 2.5,
              '& .MuiLinearProgress-bar': {
                background: 'linear-gradient(90deg, #f59e0b, #eab308)',
              },
            }}
          />

          <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 1.5 }}>
            <Button
              variant="outlined"
              disabled={stretchIndex === 0}
              onClick={() => setStretchIndex((i) => i - 1)}
              sx={{
                flex: 1,
                borderRadius: '10px',
                borderColor: isDark ? 'rgba(255, 255, 255, 0.2)' : '#cbd5e1',
                color: isDark ? '#ffffff' : '#0f172a',
                textTransform: 'none',
                fontWeight: 700,
              }}
            >
              {lang === 'vi' ? 'Bài trước' : 'Previous'}
            </Button>
            <Button
              variant="contained"
              onClick={() => {
                if (stretchIndex < STRETCHES.length - 1) {
                  setStretchIndex((i) => i + 1);
                } else {
                  setStretchIndex(0);
                  playGentleBell(528);
                }
              }}
              sx={{
                flex: 1,
                borderRadius: '10px',
                bgcolor: '#f59e0b',
                color: '#0f172a',
                textTransform: 'none',
                fontWeight: 800,
                '&:hover': { bgcolor: '#d97706', color: '#ffffff' },
              }}
            >
              {stretchIndex < STRETCHES.length - 1
                ? (lang === 'vi' ? 'Bài tiếp theo →' : 'Next Stretch →')
                : (lang === 'vi' ? 'Hoàn thành vòng tập 🎉' : 'Complete Routine 🎉')}
            </Button>
          </Box>
        </Box>
      )}

      {/* ------------------------------------------------------------- */}
      {/* MODE 4: ERGONOMICS CHECKLIST */}
      {/* ------------------------------------------------------------- */}
      {activeMode === 'posture' && (
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', sm: 'repeat(3, 1fr)' },
            gap: 1.5,
            flex: 1,
          }}
        >
          <Paper
            elevation={0}
            sx={{
              p: 2,
              borderRadius: '16px',
              bgcolor: isDark ? 'rgba(255, 255, 255, 0.03)' : '#f8fafc',
              border: isDark ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid #e2e8f0',
            }}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
              <PostureIcon sx={{ color: '#38bdf8', fontSize: '1.25rem' }} />
              <Typography variant="subtitle2" sx={{ fontWeight: 800, color: isDark ? '#ffffff' : '#0f172a' }}>
                {lang === 'vi' ? 'Tầm nhìn màn hình' : 'Screen Level'}
              </Typography>
            </Box>
            <Typography variant="caption" sx={{ color: isDark ? '#94a3b8' : '#475569', display: 'block', lineHeight: 1.5 }}>
              {lang === 'vi'
                ? 'Mép trên màn hình ngang tầm mắt, cách mặt 50-70cm (một cánh tay). Giữ cổ thẳng, không cúi gục.'
                : 'Top edge of monitor aligned with eye level, 50-70cm away. Keep head balanced without forward tilt.'}
            </Typography>
          </Paper>

          <Paper
            elevation={0}
            sx={{
              p: 2,
              borderRadius: '16px',
              bgcolor: isDark ? 'rgba(255, 255, 255, 0.03)' : '#f8fafc',
              border: isDark ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid #e2e8f0',
            }}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
              <StretchIcon sx={{ color: '#f59e0b', fontSize: '1.25rem' }} />
              <Typography variant="subtitle2" sx={{ fontWeight: 800, color: isDark ? '#ffffff' : '#0f172a' }}>
                {lang === 'vi' ? 'Góc khuỷu tay 90°' : '90° Elbow Angle'}
              </Typography>
            </Box>
            <Typography variant="caption" sx={{ color: isDark ? '#94a3b8' : '#475569', display: 'block', lineHeight: 1.5 }}>
              {lang === 'vi'
                ? 'Bàn phím và chuột đặt ngang tầm khuỷu tay. Cẳng tay song song mặt đất để ngừa tê mỏi khớp cổ tay.'
                : 'Keyboard & mouse at elbow height. Forearms parallel to desk to relieve wrist pressure.'}
            </Typography>
          </Paper>

          <Paper
            elevation={0}
            sx={{
              p: 2,
              borderRadius: '16px',
              bgcolor: isDark ? 'rgba(255, 255, 255, 0.03)' : '#f8fafc',
              border: isDark ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid #e2e8f0',
            }}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
              <AlertIcon sx={{ color: '#a855f7', fontSize: '1.25rem' }} />
              <Typography variant="subtitle2" sx={{ fontWeight: 800, color: isDark ? '#ffffff' : '#0f172a' }}>
                {lang === 'vi' ? 'Bàn chân chạm sàn' : 'Feet Flat on Floor'}
              </Typography>
            </Box>
            <Typography variant="caption" sx={{ color: isDark ? '#94a3b8' : '#475569', display: 'block', lineHeight: 1.5 }}>
              {lang === 'vi'
                ? 'Hai bàn chân đặt phẳng trên sàn (hoặc kê bệ chân), đùi vuông góc bắp chân giúp máu lưu thông về tim trơn tru.'
                : 'Both feet flat on floor or footrest. Knees at 90° to ensure unobstructed blood return.'}
            </Typography>
          </Paper>
        </Box>
      )}
    </Box>
  );
};
