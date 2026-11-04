import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Box,
  Typography,
  Paper,
  Button,
  Chip,
  IconButton,
  Tooltip,
  keyframes,
} from '@mui/material';
import {
  Restaurant as FoodIcon,
  SportsBaseball as BallIcon,
  TouchApp as PetIcon,
  Bedtime as SleepIcon,
  WbSunny as DayIcon,
  Refresh as ResetPosIcon,
} from '@mui/icons-material';
import { CreatureVisual } from './CreatureVisual';
import { PlayerCreature } from '@/services/battlePetsApi';
import { petSound } from '../utils/petSoundFx';

// Keyframe animations for expressive interactions
const heartFloat = keyframes`
  0% { transform: translate(-50%, 0) scale(0.6); opacity: 0; }
  20% { transform: translate(-50%, -15px) scale(1.2); opacity: 1; }
  80% { transform: translate(calc(-50% + var(--dx, 0px)), -50px) scale(1); opacity: 0.9; }
  100% { transform: translate(calc(-50% + var(--dx, 0px)), -75px) scale(0.7); opacity: 0; }
`;

const bounceLanding = keyframes`
  0% { transform: scale(1.3, 0.7); }
  40% { transform: scale(0.85, 1.15); }
  70% { transform: scale(1.05, 0.95); }
  100% { transform: scale(1, 1); }
`;

const foodDrop = keyframes`
  0% { transform: translateY(-80px) scale(0.5); opacity: 0; }
  60% { transform: translateY(0px) scale(1.1); opacity: 1; }
  80% { transform: translateY(-10px) scale(0.95); }
  100% { transform: translateY(0px) scale(1); }
`;

const speechBubblePop = keyframes`
  0% { transform: scale(0); opacity: 0; }
  70% { transform: scale(1.1); opacity: 1; }
  100% { transform: scale(1); opacity: 1; }
`;

interface FloatingHeart {
  id: number;
  x: number;
  y: number;
  dx: number;
  icon?: string;
}

interface PlaygroundItem {
  id: number;
  type: 'food' | 'ball';
  x: number;
  y: number;
}

interface InteractivePlaygroundStageProps {
  creature: PlayerCreature;
  onBondGain?: (amount: number) => void;
}

