import { useEffect, useRef } from 'react';
import { Box, Typography } from '@mui/material';
import type { BeastElement } from '../types/beast.types';
import { getBeastBackSpriteUrl, getBeastFrontSpriteUrl } from '../services/beastCatalog';

export interface BeastCombatStageProps {
  playerSpeciesId: number;
  playerName: string;
  playerElement: BeastElement;
  playerLevel: number;
  playerCurrentHp: number;
  playerMaxHp: number;
  playerEnergy: number;
  playerIsShiny?: boolean;

  oppSpeciesId: number;
  oppName: string;
  oppElement: BeastElement;
  oppLevel: number;
  oppCurrentHp: number;
  oppMaxHp: number;
  oppEnergy: number;
  oppIsShiny?: boolean;

  playerState: 'idle' | 'attacking' | 'hurt' | 'fainted';
  oppState: 'idle' | 'attacking' | 'hurt' | 'fainted';

  floatingText?: {
    target: 'player' | 'opp';
    text: string;
    isCrit?: boolean;
    elementRating?: 'super_effective' | 'resisted' | 'neutral';
    id: number;
  } | null;

  activeVfx?: {
    type: BeastElement;
    from: 'player' | 'opp';
    id: number;
  } | null;
}

const ELEMENT_COLOR_MAP: Record<BeastElement, string> = {
  fire: '#ef4444',
  water: '#38bdf8',
  nature: '#22c55e',
  lightning: '#eab308',
  earth: '#d97706',
  dark: '#a855f7',
  light: '#fde047',
};

