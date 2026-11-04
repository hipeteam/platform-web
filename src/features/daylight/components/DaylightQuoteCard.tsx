import React, { useState } from 'react';
import {
  Card,
  CardContent,
  Typography,
  Box,
  IconButton,
  Tooltip,
  Chip,
  useTheme,
} from '@mui/material';
import {
  FormatQuote as QuoteIcon,
  FavoriteBorder as FavoriteBorderIcon,
  Favorite as FavoriteIcon,
  ContentCopy as CopyIcon,
  Check as CheckIcon,
  Shuffle as ShuffleIcon,
  NavigateNext as NextIcon,
  NavigateBefore as PrevIcon,
  Translate as TranslateIcon,
} from '@mui/icons-material';
import { QUOTES_DATA } from '../services/quoteData';
import { Language } from '../types/daylight.types';

interface DaylightQuoteCardProps {
  lang: Language;
  onToggleLang?: (newLang: Language) => void;
}

const CATEGORY_NAMES: Record<string, { vi: string; en: string }> = {
  wisdom: { vi: 'Trí tuệ', en: 'Wisdom' },
  life: { vi: 'Lẽ sống', en: 'Life' },
  mindfulness: { vi: 'Chánh niệm', en: 'Mindfulness' },
  creativity: { vi: 'Sáng tạo', en: 'Creativity' },
  success: { vi: 'Thành công', en: 'Success' },
};

