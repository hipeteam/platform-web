import React, { useState, useEffect, useCallback } from 'react';
import {
  Box,
  Container,
  Typography,
  Tabs,
  Tab,
  Button,
  CircularProgress,
} from '@mui/material';
import {
  Favorite as HeartIcon,
  MenuBook as BookIcon,
  CardGiftcard as GiftIcon,
  Lock as LockIcon,
} from '@mui/icons-material';
import { LoveLabLockScreen } from './LoveLabLockScreen';
import { ConfessionBuilder } from './ConfessionBuilder';
import { StoryStudio } from './StoryStudio';
import { MysteryGiftStudio } from './MysteryGiftStudio';
import {
  checkLoveLabSession,
  fetchLoveExperiences,
  lockLoveLab,
  LoveExperienceSummary,
} from '@/services/loveLabApi';

export function LoveLabDashboard() {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);
  const [currentTab, setCurrentTab] = useState(0);
  const [experiences, setExperiences] = useState<LoveExperienceSummary[]>([]);
  const [loading, setLoading] = useState(false);

  const loadExperiences = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchLoveExperiences();
      setExperiences(data);
    } catch {
      // Session might have expired
      setIsAuthenticated(false);
    } finally {
      setLoading(false);
    }
  }, []);

  const verifySession = useCallback(async () => {
    const valid = await checkLoveLabSession();
    setIsAuthenticated(valid);
    if (valid) {
      loadExperiences();
    }
  }, [loadExperiences]);

  useEffect(() => {
    verifySession();
  }, [verifySession]);

  const handleLock = async () => {
    await lockLoveLab();
    setIsAuthenticated(false);
  };

  if (isAuthenticated === null) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh' }}>
        <CircularProgress sx={{ color: '#f43f5e' }} />
      </Box>
    );
  }

  if (!isAuthenticated) {
    return <LoveLabLockScreen onUnlocked={verifySession} />;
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
              LOVE LAB STUDIO
            </Typography>
            <Typography variant="caption" sx={{ color: 'text.secondary' }}>
              Secret Romance Experience Generator • DevNexus Private Space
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
          Lock Studio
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
        <Tab icon={<HeartIcon sx={{ fontSize: 18 }} />} iconPosition="start" label={`Love Confession (${confessionList.length})`} />
        <Tab icon={<BookIcon sx={{ fontSize: 18 }} />} iconPosition="start" label={`Story Page Studio (${storyList.length})`} />
        <Tab icon={<GiftIcon sx={{ fontSize: 18 }} />} iconPosition="start" label={`Mystery Gift (${giftList.length})`} />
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
