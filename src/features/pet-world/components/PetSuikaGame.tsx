import { useRef, useEffect, useState, useCallback } from 'react';
import {
  Box,
  Typography,
  Paper,
  Button,
  Chip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  IconButton,
  Tooltip,
  useTheme,
  keyframes,
} from '@mui/material';
import {
  Replay as RestartIcon,
  VolumeUp as VolumeUpIcon,
  VolumeOff as VolumeOffIcon,
  EmojiEvents as TrophyIcon,
  HelpOutline as GuideIcon,
  MonetizationOn as CoinIcon,
  Build as HammerIcon,
  Vibration as ShakeIcon,
  Shuffle as SwapIcon,
} from '@mui/icons-material';
import { PET_TIERS, PetTier } from '../types/suikaTypes';
import { petSound } from '../utils/petSoundFx';
import { useLanguage } from '@/lib/language-context';

interface PetBall {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  level: number;
  radius: number;
  color: string;
  emoji: string;
  settled: boolean;
  scale: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  life: number;
  maxLife: number;
  size: number;
}

interface FloatingText {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
  scale: number;
}

const SIM_WIDTH = 420;
const SIM_HEIGHT = 600;
const DANGER_Y = 110;
const DROP_Y = 55;
const HIGH_SCORE_KEY = 'devnexus_pet_suika_highscore';
const COINS_KEY = 'devnexus_pet_coins';
const UNLOCKED_KEY = 'devnexus_pet_unlocked_tiers';

// Jar shake animation
const jarRumble = keyframes`
  0% { transform: translate(0, 0) rotate(0deg); }
  20% { transform: translate(-3px, 2px) rotate(-1deg); }
  40% { transform: translate(3px, -1px) rotate(1deg); }
  60% { transform: translate(-2px, 2px) rotate(0deg); }
  80% { transform: translate(2px, -2px) rotate(-0.5deg); }
  100% { transform: translate(0, 0) rotate(0deg); }
`;

interface PetSuikaGameProps {
  onOpenEvolutionChart: () => void;
}