export const DaylightQuoteCard: React.FC<DaylightQuoteCardProps> = ({ lang, onToggleLang }) => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  // Randomize initial quote on page refresh
  const [currentIndex, setCurrentIndex] = useState(() => Math.floor(Math.random() * QUOTES_DATA.length));
  const [favorites, setFavorites] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('daylight-favorite-quotes');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [copied, setCopied] = useState(false);

  const quote = QUOTES_DATA[currentIndex] || QUOTES_DATA[0];
  const isFav = favorites.includes(quote.id);

  const handleNext = () => {
    setCurrentIndex((prev) => (prev + 1) % QUOTES_DATA.length);
  };

  const handlePrev = () => {
    setCurrentIndex((prev) => (prev - 1 + QUOTES_DATA.length) % QUOTES_DATA.length);
  };

  const handleShuffle = () => {
    const nextIdx = Math.floor(Math.random() * QUOTES_DATA.length);
    setCurrentIndex(nextIdx);
  };

  const toggleFavorite = () => {
    const nextFavs = isFav
      ? favorites.filter((id) => id !== quote.id)
      : [...favorites, quote.id];
    setFavorites(nextFavs);
    try {
      localStorage.setItem('daylight-favorite-quotes', JSON.stringify(nextFavs));
    } catch {}
  };

  const handleCopy = () => {
    const textToCopy = `"${quote.text[lang]}" — ${quote.author}`;
    navigator.clipboard.writeText(textToCopy);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Card
      elevation={0}
      sx={{
        borderRadius: '24px',
        backgroundColor: isDark ? 'rgba(17, 27, 46, 0.78)' : 'rgba(255, 255, 255, 0.85)',
        backdropFilter: 'blur(16px)',
        WebkitBackdropFilter: 'blur(16px)',
        border: `1px solid ${isDark ? 'rgba(255, 255, 255, 0.12)' : 'rgba(226, 232, 240, 0.8)'}`,
        boxShadow: isDark
          ? '0 12px 36px -6px rgba(0, 0, 0, 0.5)'
          : '0 10px 30px -5px rgba(148, 163, 184, 0.2)',
        position: 'relative',
        overflow: 'hidden',
        mb: 3.5,
      }}
    >
      <CardContent sx={{ p: { xs: 3, sm: 4, md: 5 } }}>
        {/* Header Action Bar */}
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 3 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
            <Box
              sx={{
                width: 36,
                height: 36,
                borderRadius: '10px',
                bgcolor: isDark ? 'rgba(96, 165, 250, 0.15)' : 'rgba(62, 91, 163, 0.1)',
                color: isDark ? '#93c5fd' : '#3e5ba3',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <QuoteIcon sx={{ fontSize: '1.4rem' }} />
            </Box>
            <Typography
              variant="overline"
              sx={{
                fontWeight: 700,
                letterSpacing: '0.08em',
                color: isDark ? '#93c5fd' : '#3e5ba3',
                fontSize: '0.75rem',
              }}
            >
              {lang === 'vi' ? 'Danh ngôn truyền cảm hứng' : 'Daily Inspiration'}
            </Typography>
          </Box>

          {/* Segmented Pill Language Switcher & Category Badge */}
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
            {/* Compact Sliding Toggle Switch for Language */}
            <Box
              role="button"
              tabIndex={0}
              onClick={() => onToggleLang?.(lang === 'vi' ? 'en' : 'vi')}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onToggleLang?.(lang === 'vi' ? 'en' : 'vi');
                }
              }}
              title={lang === 'vi' ? 'Bấm để đổi sang Tiếng Anh' : 'Click to switch to Vietnamese'}
              sx={{
                display: 'inline-flex',
                alignItems: 'center',
                position: 'relative',
                width: 124,
                height: 32,
                borderRadius: '16px',
                p: '3px',
                cursor: 'pointer',
                userSelect: 'none',
                bgcolor: isDark ? 'rgba(15, 23, 42, 0.7)' : 'rgba(226, 232, 240, 0.9)',
                border: `1px solid ${isDark ? 'rgba(255, 255, 255, 0.14)' : 'rgba(203, 213, 225, 0.9)'}`,
                boxShadow: isDark ? 'inset 0 2px 4px rgba(0,0,0,0.4)' : 'inset 0 1px 3px rgba(0,0,0,0.06)',
                transition: 'all 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
                '&:hover': {
                  borderColor: isDark ? 'rgba(96, 165, 250, 0.4)' : 'rgba(59, 130, 246, 0.4)',
                },
                '&:focus-visible': {
                  outline: `2px solid ${isDark ? '#60a5fa' : '#2563eb'}`,
                  outlineOffset: 2,
                },
              }}
            >
              {/* Sliding Pill Indicator */}
              <Box
                sx={{
                  position: 'absolute',
                  top: 3,
                  bottom: 3,
                  left: lang === 'vi' ? 3 : 'calc(50% + 1px)',
                  width: 'calc(50% - 4px)',
                  borderRadius: '13px',
                  bgcolor: isDark ? '#2563eb' : '#ffffff',
                  boxShadow: isDark
                    ? '0 2px 8px rgba(37, 99, 235, 0.45)'
                    : '0 2px 6px rgba(15, 23, 42, 0.12)',
                  transition: 'all 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
                }}
              />

              {/* VI Side */}
              <Box
                sx={{
                  flex: 1,
                  zIndex: 1,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 0.5,
                  fontWeight: 700,
                  fontSize: '0.75rem',
                  color: lang === 'vi' ? (isDark ? '#ffffff' : '#1e3a8a') : (isDark ? isDark ? '#e2e8f0' : '#334155' : '#64748b'),
                  transition: 'color 0.2s ease',
                }}
              >
                <span>🇻🇳</span>
                <span>VI</span>
              </Box>

              {/* EN Side */}
              <Box
                sx={{
                  flex: 1,
                  zIndex: 1,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 0.5,
                  fontWeight: 700,
                  fontSize: '0.75rem',
                  color: lang === 'en' ? (isDark ? '#ffffff' : '#1e3a8a') : (isDark ? isDark ? '#e2e8f0' : '#334155' : '#64748b'),
                  transition: 'color 0.2s ease',
                }}
              >
                <span>🇬🇧</span>
                <span>EN</span>
              </Box>
            </Box>

            
          </Box>
        </Box>

        {/* Quote Content */}
        <Typography
          variant="h4"
          component="blockquote"
          sx={{
            fontWeight: 700,
            fontSize: { xs: '1.25rem', sm: '1.6rem', md: '1.9rem' },
            lineHeight: 1.45,
            letterSpacing: '-0.015em',
            mb: 2.5,
            color: isDark ? '#ffffff' : '#0f172a',
            fontStyle: 'italic',
          }}
        >
          “{quote.text[lang]}”
        </Typography>

        {/* Author & Source */}
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 2 }}>
          <Box>
            <Typography variant="subtitle1" sx={{ fontWeight: 700, color: isDark ? '#60a5fa' : '#3e5ba3' }}>
              — {quote.author}
            </Typography>
            {quote.source && (
              <Typography variant="caption" sx={{ color: isDark ? '#e2e8f0' : '#334155', display: 'block' }}>
                {lang === 'vi' ? 'Tác phẩm' : 'Source'}: {quote.source}
              </Typography>
            )}
          </Box>

          {/* Interactive Controls */}
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Tooltip title={isFav ? (lang === 'vi' ? 'Bỏ lưu' : 'Unfavorite') : (lang === 'vi' ? 'Yêu thích' : 'Favorite')}>
              <IconButton
                onClick={toggleFavorite}
                size="small"
                sx={{
                  color: isFav ? '#f43f5e' : isDark ? '#cbd5e1' : theme.palette.text.secondary,
                  border: `1px solid ${isDark ? 'rgba(255, 255, 255, 0.15)' : 'rgba(203, 213, 225, 0.8)'}`,
                  borderRadius: '10px',
                  p: 0.8,
                }}
              >
                {isFav ? <FavoriteIcon fontSize="small" /> : <FavoriteBorderIcon fontSize="small" />}
              </IconButton>
            </Tooltip>

            <Tooltip title={copied ? (lang === 'vi' ? 'Đã sao chép!' : 'Copied!') : (lang === 'vi' ? 'Sao chép câu nói' : 'Copy quote')}>
              <IconButton
                onClick={handleCopy}
                size="small"
                sx={{
                  color: copied ? '#10b981' : isDark ? '#cbd5e1' : theme.palette.text.secondary,
                  border: `1px solid ${isDark ? 'rgba(255, 255, 255, 0.15)' : 'rgba(203, 213, 225, 0.8)'}`,
                  borderRadius: '10px',
                  p: 0.8,
                }}
              >
                {copied ? <CheckIcon fontSize="small" /> : <CopyIcon fontSize="small" />}
              </IconButton>
            </Tooltip>

            <Tooltip title={lang === 'vi' ? 'Ngẫu nhiên' : 'Randomize'}>
              <IconButton
                onClick={handleShuffle}
                size="small"
                sx={{
                  color: isDark ? '#cbd5e1' : theme.palette.text.secondary,
                  border: `1px solid ${isDark ? 'rgba(255, 255, 255, 0.15)' : 'rgba(203, 213, 225, 0.8)'}`,
                  borderRadius: '10px',
                  p: 0.8,
                }}
              >
                <ShuffleIcon fontSize="small" />
              </IconButton>
            </Tooltip>

            <Tooltip title={lang === 'vi' ? 'Trước' : 'Previous'}>
              <IconButton
                onClick={handlePrev}
                size="small"
                sx={{
                  color: isDark ? '#cbd5e1' : theme.palette.text.secondary,
                  border: `1px solid ${isDark ? 'rgba(255, 255, 255, 0.15)' : 'rgba(203, 213, 225, 0.8)'}`,
                  borderRadius: '10px',
                  p: 0.8,
                }}
              >
                <PrevIcon fontSize="small" />
              </IconButton>
            </Tooltip>

            <Tooltip title={lang === 'vi' ? 'Tiếp theo' : 'Next'}>
              <IconButton
                onClick={handleNext}
                size="small"
                sx={{
                  color: isDark ? '#cbd5e1' : theme.palette.text.secondary,
                  border: `1px solid ${isDark ? 'rgba(255, 255, 255, 0.15)' : 'rgba(203, 213, 225, 0.8)'}`,
                  borderRadius: '10px',
                  p: 0.8,
                }}
              >
                <NextIcon fontSize="small" />
              </IconButton>
            </Tooltip>
          </Box>
        </Box>
      </CardContent>
    </Card>
  );
};
