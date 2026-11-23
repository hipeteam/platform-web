import { useState, useEffect, useRef, useCallback } from 'react';
import {
  Box,
  Typography,
  useTheme,
  Button,
  Chip,
  Tooltip,
  IconButton,
} from '@mui/material';
import {
  Visibility as EyeIcon,
  Air as BreatheIcon,
  SelfImprovement as StretchIcon,
  AirlineSeatReclineNormal as PostureIcon,
  FitnessCenter as ErgonomicsIcon,
  Refresh as RefreshIcon,
} from '@mui/icons-material';
import type { Language } from '../../types/daylight.types';
import { getTodayKey } from '../../services/waterTrackerService';
import { borderTokens, semantic, surface, text } from '@/lib/design-tokens';
import {
  STRETCHES,
  nextBreathTransition,
  playGentleBell,
  type BreathPhase,
  type HealthSubMode,
} from './eye-ergo/eyeErgoUtils';
import { BreathingTimerCard, EyeCareTimerCard } from './eye-ergo/EyeErgoTimerCard';
import {
  ErgonomicsChecklistPanel,
  StretchCarouselPanel,
} from './eye-ergo/EyeErgoExercisesPanel';

interface EyeErgoViewProps {
  lang: Language;
}

export const EyeErgoView: React.FC<EyeErgoViewProps> = ({ lang }) => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const mode = isDark ? 'dark' : 'light';
  const [activeMode, setActiveMode] = useState<HealthSubMode>('eye');

  // 1. Eye 20-20-20 State
  const [eyeSecondsLeft, setEyeSecondsLeft] = useState<number>(0);
  const [eyeBreaksCount, setEyeBreaksCount] = useState<number>(() => {
    try {
      const raw = localStorage.getItem('daylight_eye_breaks_today');
      if (raw) {
        const parsed = JSON.parse(raw) as { date?: string; count?: number };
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
  const [breathPhase, setBreathPhase] = useState<BreathPhase>('inhale');
  const [breathCountdown, setBreathCountdown] = useState<number>(4);
  const [breathCyclesCompleted, setBreathCyclesCompleted] = useState<number>(0);

  // 3. Desk Stretches State
  const [stretchIndex, setStretchIndex] = useState<number>(0);

  // Track audio cleanups so unmount closes any active AudioContext/timers cleanly
  const audioCleanupsRef = useRef<Set<() => void>>(new Set());

  const triggerBell = useCallback((frequency: number) => {
    const cleanup = playGentleBell(frequency);
    audioCleanupsRef.current.add(cleanup);
  }, []);

  useEffect(() => {
    const cleanups = audioCleanupsRef.current;
    return () => {
      for (const cleanup of cleanups) {
        cleanup();
      }
      cleanups.clear();
    };
  }, []);

  // Eye 20-20-20 countdown
  useEffect(() => {
    if (eyeSecondsLeft <= 0) return;
    const timerId = window.setTimeout(() => {
      setEyeSecondsLeft((prev) => {
        if (prev <= 1) {
          triggerBell(659);
          setEyeBreaksCount((currentCount) => {
            const nextCount = currentCount + 1;
            try {
              localStorage.setItem(
                'daylight_eye_breaks_today',
                JSON.stringify({ date: getTodayKey(), count: nextCount }),
              );
            } catch {
              // ignore
            }
            return nextCount;
          });
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearTimeout(timerId);
  }, [eyeSecondsLeft, triggerBell]);

  // 4-7-8 Breathing Loop
  useEffect(() => {
    if (!breathActive) return;
    const timerId = window.setTimeout(() => {
      if (breathCountdown <= 1) {
        const next = nextBreathTransition(breathPhase);
        setBreathPhase(next.phase);
        setBreathCountdown(next.seconds);
        if (next.cycleCompleted) {
          setBreathCyclesCompleted((c) => c + 1);
        }
        triggerBell(next.bellFrequency);
      } else {
        setBreathCountdown((prev) => prev - 1);
      }
    }, 1000);
    return () => window.clearTimeout(timerId);
  }, [breathActive, breathPhase, breathCountdown, triggerBell]);

  const toggleBreath = () => {
    if (breathActive) {
      setBreathActive(false);
      setBreathPhase('inhale');
      setBreathCountdown(4);
    } else {
      setBreathActive(true);
      setBreathPhase('inhale');
      setBreathCountdown(4);
      triggerBell(528);
    }
  };

  const handleResetEyeBreaks = () => {
    setEyeBreaksCount(0);
    try {
      localStorage.setItem('daylight_eye_breaks_today', '0');
    } catch {
      // ignore
    }
  };

  const success = semantic('success', mode);

  const modeItems: Array<{
    key: HealthSubMode;
    icon: React.ReactElement;
    label: string;
    color: string;
    activeBg: string;
  }> = [
    {
      key: 'eye',
      icon: <EyeIcon sx={{ fontSize: '1.05rem' }} />,
      label: lang === 'vi' ? 'Nghỉ Mắt 20-20-20' : 'Eye Care (20-20-20)',
      color: success.text,
      activeBg: success.bg,
    },
    {
      key: 'breathing',
      icon: <BreatheIcon sx={{ fontSize: '1.05rem' }} />,
      label: lang === 'vi' ? 'Hít Thở 4-7-8' : '4-7-8 Breath',
      color: semantic('info', mode).text,
      activeBg: semantic('info', mode).bg,
    },
    {
      key: 'stretch',
      icon: <StretchIcon sx={{ fontSize: '1.05rem' }} />,
      label: lang === 'vi' ? 'Giãn Cơ Tại Ghế' : 'Desk Stretches',
      color: semantic('warning', mode).text,
      activeBg: semantic('warning', mode).bg,
    },
    {
      key: 'posture',
      icon: <PostureIcon sx={{ fontSize: '1.05rem' }} />,
      label: lang === 'vi' ? 'Công Thái Học' : 'Ergonomics',
      color: isDark ? '#c084fc' : '#7e22ce',
      activeBg: isDark ? 'rgba(168, 85, 247, 0.18)' : 'rgba(126, 34, 206, 0.1)',
    },
  ];

  return (
    <Box sx={{ p: { xs: 2, sm: 2.2 }, height: '100%', display: 'flex', flexDirection: 'column' }}>
      {/* Header with Title and Mode Badges */}
      <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', mb: 2, flexWrap: 'nowrap', gap: 1.5 }}>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
            <Typography
              variant="subtitle1"
              sx={{ fontWeight: 800, color: text('primary', mode), letterSpacing: '-0.01em', display: 'flex', alignItems: 'center', gap: 0.8 }}
            >
              <ErgonomicsIcon sx={{ color: success.text, fontSize: '1.25rem' }} />
              {lang === 'vi' ? 'Trạm Phục Hồi Sức Khỏe Công Sở' : 'Desk Wellness & Recovery Hub'}
            </Typography>
            <Chip
              label={
                activeMode === 'eye'
                  ? lang === 'vi'
                    ? 'Quy Tắc 20-20-20'
                    : '20-20-20 Rule'
                  : activeMode === 'breathing'
                    ? lang === 'vi'
                      ? 'Hít Thở 4-7-8'
                      : '4-7-8 Breath'
                    : activeMode === 'stretch'
                      ? lang === 'vi'
                        ? 'Giãn Cơ Tại Ghế'
                        : 'Desk Stretches'
                      : lang === 'vi'
                        ? 'Chuẩn Công Thái Học'
                        : 'Ergonomics'
              }
              size="small"
              sx={{
                bgcolor: success.bg,
                border: `1px solid ${success.border}`,
                color: success.text,
                fontWeight: 800,
                fontSize: '0.72rem',
              }}
            />
          </Box>
          <Typography
            variant="caption"
            sx={{ color: text('secondary', mode), display: 'block', whiteSpace: { sm: 'nowrap' }, overflow: 'hidden', textOverflow: 'ellipsis' }}
          >
            {lang === 'vi'
              ? 'Bảo vệ thị lực, giảm căng, và buông mỏi cổ vai khi ngồi máy lâu.'
              : 'Protect your eyes and ease neck and shoulder stiffness after a long time at a screen.'}
          </Typography>
        </Box>
        <Tooltip title={lang === 'vi' ? 'Đặt lại số lần nghỉ mắt hôm nay' : 'Reset eye breaks count'}>
          <IconButton
            size="small"
            aria-label={lang === 'vi' ? 'Đặt lại số lần nghỉ mắt hôm nay' : 'Reset eye breaks count'}
            onClick={handleResetEyeBreaks}
            sx={{
              color: text('secondary', mode),
              bgcolor: isDark ? 'rgba(255, 255, 255, 0.05)' : 'rgba(15, 23, 42, 0.05)',
              borderRadius: '8px',
              p: 0.8,
              '&:hover': { color: semantic('error', mode).text, bgcolor: semantic('error', mode).bg },
            }}
          >
            <RefreshIcon fontSize="small" />
          </IconButton>
        </Tooltip>
      </Box>

      {/* Wellness Mode Quick Pill Buttons */}
      <Box sx={{ mb: 2.5, display: 'flex', flexWrap: 'wrap', gap: 1 }}>
        {modeItems.map((item) => {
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
                border: `1px solid ${isActive ? item.color : borderTokens.default[mode]}`,
                bgcolor: isActive ? item.activeBg : isDark ? 'rgba(255, 255, 255, 0.03)' : surface('inset', 'light'),
                color: isActive ? item.color : text('secondary', mode),
                boxShadow: isActive ? `0 0 16px ${item.activeBg}` : 'none',
                transition: 'all 0.2s ease',
                '@media (prefers-reduced-motion: reduce)': { transition: 'none' },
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

      {activeMode === 'eye' && (
        <EyeCareTimerCard
          lang={lang}
          isDark={isDark}
          eyeSecondsLeft={eyeSecondsLeft}
          eyeBreaksCount={eyeBreaksCount}
          onStartEyeBreak={() => {
            setEyeSecondsLeft(20);
            triggerBell(528);
          }}
        />
      )}

      {activeMode === 'breathing' && (
        <BreathingTimerCard
          lang={lang}
          isDark={isDark}
          breathActive={breathActive}
          breathPhase={breathPhase}
          breathCountdown={breathCountdown}
          breathCyclesCompleted={breathCyclesCompleted}
          onToggleBreath={toggleBreath}
        />
      )}

      {activeMode === 'stretch' && (
        <StretchCarouselPanel
          lang={lang}
          isDark={isDark}
          stretchIndex={stretchIndex}
          onPrev={() => setStretchIndex((i) => Math.max(0, i - 1))}
          onNext={() => {
            if (stretchIndex < STRETCHES.length - 1) {
              setStretchIndex((i) => i + 1);
            } else {
              setStretchIndex(0);
              triggerBell(528);
            }
          }}
        />
      )}

      {activeMode === 'posture' && <ErgonomicsChecklistPanel lang={lang} isDark={isDark} />}
    </Box>
  );
};
