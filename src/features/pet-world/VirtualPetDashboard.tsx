import { useState } from 'react';
import {
  Box,
  Container,
  Typography,
  Chip,
  Paper,
  Grid,
  Button,
  useTheme,
} from '@mui/material';
import {
  SportsEsports as GameIcon,
  AutoAwesome as SparkleIcon,
  HelpOutline as GuideIcon,
  Pets as PetIcon,
  EmojiEvents as TrophyIcon,
} from '@mui/icons-material';
import { PetSuikaGame } from './components/PetSuikaGame';
import { EvolutionChartModal } from './components/EvolutionChartModal';
import { useLanguage } from '@/lib/language-context';

export function VirtualPetDashboard() {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const { t, lang } = useLanguage();
  const isVi = lang === 'vi';

  const [chartModalOpen, setChartModalOpen] = useState(false);

  return (
    <Container maxWidth="lg" sx={{ py: { xs: 2, md: 4 } }}>
      {/* Header Banner */}
      <Box sx={{ textAlign: 'center', mb: { xs: 2, md: 4 } }}>
        <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: 1, mb: 1 }}>
          <Chip
            icon={<GameIcon sx={{ fontSize: '15px !important' }} />}
            label={t('MINI-GAME CASUAL THỊNH HÀNH', 'TRENDING CASUAL MINI-GAME')}
            color="primary"
            size="small"
            sx={{ fontWeight: 800, borderRadius: 2 }}
          />
          <Chip
            icon={<SparkleIcon sx={{ fontSize: '14px !important', color: '#f59e0b !important' }} />}
            label="SUIKA PET MERGE"
            size="small"
            variant="outlined"
            sx={{ fontWeight: 700, borderColor: '#f59e0b', color: '#f59e0b' }}
          />
        </Box>

        <Typography
          variant="h3"
          component="h1"
          sx={{
            fontWeight: 900,
            letterSpacing: '-0.025em',
            fontSize: { xs: '1.8rem', sm: '2.4rem', md: '2.8rem' },
            background: isDark
              ? 'linear-gradient(135deg, #fef08a 0%, #f59e0b 50%, #ec4899 100%)'
              : 'linear-gradient(135deg, #d97706 0%, #b45309 60%, #4338ca 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            mb: 1,
          }}
        >
          {t('Vương Quốc Thú Ảo: Thả & Ghép Thú', 'Pet Paradise: Drop & Merge')}
        </Typography>

        <Typography
          variant="body1"
          sx={{
            maxWidth: 620,
            mx: 'auto',
            color: 'text.secondary',
            fontSize: { xs: '0.9rem', md: '1.05rem' },
          }}
        >
          {t(
            'Thả những sinh vật đáng yêu vào bình, hợp nhất 2 bé cùng loài để tiến hóa lên cấp cao hơn và săn đuổi Rồng Vàng Vũ Trụ 🐉!',
            'Drop cute creatures into the jar, merge 2 identical pets to evolve them to higher tiers and summon the legendary Cosmic Dragon 🐉!'
          )}
        </Typography>

        <Box sx={{ display: 'flex', justifyContent: 'center', gap: 1.5, mt: 2 }}>
          <Button
            size="small"
            variant="outlined"
            startIcon={<GuideIcon />}
            onClick={() => setChartModalOpen(true)}
            sx={{
              borderRadius: 2,
              textTransform: 'none',
              fontWeight: 700,
              color: isDark ? '#fef08a' : '#b45309',
              borderColor: isDark ? 'rgba(254, 240, 138, 0.4)' : 'rgba(180, 83, 9, 0.4)',
            }}
          >
            {t('Xem cây tiến hóa thần thú', 'View Evolution Tree')}
          </Button>
        </Box>
      </Box>

      {/* Main Game Arena */}
      <Grid container spacing={3} justifyContent="center" alignItems="flex-start">
        <Grid item xs={12} md={7} lg={6}>
          <PetSuikaGame onOpenEvolutionChart={() => setChartModalOpen(true)} />
        </Grid>

        {/* How to Play & Game Features Sidebar */}
        <Grid item xs={12} md={5} lg={5} sx={{ display: { xs: 'none', md: 'block' } }}>
          <Box sx={{ display: 'grid', gap: 2.5, pt: 2 }}>
            <Paper
              elevation={0}
              sx={{
                p: 3,
                borderRadius: 3,
                bgcolor: isDark ? 'rgba(17, 27, 46, 0.78)' : 'rgba(255, 255, 255, 0.85)',
                backdropFilter: 'blur(16px)',
                border: `1px solid ${isDark ? 'rgba(255, 255, 255, 0.12)' : 'rgba(226, 232, 240, 0.9)'}`,
              }}
            >
              <Typography variant="h6" sx={{ fontWeight: 800, mb: 1.5, display: 'flex', alignItems: 'center', gap: 1 }}>
                <PetIcon color="primary" fontSize="small" />
                {t('Luật chơi cực đơn giản', 'Simple Game Rules')}
              </Typography>
              <Box component="ul" sx={{ pl: 2.5, m: 0, '& li': { mb: 1, color: 'text.secondary', fontSize: '0.9rem', lineHeight: 1.5 } }}>
                <li>{t('Di chuyển ngón tay hoặc chuột để nhắm vị trí thả thú cưng.', 'Move your mouse or finger to aim where your pet drops.')}</li>
                <li>{t('Thả thú rơi xuống đáy bình, 2 bé thú giống nhau chạm nhau sẽ biến thành 1 bé thú cấp cao hơn!', 'Drop the pet into the jar; 2 matching pets merge into a bigger, evolved species!')}</li>
                <li>{t('Mỗi lần hợp nhất thành công sẽ tích lũy Điểm số và nhận thêm Xu!', 'Each merge rewards bonus score points and earns valuable Coins!')}</li>
                <li>{t('Đừng để thú cưng vượt quá vạch đỏ (Danger Line) quá lâu nhé!', 'Watch out! Don\'t let pets overflow past the red Danger Line!')}</li>
              </Box>
            </Paper>

            <Paper
              elevation={0}
              sx={{
                p: 3,
                borderRadius: 3,
                bgcolor: isDark ? 'rgba(17, 27, 46, 0.78)' : 'rgba(255, 255, 255, 0.85)',
                backdropFilter: 'blur(16px)',
                border: `1px solid ${isDark ? 'rgba(255, 255, 255, 0.12)' : 'rgba(226, 232, 240, 0.9)'}`,
              }}
            >
              <Typography variant="h6" sx={{ fontWeight: 800, mb: 1.5, display: 'flex', alignItems: 'center', gap: 1 }}>
                <TrophyIcon sx={{ color: '#f59e0b' }} fontSize="small" />
                {t('Chuỗi tiến hóa 10 cấp độ', '10-Tier Evolution Chain')}
              </Typography>
              <Typography variant="body2" sx={{ color: 'text.secondary', mb: 2 }}>
                {t(
                  'Từ quả Trứng Cầu Vồng 🥚 nhỏ xíu đến Capybara 🦫 thư thái và đỉnh cao là Rồng Vàng Vũ Trụ 🐉!',
                  'From a tiny Rainbow Egg 🥚 to the chill Capybara 🦫 up to the supreme Cosmic Dragon 🐉!'
                )}
              </Typography>
              <Button
                variant="contained"
                fullWidth
                onClick={() => setChartModalOpen(true)}
                sx={{
                  borderRadius: 2,
                  py: 1,
                  fontWeight: 700,
                  background: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)',
                }}
              >
                {t('Mở bảng danh sách thú', 'Open Creature Roster')}
              </Button>
            </Paper>
          </Box>
        </Grid>
      </Grid>

      {/* Evolution Chart Modal */}
      <EvolutionChartModal open={chartModalOpen} onClose={() => setChartModalOpen(false)} />
    </Container>
  );
}
