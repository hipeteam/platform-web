import { useState, useEffect, useCallback } from 'react';
import {
  Box,
  Typography,
  Tabs,
  Tab,
  CircularProgress,
  Button,
  Chip,
} from '@mui/material';
import {
  Favorite as HeartIcon,
  AutoStories as BookIcon,
  CardGiftcard as GiftIcon,
  LockOutlined as LockIcon,
  AdminPanelSettings as AdminIcon,
} from '@mui/icons-material';
import { Navigate } from 'react-router-dom';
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
import { useAuth } from '@/lib/auth-context';

export function LoveLabDashboard() {
  const { t } = useLanguage();
  const { user } = useAuth();

  const [unlocked, setUnlocked] = useState(false);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [currentTab, setCurrentTab] = useState(0);
  const [experiences, setExperiences] = useState<LoveExperienceSummary[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    // Automatically unlock for logged-in admin user
    if (user && user.role === 'admin') {
      setUnlocked(true);
      setCheckingAuth(false);
      return;
    }
    checkLoveLabSession().then((auth) => {
      setUnlocked(auth);
      setCheckingAuth(false);
    });
  }, [user]);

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

  // Explicitly hide / block route for member user role
  if (user && user.role === 'member') {
    return <Navigate to="/" replace />;
  }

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
    <Box sx={{ width: '100%', pt: { xs: 0.5, md: 1 }, pb: { xs: 3, md: 4 } }}>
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
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <Typography variant="h5" sx={{ fontWeight: 800, fontFamily: 'serif', letterSpacing: '0.02em' }}>
                {t('XƯỞNG TÌNH YÊU • LOVE LAB', 'LOVE LAB STUDIO')}
              </Typography>
              <Chip
                icon={<AdminIcon sx={{ fontSize: '14px !important' }} />}
                label="Admin"
                size="small"
                color="error"
                sx={{ height: 20, fontSize: 10, fontWeight: 700 }}
              />
            </Box>
            <Typography variant="caption" sx={{ color: 'text.secondary' }}>
              {t(
                'Trình khởi tạo trải nghiệm lãng mạn & Không gian riêng tư (Quản trị viên)',
                'Secret Romance Experience Generator • Admin Private Space'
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
    </Box>
  );
}
