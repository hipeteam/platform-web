import React, { useState, useEffect } from 'react';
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
  EmojiEvents as TrophyIcon,
  PlayArrow as PlayIcon,
} from '@mui/icons-material';
import { petSound } from '../utils/petSoundFx';
import { useLanguage } from '@/lib/language-context';

interface MiniGameHubProps {
  onGameComplete: (coinsEarned: number, xpEarned: number) => void;
}

export function MiniGameHub({ onGameComplete }: MiniGameHubProps) {
  const { t } = useLanguage();
  const [activeGame, setActiveGame] = useState<'ball' | 'bubble' | null>(null);
  const [gameScore, setGameScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(15);
  const [isPlaying, setIsPlaying] = useState(false);
  const [targetPos, setTargetPos] = useState<{ x: number; y: number }>({ x: 50, y: 50 });

  useEffect(() => {
    let timer: ReturnType<typeof setInterval>;
    if (isPlaying && timeLeft > 0) {
      timer = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            setIsPlaying(false);
            petSound.playVictory();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [isPlaying, timeLeft]);

  // Target jumps around periodically
  useEffect(() => {
    let moveTimer: ReturnType<typeof setInterval>;
    if (isPlaying) {
      moveTimer = setInterval(() => {
        setTargetPos({
          x: Math.floor(Math.random() * 70) + 15,
          y: Math.floor(Math.random() * 65) + 15,
        });
      }, 900);
    }
    return () => clearInterval(moveTimer);
  }, [isPlaying]);

  const startGame = (type: 'ball' | 'bubble') => {
    setActiveGame(type);
    setGameScore(0);
    setTimeLeft(15);
    setIsPlaying(true);
    setTargetPos({ x: 50, y: 50 });
  };

  const handleTargetClick = () => {
    if (!isPlaying) return;
    petSound.playPetPop();
    setGameScore((prev) => prev + 10);
    // Instant jump on tap
    setTargetPos({
      x: Math.floor(Math.random() * 70) + 15,
      y: Math.floor(Math.random() * 65) + 15,
    });
  };

  const finishGame = () => {
    const coins = Math.max(15, Math.floor(gameScore * 1.5));
    const xp = Math.max(10, Math.floor(gameScore * 1.2));
    onGameComplete(coins, xp);
    setActiveGame(null);
  };

  return (
    <Box>
      <Box sx={{ mb: 3 }}>
        <Typography variant="h5" sx={{ fontWeight: 800, color: '#f59e0b' }}>
          {t('🎮 Thử Thách Luyện Tập & Mini-Game', '🎮 Training Trials & Mini-Games')}
        </Typography>
        <Typography variant="body2" sx={{ color: 'text.secondary' }}>
          {t(
            'Tham gia các trò chơi phản xạ nhanh cùng linh thú để rèn luyện thân pháp, tích lũy Xu và Kinh nghiệm (XP)!',
            'Play quick reflex mini-games with your creature to bond, gain speed, earn Coins and XP!',
          )}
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
              border: '1px solid rgba(249, 115, 22, 0.3)',
              display: 'flex',
              flexDirection: 'column',
              gap: 2,
            }}
          >
            <Typography variant="h6" sx={{ fontWeight: 800 }}>
              🧶 {t('Bắt Cuộn Len Nhanh Tay', 'Catch the Yarn Ball')}
            </Typography>
            <Typography variant="body2" sx={{ color: 'text.secondary' }}>
              {t(
                'Cuộn len ma thuật sẽ nhảy nhót liên tục! Nhấp thật nhanh vào cuộn len trước khi đồng hồ đếm ngược hết giờ!',
                'The magical yarn ball bounces around! Tap as many times as you can before the 15-second clock runs out!',
              )}
            </Typography>
            <Button
              variant="contained"
              startIcon={<PlayIcon />}
              onClick={() => startGame('ball')}
              sx={{
                borderRadius: 3,
                textTransform: 'none',
                fontWeight: 800,
                bgcolor: '#f97316',
                '&:hover': { bgcolor: '#ea580c' },
              }}
            >
              {t('Bắt Đầu Chơi (15s)', 'Play Now (15s)')}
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
              border: '1px solid rgba(6, 182, 212, 0.3)',
              display: 'flex',
              flexDirection: 'column',
              gap: 2,
            }}
          >
            <Typography variant="h6" sx={{ fontWeight: 800 }}>
              🫧 {t('Bong Bóng Nước Thần Kỳ', 'Mystic Bubble Pop')}
            </Typography>
            <Typography variant="body2" sx={{ color: 'text.secondary' }}>
              {t(
                'Những bong bóng nguyên tố lơ lửng trong không trung. Làm vỡ thật nhiều bóng để kích hoạt dòng chảy năng lượng!',
                'Elemental water bubbles float through the sky. Pop as many as possible to recharge your elemental energy!',
              )}
            </Typography>
            <Button
              variant="contained"
              startIcon={<PlayIcon />}
              onClick={() => startGame('bubble')}
              sx={{
                borderRadius: 3,
                textTransform: 'none',
                fontWeight: 800,
                bgcolor: '#06b6d4',
                '&:hover': { bgcolor: '#0891b2' },
              }}
            >
              {t('Bắt Đầu Chơi (15s)', 'Play Now (15s)')}
            </Button>
          </Paper>
        </Grid>
      </Grid>

      {/* Mini Game Modal Playground */}
      <Dialog open={Boolean(activeGame)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontWeight: 800, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span>
            {activeGame === 'ball'
              ? t('🧶 Cuộn Len Nhanh Tay', '🧶 Catch the Yarn Ball')
              : t('🫧 Bong Bóng Nước', '🫧 Mystic Bubble')}
          </span>
          <span style={{ color: '#f59e0b', fontSize: '1rem' }}>{t('Thời gian:', 'Time:')} {timeLeft}s</span>
        </DialogTitle>
        <DialogContent sx={{ textAlign: 'center', py: 3 }}>
          <Box sx={{ mb: 2 }}>
            <LinearProgress variant="determinate" value={(timeLeft / 15) * 100} sx={{ height: 8, borderRadius: 4 }} color="warning" />
          </Box>
          <Typography variant="h5" sx={{ fontWeight: 900, mb: 2.5 }}>
            {t('Điểm số:', 'Score:')} {gameScore}
          </Typography>

          {isPlaying ? (
            <Box
              sx={{
                height: 240,
                borderRadius: 4,
                bgcolor: 'rgba(0,0,0,0.3)',
                position: 'relative',
                overflow: 'hidden',
                border: '1px solid rgba(255,255,255,0.1)',
              }}
            >
              <Button
                variant="contained"
                onClick={handleTargetClick}
                sx={{
                  position: 'absolute',
                  left: `${targetPos.x}%`,
                  top: `${targetPos.y}%`,
                  transform: 'translate(-50%, -50%)',
                  width: 72,
                  height: 72,
                  borderRadius: '50%',
                  minWidth: 0,
                  fontSize: 32,
                  bgcolor: activeGame === 'ball' ? '#f97316' : '#06b6d4',
                  boxShadow: '0 8px 25px rgba(0,0,0,0.5)',
                  transition: 'left 0.25s ease, top 0.25s ease',
                  '&:active': { transform: 'translate(-50%, -50%) scale(0.9)' },
                }}
              >
                {activeGame === 'ball' ? '🧶' : '🫧'}
              </Button>
            </Box>
          ) : (
            <Box sx={{ py: 3 }}>
              <TrophyIcon sx={{ fontSize: 64, color: '#f59e0b', mb: 1 }} />
              <Typography variant="h5" sx={{ fontWeight: 800 }}>
                {t('Tuyệt Vời! Thử Thách Hoàn Thành! 🎉', 'Awesome! Trial Completed! 🎉')}
              </Typography>
              <Typography variant="body2" sx={{ color: 'text.secondary', mt: 1, fontWeight: 700 }}>
                {t('Phần thưởng đạt được:', 'Rewards Earned:')} +{Math.max(15, Math.floor(gameScore * 1.5))} {t('Xu', 'Coins')} • +{Math.max(10, Math.floor(gameScore * 1.2))} XP
              </Typography>
            </Box>
          )}
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button disabled={isPlaying} onClick={finishGame} variant="contained" color="warning" fullWidth sx={{ borderRadius: 3, fontWeight: 800, textTransform: 'none' }}>
            {t('Nhận Thưởng & Trở Về', 'Claim Rewards & Return')}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
