import { useEffect, useRef, useState } from 'react';
import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  TextField,
  Typography,
  Chip,
  IconButton,
  Tooltip,
  useTheme,
} from '@mui/material';
import { Close as CloseIcon, Refresh as RefreshIcon } from '@mui/icons-material';
import { useAuth } from '@/lib/auth-context';
import type { Language } from '../types/daylight.types';
import { birthProfile, dayFortune, fortuneSeenKey, readBirthYear, saveBirthYear, MASTER_QUOTES, LOT_ACCEPT_LABELS } from '../services/dayFortune';

export type DayFortuneCardProps = {
  lang: Language;
  variant?: 'badge' | 'button';
};

function markFortuneSeen(date: Date) {
  try {
    localStorage.setItem(fortuneSeenKey(date), '1');
  } catch {
    // ignore
  }
}

function fortuneAlreadySeen(date: Date): boolean {
  try {
    return localStorage.getItem(fortuneSeenKey(date)) === '1';
  } catch {
    return false;
  }
}

export const DayFortuneCard: React.FC<DayFortuneCardProps> = ({ lang, variant = 'badge' }) => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const { user } = useAuth();
  const [now] = useState(() => new Date());
  const [open, setOpen] = useState(false);
  const [birthYear, setBirthYear] = useState<number | null>(null);
  const [draft, setDraft] = useState('');
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState('');
  const [quoteIdx, setQuoteIdx] = useState(() => Math.floor(Math.random() * 12));
  const [acceptLabelIdx, setAcceptLabelIdx] = useState(() => Math.floor(Math.random() * 8));
  const editingRef = useRef(false);
  editingRef.current = editing;

  useEffect(() => {
    if (fortuneAlreadySeen(now)) return undefined;
    const timer = window.setTimeout(() => setOpen(true), 400);
    return () => window.clearTimeout(timer);
  }, [now]);

  useEffect(() => {
    if (open) {
      setQuoteIdx(Math.floor(Math.random() * 12));
      setAcceptLabelIdx(Math.floor(Math.random() * 8));
    }
  }, [open]);

  useEffect(() => {
    const reload = (resetDraft: boolean) => {
      const saved = user ? readBirthYear(user.id) : null;
      setBirthYear(saved);
      if (!resetDraft && editingRef.current) return;
      setDraft(saved ? String(saved) : '');
      setError('');
      if (resetDraft) setEditing(false);
    };
    reload(true);
    const onYear = () => reload(false);
    window.addEventListener('daylight-birth-year', onYear);
    return () => window.removeEventListener('daylight-birth-year', onYear);
  }, [user?.id]);

  const fortune = dayFortune({
    lang,
    date: now,
    displayName: user?.displayName || user?.username,
    birthYear: user ? birthYear : null,
  });

  const close = () => {
    markFortuneSeen(now);
    setOpen(false);
  };

  const save = () => {
    if (!user) return;
    const year = Number(draft);
    if (!birthProfile(year)) {
      setError(lang === 'vi' ? 'Năm sinh từ 1930 đến 2020.' : 'Use a birth year from 1930 to 2020.');
      return;
    }
    saveBirthYear(user.id, year);
    setBirthYear(year);
    setEditing(false);
    setError('');
  };

  const handleNextQuote = () => {
    const quotes = fortune.masterQuotes || MASTER_QUOTES[lang === 'vi' ? 'vi' : 'en'];
    setQuoteIdx((prev) => (prev + 1) % quotes.length);
    const labels = LOT_ACCEPT_LABELS[lang === 'vi' ? 'vi' : 'en'];
    setAcceptLabelIdx((prev) => (prev + 1) % labels.length);
  };

  const quotes = fortune.masterQuotes || MASTER_QUOTES[lang === 'vi' ? 'vi' : 'en'];
  const activeQuote = quotes[quoteIdx % quotes.length];
  const acceptLabels = LOT_ACCEPT_LABELS[lang === 'vi' ? 'vi' : 'en'];
  const activeAcceptLabel = acceptLabels[acceptLabelIdx % acceptLabels.length];

  const ink = isDark ? '#f8fafc' : '#0f172a';
  const mute = isDark ? '#94a3b8' : '#475569';
  const cardBg = isDark ? 'rgba(15, 23, 42, 0.75)' : 'rgba(241, 245, 249, 0.8)';

  return (
    <>
      {variant === 'badge' ? (
        <Tooltip title={lang === 'vi' ? 'Bấm để gieo quẻ và xem vận khí nhật khóa hôm nay' : 'Click to cast lots and read today’s fortune reading'} arrow>
          <Button
            size="small"
            onClick={() => setOpen(true)}
            sx={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 0.6,
              px: 1.1,
              py: 0.25,
              borderRadius: '999px',
              textTransform: 'none',
              fontWeight: 800,
              fontSize: '0.74rem',
              bgcolor: isDark ? 'rgba(251, 191, 36, 0.12)' : 'rgba(245, 158, 11, 0.1)',
              border: `1px solid ${isDark ? 'rgba(251, 191, 36, 0.35)' : 'rgba(245, 158, 11, 0.3)'}`,
              color: isDark ? '#fbbf24' : '#b45309',
              boxShadow: isDark ? '0 0 12px rgba(251, 191, 36, 0.15)' : 'none',
              transition: 'all 0.2s ease',
              '&:hover': {
                bgcolor: isDark ? 'rgba(251, 191, 36, 0.22)' : 'rgba(245, 158, 11, 0.18)',
                transform: 'translateY(-1px)',
              },
            }}
          >
            <Box component="span" sx={{ fontSize: '0.85rem', lineHeight: 1 }}>🎋</Box>
            {lang === 'vi' ? 'Gieo Quẻ' : 'Cast Lots'}
          </Button>
        </Tooltip>
      ) : (
        <Button
          size="small"
          onClick={() => setOpen(true)}
          sx={{ mb: 0.8, px: 0, textTransform: 'none', fontWeight: 800, color: isDark ? '#fbbf24' : '#b45309' }}
        >
          {lang === 'vi' ? '🎋 Gieo quẻ hôm nay' : 'Cast today’s lots'}
        </Button>
      )}

      <Dialog
        open={open}
        onClose={close}
        aria-labelledby="day-fortune-title"
        fullWidth
        maxWidth="sm"
        PaperProps={{
          sx: {
            borderRadius: '20px',
            backgroundColor: isDark ? '#1e293b' : '#ffffff',
            backgroundImage: 'none',
            border: `1px solid ${isDark ? 'rgba(255, 255, 255, 0.18)' : 'rgba(226, 232, 240, 0.95)'}`,
            borderTop: `4px solid ${fortune.accent}`,
            boxShadow: isDark ? '0 25px 60px rgba(0, 0, 0, 0.65)' : '0 20px 50px rgba(15, 23, 42, 0.18)',
          },
        }}
      >
        <DialogTitle id="day-fortune-title" sx={{ fontWeight: 900, color: ink, pb: 0.5, pt: 2, px: 3, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Box aria-hidden sx={{ width: 10, height: 10, borderRadius: '50%', bgcolor: fortune.accent, flexShrink: 0 }} />
            <Typography variant="h6" fontWeight={900} sx={{ color: ink, fontSize: '1.15rem' }}>
              🎋 {fortune.title}
            </Typography>
            {fortune.relationLabel && (
              <Chip
                label={fortune.relationLabel[lang === 'vi' ? 'vi' : 'en']}
                size="small"
                sx={{
                  bgcolor: `${fortune.accent}22`,
                  color: fortune.accent,
                  fontWeight: 800,
                  fontSize: '0.7rem',
                  border: `1px solid ${fortune.accent}44`,
                  ml: 0.5,
                  display: { xs: 'none', sm: 'inline-flex' },
                }}
              />
            )}
          </Box>
          <IconButton size="small" onClick={close} sx={{ color: mute, '&:hover': { color: ink } }}>
            <CloseIcon fontSize="small" />
          </IconButton>
        </DialogTitle>

        <DialogContent sx={{ px: 3, py: 1.5 }}>
          {/* Main Fortune Reading */}
          <Box
            sx={{
              p: 2,
              borderRadius: 2.5,
              bgcolor: cardBg,
              border: `1px solid ${isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)'}`,
              mb: 2,
            }}
          >
            <Typography sx={{ color: isDark ? '#f1f5f9' : '#1e293b', fontSize: '0.98rem', fontWeight: 650, lineHeight: 1.65 }}>
              {fortune.detail}
            </Typography>
            {fortune.note && (
              <Typography sx={{ mt: 0.8, color: mute, fontSize: '0.85rem', lineHeight: 1.45 }}>
                {fortune.note}
              </Typography>
            )}
          </Box>

          {/* Structured 3-Pillar Micro Cards (Direction, Lucky Color, Destiny) */}
          {fortune.auspiciousDirection && (
            <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 1.2, mb: 2 }}>
              {/* Direction */}
              <Box sx={{ p: 1.2, textAlign: 'center', borderRadius: 2, bgcolor: isDark ? 'rgba(255,255,255,0.04)' : '#f8fafc', border: `1px solid ${isDark ? 'rgba(255,255,255,0.06)' : '#e2e8f0'}` }}>
                <Typography variant="caption" sx={{ color: mute, fontWeight: 700, display: 'block' }}>
                  🧭 {lang === 'vi' ? 'Hướng Cát' : 'Auspicious'}
                </Typography>
                <Typography variant="body2" sx={{ fontWeight: 800, color: ink, mt: 0.2 }}>
                  {fortune.auspiciousDirection}
                </Typography>
              </Box>

              {/* Lucky Color */}
              <Box sx={{ p: 1.2, textAlign: 'center', borderRadius: 2, bgcolor: isDark ? 'rgba(255,255,255,0.04)' : '#f8fafc', border: `1px solid ${isDark ? 'rgba(255,255,255,0.06)' : '#e2e8f0'}` }}>
                <Typography variant="caption" sx={{ color: mute, fontWeight: 700, display: 'block' }}>
                  🎨 {lang === 'vi' ? 'Màu Trợ Mệnh' : 'Lucky Color'}
                </Typography>
                <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.5, mt: 0.2 }}>
                  <Box sx={{ width: 10, height: 10, borderRadius: '50%', bgcolor: fortune.luckyColorHex || fortune.accent }} />
                  <Typography variant="body2" sx={{ fontWeight: 800, color: ink }}>
                    {fortune.luckyColor}
                  </Typography>
                </Box>
              </Box>

              {/* Elemental Destiny */}
              <Box sx={{ p: 1.2, textAlign: 'center', borderRadius: 2, bgcolor: isDark ? 'rgba(255,255,255,0.04)' : '#f8fafc', border: `1px solid ${isDark ? 'rgba(255,255,255,0.06)' : '#e2e8f0'}` }}>
                <Typography variant="caption" sx={{ color: mute, fontWeight: 700, display: 'block' }}>
                  ⚖️ {lang === 'vi' ? 'Khí Vận' : 'Energy Flow'}
                </Typography>
                <Typography variant="body2" sx={{ fontWeight: 800, color: fortune.accent, mt: 0.2 }}>
                  {fortune.elementUser ? `Mệnh ${fortune.elementUser}` : (lang === 'vi' ? 'Tự Nhiên' : 'Natural')}
                </Typography>
              </Box>
            </Box>
          )}

          {/* Actionable Advice: Work, Mindset, Wellness */}
          {fortune.actionTips && (
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1, mb: 2 }}>
              <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1, p: 1, borderRadius: 1.5, bgcolor: isDark ? 'rgba(255,255,255,0.03)' : '#f8fafc' }}>
                <Typography sx={{ fontSize: '0.9rem', lineHeight: 1.2 }}>💼</Typography>
                <Typography variant="caption" sx={{ color: ink, fontWeight: 650, lineHeight: 1.45, fontSize: '0.82rem' }}>
                  <b>{lang === 'vi' ? 'Công việc' : 'Work'}:</b> {fortune.actionTips.work[lang === 'vi' ? 'vi' : 'en']}
                </Typography>
              </Box>
              <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1, p: 1, borderRadius: 1.5, bgcolor: isDark ? 'rgba(255,255,255,0.03)' : '#f8fafc' }}>
                <Typography sx={{ fontSize: '0.9rem', lineHeight: 1.2 }}>🧘</Typography>
                <Typography variant="caption" sx={{ color: ink, fontWeight: 650, lineHeight: 1.45, fontSize: '0.82rem' }}>
                  <b>{lang === 'vi' ? 'Tâm thái' : 'Mindset'}:</b> {fortune.actionTips.mindset[lang === 'vi' ? 'vi' : 'en']}
                </Typography>
              </Box>
              <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1, p: 1, borderRadius: 1.5, bgcolor: isDark ? 'rgba(255,255,255,0.03)' : '#f8fafc' }}>
                <Typography sx={{ fontSize: '0.9rem', lineHeight: 1.2 }}>🍵</Typography>
                <Typography variant="caption" sx={{ color: ink, fontWeight: 650, lineHeight: 1.45, fontSize: '0.82rem' }}>
                  <b>{lang === 'vi' ? 'Dưỡng sinh' : 'Wellness'}:</b> {fortune.actionTips.wellness[lang === 'vi' ? 'vi' : 'en']}
                </Typography>
              </Box>
            </Box>
          )}

          {/* Master's Aphorism & Gieo Thêm Quẻ button */}
          <Box
            sx={{
              p: 1.4,
              borderRadius: 2,
              bgcolor: isDark ? 'rgba(251, 191, 36, 0.08)' : 'rgba(245, 158, 11, 0.08)',
              border: `1px dashed ${isDark ? 'rgba(251, 191, 36, 0.3)' : 'rgba(245, 158, 11, 0.3)'}`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 1,
            }}
          >
            <Typography variant="caption" sx={{ color: isDark ? '#fde047' : '#92400e', fontWeight: 700, fontStyle: 'italic', flex: 1, lineHeight: 1.45 }}>
              "{activeQuote}"
            </Typography>
            <Tooltip title={lang === 'vi' ? 'Bấm để gieo thêm một lời dặn mới từ Thầy' : 'Click for another wise aphorism'} arrow>
              <IconButton size="small" onClick={handleNextQuote} sx={{ color: isDark ? '#fbbf24' : '#b45309' }}>
                <RefreshIcon fontSize="small" />
              </IconButton>
            </Tooltip>
          </Box>

          {/* Birth Year Profile Setup / Change */}
          {user && (editing || birthYear == null) && (
            <Box sx={{ mt: 2, display: 'flex', flexWrap: 'wrap', gap: 1, alignItems: 'flex-start' }}>
              <TextField
                size="small"
                type="number"
                label={lang === 'vi' ? 'Năm sinh' : 'Birth year'}
                value={draft}
                onChange={(event) => {
                  setDraft(event.target.value);
                  setError('');
                }}
                error={Boolean(error)}
                helperText={error || (lang === 'vi' ? 'Nhập năm sinh (1930 - 2020) để Thầy phán theo tuổi & mệnh ngũ hành.' : 'Enter year (1930 - 2020) for personal zodiac & element.')}
                inputProps={{ 'aria-label': lang === 'vi' ? 'Năm sinh' : 'Birth year' }}
                sx={{ width: { xs: '100%', sm: 180 } }}
              />
              <Button
                variant="contained"
                onClick={save}
                sx={{ mt: { xs: 0, sm: 0.4 }, textTransform: 'none', fontWeight: 800, bgcolor: '#fbbf24', color: '#0f172a', '&:hover': { bgcolor: '#f59e0b' } }}
              >
                {lang === 'vi' ? 'Lưu năm sinh' : 'Save year'}
              </Button>
            </Box>
          )}

          {user && birthYear != null && !editing && (
            <Button
              size="small"
              onClick={() => setEditing(true)}
              sx={{ mt: 1, px: 0, textTransform: 'none', fontWeight: 700, fontSize: '0.76rem', color: isDark ? '#fbbf24' : '#b45309' }}
            >
              {lang === 'vi' ? '✏️ Đổi năm sinh' : '✏️ Change birth year'}
            </Button>
          )}
        </DialogContent>

        <DialogActions sx={{ px: 3, pb: 2.5, pt: 0, justifyContent: 'space-between' }}>
          <Button
            size="small"
            startIcon={<RefreshIcon />}
            onClick={handleNextQuote}
            sx={{ textTransform: 'none', fontWeight: 700, color: mute, fontSize: '0.8rem' }}
          >
            {lang === 'vi' ? '🎋 Gieo Thêm Quẻ' : 'Cast Another Lot'}
          </Button>

          <Button
            onClick={close}
            variant="contained"
            sx={{
              textTransform: 'none',
              fontWeight: 800,
              bgcolor: '#fbbf24',
              color: '#0f172a',
              borderRadius: 2,
              px: 2.5,
              '&:hover': { bgcolor: '#f59e0b' },
            }}
          >
            {activeAcceptLabel}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
};
