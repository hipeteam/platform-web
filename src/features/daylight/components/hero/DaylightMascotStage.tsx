import { Box, Typography } from '@mui/material';
import type { Language } from '../../types/daylight.types';
import { WorkdayChase } from '../WorkdayChase';
import { WORKDAY_MARKS, stageBarFill, type DaylightStage } from './daylightHeroUtils';
import { text } from '@/lib/design-tokens';

interface DaylightMascotStageProps {
  lang: Language;
  currentStage: DaylightStage;
  isAfter: boolean;
  isAtmosphereDark: boolean;
  workProgressPercent: number;
  detailText: string;
}

const CHASE_SCENE_SIZE = 112;

export function DaylightMascotStage({
  lang,
  currentStage,
  isAfter,
  isAtmosphereDark,
  workProgressPercent,
  detailText,
}: DaylightMascotStageProps) {
  const mode = isAtmosphereDark ? 'dark' : 'light';
  const mascotPositionPercent = Math.max(0, Math.min(100, workProgressPercent));
  const mascotPosition = `calc(${CHASE_SCENE_SIZE / 2}px + ${mascotPositionPercent}% - ${mascotPositionPercent * (CHASE_SCENE_SIZE / 100)}px)`;

  return (
    <Box sx={{ position: 'relative', width: '100%', pt: 5.4, pb: 0.25 }}>
      <Box
        role="img"
        aria-label={lang === 'vi' ? 'Chó đuổi theo người chạy trên tiến độ ca làm' : 'Dog chasing a person along the workday progress'}
        sx={{
          position: 'absolute',
          left: mascotPosition,
          top: 0,
          transform: 'translateX(-50%)',
          zIndex: 3,
          pointerEvents: 'none',
          transition: 'left 1s cubic-bezier(.22,1,.36,1)',
          '@media (prefers-reduced-motion: reduce)': { transition: 'none' },
        }}
      >
        <WorkdayChase stage={currentStage} dark={isAtmosphereDark} size={CHASE_SCENE_SIZE} />
      </Box>

      <Box
        role="progressbar"
        aria-label={lang === 'vi' ? 'Tiến độ ca làm việc' : 'Workday progress'}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={workProgressPercent}
        aria-valuetext={detailText}
        sx={{
          height: 26,
          position: 'relative',
          borderRadius: 99,
          overflow: 'hidden',
          bgcolor: isAtmosphereDark ? 'rgba(255,255,255,.13)' : 'rgba(15,23,42,.09)',
          boxShadow: 'inset 0 1px 3px rgba(15,23,42,.12)',
        }}
      >
        <Box
          sx={{
            position: 'absolute',
            inset: 0,
            width: `${workProgressPercent}%`,
            borderRadius: 99,
            overflow: 'hidden',
            transition: 'width 1s cubic-bezier(.22,1,.36,1)',
            '@media (prefers-reduced-motion: reduce)': { transition: 'none' },
            ...stageBarFill(currentStage, isAfter, isAtmosphereDark),
          }}
        />
        {WORKDAY_MARKS.map((mark) => (
          <Box
            key={mark.time}
            sx={{
              position: 'absolute',
              left: `${mark.at}%`,
              top: '50%',
              width: 3,
              height: 14,
              borderRadius: 2,
              transform: 'translate(-50%,-50%)',
              zIndex: 1,
              bgcolor:
                mark.at <= workProgressPercent
                  ? 'rgba(255,255,255,.92)'
                  : isAtmosphereDark
                    ? 'rgba(255,255,255,.42)'
                    : 'rgba(71,85,105,.42)',
            }}
          />
        ))}
      </Box>

      <Box sx={{ position: 'relative', mt: 0.7, height: 34 }}>
        {WORKDAY_MARKS.map((mark, index) => {
          const prev = WORKDAY_MARKS[index - 1];
          const next = WORKDAY_MARKS[index + 1];
          const gapPrev = prev ? mark.at - prev.at : 100;
          const gapNext = next ? next.at - mark.at : 100;
          const origin: 'left' | 'center' | 'right' =
            index === 0
              ? 'left'
              : index === WORKDAY_MARKS.length - 1
                ? 'right'
                : gapNext < 16 && gapPrev > gapNext
                  ? 'right'
                  : gapPrev < 16 && gapNext > gapPrev
                    ? 'left'
                    : 'center';
          const nudge = origin === 'right' && gapNext < 16 ? 12 : origin === 'left' && gapPrev < 16 ? 12 : 0;
          return (
            <Box
              key={mark.time}
              sx={{
                position: 'absolute',
                left: nudge ? `calc(${mark.at}% ${origin === 'right' ? '-' : '+'} ${nudge}px)` : `${mark.at}%`,
                top: 0,
                transform: origin === 'left' ? 'none' : origin === 'right' ? 'translateX(-100%)' : 'translateX(-50%)',
                textAlign: origin,
                whiteSpace: 'nowrap',
              }}
            >
              <Typography
                variant="caption"
                sx={{
                  display: 'block',
                  fontWeight: 800,
                  fontSize: { xs: '.58rem', sm: '.68rem' },
                  lineHeight: 1.25,
                  color: mark.at <= workProgressPercent ? text('primary', mode) : text('secondary', mode),
                }}
              >
                {lang === 'vi' ? mark.vi : mark.en}
              </Typography>
              <Typography
                variant="caption"
                sx={{ display: 'block', fontSize: { xs: '.55rem', sm: '.64rem' }, color: text('secondary', mode) }}
              >
                {mark.time}
              </Typography>
            </Box>
          );
        })}
      </Box>
    </Box>
  );
}
