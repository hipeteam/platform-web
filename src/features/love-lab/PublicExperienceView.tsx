import { useState, useEffect, type FormEvent } from 'react';
import { useParams } from 'react-router-dom';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Paper,
  Stack,
  TextField,
  Typography,
  keyframes,
  useTheme,
} from '@mui/material';
import {
  AutoStories as BookIcon,
  CardGiftcard as GiftIcon,
  Celebration as PartyIcon,
  Favorite as HeartIcon,
  LockOutlined as LockIcon,
} from '@mui/icons-material';
import {
  fetchPublicExperience,
  recordPublicAcceptance,
  verifyExperiencePasscode,
  type PublicExperience,
} from '@/services/loveLabApi';
import { getApiErrorMessage } from '@/services/api';
import { useLanguage } from '@/lib/language-context';

const pulse = keyframes`
  0% { transform: scale(1); }
  50% { transform: scale(1.08); }
  100% { transform: scale(1); }
`;

const floatUp = keyframes`
  0% { transform: translateY(0) rotate(0deg); opacity: 1; }
  100% { transform: translateY(-800px) rotate(360deg); opacity: 0; }
`;

function computeDaysSince(dateStr?: string): number | null {
  if (!dateStr) return null;
  const parsed = Date.parse(dateStr);
  if (Number.isNaN(parsed)) return null;
  const diff = Math.floor((Date.now() - parsed) / 86_400_000);
  return Math.max(0, diff);
}