export const BeastCombatStage: React.FC<BeastCombatStageProps> = ({
  playerSpeciesId,
  playerName,
  playerElement,
  playerLevel,
  playerCurrentHp,
  playerMaxHp,
  playerEnergy,
  playerIsShiny = false,

  oppSpeciesId,
  oppName,
  oppElement,
  oppLevel,
  oppCurrentHp,
  oppMaxHp,
  oppEnergy,
  oppIsShiny = false,

  playerState,
  oppState,
  floatingText,
  activeVfx,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Canvas VFX Particle System
  useEffect(() => {
    if (!activeVfx) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    canvas.width = canvas.parentElement?.clientWidth || 700;
    canvas.height = canvas.parentElement?.clientHeight || 400;

    const startX = activeVfx.from === 'player' ? canvas.width * 0.25 : canvas.width * 0.75;
    const startY = activeVfx.from === 'player' ? canvas.height * 0.70 : canvas.height * 0.35;
    const targetX = activeVfx.from === 'player' ? canvas.width * 0.75 : canvas.width * 0.25;
    const targetY = activeVfx.from === 'player' ? canvas.height * 0.35 : canvas.height * 0.70;

    let progress = 0;
    const color = ELEMENT_COLOR_MAP[activeVfx.type] || '#38bdf8';

    interface Particle {
      x: number;
      y: number;
      vx: number;
      vy: number;
      alpha: number;
      size: number;
    }
    const particles: Particle[] = [];

    let animId = 0;
    const renderVfx = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      progress += 0.04;
      const curX = startX + (targetX - startX) * progress;
      const curY = startY + (targetY - startY) * progress;

      // Projectile glow
      if (progress < 1) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(curX, curY, 14, 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.shadowColor = color;
        ctx.shadowBlur = 20;
        ctx.fill();
        ctx.restore();

        // Spawn trail particles
        for (let i = 0; i < 4; i++) {
          particles.push({
            x: curX,
            y: curY,
            vx: (Math.random() - 0.5) * 4,
            vy: (Math.random() - 0.5) * 4,
            alpha: 1,
            size: Math.random() * 6 + 3,
          });
        }
      } else if (progress >= 1 && progress < 1.08) {
        // Explosion at impact
        for (let i = 0; i < 35; i++) {
          const angle = Math.random() * Math.PI * 2;
          const speed = Math.random() * 7 + 2;
          particles.push({
            x: targetX,
            y: targetY,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            alpha: 1,
            size: Math.random() * 8 + 4,
          });
        }
      }

      // Render & update particles
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.alpha -= 0.035;

        if (p.alpha <= 0) {
          particles.splice(i, 1);
          continue;
        }

        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.shadowColor = color;
        ctx.shadowBlur = 10;
        ctx.fill();
        ctx.restore();
      }

      if (progress < 1.8) {
        animId = requestAnimationFrame(renderVfx);
      } else {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
    };

    animId = requestAnimationFrame(renderVfx);
    return () => cancelAnimationFrame(animId);
  }, [activeVfx]);

  const playerHpPct = Math.max(0, Math.min(100, (playerCurrentHp / playerMaxHp) * 100));
  const oppHpPct = Math.max(0, Math.min(100, (oppCurrentHp / oppMaxHp) * 100));

  return (
    <Box
      sx={{
        position: 'relative',
        width: '100%',
        height: { xs: 340, md: 420 },
        borderRadius: 3,
        overflow: 'hidden',
        background: 'linear-gradient(180deg, #090e17 0%, #111e33 60%, #1e293b 100%)',
        border: '1px solid rgba(56, 189, 248, 0.25)',
        boxShadow: '0 12px 36px rgba(0, 0, 0, 0.6), inset 0 0 40px rgba(15, 23, 42, 0.8)',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        userSelect: 'none',
      }}
    >
      {/* 3D Battle Arena Platform Grid */}
      <Box
        sx={{
          position: 'absolute',
          inset: 0,
          opacity: 0.18,
          backgroundImage: `
            radial-gradient(circle at 50% 50%, rgba(56, 189, 248, 0.4) 0%, transparent 65%),
            linear-gradient(rgba(255, 255, 255, 0.1) 1px, transparent 1px),
            linear-gradient(90deg, rgba(255, 255, 255, 0.1) 1px, transparent 1px)
          `,
          backgroundSize: '100% 100%, 36px 36px, 36px 36px',
          perspective: 600,
          transform: 'rotateX(40deg) translateY(40px)',
          pointerEvents: 'none',
        }}
      />

      {/* VFX Canvas Overlay */}
      <canvas
        ref={canvasRef}
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: '100%',
          height: '100%',
          pointerEvents: 'none',
          zIndex: 10,
        }}
      />

      {/* TOP: Opponent Status Bar & Front 3D Sprite */}
      <Box sx={{ position: 'relative', p: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', zIndex: 5 }}>
        {/* Opponent Info Box */}
        <Box
          sx={{
            background: 'rgba(15, 23, 42, 0.85)',
            border: `1px solid ${ELEMENT_COLOR_MAP[oppElement]}88`,
            borderRadius: 2,
            p: 1.2,
            minWidth: { xs: 170, sm: 220 },
            backdropFilter: 'blur(8px)',
            boxShadow: '0 4px 16px rgba(0,0,0,0.4)',
          }}
        >
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 0.5 }}>
            <Typography variant="subtitle2" fontWeight={800} sx={{ color: '#f8fafc', fontSize: '0.88rem' }}>
              {oppName} {oppIsShiny && '✨'}
            </Typography>
            <Typography variant="caption" sx={{ color: '#94a3b8', fontWeight: 700 }}>
              Lv.{oppLevel}
            </Typography>
          </Box>

          {/* HP Bar */}
          <Box sx={{ width: '100%', height: 8, bgcolor: 'rgba(255,255,255,0.1)', borderRadius: 1, overflow: 'hidden', position: 'relative' }}>
            <Box
              sx={{
                width: `${oppHpPct}%`,
                height: '100%',
                bgcolor: oppHpPct > 50 ? '#22c55e' : oppHpPct > 25 ? '#eab308' : '#ef4444',
                transition: 'width 0.4s ease-out',
                boxShadow: '0 0 8px currentColor',
              }}
            />
          </Box>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 0.4 }}>
            <Typography variant="caption" sx={{ color: '#64748b', fontSize: '0.72rem' }}>
              HP
            </Typography>
            <Typography variant="caption" sx={{ color: '#94a3b8', fontSize: '0.72rem', fontWeight: 700 }}>
              {oppCurrentHp} / {oppMaxHp}
            </Typography>
          </Box>
        </Box>

        {/* Opponent Sprite Stage */}
        <Box
          sx={{
            position: 'absolute',
            right: { xs: '12%', sm: '18%' },
            top: { xs: 50, sm: 60 },
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            transition: 'transform 0.25s ease, filter 0.2s ease',
            transform:
              oppState === 'attacking'
                ? 'translate(-40px, 35px) scale(1.15)'
                : oppState === 'hurt'
                ? 'translate(25px, -10px) scale(0.95)'
                : 'none',
            filter: oppState === 'hurt' ? 'brightness(1.8) drop-shadow(0 0 16px #ef4444)' : 'none',
          }}
        >
          {/* Ground Shadow */}
          <Box
            sx={{
              position: 'absolute',
              bottom: -6,
              width: 80,
              height: 24,
              borderRadius: '50%',
              bgcolor: 'rgba(0,0,0,0.5)',
              filter: 'blur(6px)',
              zIndex: 1,
            }}
          />

          {/* Front Animated 3D/2D Sprite */}
          <Box
            component="img"
            src={getBeastFrontSpriteUrl(oppSpeciesId, oppIsShiny)}
            alt={oppName}
            sx={{
              width: { xs: 90, sm: 120 },
              height: { xs: 90, sm: 120 },
              objectFit: 'contain',
              zIndex: 2,
              filter: 'drop-shadow(0 6px 12px rgba(0,0,0,0.45))',
            }}
          />

          {/* Floating Damage Number */}
          {floatingText && floatingText.target === 'opp' && (
            <Box
              key={floatingText.id}
              sx={{
                position: 'absolute',
                top: -24,
                left: '50%',
                transform: 'translateX(-50%)',
                animation: 'floatUp 0.8s ease-out forwards',
                zIndex: 20,
                textAlign: 'center',
                pointerEvents: 'none',
              }}
            >
              <Typography
                variant="h6"
                fontWeight={900}
                sx={{
                  color: floatingText.isCrit ? '#fde047' : '#f8fafc',
                  textShadow: '0 2px 8px rgba(0,0,0,0.9), 0 0 12px currentColor',
                  fontSize: floatingText.isCrit ? '1.4rem' : '1.1rem',
                  whiteSpace: 'nowrap',
                }}
              >
                {floatingText.text}
              </Typography>
              {floatingText.elementRating === 'super_effective' && (
                <Typography variant="caption" fontWeight={800} sx={{ color: '#f97316', display: 'block', textShadow: '0 1px 4px #000' }}>
                  🔥 KHẮC HỆ (x1.4)
                </Typography>
              )}
              {floatingText.elementRating === 'resisted' && (
                <Typography variant="caption" fontWeight={800} sx={{ color: '#94a3b8', display: 'block', textShadow: '0 1px 4px #000' }}>
                  🛡️ BỊ KHÁNG (x0.75)
                </Typography>
              )}
            </Box>
          )}
        </Box>
      </Box>

      {/* BOTTOM: Player Back Sprite & Status Bar */}
      <Box sx={{ position: 'relative', p: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', zIndex: 5 }}>
        {/* Player Sprite Stage (Back View) */}
        <Box
          sx={{
            position: 'absolute',
            left: { xs: '10%', sm: '16%' },
            bottom: { xs: 20, sm: 30 },
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            transition: 'transform 0.25s ease, filter 0.2s ease',
            transform:
              playerState === 'attacking'
                ? 'translate(45px, -35px) scale(1.15)'
                : playerState === 'hurt'
                ? 'translate(-25px, 15px) scale(0.95)'
                : 'none',
            filter: playerState === 'hurt' ? 'brightness(1.8) drop-shadow(0 0 16px #ef4444)' : 'none',
          }}
        >
          {/* Ground Shadow */}
          <Box
            sx={{
              position: 'absolute',
              bottom: -8,
              width: 90,
              height: 26,
              borderRadius: '50%',
              bgcolor: 'rgba(0,0,0,0.55)',
              filter: 'blur(7px)',
              zIndex: 1,
            }}
          />

          {/* Back Animated 3D/2D Sprite */}
          <Box
            component="img"
            src={getBeastBackSpriteUrl(playerSpeciesId, playerIsShiny)}
            alt={playerName}
            sx={{
              width: { xs: 110, sm: 145 },
              height: { xs: 110, sm: 145 },
              objectFit: 'contain',
              zIndex: 2,
              filter: 'drop-shadow(0 6px 14px rgba(0,0,0,0.5))',
            }}
          />

          {/* Floating Damage on Player */}
          {floatingText && floatingText.target === 'player' && (
            <Box
              key={floatingText.id}
              sx={{
                position: 'absolute',
                top: -24,
                left: '50%',
                transform: 'translateX(-50%)',
                animation: 'floatUp 0.8s ease-out forwards',
                zIndex: 20,
                textAlign: 'center',
                pointerEvents: 'none',
              }}
            >
              <Typography
                variant="h6"
                fontWeight={900}
                sx={{
                  color: floatingText.isCrit ? '#ef4444' : '#f8fafc',
                  textShadow: '0 2px 8px rgba(0,0,0,0.9), 0 0 12px currentColor',
                  fontSize: floatingText.isCrit ? '1.4rem' : '1.1rem',
                  whiteSpace: 'nowrap',
                }}
              >
                {floatingText.text}
              </Typography>
            </Box>
          )}
        </Box>

        {/* Spacer to push player status to right */}
        <Box sx={{ width: 100 }} />

        {/* Player Status Bar */}
        <Box
          sx={{
            background: 'rgba(15, 23, 42, 0.88)',
            border: `1px solid ${ELEMENT_COLOR_MAP[playerElement]}aa`,
            borderRadius: 2,
            p: 1.4,
            minWidth: { xs: 180, sm: 240 },
            backdropFilter: 'blur(8px)',
            boxShadow: '0 4px 18px rgba(0,0,0,0.45)',
          }}
        >
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 0.5 }}>
            <Typography variant="subtitle2" fontWeight={800} sx={{ color: '#f8fafc', fontSize: '0.92rem' }}>
              {playerName} {playerIsShiny && '✨'}
            </Typography>
            <Typography variant="caption" sx={{ color: '#38bdf8', fontWeight: 800 }}>
              Lv.{playerLevel}
            </Typography>
          </Box>

          {/* HP Bar */}
          <Box sx={{ width: '100%', height: 9, bgcolor: 'rgba(255,255,255,0.1)', borderRadius: 1, overflow: 'hidden', position: 'relative' }}>
            <Box
              sx={{
                width: `${playerHpPct}%`,
                height: '100%',
                bgcolor: playerHpPct > 50 ? '#22c55e' : playerHpPct > 25 ? '#eab308' : '#ef4444',
                transition: 'width 0.4s ease-out',
                boxShadow: '0 0 10px currentColor',
              }}
            />
          </Box>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 0.4 }}>
            <Typography variant="caption" sx={{ color: '#64748b', fontSize: '0.72rem' }}>
              HP
            </Typography>
            <Typography variant="caption" sx={{ color: '#f1f5f9', fontSize: '0.72rem', fontWeight: 700 }}>
              {playerCurrentHp} / {playerMaxHp}
            </Typography>
          </Box>

          {/* Energy Segments (0 to 3) */}
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.6, mt: 0.8 }}>
            <Typography variant="caption" sx={{ color: '#38bdf8', fontSize: '0.68rem', fontWeight: 800 }}>
              NĂNG LƯỢNG:
            </Typography>
            {[1, 2, 3].map((slot) => (
              <Box
                key={slot}
                sx={{
                  flex: 1,
                  height: 6,
                  borderRadius: 0.5,
                  bgcolor: playerEnergy >= slot ? '#38bdf8' : 'rgba(255,255,255,0.12)',
                  boxShadow: playerEnergy >= slot ? '0 0 6px #38bdf8' : 'none',
                  transition: 'background-color 0.2s',
                }}
              />
            ))}
          </Box>
        </Box>
      </Box>

      {/* Animation keyframes */}
      <style>
        {`
          @keyframes floatUp {
            0% { opacity: 0; transform: translate(-50%, 10px) scale(0.8); }
            20% { opacity: 1; transform: translate(-50%, -5px) scale(1.1); }
            80% { opacity: 1; transform: translate(-50%, -20px) scale(1.0); }
            100% { opacity: 0; transform: translate(-50%, -35px) scale(0.9); }
          }
        `}
      </style>
    </Box>
  );
};
