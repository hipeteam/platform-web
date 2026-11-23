import { Box, Button, Chip, LinearProgress, Paper, Typography } from '@mui/material';
import {
  SelfImprovement as StretchIcon,
  AirlineSeatReclineNormal as PostureIcon,
  NotificationsActive as AlertIcon,
} from '@mui/icons-material';
import type { Language } from '../../../types/daylight.types';
import { STRETCHES } from './eyeErgoUtils';
import { borderTokens, semantic, surface, text } from '@/lib/design-tokens';

interface StretchCarouselPanelProps {
  lang: Language;
  isDark: boolean;
  stretchIndex: number;
  onPrev: () => void;
  onNext: () => void;
}

export function StretchCarouselPanel({
  lang,
  isDark,
  stretchIndex,
  onPrev,
  onNext,
}: StretchCarouselPanelProps) {
  const mode = isDark ? 'dark' : 'light';
  const warn = semantic('warning', mode);
  const current = STRETCHES[stretchIndex] ?? STRETCHES[0];

  return (
    <Box
      sx={{
        p: { xs: 2.2, sm: 3 },
        borderRadius: '20px',
        background: 'radial-gradient(circle at 50% 20%, rgba(245, 158, 11, 0.15), rgba(15, 23, 42, 0.6))',
        border: `1px solid ${warn.border}`,
        boxShadow: '0 8px 30px rgba(0, 0, 0, 0.3)',
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
      }}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2, flexWrap: 'wrap', gap: 1 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <Typography variant="h4">{current.icon}</Typography>
          <Box>
            <Typography variant="subtitle1" sx={{ fontWeight: 800, color: text('primary', mode) }}>
              {lang === 'vi' ? current.titleVi : current.titleEn}
            </Typography>
            <Typography variant="caption" sx={{ color: warn.text, fontWeight: 700 }}>
              {lang === 'vi' ? `Nhóm cơ: ${current.target}` : `Target: ${current.target}`}
            </Typography>
          </Box>
        </Box>
        <Chip
          label={`${stretchIndex + 1} / ${STRETCHES.length}`}
          size="small"
          sx={{ bgcolor: warn.bg, color: warn.text, fontWeight: 800 }}
        />
      </Box>

      <Typography variant="body2" sx={{ color: '#cbd5e1', mb: 3, minHeight: '44px', lineHeight: 1.6 }}>
        {lang === 'vi' ? current.descVi : current.descEn}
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
          onClick={onPrev}
          sx={{
            flex: 1,
            borderRadius: '10px',
            borderColor: borderTokens.default[mode],
            color: text('primary', mode),
            textTransform: 'none',
            fontWeight: 700,
          }}
        >
          {lang === 'vi' ? 'Bài trước' : 'Previous'}
        </Button>
        <Button
          variant="contained"
          onClick={onNext}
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
            ? lang === 'vi'
              ? 'Bài tiếp theo →'
              : 'Next Stretch →'
            : lang === 'vi'
              ? 'Hoàn thành vòng tập 🎉'
              : 'Complete Routine 🎉'}
        </Button>
      </Box>
    </Box>
  );
}

interface ErgonomicsChecklistPanelProps {
  lang: Language;
  isDark: boolean;
}

export function ErgonomicsChecklistPanel({ lang, isDark }: ErgonomicsChecklistPanelProps) {
  const mode = isDark ? 'dark' : 'light';
  const cardSx = {
    p: 2,
    borderRadius: '16px',
    bgcolor: isDark ? 'rgba(255, 255, 255, 0.03)' : surface('inset', 'light'),
    border: `1px solid ${borderTokens.subtle[mode]}`,
  };

  return (
    <Box
      sx={{
        display: 'grid',
        gridTemplateColumns: { xs: '1fr', sm: 'repeat(3, 1fr)' },
        gap: 1.5,
        flex: 1,
      }}
    >
      <Paper elevation={0} sx={cardSx}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
          <PostureIcon sx={{ color: semantic('info', mode).text, fontSize: '1.25rem' }} />
          <Typography variant="subtitle2" sx={{ fontWeight: 800, color: text('primary', mode) }}>
            {lang === 'vi' ? 'Tầm nhìn màn hình' : 'Screen Level'}
          </Typography>
        </Box>
        <Typography variant="caption" sx={{ color: text('secondary', mode), display: 'block', lineHeight: 1.5 }}>
          {lang === 'vi'
            ? 'Mép trên màn hình ngang tầm mắt, cách mặt 50-70cm (một cánh tay). Giữ cổ thẳng, không cúi gục.'
            : 'Top edge of monitor aligned with eye level, 50-70cm away. Keep head balanced without forward tilt.'}
        </Typography>
      </Paper>

      <Paper elevation={0} sx={cardSx}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
          <StretchIcon sx={{ color: semantic('warning', mode).text, fontSize: '1.25rem' }} />
          <Typography variant="subtitle2" sx={{ fontWeight: 800, color: text('primary', mode) }}>
            {lang === 'vi' ? 'Góc khuỷu tay 90°' : '90° Elbow Angle'}
          </Typography>
        </Box>
        <Typography variant="caption" sx={{ color: text('secondary', mode), display: 'block', lineHeight: 1.5 }}>
          {lang === 'vi'
            ? 'Bàn phím và chuột đặt ngang tầm khuỷu tay. Cẳng tay song song mặt đất để ngừa tê mỏi khớp cổ tay.'
            : 'Keyboard & mouse at elbow height. Forearms parallel to desk to relieve wrist pressure.'}
        </Typography>
      </Paper>

      <Paper elevation={0} sx={cardSx}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
          <AlertIcon sx={{ color: '#a855f7', fontSize: '1.25rem' }} />
          <Typography variant="subtitle2" sx={{ fontWeight: 800, color: text('primary', mode) }}>
            {lang === 'vi' ? 'Bàn chân chạm sàn' : 'Feet Flat on Floor'}
          </Typography>
        </Box>
        <Typography variant="caption" sx={{ color: text('secondary', mode), display: 'block', lineHeight: 1.5 }}>
          {lang === 'vi'
            ? 'Hai bàn chân đặt phẳng trên sàn (hoặc kê bệ chân), đùi vuông góc bắp chân giúp máu lưu thông về tim trơn tru.'
            : 'Both feet flat on floor or footrest. Knees at 90° to ensure unobstructed blood return.'}
        </Typography>
      </Paper>
    </Box>
  );
}
