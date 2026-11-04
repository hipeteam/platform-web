import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Box,
  Typography,
  Grid,
  useTheme,
} from '@mui/material';
import { PET_TIERS } from '../types/suikaTypes';
import { useLanguage } from '@/lib/language-context';

interface EvolutionChartModalProps {
  open: boolean;
  onClose: () => void;
}

export function EvolutionChartModal({ open, onClose }: EvolutionChartModalProps) {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const { t, lang } = useLanguage();
  const isVi = lang === 'vi';

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="sm"
      fullWidth
      PaperProps={{
        sx: {
          borderRadius: 3,
          bgcolor: isDark ? 'rgba(15, 23, 42, 0.95)' : '#ffffff',
          backdropFilter: 'blur(20px)',
          border: `1px solid ${isDark ? 'rgba(255, 255, 255, 0.12)' : 'rgba(226, 232, 240, 0.9)'}`,
        },
      }}
    >
      <DialogTitle sx={{ fontWeight: 800, textAlign: 'center', pb: 1 }}>
        {t('🌟 Cây Tiến Hóa Thần Thú (Suika Pet)', '🌟 Evolution Tree (Suika Pet)')}
      </DialogTitle>
      <DialogContent dividers sx={{ p: 2.5 }}>
        <Typography variant="body2" sx={{ textAlign: 'center', color: 'text.secondary', mb: 2.5 }}>
          {t(
            'Thả và ghép 2 thú cùng loài để hợp nhất và tiến hóa lên cấp cao hơn! Mục tiêu tối thượng: Triệu hồi Rồng Vàng Vũ Trụ 🐉!',
            'Drop and merge 2 matching pets to evolve into a higher tier! Ultimate goal: Summon the Cosmic Gold Dragon 🐉!'
          )}
        </Typography>

        <Grid container spacing={1.5}>
          {PET_TIERS.map((tier, index) => (
            <Grid item xs={12} sm={6} key={tier.level}>
              <Box
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 1.5,
                  p: 1.25,
                  borderRadius: 2,
                  bgcolor: isDark ? 'rgba(30, 41, 59, 0.6)' : 'rgba(241, 245, 249, 0.8)',
                  border: `1px solid ${isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(226, 232, 240, 0.9)'}`,
                }}
              >
                <Box
                  sx={{
                    width: 44,
                    height: 44,
                    borderRadius: '50%',
                    bgcolor: tier.color,
                    boxShadow: `0 0 12px ${tier.glow}`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '1.4rem',
                    flexShrink: 0,
                  }}
                >
                  {tier.emoji}
                </Box>
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Typography variant="subtitle2" sx={{ fontWeight: 700, lineHeight: 1.2 }}>
                    #{tier.level} {isVi ? tier.nameVi : tier.nameEn}
                  </Typography>
                  <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                    {t('Điểm hợp nhất', 'Merge Score')}: +{tier.score} {index < PET_TIERS.length - 1 ? `→ #${index + 2}` : '👑 MAX'}
                  </Typography>
                </Box>
              </Box>
            </Grid>
          ))}
        </Grid>
      </DialogContent>
      <DialogActions sx={{ p: 2, justifyContent: 'center' }}>
        <Button onClick={onClose} variant="contained" sx={{ px: 4, borderRadius: 2 }}>
          {t('Đã hiểu, Chơi ngay!', 'Got it, Let\'s Play!')}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
