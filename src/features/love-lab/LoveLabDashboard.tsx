import { useState, useEffect, useCallback } from 'react';
import {
  Box,
  Alert,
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
import { getApiErrorMessage } from '@/services/api';

export function LoveLabDashboard() {
  const { t } = useLanguage();
  const { user, status } = useAuth();

  const [unlocked, setUnlocked] = useState(false);
  const [manuallyLocked, setManuallyLocked] = useState(false);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [currentTab, setCurrentTab] = useState(0);
  const [experiences, setExperiences] = useState<LoveExperienceSummary[]>([]);
  const [loading, setLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    if (status === 'loading') return;
    if (manuallyLocked) {
      setUnlocked(false);
      setCheckingAuth(false);
      return;
    }
    // Automatically unlock for logged-in admin or owner user
    if (user && (user.isAdmin || user.role === 'admin' || user.role === 'owner')) {
      setUnlocked(true);
      setCheckingAuth(false);
      return;
    }
    setCheckingAuth(true);
    checkLoveLabSession()
      .then(setUnlocked)
      .catch((error: unknown) => {
        setUnlocked(false);
        setAuthError(getApiErrorMessage(error, 'Không thể xác minh phiên quản trị.'));
      })
      .finally(() => setCheckingAuth(false));
  }, [status, user, manuallyLocked]);

  const loadExperiences = useCallback(async () => {
    setLoading(true);
    setAuthError(null);
    try {
      const data = await fetchLoveExperiences();
      setExperiences(data);
    } catch (error) {
      setAuthError(getApiErrorMessage(error, 'Không tải được dữ liệu Love Lab.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (unlocked) {
      loadExperiences();
    }
  }, [unlocked, loadExperiences]);

  const handleLock = () => {
    setManuallyLocked(true);
    void lockLoveLab()
      .then(() => {
        setUnlocked(false);
        setExperiences([]);
      })
      .catch((error: unknown) => {
        setUnlocked(false);
        setExperiences([]);
        setAuthError(getApiErrorMessage(error, 'Không thể khóa phiên Love Lab.'));
      });
  };

  // Explicitly hide / block route for non-admin user role
  if (status !== 'loading' && user && !user.isAdmin && user.role !== 'admin' && user.role !== 'owner') {
    return <Navigate to="/" replace />;
  }

  if (checkingAuth || status === 'loading') {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh' }}>
        <CircularProgress sx={{ color: '#f43f5e' }} />
      </Box>
    );
  }

  if (!unlocked) {
    return (
      <Box>
        {authError && <Alert severity="error" sx={{ mb: 2 }}>{authError}</Alert>}
        <LoveLabLockScreen
          onUnlocked={() => {
            setManuallyLocked(false);
            setAuthError(null);
            setUnlocked(true);
          }}
        />
      </Box>
    );
  }

  const confessionList = experiences.filter((e) => e.type === 'confession');
  const storyList = experiences.filter((e) => e.type === 'love_page');
  const giftList = experiences.filter((e) => e.type === 'mystery_gift');

  return (
    <Box sx={{ width: '100%', pt: { xs: 0.5, md: 1 }, pb: { xs: 3, md: 4 } }}>
      {/* Header */}
      <Box
        sx={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 1.5,
          mb: 3,
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, minWidth: 0 }}>
          <Box
            sx={{
              p: 1.2,
              borderRadius: 3,
              background: 'linear-gradient(135deg, rgba(244, 63, 94, 0.2), rgba(236, 72, 153, 0.3))',
              color: '#f43f5e',
              flexShrink: 0,
            }}
          >
            <HeartIcon sx={{ fontSize: 28 }} />
          </Box>
          <Box sx={{ minWidth: 0 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
              <Typography
                variant="h5"
                sx={{
                  fontWeight: 800,
                  fontFamily: 'serif',
                  letterSpacing: '0.02em',
                  fontSize: { xs: '1.1rem', sm: '1.45rem' },
                }}
              >
                {t('XƯỞNG TÌNH YÊU • LOVE LAB', 'LOVE LAB STUDIO')}
              </Typography>
              <Chip
                icon={<AdminIcon sx={{ fontSize: '14px !important' }} />}
                label="Admin"
                size="small"
                sx={{
                  height: 20,
                  fontSize: 10,
                  fontWeight: 700,
                  bgcolor: '#b91c1c',
                  color: '#ffffff',
                  '& .MuiChip-icon': { color: '#ffffff' },
                }}
              />
            </Box>
            <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block' }}>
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
            flexShrink: 0,
          }}
        >
          {t('Khóa lại', 'Lock Studio')}
        </Button>
      </Box>

      {authError && <Alert severity="error" sx={{ mb: 2 }}>{authError}</Alert>}

      {/* Product Group Navigation Tabs */}
      <Tabs
        value={currentTab}
        onChange={(_, val) => setCurrentTab(val)}
        variant="scrollable"
        scrollButtons="auto"
        allowScrollButtonsMobile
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
