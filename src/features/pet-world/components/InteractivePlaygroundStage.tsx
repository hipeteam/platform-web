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
  Stack,
  LinearProgress,
} from '@mui/material';
import {
  SportsBaseball as BallIcon,
  TouchApp as PetIcon,
  Bedtime as SleepIcon,
  WbSunny as DayIcon,
  Refresh as ResetPosIcon,
  Park as ForestIcon,
  Whatshot as VolcanoIcon,
  AcUnit as IceIcon,
  Cloud as SkyIcon,
  Agriculture as HarvestIcon,
} from '@mui/icons-material';
import { CreatureVisual } from './CreatureVisual';
import { PlayerCreature } from '@/services/battlePetsApi';
import { petSound } from '../utils/petSoundFx';
import { useLanguage } from '@/lib/language-context';

// Keyframe animations for Dragon Island atmosphere
const heartFloat = keyframes`
  0% { transform: translate(-50%, 0) scale(0.6); opacity: 0; }
  20% { transform: translate(-50%, -15px) scale(1.2); opacity: 1; }
  80% { transform: translate(calc(-50% + var(--dx, 0px)), -50px) scale(1); opacity: 0.9; }
  100% { transform: translate(calc(-50% + var(--dx, 0px)), -75px) scale(0.7); opacity: 0; }
`;

const floatingIslandFloat = keyframes`
  0%, 100% { transform: translateY(0px); }
  50% { transform: translateY(-8px); }
`;

