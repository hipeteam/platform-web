import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import {
  Box,
  Typography,
  Button,
  Paper,
  CircularProgress,
  keyframes,
} from '@mui/material';
import {
  Favorite as HeartIcon,
  Celebration as PartyIcon,
} from '@mui/icons-material';
import {
  fetchPublicExperience,
  recordPublicAcceptance,
  PublicExperience,
} from '@/services/loveLabApi';

const pulse = keyframes`
  0% { transform: scale(1); }
  50% { transform: scale(1.08); }
  100% { transform: scale(1); }
`;

const floatUp = keyframes`
  0% { transform: translateY(0) rotate(0deg); opacity: 1; }
  100% { transform: translateY(-800px) rotate(360deg); opacity: 0; }
`;

export function PublicExperienceView() {
  const { slug } = useParams<{ slug: string }>();
  const [data, setData] = useState<PublicExperience | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  // Confession state
  const [accepted, setAccepted] = useState(false);
  const [noPosition, setNoPosition] = useState<{ x: number; y: number } | null>(null);
  const [noHoverCount, setNoHoverCount] = useState(0);

  useEffect(() => {
    if (!slug) return;
    fetchPublicExperience(slug)
      .then((res: PublicExperience) => {
        setData(res);
        if (res.accepted_at) {
          setAccepted(true);
        }
      })
      .catch((err: unknown) => {
        setError((err as { response?: { data?: { detail?: string } } })?.response?.data?.detail || 'Experience not found.');
      })
      .finally(() => setLoading(false));
  }, [slug]);

  const handleYes = async () => {
    setAccepted(true);
    if (slug) {
      await recordPublicAcceptance(slug);
    }
  };

  const handleNoDodge = () => {
    // Random offset within bounding box
    const randX = (Math.random() - 0.5) * 240;
    const randY = (Math.random() - 0.5) * 160;
    setNoPosition({ x: randX, y: randY });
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
      <Box sx={{ textAlign: 'center', py: 12 }}>
        <Typography variant="h5" sx={{ color: 'text.secondary' }}>
          {error || 'Secret link not found.'}
        </Typography>
      </Box>
    );
  }

  const { content_config } = data;
  const question = content_config?.question || 'Will you be my Valentine?';
  const message = content_config?.message || 'Every moment with you is precious...';
  const yesText = content_config?.yes_text || 'YES! ❤️';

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
          maxWidth: 580,
          width: '100%',
          p: { xs: 4, sm: 6 },
          borderRadius: 5,
          background: 'rgba(255, 255, 255, 0.05)',
          backdropFilter: 'blur(25px)',
          border: '1px solid rgba(244, 114, 182, 0.3)',
          boxShadow: '0 25px 60px -15px rgba(225, 29, 72, 0.25)',
          textAlign: 'center',
          position: 'relative',
          zIndex: 1,
        }}
      >
        {accepted ? (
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
              }}
            >
              {question}
            </Typography>

            <Typography variant="body1" sx={{ color: 'text.secondary', mb: 5, lineHeight: 1.8, fontStyle: 'italic' }}>
              "{message}"
            </Typography>

            {/* YES and runaway NO buttons container */}
            <Box
              sx={{
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'center',
                gap: 3,
                minHeight: 80,
                position: 'relative',
              }}
            >
              <Button
                variant="contained"
                onClick={handleYes}
                sx={{
                  px: 4,
                  py: 1.5,
                  borderRadius: 4,
                  fontWeight: 700,
                  fontSize: '1.05rem',
                  textTransform: 'none',
                  background: 'linear-gradient(135deg, #e11d48, #ec4899)',
                  boxShadow: '0 10px 25px -5px rgba(225, 29, 72, 0.5)',
                  transform: `scale(${1 + Math.min(noHoverCount * 0.1, 0.5)})`,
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
                  borderColor: 'rgba(255, 255, 255, 0.2)',
                  color: 'text.secondary',
                  transform: noPosition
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
