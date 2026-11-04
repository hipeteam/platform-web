import { useState, useEffect, useCallback } from 'react';
import {
  Box,
  Container,
  Typography,
  Tabs,
  Tab,
  CircularProgress,
  Button,
  useTheme,
} from '@mui/material';
import {
  Favorite as HeartIcon,
  AutoStories as BookIcon,
  CardGiftcard as GiftIcon,
  LockOutlined as LockIcon,
} from '@mui/icons-material';
import { ConfessionBuilder } from './ConfessionBuilder';
import { StoryStudio } from './StoryStudio';
import { MysteryGiftStudio } from './MysteryGiftStudio';
import { LoveLabLockScreen } from './LoveLabLockScreen';
import {
  LoveExperienceSummary,
  fetchLoveExperiences,
  checkLoveLabSession,
  lockLoveLab,
} from '@/services/loveLabApi';
import { useLanguage } from '@/lib/language-context';

export function LoveLabDashboard() {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const { t } = useLanguage();

  const [unlocked, setUnlocked] = useState(false);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [currentTab, setCurrentTab] = useState(0);
  const [experiences, setExperiences] = useState<LoveExperienceSummary[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    checkLoveLabSession().then((auth) => {
      setUnlocked(auth);
      setCheckingAuth(false);
    });
  }, []);

  const loadExperiences = useCallback(async () => {
    setLoading(true);
    const data = await fetchLoveExperiences();
    setExperiences(data);
    setLoading(false);
  }, []);

  useEffect(() => {
    if (unlocked) {
      loadExperiences();
    }
  }, [unlocked, loadExperiences]);

  const handleLock = () => {
    lockLoveLab();
    setUnlocked(false);
  };

  if (checkingAuth) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh' }}>
        <CircularProgress sx={{ color: '#f43f5e' }} />
      </Box>
    );
  }

  if (!unlocked) {
    return <LoveLabLockScreen onUnlocked={() => setUnlocked(true)} />;
  }

  const confessionList = experiences.filter((e) => e.type === 'confession');
  const storyList = experiences.filter((e) => e.type === 'love_page');
  const giftList = experiences.filter((e) => e.type === 'mystery_gift');

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      {/* Header */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
          <Box
            sx={{
              p: 1.2,
              borderRadius: 3,
              background: 'linear-gradient(135deg, rgba(244, 63, 94, 0.2), rgba(236, 72, 153, 0.3))',
              color: '#f43f5e',
            }}
          >
            <HeartIcon sx={{ fontSize: 28 }} />
          </Box>
          <Box>
            <Typography variant="h5" sx={{ fontWeight: 800, fontFamily: 'serif', letterSpacing: '0.02em' }}>
              {t('XƯỞNG TÌNH YÊU • LOVE LAB', 'LOVE LAB STUDIO')}
            </Typography>
            <Typography variant="caption" sx={{ color: 'text.secondary' }}>
              {t(
                'Trình khởi tạo trải nghiệm lãng mạn & Không gian bí mật DevNexus',
                'Secret Romance Experience Generator • DevNexus Private Space'
              )}
            </Typography>
          </Box>
        </Box>

        <Button
          variant="outlined"
          size="small"
          startIcon={<LockIcon />}
          onClick={handleLock}
          sx={{
            borderRadius: 3,
            textTransform: 'none',
            borderColor: 'rgba(244, 114, 182, 0.4)',
            color: '#f472b6',
          }}
        >
          {t('Khóa lại', 'Lock Studio')}
        </Button>
      </Box>

      {/* Product Group Navigation Tabs */}
      <Tabs
        value={currentTab}
        onChange={(_, val) => setCurrentTab(val)}
        sx={{
          mb: 4,
          '& .MuiTab-root': {
            textTransform: 'none',
            fontWeight: 600,
            fontSize: '0.95rem',
            color: 'text.secondary',
            '&.Mui-selected': {
              color: '#f43f5e',
            },
          },
          '& .MuiTabs-indicator': {
            backgroundColor: '#f43f5e',
            height: 3,
            borderRadius: 2,
          },
        }}
      >
        <Tab icon={<HeartIcon sx={{ fontSize: 18 }} />} iconPosition="start" label={`${t('Thư Tỏ Tình', 'Love Confession')} (${confessionList.length})`} />
        <Tab icon={<BookIcon sx={{ fontSize: 18 }} />} iconPosition="start" label={`${t('Trang Kỷ Niệm', 'Story Page Studio')} (${storyList.length})`} />
        <Tab icon={<GiftIcon sx={{ fontSize: 18 }} />} iconPosition="start" label={`${t('Hộp Quà Bí Ẩn', 'Mystery Gift')} (${giftList.length})`} />
      </Tabs>

      {/* Tab Panels */}
      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
          <CircularProgress sx={{ color: '#f43f5e' }} />
        </Box>
      ) : (
        <Box>
          {currentTab === 0 && <ConfessionBuilder experiences={confessionList} onRefresh={loadExperiences} />}
          {currentTab === 1 && <StoryStudio experiences={storyList} onRefresh={loadExperiences} />}
          {currentTab === 2 && <MysteryGiftStudio experiences={giftList} onRefresh={loadExperiences} />}
        </Box>
      )}
    </Container>
  );
}