export function PetSuikaGame({ onOpenEvolutionChart }: PetSuikaGameProps) {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const { t, lang } = useLanguage();
  const isVi = lang === 'vi';

  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState<number>(() => {
    try {
      return parseInt(localStorage.getItem(HIGH_SCORE_KEY) || '0', 10);
    } catch {
      return 0;
    }
  });

  const [coins, setCoins] = useState<number>(() => {
    try {
      return parseInt(localStorage.getItem(COINS_KEY) || '150', 10);
    } catch {
      return 150;
    }
  });

  const [unlockedLevels, setUnlockedLevels] = useState<number[]>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(UNLOCKED_KEY) || '[1]');
      return Array.isArray(saved) ? saved : [1];
    } catch {
      return [1];
    }
  });

  const [isMuted, setIsMuted] = useState(() => petSound.isMuted());
  const [gameOver, setGameOver] = useState(false);
  const [newRecord, setNewRecord] = useState(false);
  const [dangerWarning, setDangerWarning] = useState(false);
  const [isShaking, setIsShaking] = useState(false);
  const [activeTool, setActiveTool] = useState<'hammer' | null>(null);

  // Dropper UI state
  const [currentLevel, setCurrentLevel] = useState(1);
  const [nextLevel, setNextLevel] = useState(1);
  const [canDrop, setCanDrop] = useState(true);

  // High performance refs for zero-stutter 60fps loop
  const ballsRef = useRef<PetBall[]>([]);
  const particlesRef = useRef<Particle[]>([]);
  const textsRef = useRef<FloatingText[]>([]);
  const nextIdRef = useRef(1);
  const dangerTimerRef = useRef(0);
  const gameOverRef = useRef(false);
  const isDarkRef = useRef(isDark);
  const dropXRef = useRef(SIM_WIDTH / 2);
  const canDropRef = useRef(true);
  const currentLevelRef = useRef(1);
  const nextLevelRef = useRef(1);
  const activeToolRef = useRef<'hammer' | null>(null);

  // Combo system refs
  const lastMergeTimeRef = useRef(0);
  const comboCountRef = useRef(0);

  useEffect(() => {
    isDarkRef.current = isDark;
  }, [isDark]);

  useEffect(() => {
    activeToolRef.current = activeTool;
  }, [activeTool]);

  const getRandomLevel = () => {
    const r = Math.random();
    if (r < 0.6) return 1; // 60% Egg
    if (r < 0.88) return 2; // 28% Chick
    return 3; // 12% Hamster
  };

  const markLevelUnlocked = useCallback((level: number) => {
    setUnlockedLevels((prev) => {
      if (prev.includes(level)) return prev;
      const updated = [...prev, level].sort((a, b) => a - b);
      try {
        localStorage.setItem(UNLOCKED_KEY, JSON.stringify(updated));
      } catch { /* ignore */ }
      return updated;
    });
  }, []);

  // Initialize or restart
  const handleRestart = useCallback(() => {
    ballsRef.current = [];
    particlesRef.current = [];
    textsRef.current = [];
    dangerTimerRef.current = 0;
    gameOverRef.current = false;
    lastMergeTimeRef.current = 0;
    comboCountRef.current = 0;
    setScore(0);
    setGameOver(false);
    setNewRecord(false);
    setDangerWarning(false);
    setActiveTool(null);

    const initial = getRandomLevel();
    const upcoming = getRandomLevel();
    currentLevelRef.current = initial;
    nextLevelRef.current = upcoming;
    setCurrentLevel(initial);
    setNextLevel(upcoming);

    canDropRef.current = true;
    setCanDrop(true);
  }, []);

  const handleToggleMute = () => {
    const muted = petSound.toggleMute();
    setIsMuted(muted);
  };

  // Drop pet ball into jar
  const executeDrop = useCallback(() => {
    if (!canDropRef.current || gameOverRef.current || activeToolRef.current === 'hammer') return;

    canDropRef.current = false;
    setCanDrop(false);
    petSound.playDrop();

    const lvl = currentLevelRef.current;
    const tier = PET_TIERS[lvl - 1];
    const clampedX = Math.max(tier.radius + 6, Math.min(SIM_WIDTH - tier.radius - 6, dropXRef.current));

    const newBall: PetBall = {
      id: nextIdRef.current++,
      x: clampedX,
      y: DROP_Y,
      vx: (Math.random() - 0.5) * 0.4,
      vy: 1.6,
      level: lvl,
      radius: tier.radius,
      color: tier.color,
      emoji: tier.emoji,
      settled: false,
      scale: 1,
    };

    ballsRef.current.push(newBall);

    // Switch to next
    const upcoming = nextLevelRef.current;
    const future = getRandomLevel();
    currentLevelRef.current = upcoming;
    nextLevelRef.current = future;
    setCurrentLevel(upcoming);
    setNextLevel(future);

    // Cooldown before next drop allowed
    setTimeout(() => {
      if (!gameOverRef.current) {
        canDropRef.current = true;
        setCanDrop(true);
      }
    }, 420);
  }, []);

  // Handle pointer coordinate conversion
  const updatePointerPosition = (clientX: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const scaleX = SIM_WIDTH / rect.width;
    const x = (clientX - rect.left) * scaleX;
    dropXRef.current = Math.max(25, Math.min(SIM_WIDTH - 25, x));
  };

  // Keyboard navigation support
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (gameOverRef.current) return;

      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        dropXRef.current = Math.max(25, dropXRef.current - 22);
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        dropXRef.current = Math.min(SIM_WIDTH - 25, dropXRef.current + 22);
      } else if (e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        e.preventDefault();
        executeDrop();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [executeDrop]);

  // Booster: Hammer Tool (Destroys clicked pet)
  const handleHammerClick = (canvasX: number, canvasY: number) => {
    const balls = ballsRef.current;
    for (let i = balls.length - 1; i >= 0; i--) {
      const b = balls[i];
      const dist = Math.hypot(canvasX - b.x, canvasY - b.y);
      if (dist <= b.radius + 6) {
        // Destroy this ball!
        balls.splice(i, 1);
        petSound.playBooster('hammer');

        // Star blast particles
        for (let p = 0; p < 24; p++) {
          const angle = (Math.PI * 2 * p) / 24;
          const speed = Math.random() * 5 + 3;
          particlesRef.current.push({
            x: b.x,
            y: b.y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            color: '#f59e0b',
            life: 1,
            maxLife: 25,
            size: 4.5,
          });
        }

        textsRef.current.push({
          x: b.x,
          y: b.y,
          text: isVi ? '💥 ĐÃ ĐẬP!' : '💥 SMASHED!',
          color: '#f43f5e',
          life: 1,
          maxLife: 35,
          scale: 1.2,
        });

        setActiveTool(null);
        return;
      }
    }
  };

  // Booster: Activate Hammer
  const triggerHammerBooster = () => {
    if (coins < 30) return;
    if (activeTool === 'hammer') {
      setActiveTool(null);
      return;
    }
    setCoins((c) => {
      const n = c - 30;
      localStorage.setItem(COINS_KEY, String(n));
      return n;
    });
    setActiveTool('hammer');
  };

  // Booster: Shake Jar
  const triggerShakeBooster = () => {
    if (coins < 25 || isShaking) return;
    setCoins((c) => {
      const n = c - 25;
      localStorage.setItem(COINS_KEY, String(n));
      return n;
    });

    setIsShaking(true);
    petSound.playBooster('shake');

    // Impart kinetic impulse to all balls
    ballsRef.current.forEach((b) => {
      b.vy -= Math.random() * 4.5 + 2.5;
      b.vx += (Math.random() - 0.5) * 6;
      b.settled = false;
    });

    setTimeout(() => setIsShaking(false), 600);
  };

  // Booster: Swap Creature
  const triggerSwapBooster = () => {
    if (coins < 15) return;
    setCoins((c) => {
      const n = c - 15;
      localStorage.setItem(COINS_KEY, String(n));
      return n;
    });

    petSound.playBooster('swap');
    const newLvl = getRandomLevel();
    currentLevelRef.current = newLvl;
    setCurrentLevel(newLvl);
  };

  // Canvas Click / Tap Handler (Handles Drop or Hammer)
  const handleCanvasAction = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const scaleX = SIM_WIDTH / rect.width;
    const scaleY = SIM_HEIGHT / rect.height;
    const clickX = (e.clientX - rect.left) * scaleX;
    const clickY = (e.clientY - rect.top) * scaleY;

    if (activeToolRef.current === 'hammer') {
      handleHammerClick(clickX, clickY);
    } else {
      executeDrop();
    }
  };

  // Main Physics & Render loop (Zero frame-drop decoupled loop)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId: number;

    const spawnParticles = (x: number, y: number, color: string) => {
      for (let i = 0; i < 18; i++) {
        const angle = (Math.PI * 2 * i) / 18 + (Math.random() - 0.5) * 0.5;
        const speed = Math.random() * 4.5 + 2.5;
        particlesRef.current.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          color,
          life: 1,
          maxLife: Math.random() * 22 + 20,
          size: Math.random() * 4 + 3.5,
        });
      }
    };

    const addFloatingText = (x: number, y: number, text: string, color: string, scale = 1) => {
      textsRef.current.push({
        x,
        y,
        text,
        color,
        life: 1,
        maxLife: 38,
        scale,
      });
    };

    const loop = () => {
      if (gameOverRef.current) return;

      const balls = ballsRef.current;
      const gravity = 0.35;
      const restitution = 0.22;
      const friction = 0.985;
      const floorFriction = 0.96;

      // 1. Physics Step (Integration)
      for (let i = 0; i < balls.length; i++) {
        const b = balls[i];
        b.vy += gravity;
        b.vx *= friction;
        b.x += b.vx;
        b.y += b.vy;
      }

      // 2. Multi-step Collision & Boundary Clamping (Prevents penetration through floor & walls)
      const toMerge: [number, number][] = [];
      const mergedSet = new Set<number>();

      for (let iter = 0; iter < 6; iter++) {
        // Circle vs Circle
        for (let i = 0; i < balls.length; i++) {
          for (let j = i + 1; j < balls.length; j++) {
            const b1 = balls[i];
            const b2 = balls[j];

            const dx = b2.x - b1.x;
            const dy = b2.y - b1.y;
            const dist = Math.hypot(dx, dy);
            const minDist = b1.radius + b2.radius;

            if (dist < minDist && dist > 0.0001) {
              // Same tier merge!
              if (
                iter === 0 &&
                b1.level === b2.level &&
                b1.level < PET_TIERS.length &&
                !mergedSet.has(b1.id) &&
                !mergedSet.has(b2.id)
              ) {
                mergedSet.add(b1.id);
                mergedSet.add(b2.id);
                toMerge.push([b1.id, b2.id]);
                continue;
              }

              // Elastic push apart
              const overlap = minDist - dist;
              const nx = dx / dist;
              const ny = dy / dist;

              const m1 = b1.radius;
              const m2 = b2.radius;
              const totalM = m1 + m2;

              b1.x -= nx * overlap * (m2 / totalM);
              b1.y -= ny * overlap * (m2 / totalM);
              b2.x += nx * overlap * (m1 / totalM);
              b2.y += ny * overlap * (m1 / totalM);

              const rvx = b2.vx - b1.vx;
              const rvy = b2.vy - b1.vy;
              const velAlongNormal = rvx * nx + rvy * ny;

              if (velAlongNormal < 0) {
                const impulse = -(1 + restitution) * velAlongNormal / 2;
                b1.vx -= nx * impulse;
                b1.vy -= ny * impulse;
                b2.vx += nx * impulse;
                b2.vy += ny * impulse;
              }
            }
          }
        }

        // Rigid Wall & Floor Clamping inside EVERY sub-iteration
        for (let i = 0; i < balls.length; i++) {
          const b = balls[i];
          if (b.y + b.radius > SIM_HEIGHT) {
            b.y = SIM_HEIGHT - b.radius;
            b.vy = -b.vy * restitution;
            b.vx *= floorFriction;
            if (Math.abs(b.vy) < 0.3) {
              b.vy = 0;
              b.settled = true;
            }
          }
          if (b.x - b.radius < 0) {
            b.x = b.radius;
            b.vx = -b.vx * restitution;
          }
          if (b.x + b.radius > SIM_WIDTH) {
            b.x = SIM_WIDTH - b.radius;
            b.vx = -b.vx * restitution;
          }
        }
      }

      // 3. Process Merges with Chain Combo Multiplier
      if (toMerge.length > 0) {
        const now = Date.now();
        if (now - lastMergeTimeRef.current < 1600) {
          comboCountRef.current = Math.min(6, comboCountRef.current + 1);
        } else {
          comboCountRef.current = 1;
        }
        lastMergeTimeRef.current = now;
        const currentCombo = comboCountRef.current;

        for (const [id1, id2] of toMerge) {
          const b1 = balls.find((b) => b.id === id1);
          const b2 = balls.find((b) => b.id === id2);
          if (!b1 || !b2) continue;

          const newLevel = b1.level + 1;
          const tier = PET_TIERS[newLevel - 1];
          const midX = (b1.x + b2.x) / 2;
          const midY = (b1.y + b2.y) / 2;

          // Remove merged balls
          ballsRef.current = ballsRef.current.filter((b) => b.id !== id1 && b.id !== id2);

          // Spawn evolved ball
          const evolvedBall: PetBall = {
            id: nextIdRef.current++,
            x: midX,
            y: midY,
            vx: (Math.random() - 0.5) * 1.5,
            vy: -2.3,
            level: newLevel,
            radius: tier.radius,
            color: tier.color,
            emoji: tier.emoji,
            settled: false,
            scale: 1.28,
          };
          ballsRef.current.push(evolvedBall);

          // Unlock progress
          markLevelUnlocked(newLevel);

          // Calculate score with combo
          const gainedScore = tier.score * currentCombo;

          // Sound & Effects
          petSound.playMerge(newLevel, currentCombo);
          spawnParticles(midX, midY, tier.color);

          if (currentCombo > 1) {
            addFloatingText(midX, midY, `+${gainedScore} (x${currentCombo} COMBO!)`, '#f59e0b', 1.25);
          } else {
            addFloatingText(midX, midY, `+${gainedScore}`, tier.color);
          }

          // Update Score & Best
          setScore((prev) => {
            const nextScore = prev + gainedScore;
            setHighScore((curHigh) => {
              if (nextScore > curHigh) {
                try {
                  localStorage.setItem(HIGH_SCORE_KEY, String(nextScore));
                } catch { /* ignore */ }
                setNewRecord(true);
                return nextScore;
              }
              return curHigh;
            });
            return nextScore;
          });

          // Award coins
          setCoins((prevCoins) => {
            const addCoin = Math.max(1, Math.floor(gainedScore / 5));
            const updated = prevCoins + addCoin;
            try {
              localStorage.setItem(COINS_KEY, String(updated));
            } catch { /* ignore */ }
            return updated;
          });
        }
      }

      // 4. Check Danger Ceiling
      let dangerousBallExists = false;
      for (const b of ballsRef.current) {
        if (b.y - b.radius < DANGER_Y && Math.abs(b.vy) < 0.7 && b.y > DROP_Y + 15) {
          dangerousBallExists = true;
          break;
        }
      }

      if (dangerousBallExists) {
        dangerTimerRef.current += 1;
        setDangerWarning(true);
        if (dangerTimerRef.current > 140) {
          gameOverRef.current = true;
          setGameOver(true);
          petSound.playDefeat();
          return;
        }
      } else {
        dangerTimerRef.current = Math.max(0, dangerTimerRef.current - 1);
        if (dangerTimerRef.current === 0) {
          setDangerWarning(false);
        }
      }

      // 5. Draw Canvas Scene
      ctx.clearRect(0, 0, SIM_WIDTH, SIM_HEIGHT);

      // Glass Container Background
      ctx.fillStyle = isDarkRef.current ? 'rgba(15, 23, 42, 0.78)' : 'rgba(248, 250, 252, 0.88)';
      ctx.fillRect(0, 0, SIM_WIDTH, SIM_HEIGHT);

      // Danger Ceiling Line
      ctx.save();
      ctx.strokeStyle = dangerTimerRef.current > 0 ? 'rgba(239, 68, 68, 0.85)' : 'rgba(239, 68, 68, 0.35)';
      ctx.lineWidth = dangerTimerRef.current > 0 ? 2.5 : 1.5;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.moveTo(0, DANGER_Y);
      ctx.lineTo(SIM_WIDTH, DANGER_Y);
      ctx.stroke();

      // Danger Warning Text
      ctx.fillStyle = dangerTimerRef.current > 0 ? 'rgba(239, 68, 68, 0.95)' : 'rgba(239, 68, 68, 0.5)';
      ctx.font = 'bold 11px Inter, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText('DANGER LINE ⚠️', SIM_WIDTH - 12, DANGER_Y - 6);
      ctx.restore();

      // Aiming Guide Line & Dropper Pet
      if (canDropRef.current && !gameOverRef.current && activeToolRef.current !== 'hammer') {
        const curLvl = currentLevelRef.current;
        const curTier = PET_TIERS[curLvl - 1];
        const clampedAimX = Math.max(curTier.radius + 6, Math.min(SIM_WIDTH - curTier.radius - 6, dropXRef.current));

        ctx.save();
        ctx.strokeStyle = isDarkRef.current ? 'rgba(255, 255, 255, 0.35)' : 'rgba(100, 116, 139, 0.4)';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(clampedAimX, DROP_Y);
        ctx.lineTo(clampedAimX, SIM_HEIGHT);
        ctx.stroke();

        // Aiming Pet at the top
        ctx.shadowColor = curTier.glow;
        ctx.shadowBlur = 12;
        ctx.fillStyle = curTier.color;
        ctx.beginPath();
        ctx.arc(clampedAimX, DROP_Y, curTier.radius, 0, Math.PI * 2);
        ctx.fill();

        ctx.font = `${Math.floor(curTier.radius * 1.25)}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(curTier.emoji, clampedAimX, DROP_Y + 1);
        ctx.restore();
      }

      // Draw Settled / Falling Pet Balls
      for (const b of ballsRef.current) {
        if (b.scale > 1) {
          b.scale -= 0.025;
        }

        ctx.save();
        ctx.shadowColor = PET_TIERS[b.level - 1]?.glow || 'rgba(0,0,0,0.2)';
        ctx.shadowBlur = 9;

        // Ball Body
        ctx.fillStyle = b.color;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.radius * b.scale, 0, Math.PI * 2);
        ctx.fill();

        // Outline Stroke
        ctx.lineWidth = 2;
        ctx.strokeStyle = isDarkRef.current ? 'rgba(255, 255, 255, 0.25)' : 'rgba(0, 0, 0, 0.12)';
        ctx.stroke();

        // Emoji Face
        ctx.font = `${Math.floor(b.radius * 1.22 * b.scale)}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(b.emoji, b.x, b.y + 1);

        ctx.restore();
      }

      // Draw Particles
      for (let i = particlesRef.current.length - 1; i >= 0; i--) {
        const p = particlesRef.current[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.1;
        p.life += 1;

        const alpha = Math.max(0, 1 - p.life / p.maxLife);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        if (p.life >= p.maxLife) {
          particlesRef.current.splice(i, 1);
        }
      }

      // Draw Floating Scores
      for (let i = textsRef.current.length - 1; i >= 0; i--) {
        const ft = textsRef.current[i];
        ft.y -= 1.3;
        ft.life += 1;

        const alpha = Math.max(0, 1 - ft.life / ft.maxLife);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.font = `bold ${Math.floor(15 * ft.scale)}px Inter, sans-serif`;
        ctx.fillStyle = ft.color;
        ctx.textAlign = 'center';
        ctx.shadowColor = 'rgba(0,0,0,0.6)';
        ctx.shadowBlur = 5;
        ctx.fillText(ft.text, ft.x, ft.y);
        ctx.restore();

        if (ft.life >= ft.maxLife) {
          textsRef.current.splice(i, 1);
        }
      }

      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animId);
  }, [markLevelUnlocked]);

  const nextTier = PET_TIERS[nextLevel - 1];

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: '100%', py: { xs: 1, md: 2 } }}>
      {/* 1. Top Game Controls & Scoreboard Header */}
      <Paper
        elevation={0}
        sx={{
          width: '100%',
          maxWidth: 440,
          p: { xs: 1.5, sm: 2 },
          mb: 1.5,
          borderRadius: 3,
          bgcolor: isDark ? 'rgba(17, 27, 46, 0.85)' : 'rgba(255, 255, 255, 0.92)',
          backdropFilter: 'blur(16px)',
          border: `1px solid ${isDark ? 'rgba(255, 255, 255, 0.12)' : 'rgba(226, 232, 240, 0.95)'}`,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 1.5,
        }}
      >
        {/* Current Score + High Score */}
        <Box>
          <Typography variant="caption" sx={{ fontWeight: 700, color: 'text.secondary', textTransform: 'uppercase' }}>
            {t('Điểm số', 'Score')}
          </Typography>
          <Typography variant="h4" sx={{ fontWeight: 800, color: '#f59e0b', lineHeight: 1 }}>
            {score}
          </Typography>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mt: 0.5 }}>
            <TrophyIcon sx={{ fontSize: 14, color: '#fbbf24' }} />
            <Typography variant="caption" sx={{ fontWeight: 700, color: 'text.secondary' }}>
              {t('Kỷ lục', 'Best')}: {highScore}
            </Typography>
          </Box>
        </Box>

        {/* Next Creature Preview Box */}
        <Box
          sx={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            px: 1.5,
            py: 0.8,
            borderRadius: 2,
            bgcolor: isDark ? 'rgba(30, 41, 59, 0.5)' : 'rgba(241, 245, 249, 0.8)',
            border: `1px solid ${isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(226, 232, 240, 0.8)'}`,
          }}
        >
          <Typography variant="caption" sx={{ fontWeight: 700, color: 'text.secondary', fontSize: '0.7rem' }}>
            {t('Kế tiếp', 'Next')}
          </Typography>
          <Box
            sx={{
              width: 32,
              height: 32,
              borderRadius: '50%',
              bgcolor: nextTier.color,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '1.2rem',
              mt: 0.4,
              boxShadow: `0 0 8px ${nextTier.glow}`,
            }}
          >
            {nextTier.emoji}
          </Box>
        </Box>

        {/* Coins & Actions */}
        <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 0.5 }}>
          <Chip
            size="small"
            icon={<CoinIcon sx={{ fontSize: 16, color: '#f59e0b !important' }} />}
            label={`${coins} ${t('Xu', 'Coins')}`}
            sx={{
              fontWeight: 800,
              bgcolor: isDark ? 'rgba(245, 158, 11, 0.15)' : 'rgba(245, 158, 11, 0.12)',
              color: '#f59e0b',
              border: '1px solid rgba(245, 158, 11, 0.3)',
            }}
          />
          <Box sx={{ display: 'flex', gap: 0.5 }}>
            <Tooltip title={isVi ? 'Xem cây tiến hóa' : 'Evolution chart'} arrow>
              <IconButton size="small" onClick={onOpenEvolutionChart} sx={{ color: 'text.secondary' }}>
                <GuideIcon fontSize="small" />
              </IconButton>
            </Tooltip>
            <Tooltip title={isMuted ? (isVi ? 'Bật âm thanh' : 'Unmute') : (isVi ? 'Tắt âm thanh' : 'Mute')} arrow>
              <IconButton size="small" onClick={handleToggleMute} sx={{ color: 'text.secondary' }}>
                {isMuted ? <VolumeOffIcon fontSize="small" /> : <VolumeUpIcon fontSize="small" />}
              </IconButton>
            </Tooltip>
            <Tooltip title={isVi ? 'Chơi ván mới' : 'Restart game'} arrow>
              <IconButton size="small" onClick={handleRestart} sx={{ color: 'text.secondary' }}>
                <RestartIcon fontSize="small" />
              </IconButton>
            </Tooltip>
          </Box>
        </Box>
      </Paper>

      {/* 2. Booster Tools Bar (Spending Coins for Fun!) */}
      <Paper
        elevation={0}
        sx={{
          width: '100%',
          maxWidth: 440,
          px: 1.5,
          py: 0.8,
          mb: 1.5,
          borderRadius: 2.5,
          bgcolor: isDark ? 'rgba(17, 27, 46, 0.75)' : 'rgba(255, 255, 255, 0.85)',
          border: `1px solid ${isDark ? 'rgba(255, 255, 255, 0.1)' : 'rgba(226, 232, 240, 0.9)'}`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-around',
        }}
      >
        <Tooltip title={isVi ? 'Búa thần: Bấm chọn 1 thú để đập tan (30 Xu)' : 'Hammer: Tap any pet to smash it (30 Coins)'} arrow>
          <span>
            <Button
              size="small"
              variant={activeTool === 'hammer' ? 'contained' : 'outlined'}
              color={activeTool === 'hammer' ? 'error' : 'inherit'}
              startIcon={<HammerIcon sx={{ fontSize: 16 }} />}
              onClick={triggerHammerBooster}
              disabled={coins < 30 && activeTool !== 'hammer'}
              sx={{
                borderRadius: 2,
                fontSize: '0.75rem',
                fontWeight: 700,
                textTransform: 'none',
                py: 0.4,
              }}
            >
              {t('Búa Đập', 'Hammer')} (30🪙)
            </Button>
          </span>
        </Tooltip>

        <Tooltip title={isVi ? 'Lắc bình: Xóc nhẹ để thú cùng loài tự tìm đến nhau (25 Xu)' : 'Shake jar: Jolt the jar to trigger merges (25 Coins)'} arrow>
          <span>
            <Button
              size="small"
              variant="outlined"
              color="inherit"
              startIcon={<ShakeIcon sx={{ fontSize: 16 }} />}
              onClick={triggerShakeBooster}
              disabled={coins < 25 || isShaking}
              sx={{
                borderRadius: 2,
                fontSize: '0.75rem',
                fontWeight: 700,
                textTransform: 'none',
                py: 0.4,
              }}
            >
              {t('Lắc Bình', 'Shake')} (25🪙)
            </Button>
          </span>
        </Tooltip>

        <Tooltip title={isVi ? 'Đổi thú: Đổi thú đang chờ sang bé khác (15 Xu)' : 'Swap: Change current dropping pet (15 Coins)'} arrow>
          <span>
            <Button
              size="small"
              variant="outlined"
              color="inherit"
              startIcon={<SwapIcon sx={{ fontSize: 16 }} />}
              onClick={triggerSwapBooster}
              disabled={coins < 15}
              sx={{
                borderRadius: 2,
                fontSize: '0.75rem',
                fontWeight: 700,
                textTransform: 'none',
                py: 0.4,
              }}
            >
              {t('Đổi Thú', 'Swap')} (15🪙)
            </Button>
          </span>
        </Tooltip>
      </Paper>

      {/* 3. Main Game Jar Container */}
      <Box
        sx={{
          position: 'relative',
          width: '100%',
          maxWidth: 440,
          borderRadius: 4,
          overflow: 'hidden',
          boxShadow: isDark
            ? '0 16px 40px -8px rgba(0, 0, 0, 0.7)'
            : '0 12px 35px -6px rgba(148, 163, 184, 0.25)',
          border: `2px solid ${
            activeTool === 'hammer'
              ? '#ef4444'
              : dangerWarning
              ? '#ef4444'
              : isDark
              ? 'rgba(255, 255, 255, 0.15)'
              : 'rgba(226, 232, 240, 0.95)'
          }`,
          animation: isShaking ? `${jarRumble} 0.5s ease-in-out` : 'none',
          transition: 'border-color 0.2s ease',
          bgcolor: isDark ? '#0b1120' : '#f8fafc',
          cursor: activeTool === 'hammer' ? 'crosshair' : canDrop ? 'pointer' : 'default',
          touchAction: 'none',
        }}
        onPointerMove={(e) => updatePointerPosition(e.clientX)}
      >
        <canvas
          ref={canvasRef}
          width={SIM_WIDTH}
          height={SIM_HEIGHT}
          onPointerDown={handleCanvasAction}
          style={{
            width: '100%',
            height: 'auto',
            display: 'block',
            aspectRatio: `${SIM_WIDTH} / ${SIM_HEIGHT}`,
          }}
        />

        {/* Tip Badge at Bottom */}
        <Box
          sx={{
            position: 'absolute',
            bottom: 8,
            left: '50%',
            transform: 'translateX(-50%)',
            pointerEvents: 'none',
            bgcolor: isDark ? 'rgba(15, 23, 42, 0.85)' : 'rgba(255, 255, 255, 0.9)',
            px: 1.5,
            py: 0.4,
            borderRadius: 2,
            backdropFilter: 'blur(8px)',
          }}
        >
          <Typography variant="caption" sx={{ fontWeight: 600, color: 'text.secondary', fontSize: '0.72rem' }}>
            {activeTool === 'hammer'
              ? t('🔨 Chế độ Búa: Bấm vào con thú cần đập bỏ!', '🔨 Hammer Mode: Tap the creature to smash it!')
              : t('👆 Di chuyển & Chạm để thả (hoặc dùng phím mũi tên & Space)', '👆 Aim & Tap to drop (or use Arrow keys & Space)')}
          </Typography>
        </Box>
      </Box>

      {/* 4. Evolution Progress Bar (Unlocked Creature Tiers Roster) */}
      <Paper
        elevation={0}
        sx={{
          width: '100%',
          maxWidth: 440,
          p: 1.5,
          mt: 1.5,
          borderRadius: 3,
          bgcolor: isDark ? 'rgba(17, 27, 46, 0.75)' : 'rgba(255, 255, 255, 0.85)',
          border: `1px solid ${isDark ? 'rgba(255, 255, 255, 0.1)' : 'rgba(226, 232, 240, 0.9)'}`,
        }}
      >
        <Typography variant="caption" sx={{ fontWeight: 700, color: 'text.secondary', mb: 1, display: 'block', textAlign: 'center' }}>
          {t('TIẾN HÓA ĐÃ MỞ KHÓA (10 CẤP ĐỘ)', 'UNLOCKED SPECIES (10 TIERS)')}
        </Typography>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 0.5, overflowX: 'auto', py: 0.5 }}>
          {PET_TIERS.map((tier) => {
            const isUnlocked = unlockedLevels.includes(tier.level);
            return (
              <Tooltip key={tier.level} title={`${isVi ? tier.nameVi : tier.nameEn} (+${tier.score}đ)`} arrow>
                <Box
                  sx={{
                    width: 32,
                    height: 32,
                    borderRadius: '50%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '1.05rem',
                    bgcolor: isUnlocked ? tier.color : (isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)'),
                    boxShadow: isUnlocked ? `0 0 8px ${tier.glow}` : 'none',
                    opacity: isUnlocked ? 1 : 0.35,
                    filter: isUnlocked ? 'none' : 'grayscale(1)',
                    transition: 'all 0.25s ease',
                    flexShrink: 0,
                  }}
                >
                  {tier.emoji}
                </Box>
              </Tooltip>
            );
          })}
        </Box>
      </Paper>

      {/* Game Over Dialog */}
      <Dialog
        open={gameOver}
        onClose={handleRestart}
        maxWidth="xs"
        fullWidth
        PaperProps={{
          sx: {
            borderRadius: 3,
            p: 1,
            textAlign: 'center',
            bgcolor: isDark ? 'rgba(15, 23, 42, 0.95)' : '#ffffff',
            backdropFilter: 'blur(20px)',
            border: `1px solid ${isDark ? 'rgba(255, 255, 255, 0.12)' : 'rgba(226, 232, 240, 0.9)'}`,
          },
        }}
      >
        <DialogTitle sx={{ fontWeight: 800, fontSize: '1.5rem', pb: 1 }}>
          {t('💥 Tràn Bình Rồi!', '💥 Jar Overflowed!')}
        </DialogTitle>
        <DialogContent sx={{ py: 2 }}>
          <Typography variant="body1" sx={{ color: 'text.secondary', mb: 2 }}>
            {t(
              'Thú cưng đã vượt qua vạch nguy hiểm quá lâu. Hãy thử lại để lập kỷ lục mới nhé!',
              'Pets stayed above the danger line for too long. Try again and aim for a new best record!'
            )}
          </Typography>

          <Paper
            variant="outlined"
            sx={{
              p: 2,
              borderRadius: 2.5,
              bgcolor: isDark ? 'rgba(30, 41, 59, 0.6)' : 'rgba(241, 245, 249, 0.8)',
              mb: 2,
            }}
          >
            <Typography variant="caption" sx={{ fontWeight: 700, color: 'text.secondary', textTransform: 'uppercase' }}>
              {t('Điểm số đạt được', 'Final Score')}
            </Typography>
            <Typography variant="h3" sx={{ fontWeight: 900, color: '#f59e0b', my: 0.5 }}>
              {score}
            </Typography>

            {newRecord && (
              <Chip
                color="warning"
                size="small"
                label={t('🎉 KỶ LỤC MỚI!', '🎉 NEW BEST RECORD!')}
                sx={{ fontWeight: 800, mt: 1 }}
              />
            )}
          </Paper>

          <Typography variant="caption" sx={{ color: 'text.secondary' }}>
            {t('Số xu hiện có', 'Your current balance')}: 🪙 {coins} {t('Xu', 'Coins')}
          </Typography>
        </DialogContent>
        <DialogActions sx={{ justifyContent: 'center', pb: 2 }}>
          <Button
            variant="contained"
            color="primary"
            startIcon={<RestartIcon />}
            onClick={handleRestart}
            sx={{ px: 4, py: 1, borderRadius: 2, fontWeight: 700 }}
          >
            {t('Chơi ván mới', 'Play Again')}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