export function PublicExperienceView() {
  const { slug } = useParams<{ slug: string }>();
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const { t } = useLanguage();

  const [data, setData] = useState<PublicExperience | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Passcode gate state
  const [passcode, setPasscode] = useState('');
  const [passcodeVerified, setPasscodeVerified] = useState(false);
  const [verifyingPasscode, setVerifyingPasscode] = useState(false);
  const [passcodeError, setPasscodeError] = useState<string | null>(null);

  // Interactive experience state
  const [accepted, setAccepted] = useState(false);
  const [acceptError, setAcceptError] = useState<string | null>(null);
  const [giftOpened, setGiftOpened] = useState(false);
  const [noPosition, setNoPosition] = useState<{ x: number; y: number } | null>(null);
  const [noHoverCount, setNoHoverCount] = useState(0);

  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    setError(null);
    setPasscodeVerified(false);
    setPasscode('');
    setPasscodeError(null);
    setAcceptError(null);

    fetchPublicExperience(slug)
      .then((res: PublicExperience) => {
        setData(res);
        if (res.accepted_at) {
          setAccepted(true);
          setGiftOpened(true);
        }
      })
      .catch((err: unknown) => {
        setError(getApiErrorMessage(err, t('Không tìm thấy liên kết trải nghiệm.', 'Experience not found.')));
      })
      .finally(() => setLoading(false));
  }, [slug, t]);

  const handleVerifyPasscode = async (e: FormEvent) => {
    e.preventDefault();
    if (!slug || !passcode.trim()) return;
    setVerifyingPasscode(true);
    setPasscodeError(null);
    try {
      const unlocked = await verifyExperiencePasscode(slug, passcode.trim());
      setData(unlocked);
      setPasscodeVerified(true);
      if (unlocked.accepted_at) {
        setAccepted(true);
        setGiftOpened(true);
      }
    } catch (err: unknown) {
      setPasscodeError(
        getApiErrorMessage(err, t('Mã bảo vệ chưa đúng. Vui lòng thử lại.', 'Incorrect passcode. Please try again.'))
      );
    } finally {
      setVerifyingPasscode(false);
    }
  };

  const handleYes = async () => {
    if (!slug) return;
    setAcceptError(null);
    setAccepted(true);
    try {
      await recordPublicAcceptance(slug);
    } catch (err: unknown) {
      setAcceptError(getApiErrorMessage(err, t('Không thể lưu xác nhận.', 'Could not save celebration.')));
    }
  };

  const handleOpenGift = async () => {
    setGiftOpened(true);
    if (!accepted) {
      await handleYes();
    }
  };

  const handleNoDodge = () => {
    if (data?.content_config?.no_button_behavior !== 'shrink') {
      const maxX = typeof window !== 'undefined'
        ? Math.max(36, Math.min(120, Math.floor((window.innerWidth - 180) / 2)))
        : 80;
      const randX = (Math.random() - 0.5) * 2 * maxX;
      const randY = (Math.random() - 0.5) * 100;
      setNoPosition({ x: randX, y: randY });
    }
    setNoHoverCount((prev) => prev + 1);
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '80vh' }}>
        <CircularProgress sx={{ color: '#f43f5e' }} />
      </Box>
    );
  }

  if (error || !data) {
    return (
      <Box sx={{ textAlign: 'center', py: 12, px: 2 }}>
        <Typography variant="h5" sx={{ color: 'text.secondary' }}>
          {error || t('Liên kết bí mật không tồn tại.', 'Secret link not found.')}
        </Typography>
      </Box>
    );
  }

  const isLockedByPasscode = Boolean(data.has_passcode && !passcodeVerified);
  const { content_config } = data;
  const question = content_config?.question || 'Will you be my Valentine?';
  const message = content_config?.message || 'Every moment with you is precious...';
  const yesText = content_config?.yes_text || 'YES! ❤️';
  const isShrinkMode = content_config?.no_button_behavior === 'shrink';

  const noPhrases = [
    'No 💔',
    'Are you sure? 🥺',
    'Really sure? 😭',
    'Think again! 🌸',
    'You cannot escape! 🙈',
    'Give it another chance ✨',
  ];
  const currentNoPhrase = noPhrases[Math.min(noHoverCount, noPhrases.length - 1)];

  return (
    <Box
      sx={{
        minHeight: '90vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        position: 'relative',
        overflow: 'hidden',
        px: 2,
        py: 4,
      }}
    >
      {/* Background Hearts */}
      {Array.from({ length: 15 }).map((_, i) => (
        <Box
          key={i}
          sx={{
            position: 'absolute',
            bottom: -50,
            left: `${(i * 7) % 100}%`,
            color: 'rgba(244, 63, 94, 0.15)',
            fontSize: `${18 + (i % 5) * 8}px`,
            animation: `${floatUp} ${6 + (i % 6)}s linear infinite`,
            animationDelay: `${i * 0.7}s`,
            pointerEvents: 'none',
          }}
        >
          ❤️
        </Box>
      ))}

      <Paper
        elevation={0}
        sx={{
          maxWidth: 620,
          width: '100%',
          p: { xs: 3, sm: 5 },
          borderRadius: 5,
          background: isDark ? 'rgba(15, 23, 42, 0.78)' : 'rgba(255, 255, 255, 0.92)',
          backdropFilter: 'blur(25px)',
          border: '1px solid rgba(244, 114, 182, 0.35)',
          boxShadow: '0 25px 60px -15px rgba(225, 29, 72, 0.25)',
          textAlign: 'center',
          position: 'relative',
          zIndex: 1,
        }}
      >
        {isLockedByPasscode ? (
          <Box component="form" onSubmit={handleVerifyPasscode}>
            <Box
              sx={{
                display: 'inline-flex',
                p: 2,
                borderRadius: '50%',
                background: 'rgba(244, 63, 94, 0.14)',
                color: '#f43f5e',
                mb: 2,
              }}
            >
              <LockIcon sx={{ fontSize: 38 }} />
            </Box>
            <Typography variant="overline" sx={{ display: 'block', color: '#f472b6', letterSpacing: 2, fontWeight: 700 }}>
              {t('DÀNH RIÊNG CHO', 'FOR')} {data.recipient_name.toUpperCase()}
            </Typography>
            <Typography variant="h5" sx={{ fontWeight: 800, fontFamily: 'serif', mt: 0.5, mb: 1.5 }}>
              {data.title || t('Tin Nhắn Được Bảo Vệ', 'Protected Experience')}
            </Typography>
            <Typography variant="body2" sx={{ color: 'text.secondary', mb: 3 }}>
              {t('Nhập mật mã bí mật từ người gửi để mở khóa điều bất ngờ dành cho bạn.', 'Enter the secret passcode from the sender to unlock your surprise.')}
            </Typography>
            {passcodeError && (
              <Alert severity="error" sx={{ mb: 2, textAlign: 'left' }}>
                {passcodeError}
              </Alert>
            )}
            <TextField
              fullWidth
              type="password"
              label={t('Mã bảo vệ', 'Passcode')}
              value={passcode}
              onChange={(e) => setPasscode(e.target.value)}
              disabled={verifyingPasscode}
              autoFocus
              sx={{ mb: 2.5 }}
            />
            <Button
              type="submit"
              fullWidth
              variant="contained"
              disabled={verifyingPasscode || !passcode.trim()}
              startIcon={verifyingPasscode ? <CircularProgress size={18} color="inherit" /> : <LockIcon />}
              sx={{
                py: 1.3,
                borderRadius: 3,
                fontWeight: 700,
                textTransform: 'none',
                background: 'linear-gradient(135deg, #e11d48, #ec4899)',
              }}
            >
              {verifyingPasscode ? t('Đang kiểm tra...', 'Verifying...') : t('Mở Khóa Ngay', 'Unlock Experience')}
            </Button>
          </Box>
        ) : data.type === 'mystery_gift' ? (
          <Box>
            <Box
              sx={{
                display: 'inline-flex',
                p: 2.2,
                borderRadius: '50%',
                background: 'linear-gradient(135deg, rgba(245, 158, 11, 0.2), rgba(239, 68, 68, 0.2))',
                color: '#f59e0b',
                animation: `${pulse} 2.2s infinite`,
                mb: 2,
              }}
            >
              <GiftIcon sx={{ fontSize: 44 }} />
            </Box>
            <Typography variant="overline" sx={{ display: 'block', color: '#f59e0b', letterSpacing: 2, fontWeight: 700 }}>
              {t('DÀNH TẶNG', 'GIFT FOR')} {data.recipient_name.toUpperCase()}
            </Typography>
            <Typography variant="h4" sx={{ fontWeight: 800, fontFamily: 'serif', mt: 1, mb: 2 }}>
              {data.title}
            </Typography>
            <Typography variant="body1" sx={{ color: 'text.secondary', mb: 3, lineHeight: 1.7 }}>
              {content_config?.envelope_message || t('Mở chiếc hộp quà bí mật dành riêng cho bạn!', 'Open this secret gift box prepared for you!')}
            </Typography>
            {acceptError && (
              <Alert severity="warning" sx={{ mb: 2, textAlign: 'left' }}>
                {acceptError}
              </Alert>
            )}
            {giftOpened ? (
              <Paper
                elevation={0}
                sx={{
                  p: 3,
                  borderRadius: 3,
                  border: '1px solid rgba(245, 158, 11, 0.4)',
                  bgcolor: isDark ? 'rgba(245, 158, 11, 0.08)' : 'rgba(245, 158, 11, 0.1)',
                }}
              >
                <Typography variant="subtitle2" sx={{ color: '#f59e0b', fontWeight: 700, mb: 1 }}>
                  {t('Món Quà Của Bạn ✨', 'Your Surprise Reveal ✨')}
                </Typography>
                <Typography variant="h6" sx={{ fontWeight: 700 }}>
                  {content_config?.revealed_gift || content_config?.message || 'Surprise! 🎁'}
                </Typography>
              </Paper>
            ) : (
              <Button
                variant="contained"
                onClick={() => void handleOpenGift()}
                sx={{
                  px: 4,
                  py: 1.4,
                  borderRadius: 4,
                  fontWeight: 700,
                  textTransform: 'none',
                  background: 'linear-gradient(135deg, #f59e0b, #ef4444)',
                }}
              >
                {t('Mở Hộp Quà 🎁', 'Open Gift Box 🎁')}
              </Button>
            )}
          </Box>
        ) : data.type === 'love_page' ? (
          <Box>
            <Box
              sx={{
                display: 'inline-flex',
                p: 2,
                borderRadius: '50%',
                background: 'rgba(236, 72, 153, 0.15)',
                color: '#ec4899',
                mb: 2,
              }}
            >
              <BookIcon sx={{ fontSize: 38 }} />
            </Box>
            <Typography variant="overline" sx={{ display: 'block', color: '#ec4899', letterSpacing: 2, fontWeight: 700 }}>
              {t('CÂU CHUYỆN CỦA', 'OUR STORY FOR')} {data.recipient_name.toUpperCase()}
            </Typography>
            <Typography variant="h4" sx={{ fontWeight: 800, fontFamily: 'serif', mt: 1, mb: 2 }}>
              {data.title}
            </Typography>
            {computeDaysSince(content_config?.anniversary_date) !== null && (
              <Paper
                elevation={0}
                sx={{
                  p: 2,
                  mb: 3,
                  borderRadius: 3,
                  bgcolor: isDark ? 'rgba(236, 72, 153, 0.12)' : 'rgba(236, 72, 153, 0.08)',
                  border: '1px solid rgba(236, 72, 153, 0.3)',
                }}
              >
                <Typography variant="h5" sx={{ fontWeight: 800, color: '#ec4899' }}>
                  {computeDaysSince(content_config?.anniversary_date)} {t('ngày bên nhau ❤️', 'days together ❤️')}
                </Typography>
              </Paper>
            )}
            <Stack spacing={2} sx={{ textAlign: 'left', mb: 3 }}>
              {(content_config?.sections || []).map((sec) => (
                <Paper
                  key={sec.id}
                  elevation={0}
                  sx={{
                    p: 2.5,
                    borderRadius: 3,
                    bgcolor: isDark ? 'rgba(255, 255, 255, 0.04)' : 'rgba(244, 114, 182, 0.06)',
                    border: '1px solid rgba(236, 72, 153, 0.2)',
                  }}
                >
                  <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 0.5, color: '#ec4899' }}>
                    {sec.title}
                  </Typography>
                  <Typography variant="body2" sx={{ color: 'text.secondary', lineHeight: 1.7 }}>
                    {sec.content}
                  </Typography>
                </Paper>
              ))}
            </Stack>
            {acceptError && (
              <Alert severity="warning" sx={{ mb: 2, textAlign: 'left' }}>
                {acceptError}
              </Alert>
            )}
            {accepted ? (
              <Typography variant="body2" sx={{ color: '#ec4899', fontWeight: 700 }}>
                {t('Đã gửi trái tim yêu thương ❤️', 'Sent a heart back ❤️')}
              </Typography>
            ) : (
              <Button
                variant="contained"
                onClick={() => void handleYes()}
                sx={{
                  px: 3.5,
                  py: 1.2,
                  borderRadius: 4,
                  fontWeight: 700,
                  textTransform: 'none',
                  background: 'linear-gradient(135deg, #ec4899, #8b5cf6)',
                }}
              >
                {t('Gửi Trái Tim ❤️', 'Send Love ❤️')}
              </Button>
            )}
          </Box>
        ) : accepted ? (
          <Box>
            <Box
              sx={{
                display: 'inline-flex',
                p: 2.5,
                borderRadius: '50%',
                background: 'linear-gradient(135deg, #f43f5e, #ec4899)',
                color: '#fff',
                animation: `${pulse} 2s infinite`,
                mb: 3,
              }}
            >
              <PartyIcon sx={{ fontSize: 50 }} />
            </Box>
            <Typography variant="h4" sx={{ fontWeight: 800, fontFamily: 'serif', color: '#f43f5e', mb: 2 }}>
              Forever & Always ❤️
            </Typography>
            {acceptError && (
              <Alert severity="warning" sx={{ mb: 2, textAlign: 'left' }}>
                {acceptError}
              </Alert>
            )}
            <Typography variant="body1" sx={{ color: 'text.secondary', lineHeight: 1.8 }}>
              {content_config?.celebration_message || `Thank you for saying YES, ${data.recipient_name}! Every beat of my heart belongs to you.`}
            </Typography>
          </Box>
        ) : (
          <Box>
            <Box
              sx={{
                display: 'inline-flex',
                p: 2,
                borderRadius: '50%',
                background: 'rgba(244, 63, 94, 0.15)',
                color: '#f43f5e',
                animation: `${pulse} 2.5s infinite`,
                mb: 2.5,
              }}
            >
              <HeartIcon sx={{ fontSize: 40 }} />
            </Box>

            <Typography variant="overline" sx={{ color: '#f472b6', letterSpacing: 2, fontWeight: 700 }}>
              DEAR {data.recipient_name.toUpperCase()}
            </Typography>

            <Typography
              variant="h4"
              sx={{
                fontWeight: 800,
                fontFamily: 'serif',
                background: 'linear-gradient(135deg, #f43f5e, #fb7185, #f472b6)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                mt: 1,
                mb: 2.5,
                fontSize: { xs: '1.6rem', sm: '2.125rem' },
              }}
            >
              {question}
            </Typography>

            <Typography variant="body1" sx={{ color: 'text.secondary', mb: 5, lineHeight: 1.8, fontStyle: 'italic' }}>
              &ldquo;{message}&rdquo;
            </Typography>

            {/* YES and runaway NO buttons container */}
            <Box
              sx={{
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: 2,
                minHeight: 80,
                position: 'relative',
              }}
            >
              <Button
                variant="contained"
                onClick={() => void handleYes()}
                sx={{
                  px: 3.5,
                  py: 1.4,
                  borderRadius: 4,
                  fontWeight: 700,
                  fontSize: '1.05rem',
                  textTransform: 'none',
                  background: 'linear-gradient(135deg, #e11d48, #ec4899)',
                  boxShadow: '0 10px 25px -5px rgba(225, 29, 72, 0.5)',
                  transform: `scale(${1 + Math.min(noHoverCount * 0.08, 0.35)})`,
                  transition: 'transform 0.2s ease',
                  '&:hover': {
                    background: 'linear-gradient(135deg, #be123c, #db2777)',
                  },
                }}
              >
                {yesText}
              </Button>

              <Button
                variant="outlined"
                onMouseEnter={handleNoDodge}
                onTouchStart={handleNoDodge}
                sx={{
                  px: 3,
                  py: 1.2,
                  borderRadius: 4,
                  textTransform: 'none',
                  borderColor: isDark ? 'rgba(255, 255, 255, 0.2)' : 'rgba(244, 63, 94, 0.35)',
                  color: 'text.secondary',
                  transform: isShrinkMode
                    ? `scale(${Math.max(0.45, 1 - noHoverCount * 0.12)})`
                    : noPosition
                    ? `translate(${noPosition.x}px, ${noPosition.y}px)`
                    : 'none',
                  transition: 'transform 0.15s ease-out',
                }}
              >
                {currentNoPhrase}
              </Button>
            </Box>
          </Box>
        )}
      </Paper>
    </Box>
  );
}
