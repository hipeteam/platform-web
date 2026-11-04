import React, { useState } from 'react';
import {
  Box,
  Typography,
  Paper,
  Button,
  Grid,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  LinearProgress,
} from '@mui/material';
import {
  SportsEsports as GameIcon,
  EmojiEvents as TrophyIcon,
  PlayArrow as PlayIcon,
} from '@mui/icons-material';

interface MiniGameHubProps {
  onGameComplete: (coinsEarned: number, xpEarned: number) => void;
}

export function MiniGameHub({ onGameComplete }: MiniGameHubProps) {
  const [activeGame, setActiveGame] = useState<'ball' | 'bubble' | null>(null);
  const [gameScore, setGameScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(15);
  const [isPlaying, setIsPlaying] = useState(false);

  const startGame = (type: 'ball' | 'bubble') => {
    setActiveGame(type);
    setGameScore(0);
    setTimeLeft(15);
    setIsPlaying(true);

    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          setIsPlaying(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  const handleTargetClick = () => {
    if (!isPlaying) return;
    setGameScore((prev) => prev + 10);
  };

  const finishGame = () => {
    const coins = Math.max(10, Math.floor(gameScore / 2));
    const xp = Math.max(5, Math.floor(gameScore / 3));
    onGameComplete(coins, xp);
    setActiveGame(null);
  };

  return (
    <Box>
      <Box sx={{ mb: 3 }}>
        <Typography variant="h6" sx={{ fontWeight: 700, color: '#f59e0b' }}>
          🎮 Pet Activities & Mini Games
        </Typography>
        <Typography variant="body2" sx={{ color: 'text.secondary' }}>
          Play quick, cozy mini-games with your pet to bond, earn Pet Coins, and gain Level XP!
        </Typography>
      </Box>

      <Grid container spacing={3}>
        {/* Game 1: Yarn Ball Catch */}
        <Grid item xs={12} sm={6}>
          <Paper
            elevation={0}
            sx={{
              p: 3,
              borderRadius: 4,
              background: 'linear-gradient(135deg, rgba(249, 115, 22, 0.15), rgba(234, 88, 12, 0.05))',
              border: '1px solid rgba(249, 115, 22, 0.25)',
              display: 'flex',
              flexDirection: 'column',
              gap: 2,
            }}
          >
            <Typography variant="h6" sx={{ fontWeight: 700 }}>
              🧶 Catch the Yarn Ball
            </Typography>
            <Typography variant="body2" sx={{ color: 'text.secondary' }}>
              Tap the moving yarn ball as fast as you can before the clock runs out!
            </Typography>
            <Button
              variant="contained"
              startIcon={<PlayIcon />}
              onClick={() => startGame('ball')}
              sx={{
                borderRadius: 3,
                textTransform: 'none',
                fontWeight: 700,
                bgcolor: '#f97316',
                '&:hover': { bgcolor: '#ea580c' },
              }}
            >
              Play (15s)
            </Button>
          </Paper>
        </Grid>

        {/* Game 2: Soapy Bubble Pop */}
        <Grid item xs={12} sm={6}>
          <Paper
            elevation={0}
            sx={{
              p: 3,
              borderRadius: 4,
              background: 'linear-gradient(135deg, rgba(6, 182, 212, 0.15), rgba(8, 145, 178, 0.05))',
              border: '1px solid rgba(6, 182, 212, 0.25)',
              display: 'flex',
              flexDirection: 'column',
              gap: 2,
            }}
          >
            <Typography variant="h6" sx={{ fontWeight: 700 }}>
              🫧 Bubble Pop Joy
            </Typography>
            <Typography variant="body2" sx={{ color: 'text.secondary' }}>
              Pop shimmering bath bubbles floating in the air for gentle relaxation!
            </Typography>
            <Button
              variant="contained"
              startIcon={<PlayIcon />}
              onClick={() => startGame('bubble')}
              sx={{
                borderRadius: 3,
                textTransform: 'none',
                fontWeight: 700,
                bgcolor: '#06b6d4',
                '&:hover': { bgcolor: '#0891b2' },
              }}
            >
              Play (15s)
            </Button>
          </Paper>
        </Grid>
      </Grid>

      {/* Mini Game Modal Playground */}
      <Dialog open={Boolean(activeGame)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontWeight: 700, display: 'flex', justifyContent: 'space-between' }}>
          <span>{activeGame === 'ball' ? '🧶 Yarn Ball Catch' : '🫧 Bubble Pop'}</span>
          <span style={{ color: '#f59e0b' }}>Time: {timeLeft}s</span>
        </DialogTitle>
        <DialogContent sx={{ textAlign: 'center', py: 4 }}>
          <Box sx={{ mb: 2 }}>
            <LinearProgress variant="determinate" value={(timeLeft / 15) * 100} sx={{ height: 8, borderRadius: 4 }} />
          </Box>
          <Typography variant="h5" sx={{ fontWeight: 800, mb: 3 }}>
            Score: {gameScore}
          </Typography>

          {isPlaying ? (
            <Box
              sx={{
                height: 220,
                borderRadius: 4,
                bgcolor: 'rgba(0,0,0,0.2)',
                position: 'relative',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Button
                variant="contained"
                onClick={handleTargetClick}
                sx={{
                  width: 80,
                  height: 80,
                  borderRadius: '50%',
                  minWidth: 0,
                  fontSize: 32,
                  bgcolor: activeGame === 'ball' ? '#f97316' : '#06b6d4',
                  boxShadow: '0 8px 20px rgba(0,0,0,0.3)',
                  transform: `scale(${1 + (gameScore % 3) * 0.1})`,
                  transition: 'transform 0.1s ease',
                }}
              >
                {activeGame === 'ball' ? '🧶' : '🫧'}
              </Button>
            </Box>
          ) : (
            <Box sx={{ py: 3 }}>
              <TrophyIcon sx={{ fontSize: 60, color: '#f59e0b', mb: 1 }} />
              <Typography variant="h5" sx={{ fontWeight: 700 }}>
                Awesome Job! 🎉
              </Typography>
              <Typography variant="body2" sx={{ color: 'text.secondary', mt: 1 }}>
                Earned: +{Math.max(10, Math.floor(gameScore / 2))} Coins • +{Math.max(5, Math.floor(gameScore / 3))} XP
              </Typography>
            </Box>
          )}
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button disabled={isPlaying} onClick={finishGame} variant="contained" color="warning" fullWidth>
            Claim Rewards & Return
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
