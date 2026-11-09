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
import {
  birthProfile,
  dayFortune,
  fortuneSeenKey,
  readBirthYear,
  saveBirthYear,
  MASTER_QUOTES,
  LOT_ACCEPT_LABELS,
} from '../services/dayFortune';

export type DayFortuneCardProps = {
  lang: Language;
  variant?: 'badge' | 'button';
};

const QUICK_YEARS = [1992, 1994, 1996, 1998, 2000, 2002];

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
  const [castOffset, setCastOffset] = useState(0);
  const [isCasting, setIsCasting] = useState(false);
  const [quoteIdx, setQuoteIdx] = useState(() => Math.floor(Math.random() * 12));
  const [acceptLabelIdx, setAcceptLabelIdx] = useState(() => Math.floor(Math.random() * 8));
  const editingRef = useRef(false);
  const castTimerRef = useRef<number | null>(null);
  editingRef.current = editing;

  useEffect(() => {
    if (fortuneAlreadySeen(now)) return undefined;
    const timer = window.setTimeout(() => setOpen(true), 400);
    return () => window.clearTimeout(timer);
  }, [now]);

  useEffect(() => {
    return () => {
      if (castTimerRef.current) {
        window.clearTimeout(castTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (open) {
      setQuoteIdx(Math.floor(Math.random() * 12));
      setAcceptLabelIdx(Math.floor(Math.random() * 8));
    }
  }, [open]);

  useEffect(() => {
    const reload = (resetDraft: boolean) => {
      const saved = readBirthYear(user?.id);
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
    birthYear,
    castOffset,
  });

  const close = () => {
    markFortuneSeen(now);
    setOpen(false);
  };

  const applyYear = (yearValue: number) => {
    if (!birthProfile(yearValue)) {
      setError(lang === 'vi' ? 'Năm sinh từ 1930 đến 2020.' : 'Use a birth year from 1930 to 2020.');
      return;
    }
    saveBirthYear(user?.id, yearValue);
    setBirthYear(yearValue);
    setDraft(String(yearValue));
    setEditing(false);
    setError('');
  };

  const save = () => {
    const year = Number(draft);
    applyYear(year);
  };

  const handleCastAnotherLot = () => {
    if (isCasting) return;
    setIsCasting(true);
    if (castTimerRef.current) {
      window.clearTimeout(castTimerRef.current);
    }
    castTimerRef.current = window.setTimeout(() => {
      setCastOffset((prev) => prev + 1);
      const quotes = fortune.masterQuotes || MASTER_QUOTES[lang === 'vi' ? 'vi' : 'en'];
      setQuoteIdx((prev) => (prev + 1) % quotes.length);
      const labels = LOT_ACCEPT_LABELS[lang === 'vi' ? 'vi' : 'en'];
      setAcceptLabelIdx((prev) => (prev + 1) % labels.length);
      setIsCasting(false);
    }, 320);
  };

  const handleNextQuote = () => {
    const quotes = fortune.masterQuotes || MASTER_QUOTES[lang === 'vi' ? 'vi' : 'en'];
    setQuoteIdx((prev) => (prev + 1) % quotes.length);
  };

  const quotes = fortune.masterQuotes || MASTER_QUOTES[lang === 'vi' ? 'vi' : 'en'];
  const activeQuote = quotes[quoteIdx % quotes.length];
  const acceptLabels = LOT_ACCEPT_LABELS[lang === 'vi' ? 'vi' : 'en'];
  const activeAcceptLabel = acceptLabels[acceptLabelIdx % acceptLabels.length];

  const ink = isDark ? '#f8fafc' : '#0f172a';
  const mute = isDark ? '#94a3b8' : '#475569';
  const cardBg = isDark ? 'rgba(15, 23, 42, 0.78)' : 'rgba(248, 250, 252, 0.95)';

  const rankColors = {
    great: {
      bg: isDark ? 'rgba(251, 191, 36, 0.16)' : 'rgba(245, 158, 11, 0.14)',
      border: isDark ? 'rgba(251, 191, 36, 0.45)' : 'rgba(245, 158, 11, 0.4)',
      text: isDark ? '#fcd34d' : '#b45309',
    },
    good: {
      bg: isDark ? 'rgba(52, 211, 153, 0.15)' : 'rgba(16, 185, 129, 0.12)',
      border: isDark ? 'rgba(52, 211, 153, 0.4)' : 'rgba(16, 185, 129, 0.35)',
      text: isDark ? '#6ee7b7' : '#047857',
    },
    steady: {
      bg: isDark ? 'rgba(56, 189, 248, 0.15)' : 'rgba(14, 165, 233, 0.12)',
      border: isDark ? 'rgba(56, 189, 248, 0.4)' : 'rgba(14, 165, 233, 0.35)',
      text: isDark ? '#7dd3fc' : '#0369a1',
    },
  }[fortune.lotRank.tone];

  const lotNumberFormatted = String(fortune.lotNumber).padStart(2, '0');

  return (
    <>
      {variant === 'badge' ? (
        <Tooltip title={lang === 'vi' ? 'Bấm để gieo quẻ và xem gợi ý thực tế hôm nay' : 'Click to cast lots and read today’s practical guide'} arrow>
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
            '@keyframes bambooShake': {
              '0%, 100%': { transform: 'rotate(0deg) scale(1)' },
              '25%': { transform: 'rotate(-10deg) scale(1.06)' },
              '50%': { transform: 'rotate(10deg) scale(1.06)' },
              '75%': { transform: 'rotate(-6deg) scale(1.03)' },
            },
          },
        }}
      >
        <DialogTitle
          id="day-fortune-title"
          sx={{
            fontWeight: 900,
            color: ink,
            pb: 0.5,
            pt: 2,
            px: 3,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
            <Box
              component="span"
              sx={{
                display: 'inline-block',
                fontSize: '1.2rem',
                animation: isCasting ? 'bambooShake 0.32s ease-in-out infinite' : 'none',
              }}
            >
              🎋
            </Box>
            <Typography variant="h6" fontWeight={900} sx={{ color: ink, fontSize: '1.12rem' }}>
              {fortune.title}
            </Typography>
            <Chip
              label={lang === 'vi' ? `Âm lịch: ${fortune.lunarLabel}` : fortune.lunarLabel}
              size="small"
              sx={{
                height: 22,
                bgcolor: isDark ? 'rgba(255,255,255,0.06)' : '#f1f5f9',
                color: mute,
                fontWeight: 700,
                fontSize: '0.72rem',
              }}
            />
          </Box>
          <IconButton size="small" onClick={close} sx={{ color: mute, '&:hover': { color: ink } }}>
            <CloseIcon fontSize="small" />
          </IconButton>
        </DialogTitle>

        <DialogContent
          sx={{
            px: { xs: 2, sm: 3 },
            py: 1.5,
            opacity: isCasting ? 0.45 : 1,
            transform: isCasting ? 'scale(0.99)' : 'scale(1)',
            transition: 'opacity 0.2s ease, transform 0.2s ease',
          }}
        >
          {/* Main Lot Card: Lot info, reading, and quick feng-shui indicators */}
          <Box
            sx={{
              p: { xs: 1.6, sm: 2 },
              borderRadius: 2.5,
              bgcolor: cardBg,
              border: `1px solid ${rankColors.border}`,
              mb: 1.4,
              position: 'relative',
              overflow: 'hidden',
            }}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 1, mb: 1 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.8, flexWrap: 'wrap' }}>
                <Chip
                  label={
                    lang === 'vi'
                      ? `Quẻ số ${lotNumberFormatted} · ${fortune.lotRank.vi}`
                      : `Lot #${lotNumberFormatted} · ${fortune.lotRank.en}`
                  }
                  size="small"
                  sx={{
                    bgcolor: rankColors.bg,
                    color: rankColors.text,
                    border: `1px solid ${rankColors.border}`,
                    fontWeight: 900,
                    fontSize: '0.74rem',
                  }}
                />
                <Typography sx={{ color: ink, fontWeight: 900, fontSize: '1.02rem' }}>
                  “{fortune.lotName[lang === 'vi' ? 'vi' : 'en']}”
                </Typography>
              </Box>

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
                  }}
                />
              )}
            </Box>

            <Typography sx={{ color: isDark ? '#e2e8f0' : '#1e293b', fontSize: '0.92rem', fontWeight: 600, lineHeight: 1.55, mb: 1.2 }}>
              {fortune.detail}
            </Typography>

            {/* Compact 3-in-1 Feng-shui Indicators */}
            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: 'repeat(3, 1fr)',
                gap: 0.8,
                pt: 1,
                borderTop: `1px solid ${isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)'}`,
              }}
            >
              <Box sx={{ textAlign: 'center' }}>
                <Typography variant="caption" sx={{ color: mute, fontWeight: 700, fontSize: '0.68rem', display: 'block' }}>
                  ⏰ {lang === 'vi' ? 'Giờ Vàng' : 'Prime Hours'}
                </Typography>
                <Typography variant="body2" sx={{ fontWeight: 800, color: ink, fontSize: '0.78rem' }}>
                  {fortune.focusWindow[lang === 'vi' ? 'vi' : 'en']}
                </Typography>
              </Box>
              <Box sx={{ textAlign: 'center' }}>
                <Typography variant="caption" sx={{ color: mute, fontWeight: 700, fontSize: '0.68rem', display: 'block' }}>
                  🧭 {lang === 'vi' ? 'Hướng May' : 'Direction'}
                </Typography>
                <Typography variant="body2" sx={{ fontWeight: 800, color: ink, fontSize: '0.78rem' }}>
                  {fortune.auspiciousDirection}
                </Typography>
              </Box>
              <Box sx={{ textAlign: 'center' }}>
                <Typography variant="caption" sx={{ color: mute, fontWeight: 700, fontSize: '0.68rem', display: 'block' }}>
                  🎨 {lang === 'vi' ? 'Màu Hợp' : 'Lucky Color'}
                </Typography>
                <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.4, justifyContent: 'center' }}>
                  <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: fortune.luckyColorHex || fortune.accent }} />
                  <Typography variant="body2" sx={{ fontWeight: 800, color: ink, fontSize: '0.78rem', textTransform: 'capitalize' }}>
                    {fortune.luckyColor}
                  </Typography>
                </Box>
              </Box>
            </Box>
          </Box>

          {/* Focused Core Advice: 2 Columns (NÊN LÀM vs NÊN NÉ) */}
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' },
              gap: 1.2,
              mb: 1.4,
            }}
          >
            {/* Nên làm / Ưu tiên */}
            <Box
              sx={{
                p: 1.25,
                borderRadius: 2,
                bgcolor: isDark ? 'rgba(52, 211, 153, 0.08)' : 'rgba(16, 185, 129, 0.07)',
                border: `1px solid ${isDark ? 'rgba(52, 211, 153, 0.22)' : 'rgba(16, 185, 129, 0.25)'}`,
                display: 'flex',
                flexDirection: 'column',
                gap: 0.4,
              }}
            >
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.6 }}>
                <Typography sx={{ fontSize: '0.9rem', lineHeight: 1 }}>🎯</Typography>
                <Typography sx={{ fontWeight: 900, fontSize: '0.8rem', color: isDark ? '#6ee7b7' : '#065f46' }}>
                  {lang === 'vi' ? 'NÊN LÀM HÔM NAY' : 'PRIORITIZE'}
                </Typography>
              </Box>
              <Typography variant="caption" sx={{ color: ink, fontWeight: 600, lineHeight: 1.45, fontSize: '0.8rem' }}>
                {fortune.actionTips.work[lang === 'vi' ? 'vi' : 'en']}
              </Typography>
            </Box>

            {/* Nên tránh / Né bẫy */}
            <Box
              sx={{
                p: 1.25,
                borderRadius: 2,
                bgcolor: isDark ? 'rgba(239, 68, 68, 0.08)' : 'rgba(239, 68, 68, 0.06)',
                border: `1px solid ${isDark ? 'rgba(239, 68, 68, 0.22)' : 'rgba(239, 68, 68, 0.22)'}`,
                display: 'flex',
                flexDirection: 'column',
                gap: 0.4,
              }}
            >
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.6 }}>
                <Typography sx={{ fontSize: '0.9rem', lineHeight: 1 }}>🚫</Typography>
                <Typography sx={{ fontWeight: 900, fontSize: '0.8rem', color: isDark ? '#fca5a5' : '#991b1b' }}>
                  {lang === 'vi' ? 'NÊN NÉ TRÁNH HỌA' : 'AVOID / DODGE'}
                </Typography>
              </Box>
              <Typography variant="caption" sx={{ color: ink, fontWeight: 600, lineHeight: 1.45, fontSize: '0.8rem' }}>
                {fortune.actionTips.mindset[lang === 'vi' ? 'vi' : 'en']}
              </Typography>
            </Box>
          </Box>

          {/* Practical & Humorous Daily Reminder (Thần chú hôm nay) */}
          <Box
            sx={{
              p: 1.15,
              borderRadius: 2,
              bgcolor: isDark ? 'rgba(251, 191, 36, 0.08)' : 'rgba(245, 158, 11, 0.08)',
              border: `1px dashed ${isDark ? 'rgba(251, 191, 36, 0.35)' : 'rgba(245, 158, 11, 0.35)'}`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 1,
              mb: 1.2,
            }}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.8, flex: 1, minWidth: 0 }}>
              <Typography sx={{ fontSize: '0.95rem', lineHeight: 1 }}>💡</Typography>
              <Typography
                variant="caption"
                sx={{
                  color: isDark ? '#fde047' : '#92400e',
                  fontWeight: 700,
                  fontStyle: 'italic',
                  lineHeight: 1.4,
                  fontSize: '0.8rem',
                }}
              >
                “{activeQuote}”
              </Typography>
            </Box>
            <Tooltip title={lang === 'vi' ? 'Đổi câu nhắc vui khác' : 'Roll another reminder'} arrow>
              <IconButton size="small" onClick={handleNextQuote} sx={{ color: isDark ? '#fbbf24' : '#b45309', p: 0.5 }}>
                <RefreshIcon fontSize="small" />
              </IconButton>
            </Tooltip>
          </Box>

          {/* Compact Birth Year Selector */}
          {editing || birthYear == null ? (
            <Box
              sx={{
                p: 1.1,
                borderRadius: 2,
                bgcolor: isDark ? 'rgba(255,255,255,0.03)' : '#f8fafc',
                border: `1px solid ${isDark ? 'rgba(255,255,255,0.07)' : '#e2e8f0'}`,
              }}
            >
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 0.6, mb: 0.6 }}>
                <Typography variant="caption" sx={{ color: mute, fontWeight: 700, fontSize: '0.72rem' }}>
                  🎂 {lang === 'vi' ? 'Chọn nhanh năm sinh để soi tuổi:' : 'Quick year pick for zodiac alignment:'}
                </Typography>
                {birthYear != null && (
                  <Button
                    size="small"
                    onClick={() => {
                      setEditing(false);
                      setError('');
                    }}
                    sx={{ p: 0, minWidth: 0, textTransform: 'none', fontSize: '0.72rem', color: mute }}
                  >
                    {lang === 'vi' ? 'Đóng' : 'Close'}
                  </Button>
                )}
              </Box>

              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5, alignItems: 'center' }}>
                {QUICK_YEARS.map((yr) => (
                  <Chip
                    key={yr}
                    label={yr}
                    size="small"
                    onClick={() => applyYear(yr)}
                    sx={{
                      cursor: 'pointer',
                      fontWeight: 700,
                      height: 24,
                      fontSize: '0.72rem',
                      bgcolor: isDark ? 'rgba(255,255,255,0.06)' : '#ffffff',
                      color: ink,
                      border: `1px solid ${isDark ? 'rgba(255,255,255,0.12)' : '#cbd5e1'}`,
                      '&:hover': {
                        bgcolor: isDark ? 'rgba(251, 191, 36, 0.2)' : 'rgba(245, 158, 11, 0.14)',
                        borderColor: '#fbbf24',
                      },
                    }}
                  />
                ))}
                <Box sx={{ display: 'inline-flex', gap: 0.5, alignItems: 'center', ml: 'auto' }}>
                  <TextField
                    size="small"
                    type="number"
                    placeholder={lang === 'vi' ? 'Năm khác' : 'Year'}
                    value={draft}
                    onChange={(event) => {
                      setDraft(event.target.value);
                      setError('');
                    }}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter') {
                        event.preventDefault();
                        save();
                      }
                    }}
                    error={Boolean(error)}
                    inputProps={{ 'aria-label': lang === 'vi' ? 'Năm sinh' : 'Birth year' }}
                    sx={{
                      width: 90,
                      '& .MuiInputBase-root': { height: 26, fontSize: '0.75rem' },
                    }}
                  />
                  <Button
                    size="small"
                    variant="contained"
                    onClick={save}
                    sx={{
                      height: 26,
                      px: 1,
                      minWidth: 0,
                      textTransform: 'none',
                      fontWeight: 800,
                      fontSize: '0.72rem',
                      bgcolor: '#fbbf24',
                      color: '#0f172a',
                      '&:hover': { bgcolor: '#f59e0b' },
                    }}
                  >
                    {lang === 'vi' ? 'Soi' : 'Go'}
                  </Button>
                </Box>
              </Box>
              {error && (
                <Typography variant="caption" sx={{ color: 'error.main', fontSize: '0.7rem', display: 'block', mt: 0.4 }}>
                  {error}
                </Typography>
              )}
            </Box>
          ) : (
            <Box
              sx={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: 1,
                px: 1.2,
                py: 0.5,
                borderRadius: 1.5,
                bgcolor: isDark ? 'rgba(255,255,255,0.03)' : '#f8fafc',
              }}
            >
              <Typography variant="caption" sx={{ color: mute, fontWeight: 700, fontSize: '0.74rem' }}>
                {fortune.emoji} {lang === 'vi'
                  ? `Năm sinh ${birthYear} · Tuổi ${fortune.animal} · Mệnh ${fortune.elementUser} (${fortune.napAmUser})`
                  : `Born ${birthYear} · ${fortune.animalEn} · ${fortune.elementUser} Element`}
              </Typography>
              <Button
                size="small"
                onClick={() => setEditing(true)}
                sx={{ px: 0.6, py: 0.1, minWidth: 0, textTransform: 'none', fontWeight: 700, fontSize: '0.72rem', color: isDark ? '#fbbf24' : '#b45309' }}
              >
                {lang === 'vi' ? '✏️ Đổi' : '✏️ Change'}
              </Button>
            </Box>
          )}
        </DialogContent>

        <DialogActions sx={{ px: 3, pb: 2.5, pt: 0.5, justifyContent: 'space-between', flexWrap: 'wrap', gap: 1 }}>
          <Button
            size="small"
            startIcon={<RefreshIcon sx={{ animation: isCasting ? 'spin 0.4s linear infinite' : 'none' }} />}
            onClick={handleCastAnotherLot}
            disabled={isCasting}
            sx={{
              textTransform: 'none',
              fontWeight: 800,
              color: isDark ? '#fbbf24' : '#b45309',
              bgcolor: isDark ? 'rgba(251, 191, 36, 0.08)' : 'rgba(245, 158, 11, 0.08)',
              border: `1px solid ${isDark ? 'rgba(251, 191, 36, 0.25)' : 'rgba(245, 158, 11, 0.25)'}`,
              px: 1.5,
              borderRadius: 1.8,
              fontSize: '0.8rem',
              '&:hover': {
                bgcolor: isDark ? 'rgba(251, 191, 36, 0.16)' : 'rgba(245, 158, 11, 0.15)',
              },
            }}
          >
            {lang === 'vi' ? '🎋 Gieo Thêm Quẻ Mới' : '🎋 Cast New Lot'}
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