export function InteractivePlaygroundStage({
  creature,
  onBondGain,
}: InteractivePlaygroundStageProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  // Position in percentage (0 to 100) inside container
  const [petPos, setPetPos] = useState<{ x: number; y: number }>({ x: 50, y: 55 });
  const petPosRef = useRef(petPos);
  petPosRef.current = petPos;
  const [direction, setDirection] = useState<'left' | 'right'>('right');
  const [state, setState] = useState<'idle' | 'walking' | 'sleeping' | 'happy' | 'eating' | 'playing'>('idle');
  const [speech, setSpeech] = useState<string | null>('👋 Chạm vào mình đi!');
  const [isDragging, setIsDragging] = useState(false);
  
  // Interactive particles & dropped items
  const [hearts, setHearts] = useState<FloatingHeart[]>([]);
  const [activeItem, setActiveItem] = useState<PlaygroundItem | null>(null);

  // Bond & mood
  const [happiness, setHappiness] = useState<number>(85);

  const spawnFloatingEffect = (x: number, y: number, icon: string = '❤️') => {
    const id = Date.now() + Math.random();
    const dx = (Math.random() - 0.5) * 40;
    setHearts((prev) => [...prev.slice(-10), { id, x, y, dx, icon }]);
    setTimeout(() => {
      setHearts((prev) => prev.filter((h) => h.id !== id));
    }, 1200);
  };

  const showQuickSpeech = (text: string, durationMs: number = 3000) => {
    setSpeech(text);
    setTimeout(() => {
      setSpeech((current) => (current === text ? null : current));
    }, durationMs);
  };

  // 1. Autonomous roaming (Tự do đi lại khi rảnh rỗi)
  useEffect(() => {
    if (state === 'sleeping' || state === 'eating' || isDragging || activeItem) {
      return;
    }

    const roamInterval = setInterval(() => {
      // 60% chance to roam, 40% chance to idle/look around
      if (Math.random() > 0.4) {
        const nextX = Math.max(15, Math.min(85, petPos.x + (Math.random() * 40 - 20)));
        const nextY = Math.max(40, Math.min(75, petPos.y + (Math.random() * 20 - 10)));
        
        setDirection(nextX > petPos.x ? 'right' : 'left');
        setState('walking');
        setPetPos({ x: nextX, y: nextY });

        // Stop walking after reaching target
        setTimeout(() => {
          setState((curr) => (curr === 'walking' ? 'idle' : curr));
        }, 1800);
      } else {
        // Occasional idle chatter
        const idleDialogues = [
          '✨ Cỏ ở đây êm ghê!',
          '🎵 La la la~',
          '👀 Bạn đang xem gì đó?',
          '🍃 Gió mát thật!',
        ];
        if (Math.random() > 0.6) {
          showQuickSpeech(idleDialogues[Math.floor(Math.random() * idleDialogues.length)], 2500);
        }
      }
    }, 4500);

    return () => clearInterval(roamInterval);
  }, [petPos, state, isDragging, activeItem]);

  // 2. Chạy tới vật phẩm khi có thức ăn hoặc đồ chơi
  useEffect(() => {
    if (!activeItem || isDragging) return;

    setState('walking');
    setDirection(activeItem.x > petPosRef.current.x ? 'right' : 'left');

    const approachTimer = setTimeout(() => {
      setPetPos({ x: activeItem.x, y: Math.min(75, activeItem.y + 2) });
      
      // Reached item
      setTimeout(() => {
        if (activeItem.type === 'food') {
          setState('eating');
          showQuickSpeech('😋 Măm măm ngon quá!');
          spawnFloatingEffect(activeItem.x, activeItem.y - 15, '🍗');
          setHappiness((h) => Math.min(100, h + 10));
          if (onBondGain) onBondGain(15);
        } else {
          setState('playing');
          showQuickSpeech('⚽ Tung hứng vui quá!');
          spawnFloatingEffect(activeItem.x, activeItem.y - 15, '⭐');
          setHappiness((h) => Math.min(100, h + 8));
          if (onBondGain) onBondGain(10);
        }

        setTimeout(() => {
          setActiveItem(null);
          setState('happy');
          spawnFloatingEffect(activeItem.x, activeItem.y - 15, '❤️');
          setTimeout(() => setState('idle'), 1500);
        }, 1500);
      }, 1600);
    }, 100);

    return () => clearTimeout(approachTimer);
  }, [activeItem, isDragging, onBondGain]);

  // 3. User click vào sân chơi để gọi thú đến vị trí chuột (Tap to Walk)
  const handleStageClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (isDragging || activeItem) return;
    if (!containerRef.current) return;

    // Check if clicked directly on ground
    const rect = containerRef.current.getBoundingClientRect();
    const clickX = ((e.clientX - rect.left) / rect.width) * 100;
    const clickY = ((e.clientY - rect.top) / rect.height) * 100;

    // Restrict within walkable area
    const targetX = Math.max(15, Math.min(85, clickX));
    const targetY = Math.max(40, Math.min(75, clickY));

    setDirection(targetX > petPos.x ? 'right' : 'left');
    setState('walking');
    setPetPos({ x: targetX, y: targetY });

    spawnFloatingEffect(targetX, targetY, '🐾');

    setTimeout(() => {
      setState((curr) => (curr === 'walking' ? 'idle' : curr));
    }, 1400);
  };

  // 4. Petting / Xoa đầu trực tiếp
  const handlePetDirect = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (state === 'sleeping') {
      setState('idle');
      showQuickSpeech('🥱 Oaaa, bạn gọi mình dậy à?', 2000);
      return;
    }

    setState('happy');
    petSound.playPetPop();
    showQuickSpeech('🥰 Thích quá, cảm ơn sen nhé!', 2500);
    spawnFloatingEffect(petPos.x, petPos.y - 15, '💖');
    spawnFloatingEffect(petPos.x - 5, petPos.y - 20, '✨');
    setHappiness((h) => Math.min(100, h + 5));
    if (onBondGain) onBondGain(5);

    setTimeout(() => {
      setState((curr) => (curr === 'happy' ? 'idle' : curr));
    }, 1800);
  };

  // 5. Drag and Drop Pet (Nhấc pet lên không trung)
  const handleMouseDown = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsDragging(true);
    setState('happy');
    showQuickSpeech('🚀 Woaa nhấc bổng lên trời nè!', 1500);
  };

  const handleMouseMove = useCallback((e: MouseEvent) => {
    if (!isDragging || !containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const currX = ((e.clientX - rect.left) / rect.width) * 100;
    const currY = ((e.clientY - rect.top) / rect.height) * 100;

    setPetPos({
      x: Math.max(10, Math.min(90, currX)),
      y: Math.max(20, Math.min(75, currY)),
    });
  }, [isDragging]);

  const handleMouseUp = useCallback(() => {
    if (isDragging) {
      setIsDragging(false);
      // Fall down to the ground if high up
      setPetPos((prev) => ({
        x: prev.x,
        y: Math.max(50, Math.min(75, prev.y)),
      }));
      setState('happy');
      spawnFloatingEffect(petPos.x, petPos.y - 10, '💨');
      showQuickSpeech('✨ Tiếp đất an toàn!', 2000);
      setTimeout(() => setState('idle'), 1500);
    }
  }, [isDragging, petPos]);

  useEffect(() => {
    if (isDragging) {
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
    }
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDragging, handleMouseMove, handleMouseUp]);

  // Actions: Ném đồ ăn / Đồ chơi / Cho ngủ
  const handleDropFood = () => {
    petSound.playPetPop();
    setActiveItem({
      id: Date.now(),
      type: 'food',
      x: petPos.x > 50 ? 25 : 75,
      y: 65,
    });
    showQuickSpeech('🍖 Có mùi thức ăn thơm quá!');
  };

  const handleDropBall = () => {
    petSound.playHit();
    setActiveItem({
      id: Date.now(),
      type: 'ball',
      x: petPos.x > 50 ? 30 : 70,
      y: 65,
    });
    showQuickSpeech('⚽ Bóng lăn kìa! Bắt lấy!');
  };

  const toggleSleep = () => {
    if (state === 'sleeping') {
      setState('idle');
      showQuickSpeech('☀️ Chào buổi sáng! Mình tràn đầy năng lượng rồi!');
    } else {
      setState('sleeping');
      showQuickSpeech('💤 Khò khò... buồn ngủ quá rồi...', 3000);
    }
  };

  return (
    <Box>
      {/* Playground Stage Area */}
      <Paper
        ref={containerRef}
        onClick={handleStageClick}
        elevation={0}
        sx={{
          height: { xs: 340, sm: 420 },
          borderRadius: 5,
          position: 'relative',
          overflow: 'hidden',
          cursor: isDragging ? 'grabbing' : 'pointer',
          userSelect: 'none',
          // Vibrant Sky & Garden Gradient
          background: state === 'sleeping'
            ? 'linear-gradient(180deg, #091e3a 0%, #1e293b 60%, #064e3b 100%)'
            : 'linear-gradient(180deg, #7dd3fc 0%, #bae6fd 45%, #86efac 46%, #22c55e 75%, #15803d 100%)',
          border: '2px solid rgba(255, 255, 255, 0.2)',
          boxShadow: '0 20px 40px -15px rgba(0, 0, 0, 0.5)',
          transition: 'background 1s ease',
        }}
      >
        {/* Sky Decorative Elements (Sun/Moon & Clouds) */}
        <Box sx={{ position: 'absolute', top: 20, right: 25, zIndex: 1 }}>
          {state === 'sleeping' ? (
            <Chip
              icon={<SleepIcon sx={{ color: '#facc15 !important' }} />}
              label="Bầu trời đêm"
              size="small"
              sx={{ bgcolor: 'rgba(0,0,0,0.5)', color: '#fff', backdropFilter: 'blur(6px)' }}
            />
          ) : (
            <Chip
              icon={<DayIcon sx={{ color: '#f59e0b !important' }} />}
              label="Sân chơi ngập nắng"
              size="small"
              sx={{ bgcolor: 'rgba(255,255,255,0.7)', color: '#166534', fontWeight: 700, backdropFilter: 'blur(6px)' }}
            />
          )}
        </Box>

        {/* Playground Info Header */}
        <Box sx={{ position: 'absolute', top: 18, left: 20, zIndex: 1 }}>
          <Typography variant="subtitle1" sx={{ fontWeight: 800, color: state === 'sleeping' ? '#fff' : '#0f172a' }}>
            🏡 Sân Chơi Tương Tác: {creature.nickname}
          </Typography>
          <Typography variant="caption" sx={{ color: state === 'sleeping' ? 'rgba(255,255,255,0.7)' : '#166534', display: 'block', fontWeight: 600 }}>
            Hạnh phúc: {happiness}% • {state === 'walking' ? 'Đang đi dạo...' : state === 'sleeping' ? 'Đang ngủ...' : state === 'happy' ? 'Rất thích!' : 'Đang đợi bạn chơi'}
          </Typography>
        </Box>

        {/* Dropped Item on Ground */}
        {activeItem && (
          <Box
            sx={{
              position: 'absolute',
              left: `${activeItem.x}%`,
              top: `${activeItem.y}%`,
              transform: 'translate(-50%, -50%)',
              zIndex: 3,
              fontSize: '2.5rem',
              animation: `${foodDrop} 0.5s ease-out forwards`,
              filter: 'drop-shadow(0 4px 6px rgba(0,0,0,0.3))',
            }}
          >
            {activeItem.type === 'food' ? '🍗' : '⚽'}
          </Box>
        )}

        {/* Floating Particle FX (Hearts / Stars) */}
        {hearts.map((h) => (
          <Box
            key={h.id}
            sx={{
              position: 'absolute',
              left: `${h.x}%`,
              top: `${h.y}%`,
              fontSize: '1.8rem',
              pointerEvents: 'none',
              zIndex: 10,
              '--dx': `${h.dx}px`,
              animation: `${heartFloat} 1.2s ease-out forwards`,
            }}
          >
            {h.icon || '❤️'}
          </Box>
        ))}

        {/* Pet Container */}
        <Box
          onMouseDown={handleMouseDown}
          onClick={handlePetDirect}
          sx={{
            position: 'absolute',
            left: `${petPos.x}%`,
            top: `${petPos.y}%`,
            transform: 'translate(-50%, -50%)',
            transition: isDragging
              ? 'none'
              : state === 'walking'
              ? 'left 1.6s ease-in-out, top 1.6s ease-in-out'
              : 'left 0.3s ease, top 0.3s ease',
            zIndex: 5,
            cursor: isDragging ? 'grabbing' : 'grab',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
          }}
        >
          {/* Speech Bubble */}
          {speech && (
            <Paper
              elevation={3}
              sx={{
                mb: 1,
                px: 1.8,
                py: 0.6,
                borderRadius: 4,
                bgcolor: 'rgba(255, 255, 255, 0.95)',
                color: '#0f172a',
                border: '1px solid #e2e8f0',
                fontWeight: 700,
                fontSize: '0.8rem',
                whiteSpace: 'nowrap',
                animation: `${speechBubblePop} 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275)`,
                boxShadow: '0 8px 16px rgba(0,0,0,0.15)',
                '&::after': {
                  content: '""',
                  position: 'absolute',
                  bottom: -6,
                  left: '50%',
                  transform: 'translateX(-50%)',
                  borderWidth: '6px 6px 0',
                  borderStyle: 'solid',
                  borderColor: 'rgba(255, 255, 255, 0.95) transparent',
                  display: 'block',
                  width: 0,
                },
              }}
            >
              {speech}
            </Paper>
          )}

          {/* Sleeping 'Zzz' Animation */}
          {state === 'sleeping' && (
            <Typography
              variant="h6"
              sx={{
                position: 'absolute',
                top: -30,
                right: -10,
                fontWeight: 900,
                color: '#38bdf8',
                animation: `${heartFloat} 2s infinite ease-out`,
              }}
            >
              Zzz...
            </Typography>
          )}

          {/* Creature Visual with Motion & Direction */}
          <Box
            sx={{
              transform: `scaleX(${direction === 'left' ? -1 : 1}) ${
                isDragging ? 'scale(1.1) translateY(-10px)' : ''
              }`,
              transition: 'transform 0.25s ease',
              animation:
                state === 'walking'
                  ? 'petWobble 0.4s infinite alternate ease-in-out'
                  : state === 'happy'
                  ? `${bounceLanding} 0.6s ease-out`
                  : 'none',
              '@keyframes petWobble': {
                '0%': { transform: `scaleX(${direction === 'left' ? -1 : 1}) rotate(-4deg) translateY(-4px)` },
                '100%': { transform: `scaleX(${direction === 'left' ? -1 : 1}) rotate(4deg) translateY(0px)` },
              },
            }}
          >
            <CreatureVisual
              speciesId={creature.species_id}
              element={creature.element}
              size={150}
            />
          </Box>

          {/* Shadow beneath creature */}
          <Box
            sx={{
              width: isDragging ? 50 : 100,
              height: 14,
              borderRadius: '50%',
              bgcolor: 'rgba(0, 0, 0, 0.25)',
              filter: 'blur(3px)',
              mt: -1,
              transition: 'all 0.2s ease',
              opacity: isDragging ? 0.3 : 0.8,
            }}
          />
        </Box>

        {/* Hint banner at bottom of stage */}
        <Box
          sx={{
            position: 'absolute',
            bottom: 12,
            width: '100%',
            textAlign: 'center',
            pointerEvents: 'none',
          }}
        >
          <Typography
            variant="caption"
            sx={{
              color: state === 'sleeping' ? 'rgba(255,255,255,0.6)' : 'rgba(0, 0, 0, 0.6)',
              fontWeight: 600,
              bgcolor: state === 'sleeping' ? 'rgba(0,0,0,0.4)' : 'rgba(255,255,255,0.4)',
              px: 2,
              py: 0.4,
              borderRadius: 3,
              backdropFilter: 'blur(4px)',
            }}
          >
            💡 Click vào bãi cỏ để thú chạy tới • Nhấp giữ để kéo thả • Click vào thú để cưng nựng
          </Typography>
        </Box>
      </Paper>

      {/* Interactive Controls Bar */}
      <Paper
        elevation={0}
        sx={{
          mt: 2,
          p: 1.5,
          borderRadius: 4,
          background: 'rgba(255, 255, 255, 0.04)',
          border: '1px solid rgba(255, 255, 255, 0.1)',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 1.5,
        }}
      >
        <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
          <Button
            variant="contained"
            color="warning"
            size="small"
            startIcon={<FoodIcon />}
            onClick={handleDropFood}
            disabled={Boolean(activeItem) || state === 'sleeping'}
            sx={{ borderRadius: 3, fontWeight: 700, textTransform: 'none' }}
          >
            Thả thức ăn
          </Button>

          <Button
            variant="contained"
            color="info"
            size="small"
            startIcon={<BallIcon />}
            onClick={handleDropBall}
            disabled={Boolean(activeItem) || state === 'sleeping'}
            sx={{ borderRadius: 3, fontWeight: 700, textTransform: 'none' }}
          >
            Ném bóng chơi
          </Button>

          <Button
            variant="contained"
            color="secondary"
            size="small"
            startIcon={<PetIcon />}
            onClick={handlePetDirect}
            sx={{ borderRadius: 3, fontWeight: 700, textTransform: 'none' }}
          >
            Xoa đầu thú
          </Button>

          <Button
            variant="outlined"
            size="small"
            startIcon={state === 'sleeping' ? <DayIcon /> : <SleepIcon />}
            onClick={toggleSleep}
            sx={{ borderRadius: 3, fontWeight: 700, textTransform: 'none' }}
          >
            {state === 'sleeping' ? 'Đánh thức' : 'Cho đi ngủ'}
          </Button>
        </Box>

        <Tooltip title="Đưa thú về giữa sân chơi">
          <IconButton
            size="small"
            onClick={() => {
              setPetPos({ x: 50, y: 55 });
              showQuickSpeech('🎯 Mình về vị trí trung tâm rồi!');
            }}
            sx={{ bgcolor: 'rgba(255,255,255,0.08)' }}
          >
            <ResetPosIcon fontSize="small" />
          </IconButton>
        </Tooltip>
      </Paper>
    </Box>
  );
}
