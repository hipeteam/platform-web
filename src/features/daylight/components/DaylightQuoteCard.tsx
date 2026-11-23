import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import {
  Box,
  Typography,
  IconButton,
  Tooltip,
  useTheme,
  Fade,
} from '@mui/material';
import {
  Shuffle as ShuffleIcon,
  ContentCopy as CopyIcon,
  Check as CheckIcon,
  FavoriteBorder as FavoriteBorderIcon,
  Favorite as FavoriteIcon,
} from '@mui/icons-material';
import {
  FALLBACK_QUOTE,
  computeDailyQuoteIndex,
  loadQuotesCatalog,
} from '../services/quoteLoader';
import type { Language, LocalizedQuote } from '../types/daylight.types';

interface DaylightQuoteCardProps {
  lang: Language;
  variant?: 'banner' | 'inline';
}

const CATEGORY_META: Record<string, { emoji: string; vi: string; en: string }> = {
  wisdom: { emoji: '💡', vi: 'Trí tuệ', en: 'Wisdom' },
  life: { emoji: '🌱', vi: 'Lẽ sống', en: 'Life' },
  mindfulness: { emoji: '🧘', vi: 'Chánh niệm', en: 'Mindfulness' },
  creativity: { emoji: '🎨', vi: 'Sáng tạo', en: 'Creativity' },
  success: { emoji: '🏆', vi: 'Thành công', en: 'Success' },
  viral_threads: { emoji: '🔥', vi: 'Hot Threads', en: 'Trending' },
  motivation: { emoji: '🚀', vi: 'Động lực', en: 'Motivation' },
  healing: { emoji: '🌿', vi: 'Chữa lành', en: 'Healing' },
  work_tech: { emoji: '💻', vi: 'Dân công sở', en: 'Work & Tech' },
};

const AUTO_ROTATE_INTERVAL_MS = 300000; // Tự đổi sau mỗi 5 phút

