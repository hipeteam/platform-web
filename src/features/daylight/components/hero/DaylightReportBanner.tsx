import { Box, Button, Typography } from '@mui/material';
import { Check as CheckIcon } from '@mui/icons-material';
import type { Language } from '../../types/daylight.types';
import { semantic, text } from '@/lib/design-tokens';

interface DaylightReportBannerProps {
  lang: Language;
  isAtmosphereDark: boolean;
  onAction: (action: 'done' | 'dismissed') => void;
}

export function DaylightReportBanner({
  lang,
  isAtmosphereDark,
  onAction,
}: DaylightReportBannerProps) {
  const mode = isAtmosphereDark ? 'dark' : 'light';
  const warn = semantic('warning', mode);

  return (
    <Box
      sx={{
        mt: 1.5,
        p: { xs: 1.2, sm: 1.5 },
        borderRadius: '14px',
        background: isAtmosphereDark
          ? 'linear-gradient(90deg, rgba(245, 158, 11, 0.22), rgba(234, 88, 12, 0.15))'
          : 'linear-gradient(90deg, #fef3c7, #ffedd5)',
        border: `1px solid ${warn.border}`,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: 1.2,
      }}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
        <Box sx={{ fontSize: '1.3rem' }}>📝</Box>
        <Box>
          <Typography
            variant="subtitle2"
            sx={{
              fontWeight: 800,
              color: warn.text,
              fontSize: '0.85rem',
            }}
          >
            {lang === 'vi' ? '17:30 rồi! Gửi Daily Report & Cập nhật Task hôm nay' : '5:30 PM! Submit Daily Report & Update Tasks'}
          </Typography>
          <Typography variant="caption" sx={{ color: text('secondary', mode), display: 'block' }}>
            {lang === 'vi'
              ? 'Dành 2 phút cập nhật tiến độ công việc trước khi kết thúc ca làm nhé!'
              : 'Take 2 mins to log your accomplishments before heading out!'}
          </Typography>
        </Box>
      </Box>

      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
        <Button
          size="small"
          variant="contained"
          startIcon={<CheckIcon />}
          onClick={() => onAction('done')}
          sx={{
            bgcolor: '#f59e0b',
            color: '#0f172a',
            fontWeight: 800,
            fontSize: '0.75rem',
            textTransform: 'none',
            borderRadius: '8px',
            '&:hover': { bgcolor: '#d97706', color: '#ffffff' },
          }}
        >
          {lang === 'vi' ? 'Đã gửi report' : 'Report Done'}
        </Button>
        <Button
          size="small"
          variant="text"
          onClick={() => onAction('dismissed')}
          sx={{
            color: text('secondary', mode),
            fontSize: '0.75rem',
            textTransform: 'none',
            '&:hover': { color: text('primary', mode) },
          }}
        >
          {lang === 'vi' ? 'Để sau' : 'Later'}
        </Button>
      </Box>
    </Box>
  );
}
