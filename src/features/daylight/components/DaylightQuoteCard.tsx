import React, { useState } from 'react';
import {
  Card,
  CardContent,
  Typography,
  Box,
  IconButton,
  Tooltip,
  useTheme,
  Chip,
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
  AutoAwesome as SparkleIcon,
} from '@mui/icons-material';
import { QUOTES_DATA } from '../services/quoteData';
import { Language } from '../types/daylight.types';

interface DaylightQuoteCardProps {
  lang: Language;
}

const CATEGORY_NAMES: Record<string, { vi: string; en: string }> = {
  wisdom: { vi: 'Trí tuệ', en: 'Wisdom' },
  life: { vi: 'Lẽ sống', en: 'Life' },
  mindfulness: { vi: 'Chánh niệm', en: 'Mindfulness' },
  creativity: { vi: 'Sáng tạo', en: 'Creativity' },
  success: { vi: 'Thành công', en: 'Success' },
};

export const DaylightQuoteCard: React.FC<DaylightQuoteCardProps> = ({ lang }) => {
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
  const categoryLabel = CATEGORY_NAMES[quote.category]?.[lang] || (lang === 'vi' ? 'Truyền cảm hứng' : 'Inspiration');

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
    } catch {
      // Ignore localStorage write errors
    }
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

          {/* Unified Category Badge (Language is managed centrally via Global Header) */}
          <Chip
            icon={<SparkleIcon sx={{ fontSize: '0.85rem !important', color: 'inherit' }} />}
            label={categoryLabel}
            size="small"
            sx={{
              fontWeight: 700,
              fontSize: '0.75rem',
              borderRadius: '10px',
              px: 0.6,
              bgcolor: isDark ? 'rgba(96, 165, 250, 0.15)' : 'rgba(62, 91, 163, 0.08)',
              color: isDark ? '#93c5fd' : '#3e5ba3',
              border: `1px solid ${isDark ? 'rgba(96, 165, 250, 0.25)' : 'rgba(62, 91, 163, 0.18)'}`,
            }}
          />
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