export const DaylightQuoteCard: React.FC<DaylightQuoteCardProps> = ({ lang, variant = 'banner' }) => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';

  const [catalog, setCatalog] = useState<readonly LocalizedQuote[]>([FALLBACK_QUOTE]);

  // Khi hiển thị inline trên 1 dòng ở Header, ưu tiên các câu danh ngôn súc tích (<= 115 ký tự) để luôn nằm trọn trên 1 dòng
  const quotesPool = useMemo(() => {
    if (variant === 'inline') {
      const concise = catalog.filter((q) => q.text[lang].length <= 115);
      return concise.length > 0 ? concise : catalog;
    }
    return catalog;
  }, [catalog, variant, lang]);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [copied, setCopied] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [fadeAnim, setFadeAnim] = useState(true);
  const rotateTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const copyTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    let active = true;
    void loadQuotesCatalog().then((loaded) => {
      if (!active || loaded.length === 0) return;
      setCatalog(loaded);
      const nextPool = variant === 'inline'
        ? loaded.filter((q) => q.text[lang].length <= 115)
        : loaded;
      const effectivePool = nextPool.length > 0 ? nextPool : loaded;
      setCurrentIndex(computeDailyQuoteIndex(effectivePool.length, 'all'));
    });
    return () => {
      active = false;
    };
  }, [variant, lang]);

  useEffect(() => {
    return () => {
      if (rotateTimeoutRef.current !== null) clearTimeout(rotateTimeoutRef.current);
      if (copyTimeoutRef.current !== null) clearTimeout(copyTimeoutRef.current);
    };
  }, []);

  const [likedQuotes, setLikedQuotes] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('daylight_liked_quotes');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const quote = useMemo(() => {
    return quotesPool[currentIndex % quotesPool.length] || FALLBACK_QUOTE;
  }, [currentIndex, quotesPool]);

  const isLiked = likedQuotes.includes(quote.id);

  // Làm sạch tên tác giả: Bỏ phần "(Hot Threads)" / "(TikTok Viral)" hoặc "Khuyết danh"
  const cleanAuthor = useMemo(() => {
    const raw = quote.author.replace(/\s*\([^)]*\)/g, '').trim();
    if (!raw || raw.toLowerCase().includes('khuyết danh') || raw.toLowerCase().includes('anonymous')) {
      return '';
    }
    return raw;
  }, [quote.author]);

  const handleNextRandom = useCallback(() => {
    setFadeAnim(false);
    if (rotateTimeoutRef.current !== null) clearTimeout(rotateTimeoutRef.current);
    rotateTimeoutRef.current = setTimeout(() => {
      rotateTimeoutRef.current = null;
      setCurrentIndex((prev) => {
        let next = Math.floor(Math.random() * quotesPool.length);
        if (quotesPool.length > 1 && next === prev) {
          next = (prev + 1) % quotesPool.length;
        }
        return next;
      });
      setFadeAnim(true);
    }, 200);
  }, [quotesPool.length]);

  // Tự động xoay vòng quote định kỳ (tạm dừng khi rê chuột)
  useEffect(() => {
    if (isHovered || quotesPool.length <= 1) return;

    const timer = setInterval(() => {
      handleNextRandom();
    }, AUTO_ROTATE_INTERVAL_MS);

    return () => clearInterval(timer);
  }, [isHovered, quotesPool.length, handleNextRandom]);

  const handleCopy = () => {
    const textToCopy = cleanAuthor ? `"${quote.text[lang]}" — ${cleanAuthor}` : `"${quote.text[lang]}"`;
    void navigator.clipboard?.writeText(textToCopy);
    setCopied(true);
    if (copyTimeoutRef.current !== null) clearTimeout(copyTimeoutRef.current);
    copyTimeoutRef.current = setTimeout(() => {
      copyTimeoutRef.current = null;
      setCopied(false);
    }, 2000);
  };

  const handleToggleLike = () => {
    let next: string[];
    if (isLiked) {
      next = likedQuotes.filter((id) => id !== quote.id);
    } else {
      next = [...likedQuotes, quote.id];
    }
    setLikedQuotes(next);
    try {
      localStorage.setItem('daylight_liked_quotes', JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const meta = CATEGORY_META[quote.category] || { emoji: '✨', vi: 'Cảm hứng', en: 'Inspiration' };
  const textLen = quote.text[lang].length + (cleanAuthor ? cleanAuthor.length + 3 : 0);

  return (
    <Box
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      sx={
        variant === 'inline'
          ? {
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 1.2,
              width: '100%',
              minWidth: 0,
              px: { lg: 1.2, xl: 1.8 },
              py: 0.4,
              borderRadius: '12px',
              backgroundColor: isDark ? 'rgba(255, 255, 255, 0.025)' : 'rgba(0, 0, 0, 0.02)',
              border: `1px solid ${isDark ? 'rgba(255, 255, 255, 0.06)' : 'rgba(0, 0, 0, 0.04)'}`,
              transition: 'all 0.3s ease',
            }
          : {
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: { xs: 'wrap', sm: 'nowrap' },
              gap: 1,
              px: { xs: 1.5, sm: 2 },
              py: 0.85,
              mb: 2,
              borderRadius: '16px',
              backgroundColor: isDark ? 'rgba(15, 23, 42, 0.65)' : 'rgba(255, 255, 255, 0.85)',
              backdropFilter: 'blur(16px)',
              WebkitBackdropFilter: 'blur(16px)',
              border: `1px solid ${isDark ? 'rgba(255, 255, 255, 0.1)' : 'rgba(226, 232, 240, 0.85)'}`,
              boxShadow: isDark
                ? '0 4px 20px -2px rgba(0, 0, 0, 0.4)'
                : '0 4px 15px -2px rgba(148, 163, 184, 0.15)',
              transition: 'all 0.3s ease',
            }
      }
    >
      {/* Compact Emoji Category Badge (Tooltip shows full category label) */}
      <Tooltip title={`${meta.emoji} ${meta[lang]} • ${lang === 'vi' ? 'Bấm để đổi câu' : 'Click for next quote'}`} arrow>
        <Box
          onClick={handleNextRandom}
          sx={{
            width: 24,
            height: 24,
            borderRadius: '7px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '0.88rem',
            flexShrink: 0,
            cursor: 'pointer',
            bgcolor: isDark ? 'rgba(245, 158, 11, 0.15)' : '#fef3c7',
            border: `1px solid ${isDark ? 'rgba(245, 158, 11, 0.3)' : 'rgba(245, 158, 11, 0.4)'}`,
            transition: 'transform 0.2s ease',
            '&:hover': { transform: 'scale(1.1)' },
          }}
        >
          {meta.emoji}
        </Box>
      </Tooltip>

      {/* Quote Text Banner - Strictly 1 Line on Desktop with dynamic font sizing */}
      <Box sx={{ flex: 1, minWidth: 0, px: 1, textAlign: 'center', overflow: 'hidden' }}>
        <Fade in={fadeAnim} timeout={250}>
          <Typography
            variant="body2"
            sx={{
              fontWeight: 600,
              fontSize: textLen > 95 ? { xs: '0.78rem', xl: '0.84rem' } : { xs: '0.84rem', xl: '0.88rem' },
              lineHeight: 1.3,
              color: isDark ? '#f8fafc' : '#0f172a',
              whiteSpace: { xs: 'normal', lg: 'nowrap' },
            }}
          >
            <Box component="span" sx={{ fontStyle: 'italic', color: isDark ? '#f1f5f9' : '#1e293b' }}>
              &ldquo;{quote.text[lang]}&rdquo;
            </Box>
            {cleanAuthor && (
              <Box
                component="span"
                sx={{
                  color: isDark ? '#38bdf8' : '#0284c7',
                  ml: 0.7,
                  fontWeight: 700,
                  fontSize: '0.8rem',
                  whiteSpace: 'nowrap',
                }}
              >
                — {cleanAuthor}
              </Box>
            )}
          </Typography>
        </Fade>
      </Box>

      {/* Ultra-Compact Controls */}
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.15, flexShrink: 0, width: 80, justifyContent: 'flex-end' }}>
        <Tooltip title={lang === 'vi' ? 'Đổi câu khác' : 'Next quote'}>
          <IconButton
            size="small"
            onClick={handleNextRandom}
            sx={{
              color: isDark ? '#94a3b8' : '#64748b',
              p: 0.3,
              '&:hover': { color: '#38bdf8' },
            }}
          >
            <ShuffleIcon sx={{ fontSize: '0.9rem' }} />
          </IconButton>
        </Tooltip>

        <Tooltip title={copied ? (lang === 'vi' ? 'Đã sao chép!' : 'Copied!') : (lang === 'vi' ? 'Sao chép' : 'Copy')}>
          <IconButton
            size="small"
            onClick={handleCopy}
            sx={{
              color: copied ? '#4ade80' : isDark ? '#94a3b8' : '#64748b',
              p: 0.3,
              '&:hover': { color: '#38bdf8' },
            }}
          >
            {copied ? <CheckIcon sx={{ fontSize: '0.9rem' }} /> : <CopyIcon sx={{ fontSize: '0.9rem' }} />}
          </IconButton>
        </Tooltip>

        <Tooltip title={isLiked ? (lang === 'vi' ? 'Bỏ lưu' : 'Unlike') : (lang === 'vi' ? 'Yêu thích' : 'Like')}>
          <IconButton
            size="small"
            onClick={handleToggleLike}
            sx={{
              color: isLiked ? '#f43f5e' : isDark ? '#94a3b8' : '#64748b',
              p: 0.3,
              '&:hover': { color: '#f43f5e' },
            }}
          >
            {isLiked ? <FavoriteIcon sx={{ fontSize: '0.9rem' }} /> : <FavoriteBorderIcon sx={{ fontSize: '0.9rem' }} />}
          </IconButton>
        </Tooltip>
      </Box>
    </Box>
  );
};