const cloudDrift = keyframes`
  0% { transform: translateX(-150px); opacity: 0; }
  10% { opacity: 0.8; }
  90% { opacity: 0.8; }
  100% { transform: translateX(850px); opacity: 0; }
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
  type: 'food' | 'ball' | 'candy' | 'fruit';
  x: number;
  y: number;
}

export type HabitatTheme = 'forest_base' | 'volcanic_den' | 'ice_cave' | 'sky_island';

interface InteractivePlaygroundStageProps {
  creature: PlayerCreature;
  onBondGain?: (amount: number) => void;
  onOpenDojo?: () => void;
}

export function InteractivePlaygroundStage({
  creature,
  onBondGain,
  onOpenDojo,
}: InteractivePlaygroundStageProps) {
  const { t } = useLanguage();
  const containerRef = useRef<HTMLDivElement>(null);

  // Habitat theme state (4 Đảo Nguyên Tố chuẩn Đảo Rồng)
  const [habitat, setHabitat] = useState<HabitatTheme>('sky_island');

  // Position in percentage (0 to 100) inside container
  const [petPos, setPetPos] = useState<{ x: number; y: number }>({ x: 50, y: 55 });
  const petPosRef = useRef(petPos);
  petPosRef.current = petPos;
  const [direction, setDirection] = useState<'left' | 'right'>('right');
  const [state, setState] = useState<'idle' | 'walking' | 'running' | 'sleeping' | 'happy' | 'eating' | 'playing'>('idle');
  const [speech, setSpeech] = useState<string | null>(() => t('🐲 Chào chủ nhân! Mình đang dạo chơi trên Đảo Rồng!', '🐲 Greetings master! Roaming the Dragon Island!'));
  const [isDragging, setIsDragging] = useState(false);

  // Dragon City Farm System: Trái cây rồng & No nê
  const [dragonFruitCount, setDragonFruitCount] = useState<number>(() => {
    const saved = typeof localStorage !== 'undefined' ? localStorage.getItem('dragon_fruits') : null;
    return saved ? parseInt(saved, 10) : 18;
  });
  const [dragonFullness, setDragonFullness] = useState<number>(1);
  const maxFullness = 4;

  // Interactive particles & dropped items
  const [hearts, setHearts] = useState<FloatingHeart[]>([]);
  const [activeItem, setActiveItem] = useState<PlaygroundItem | null>(null);

  // Local happiness
  const [happiness, setHappiness] = useState<number>(90);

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

  // 1. Autonomous roaming on Floating Island
  useEffect(() => {
    if (state === 'sleeping' || state === 'eating' || isDragging || activeItem) {
      return;
    }

    const roamInterval = setInterval(() => {
      if (Math.random() > 0.45) {
        const nextX = Math.max(18, Math.min(82, petPos.x + (Math.random() * 36 - 18)));
        const nextY = Math.max(42, Math.min(72, petPos.y + (Math.random() * 16 - 8)));

        setDirection(nextX > petPos.x ? 'right' : 'left');
        setState('walking');
        setPetPos({ x: nextX, y: nextY });

        setTimeout(() => {
          setState((curr) => (curr === 'walking' ? 'idle' : curr));
        }, 1600);
      } else {
        const idleDialogues = [
          t('🌤️ Mây trên Đảo Rồng bay đẹp quá!', '🌤️ The sky clouds look stunning!'),
          t('🍎 Thèm ăn Trái Cây Rồng ghê!', '🍎 Craving sweet Dragon Fruit!'),
          t('🔥 Sải cánh bay lượn đón gió nào!', '🔥 Spreading wings with the mountain breeze!'),
          t('⚔️ Khi nào chúng ta đi khiêu chiến Đấu Trường?', '⚔️ When are we entering the Arena?'),
        ];
        if (Math.random() > 0.6) {
          showQuickSpeech(idleDialogues[Math.floor(Math.random() * idleDialogues.length)]);
        }
      }
    }, 4500);

    return () => clearInterval(roamInterval);
  }, [petPos, state, isDragging, activeItem, t]);

  // 2. Approach dropped food or Dragon Fruit
  useEffect(() => {
    if (!activeItem || isDragging) return;

    setState('walking');
    setDirection(activeItem.x > petPosRef.current.x ? 'right' : 'left');

    const approachTimer = setTimeout(() => {
      setPetPos({ x: activeItem.x, y: Math.min(72, activeItem.y + 2) });

      setTimeout(() => {
        if (activeItem.type === 'fruit') {
          setState('eating');
          petSound.playChomp();
          showQuickSpeech(t('🍎 Nhai nhồm nhoàm! Trái Cây Rồng ngọt lịm!', '🍎 Munch munch! Sweet Dragon Fruit!'));
          spawnFloatingEffect(activeItem.x, activeItem.y - 15, '🍎');
          spawnFloatingEffect(activeItem.x + 5, activeItem.y - 25, '✨');
          setHappiness((h) => Math.min(100, h + 15));

          setDragonFullness((prev) => {
            const next = prev + 1;
            if (next >= maxFullness) {
              setTimeout(() => {
                petSound.playDragonRoar();
                showQuickSpeech(t('💥 NO NÊ BÙNG NỔ! Thần rồng tràn đầy sức mạnh! (+40 Thân thiết)', '💥 BURSTING WITH POWER! Dragon is fully energized! (+40 Bond)'), 4000);
                spawnFloatingEffect(activeItem.x, activeItem.y - 20, '👑');
                if (onBondGain) onBondGain(40);
              }, 1200);
              return 0;
            }
            if (onBondGain) onBondGain(12);
            return next;
          });
        } else if (activeItem.type === 'food') {
          setState('eating');
          petSound.playChomp();
          showQuickSpeech(t('😋 Măm măm thịt nướng thơm lừng!', '😋 Nom nom, grilled meat is delicious!'));
          spawnFloatingEffect(activeItem.x, activeItem.y - 15, '🍗');
          setHappiness((h) => Math.min(100, h + 10));
          if (onBondGain) onBondGain(15);
        } else if (activeItem.type === 'candy') {
          setState('eating');
          petSound.playChannelling();
          showQuickSpeech(t('🍬 Linh Đan Tăng Trưởng! Tràn trề sinh lực!', '🍬 Rare Growth Candy! Surging with power!'));
          spawnFloatingEffect(activeItem.x, activeItem.y - 15, '✨');
          spawnFloatingEffect(activeItem.x + 5, activeItem.y - 25, '⭐');
          setHappiness(100);
          if (onBondGain) onBondGain(25);
        } else {
          setState('playing');
          petSound.playHit();
          showQuickSpeech(t('⚽ Tung hứng bóng vui quá!', '⚽ Juggling is so fun!'));
          spawnFloatingEffect(activeItem.x, activeItem.y - 15, '⭐');
          setHappiness((h) => Math.min(100, h + 8));
          if (onBondGain) onBondGain(10);
        }

        setTimeout(() => {
          setActiveItem(null);
          setState('happy');
          spawnFloatingEffect(activeItem.x, activeItem.y - 15, '❤️');
          setTimeout(() => setState('idle'), 1400);
        }, 1400);
      }, 1500);
    }, 100);

    return () => clearTimeout(approachTimer);
  }, [activeItem, isDragging, onBondGain, t]);

  // 3. User taps on ground to move
  const handleStageClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (isDragging || activeItem) return;
    if (!containerRef.current) return;

    const rect = containerRef.current.getBoundingClientRect();
    const clickX = ((e.clientX - rect.left) / rect.width) * 100;
    const clickY = ((e.clientY - rect.top) / rect.height) * 100;

    const targetX = Math.max(18, Math.min(82, clickX));
    const targetY = Math.max(42, Math.min(72, clickY));

    setDirection(targetX > petPos.x ? 'right' : 'left');
    setState('walking');
    setPetPos({ x: targetX, y: targetY });

    spawnFloatingEffect(targetX, targetY, '🐾');

    setTimeout(() => {
      setState((curr) => (curr === 'walking' ? 'idle' : curr));
    }, 1300);
  };

  // 4. Petting creature & Dragon Roar
  const handlePetDirect = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (state === 'sleeping') {
      setState('idle');
      petSound.playPetPop();
      showQuickSpeech(t('🥱 Oaaa, ngáp một cái thức giấc!', '🥱 Yawn, waking up!'), 2000);
      return;
    }

    setState('happy');
    petSound.playDragonRoar();
    showQuickSpeech(t('🐉 Gừ gừ~ Cảm ơn chủ nhân vuốt ve!', '🐉 Purr~ Thank you master!'), 2500);
    spawnFloatingEffect(petPos.x, petPos.y - 15, '💖');
    spawnFloatingEffect(petPos.x - 5, petPos.y - 20, '✨');
    setHappiness((h) => Math.min(100, h + 5));
    if (onBondGain) onBondGain(5);

    setTimeout(() => {
      setState((curr) => (curr === 'happy' ? 'idle' : curr));
    }, 1600);
  };

  // 5. Drag and Drop with Pointer Events (bay lượn trên trời mây)
  const handlePointerDown = (e: React.PointerEvent) => {
    e.stopPropagation();
    setIsDragging(true);
    setState('happy');
    petSound.playDragonRoar();
    showQuickSpeech(t('🚀 Sải cánh bay lượn trên tầng mây!', '🚀 Soaring into the skies!'), 1500);
  };

  const handlePointerMove = useCallback((e: PointerEvent) => {
    if (!isDragging || !containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const currX = ((e.clientX - rect.left) / rect.width) * 100;
    const currY = ((e.clientY - rect.top) / rect.height) * 100;

    setPetPos({
      x: Math.max(12, Math.min(88, currX)),
      y: Math.max(22, Math.min(72, currY)),
    });
  }, [isDragging]);

  const handlePointerUp = useCallback(() => {
    if (isDragging) {
      setIsDragging(false);
      setPetPos((prev) => ({
        x: prev.x,
        y: Math.max(50, Math.min(72, prev.y)),
      }));
      setState('happy');
      petSound.playPetPop();
      spawnFloatingEffect(petPos.x, petPos.y - 10, '💨');
      showQuickSpeech(t('✨ Đáp xuống Đảo Rồng an toàn!', '✨ Landed safely on Dragon Island!'), 2000);
      setTimeout(() => setState('idle'), 1400);
    }
  }, [isDragging, petPos, t]);

  useEffect(() => {
    if (isDragging) {
      window.addEventListener('pointermove', handlePointerMove);
      window.addEventListener('pointerup', handlePointerUp);
    }
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
    };
  }, [isDragging, handlePointerMove, handlePointerUp]);

  // Feed Dragon Fruit (Đặc trưng chuẩn Đảo Rồng)
  const handleFeedDragonFruit = () => {
    if (dragonFruitCount <= 0) {
      showQuickSpeech(t('🍎 Hết Trái Cây Rồng rồi! Hãy bấm Thu Hoạch Nông Trại nhé!', '🍎 Out of Dragon Fruit! Tap Harvest Farm to gather more!'));
      return;
    }
    const newCount = dragonFruitCount - 1;
    setDragonFruitCount(newCount);
    if (typeof localStorage !== 'undefined') localStorage.setItem('dragon_fruits', String(newCount));

    petSound.playPetPop();
    setActiveItem({
      id: Date.now(),
      type: 'fruit',
      x: petPos.x > 50 ? 32 : 68,
      y: 65,
    });
    showQuickSpeech(t('🍎 Trái Cây Rồng thơm ngon rớt xuống!', '🍎 Delicious Dragon Fruit dropped!'));
  };

  // Harvest Farm (Thu hoạch nông trại)
  const handleHarvestFarm = () => {
    petSound.playVictory();
    const newCount = dragonFruitCount + 10;
    setDragonFruitCount(newCount);
    if (typeof localStorage !== 'undefined') localStorage.setItem('dragon_fruits', String(newCount));

    spawnFloatingEffect(30, 40, '🍎');
    spawnFloatingEffect(35, 35, '✨');
    showQuickSpeech(t('🌾 Thu hoạch thành công +10 Trái Cây Rồng! 🍎', '🌾 Harvested +10 Dragon Fruit! 🍎'), 2500);
  };

  const handleDropFood = () => {
    petSound.playPetPop();
    setActiveItem({
      id: Date.now(),
      type: 'food',
      x: petPos.x > 50 ? 25 : 75,
      y: 65,
    });
    showQuickSpeech(t('🍖 Thịt nướng thơm lừng kìa!', '🍖 Smells delicious!'));
  };

  const handleDropBall = () => {
    petSound.playHit();
    setActiveItem({
      id: Date.now(),
      type: 'ball',
      x: petPos.x > 50 ? 30 : 70,
      y: 65,
    });
    showQuickSpeech(t('⚽ Bóng lăn kìa! Bắt lấy!', '⚽ Ball is rolling! Catch it!'));
  };

  const handleDropCandy = () => {
    petSound.playChannelling();
    setActiveItem({
      id: Date.now(),
      type: 'candy',
      x: petPos.x > 50 ? 35 : 65,
      y: 65,
    });
    showQuickSpeech(t('🍬 Linh Đan Tăng Trưởng rơi xuống kìa!', '🍬 Rare Growth Candy dropped!'));
  };

  const toggleSleep = () => {
    if (state === 'sleeping') {
      setState('idle');
      petSound.playDragonRoar();
      showQuickSpeech(t('☀️ Chào buổi sáng! Thần rồng tràn đầy sinh khí!', '☀️ Good morning! Dragon is full of energy!'));
    } else {
      setState('sleeping');
      showQuickSpeech(t('💤 Khò khò... cuộn tròn ngủ say...', '💤 Zzz... curling up to sleep...'), 3000);
    }
  };

  // Dragon Island background gradient per habitat
  const getHabitatBackground = () => {
    if (state === 'sleeping') {
      return 'linear-gradient(180deg, #091e3a 0%, #1e293b 50%, #0f172a 100%)';
    }
    switch (habitat) {
      case 'volcanic_den':
        return 'linear-gradient(180deg, #2b0606 0%, #7f1d1d 35%, #991b1b 60%, #450a0a 100%)';
      case 'ice_cave':
        return 'linear-gradient(180deg, #0369a1 0%, #38bdf8 40%, #bae6fd 65%, #f0f9ff 100%)';
      case 'forest_base':
        return 'linear-gradient(180deg, #38bdf8 0%, #7dd3fc 35%, #86efac 60%, #15803d 100%)';
      case 'sky_island':
      default:
        return 'linear-gradient(180deg, #0284c7 0%, #38bdf8 30%, #fef08a 65%, #f59e0b 95%, #ea580c 100%)';
    }
  };

  return (
    <Box>
      {/* Habitat Theme Selector Bar & Farm Bag Counter */}
      <Box sx={{ mb: 1.5, display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 1 }}>
        <Stack direction="row" spacing={1} alignItems="center">
          <Typography variant="subtitle2" sx={{ fontWeight: 800, color: '#f59e0b' }}>
            🏝️ {t('ĐẢO NGUYÊN TỐ (DRAGON HABITAT):', 'DRAGON HABITAT:')}
          </Typography>
        </Stack>

        <Stack direction="row" spacing={0.8} flexWrap="wrap">
          <Chip
            size="small"
            icon={<SkyIcon />}
            label={t('Đảo Mây', 'Sky Island')}
            color={habitat === 'sky_island' ? 'warning' : 'default'}
            onClick={() => setHabitat('sky_island')}
            sx={{ fontWeight: 800, cursor: 'pointer' }}
          />
          <Chip
            size="small"
            icon={<VolcanoIcon />}
            label={t('Đảo Lửa', 'Volcano')}
            color={habitat === 'volcanic_den' ? 'error' : 'default'}
            onClick={() => setHabitat('volcanic_den')}
            sx={{ fontWeight: 800, cursor: 'pointer' }}
          />
          <Chip
            size="small"
            icon={<ForestIcon />}
            label={t('Đảo Rừng', 'Forest')}
            color={habitat === 'forest_base' ? 'success' : 'default'}
            onClick={() => setHabitat('forest_base')}
            sx={{ fontWeight: 800, cursor: 'pointer' }}
          />
          <Chip
            size="small"
            icon={<IceIcon />}
            label={t('Đảo Băng', 'Glacier')}
            color={habitat === 'ice_cave' ? 'info' : 'default'}
            onClick={() => setHabitat('ice_cave')}
            sx={{ fontWeight: 800, cursor: 'pointer' }}
          />
        </Stack>
      </Box>

      {/* Dragon Island Floating Arena Stage */}
      <Paper
        ref={containerRef}
        onClick={handleStageClick}
        elevation={0}
        sx={{
          height: { xs: 360, sm: 440 },
          borderRadius: 6,
          position: 'relative',
          overflow: 'hidden',
          cursor: isDragging ? 'grabbing' : 'pointer',
          userSelect: 'none',
          touchAction: 'none',
          background: getHabitatBackground(),
          border: '2px solid rgba(255, 255, 255, 0.25)',
          boxShadow: '0 25px 50px -15px rgba(0, 0, 0, 0.6)',
          transition: 'background 0.8s ease',
        }}
      >
        {/* Sky Clouds Drifting (Phong cách Đảo Rồng) */}
        <Box
          sx={{
            position: 'absolute',
            top: 40,
            left: 0,
            width: 140,
            height: 45,
            borderRadius: 20,
            bgcolor: 'rgba(255,255,255,0.4)',
            filter: 'blur(8px)',
            animation: `${cloudDrift} 22s linear infinite`,
            pointerEvents: 'none',
          }}
        />
        <Box
          sx={{
            position: 'absolute',
            top: 110,
            left: 0,
            width: 180,
            height: 55,
            borderRadius: 25,
            bgcolor: 'rgba(255,255,255,0.3)',
            filter: 'blur(10px)',
            animation: `${cloudDrift} 32s linear infinite 8s`,
            pointerEvents: 'none',
          }}
        />

        {/* Floating Island Rock Base Graphic (Khối đá Đảo Bay lơ lửng) */}
        <Box
          sx={{
            position: 'absolute',
            bottom: -35,
            left: '50%',
            transform: 'translateX(-50%)',
            width: '88%',
            height: 140,
            borderRadius: '50%',
            background:
              habitat === 'volcanic_den'
                ? 'radial-gradient(circle, #7f1d1d 0%, #450a0a 60%, #1f0404 100%)'
                : habitat === 'ice_cave'
                ? 'radial-gradient(circle, #bae6fd 0%, #38bdf8 60%, #0284c7 100%)'
                : 'radial-gradient(circle, #86efac 0%, #22c55e 40%, #15803d 75%, #052e16 100%)',
            borderTop: '6px solid rgba(255,255,255,0.4)',
            boxShadow: '0 20px 40px rgba(0,0,0,0.5), inset 0 6px 15px rgba(255,255,255,0.4)',
            animation: `${floatingIslandFloat} 4.5s ease-in-out infinite`,
            zIndex: 1,
            pointerEvents: 'none',
          }}
        />

        {/* Dragon Farm Orchard Corner (Nông trại trái cây) */}
        <Box
          sx={{
            position: 'absolute',
            top: 18,
            left: 18,
            zIndex: 4,
            display: 'flex',
            flexDirection: 'column',
            gap: 0.8,
          }}
        >
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 1,
              bgcolor: 'rgba(0, 0, 0, 0.65)',
              border: '1px solid #f59e0b',
              px: 1.5,
              py: 0.6,
              borderRadius: 3,
              backdropFilter: 'blur(6px)',
              boxShadow: '0 4px 12px rgba(0,0,0,0.3)',
            }}
          >
            <Typography variant="body2" sx={{ fontWeight: 900, color: '#facc15' }}>
              🍎 {dragonFruitCount} {t('Trái Cây Rồng', 'Dragon Fruit')}
            </Typography>
            <Button
              size="small"
              variant="contained"
              onClick={(e) => {
                e.stopPropagation();
                handleHarvestFarm();
              }}
              startIcon={<HarvestIcon sx={{ fontSize: '14px !important' }} />}
              sx={{
                bgcolor: '#22c55e',
                color: '#fff',
                fontWeight: 900,
                fontSize: '0.68rem',
                textTransform: 'none',
                py: 0.2,
                px: 1,
                minHeight: 24,
                borderRadius: 2,
                '&:hover': { bgcolor: '#16a34a' },
              }}
            >
              {t('Thu hoạch (+10)', 'Harvest (+10)')}
            </Button>
          </Box>

          {/* Dragon Fullness Bar (Thanh No Nê để Thăng Cấp) */}
          <Box
            sx={{
              bgcolor: 'rgba(0, 0, 0, 0.65)',
              border: '1px solid rgba(255,255,255,0.2)',
              px: 1.5,
              py: 0.5,
              borderRadius: 3,
              backdropFilter: 'blur(6px)',
              maxWidth: 220,
            }}
          >
            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.3 }}>
              <Typography variant="caption" sx={{ color: 'text.secondary', fontSize: '0.68rem', fontWeight: 800 }}>
                {t('Tiến Trình No Nê (No 4 lần = Thăng Hoa):', 'Dragon Satiety:')}
              </Typography>
              <Typography variant="caption" sx={{ color: '#f59e0b', fontSize: '0.7rem', fontWeight: 900 }}>
                {dragonFullness} / {maxFullness}
              </Typography>
            </Box>
            <LinearProgress
              variant="determinate"
              value={(dragonFullness / maxFullness) * 100}
              sx={{ height: 6, borderRadius: 3, bgcolor: 'rgba(255,255,255,0.1)' }}
              color="warning"
            />
          </Box>
        </Box>

        {/* Sky Decorative Badge (Day/Night) */}
        <Box sx={{ position: 'absolute', top: 18, right: 18, zIndex: 4 }}>
          {state === 'sleeping' ? (
            <Chip
              icon={<SleepIcon sx={{ color: '#facc15 !important' }} />}
              label={t('Trời đêm Đảo Rồng', 'Night on Island')}
              size="small"
              sx={{ bgcolor: 'rgba(0,0,0,0.6)', color: '#fff', backdropFilter: 'blur(6px)', fontWeight: 700 }}
            />
          ) : (
            <Chip
              icon={<DayIcon sx={{ color: '#f59e0b !important' }} />}
              label={t('Ngập tràn ánh nắng', 'Sunny Skies')}
              size="small"
              sx={{ bgcolor: 'rgba(255,255,255,0.85)', color: '#166534', fontWeight: 800, backdropFilter: 'blur(6px)' }}
            />
          )}
        </Box>

        {/* Dropped Item on Ground (Quả táo / thịt / bóng) */}
        {activeItem && (
          <Box
            sx={{
              position: 'absolute',
              left: `${activeItem.x}%`,
              top: `${activeItem.y}%`,
              transform: 'translate(-50%, -50%)',
              zIndex: 3,
              fontSize: '2.8rem',
              animation: `${foodDrop} 0.5s ease-out forwards`,
              filter: 'drop-shadow(0 6px 10px rgba(0,0,0,0.4))',
            }}
          >
            {activeItem.type === 'fruit' ? '🍎' : activeItem.type === 'food' ? '🍗' : activeItem.type === 'candy' ? '🍬' : '⚽'}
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
              fontSize: '1.9rem',
              pointerEvents: 'none',
              zIndex: 10,
              '--dx': `${h.dx}px`,
              animation: `${heartFloat} 1.2s ease-out forwards`,
            }}
          >
            {h.icon || '❤️'}
          </Box>
        ))}

        {/* Pet Container on Island */}
        <Box
          onPointerDown={handlePointerDown}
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
            touchAction: 'none',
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
                bgcolor: 'rgba(255, 255, 255, 0.96)',
                color: '#0f172a',
                border: '1px solid #e2e8f0',
                fontWeight: 800,
                fontSize: '0.82rem',
                whiteSpace: 'nowrap',
                animation: `${speechBubblePop} 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275)`,
                boxShadow: '0 8px 16px rgba(0,0,0,0.2)',
                '&::after': {
                  content: '""',
                  position: 'absolute',
                  bottom: -6,
                  left: '50%',
                  transform: 'translateX(-50%)',
                  borderWidth: '6px 6px 0',
                  borderStyle: 'solid',
                  borderColor: 'rgba(255, 255, 255, 0.96) transparent',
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
              💤 Zzz
            </Typography>
          )}

          {/* Creature Visual with Stage Badge (Huy hiệu Rồng Con / Thiếu Niên / Titan) */}
          <Box
            sx={{
              transform: direction === 'left' ? 'scaleX(-1)' : 'scaleX(1)',
              transition: 'transform 0.2s ease',
              filter: isDragging ? 'drop-shadow(0 20px 25px rgba(0,0,0,0.5))' : 'none',
            }}
          >
            <CreatureVisual
              speciesId={creature.species_id}
              element={creature.element}
              size={150}
              state={state}
              evolutionTier={creature.evolution_tier}
              level={creature.level}
              showStageBadge
            />
          </Box>

          {/* Shadow on island ground */}
          <Box
            sx={{
              width: 90,
              height: 18,
              borderRadius: '50%',
              bgcolor: 'rgba(0,0,0,0.3)',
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
            bottom: 10,
            width: '100%',
            textAlign: 'center',
            pointerEvents: 'none',
            zIndex: 4,
          }}
        >
          <Typography
            variant="caption"
            sx={{
              color: state === 'sleeping' ? 'rgba(255,255,255,0.85)' : 'rgba(0, 0, 0, 0.85)',
              fontWeight: 700,
              bgcolor: state === 'sleeping' ? 'rgba(0,0,0,0.6)' : 'rgba(255,255,255,0.7)',
              px: 2,
              py: 0.3,
              borderRadius: 3,
              backdropFilter: 'blur(4px)',
            }}
          >
            {t(
              '💡 Chạm vào đảo để rồng chạy tới • Kéo nhấc rồng bay lượn • Cho ăn Trái Cây để no nê thăng cấp!',
              '💡 Tap island to walk • Drag to fly • Feed Dragon Fruit to level up!',
            )}
          </Typography>
        </Box>
      </Paper>

      {/* Interactive Controls Bar (Chuẩn phong cách Đảo Rồng) */}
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
          {/* Main Feed Dragon Fruit Button */}
          <Button
            variant="contained"
            size="small"
            onClick={handleFeedDragonFruit}
            disabled={Boolean(activeItem) || state === 'sleeping'}
            sx={{
              borderRadius: 3,
              fontWeight: 900,
              textTransform: 'none',
              background: 'linear-gradient(135deg, #ef4444, #dc2626)',
              boxShadow: '0 6px 15px -3px rgba(239, 68, 68, 0.5)',
              '&:hover': { background: 'linear-gradient(135deg, #dc2626, #b91c1c)' },
            }}
          >
            🍎 {t('Bón Trái Cây Rồng', 'Feed Dragon Fruit')} ({dragonFruitCount})
          </Button>

          <Button
            variant="contained"
            size="small"
            onClick={handleDropCandy}
            disabled={Boolean(activeItem) || state === 'sleeping'}
            sx={{
              borderRadius: 3,
              fontWeight: 700,
              textTransform: 'none',
              bgcolor: '#ec4899',
              color: '#fff',
              '&:hover': { bgcolor: '#db2777' },
            }}
          >
            🍬 {t('Thả Đan Dược XP', 'Drop Rare Candy')}
          </Button>

          <Button
            variant="contained"
            color="warning"
            size="small"
            onClick={handleDropFood}
            disabled={Boolean(activeItem) || state === 'sleeping'}
            sx={{ borderRadius: 3, fontWeight: 700, textTransform: 'none' }}
          >
            🍗 {t('Thịt nướng', 'Grilled Meat')}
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
            {t('Ném bóng', 'Throw Ball')}
          </Button>

          <Button
            variant="contained"
            color="secondary"
            size="small"
            startIcon={<PetIcon />}
            onClick={handlePetDirect}
            sx={{ borderRadius: 3, fontWeight: 700, textTransform: 'none' }}
          >
            {t('Gầm & Xoa đầu', 'Pet & Roar')}
          </Button>

          {onOpenDojo && (
            <Button
              variant="contained"
              size="small"
              onClick={onOpenDojo}
              sx={{
                borderRadius: 3,
                fontWeight: 800,
                textTransform: 'none',
                bgcolor: '#f97316',
                color: '#fff',
                '&:hover': { bgcolor: '#ea580c' },
              }}
            >
              ⚡ {t('Võ Đường Rèn Luyện', 'Training Dojo')}
            </Button>
          )}

          <Button
            variant="outlined"
            size="small"
            startIcon={state === 'sleeping' ? <DayIcon /> : <SleepIcon />}
            onClick={toggleSleep}
            sx={{ borderRadius: 3, fontWeight: 700, textTransform: 'none' }}
          >
            {state === 'sleeping' ? t('Đánh thức', 'Wake Up') : t('Cho đi ngủ', 'Send to Sleep')}
          </Button>
        </Box>

        <Tooltip title={t('Đưa rồng về giữa đảo', 'Reset position')}>
          <IconButton
            size="small"
            onClick={() => {
              setPetPos({ x: 50, y: 55 });
              showQuickSpeech(t('🎯 Mình đã về trung tâm đảo rồi!', '🎯 Centered on island!'));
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
