import { useEffect, useRef } from 'react';
import { Box, Typography } from '@mui/material';
import type { BeastElement, BeastRarity, CreatureGroup } from '../types/beast.types';
import { getBeastBackSpriteUrl, getBeastFrontSpriteUrl, RARITY_CONFIG, GROUP_CONFIG, ELEMENT_CONFIG } from '../services/beastCatalog';
import { GROUND_DIFF_URL, type GroundKind } from '../services/groundAssets';

export interface BeastCombatStageProps {
  playerSpeciesId: number;
  playerName: string;
  playerElement: BeastElement;
  playerLevel: number;
  playerCurrentHp: number;
  playerMaxHp: number;
  playerEnergy: number;
  playerBarrierHp?: number;
  playerIsShiny?: boolean;
  playerStatusIcons?: string[];
  playerRarity?: BeastRarity;
  playerGroup?: CreatureGroup;

  oppSpeciesId: number;
  oppName: string;
  oppElement: BeastElement;
  oppLevel: number;
  oppCurrentHp: number;
  oppMaxHp: number;
  oppEnergy: number;
  oppBarrierHp?: number;
  oppIsShiny?: boolean;
  oppStatusIcons?: string[];
  oppRarity?: BeastRarity;
  oppGroup?: CreatureGroup;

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
  wind: '#14b8a6',
  earth: '#d97706',
  ice: '#06b6d4',
  lightning: '#eab308',
  dark: '#a855f7',
  light: '#fde047',
};

// Background Environment Gradients based on Opponent Element
const ARENA_ENV_BACKGROUNDS: Record<BeastElement, string> = {
  fire: 'radial-gradient(circle at 75% 25%, rgba(239, 68, 68, 0.22) 0%, rgba(196, 120, 72, 0.18) 65%)',
  water: 'radial-gradient(circle at 75% 25%, rgba(56, 189, 248, 0.22) 0%, rgba(176, 196, 168, 0.16) 65%)',
  nature: 'radial-gradient(circle at 75% 25%, rgba(34, 197, 94, 0.2) 0%, rgba(168, 196, 140, 0.14) 65%)',
  wind: 'radial-gradient(circle at 75% 25%, rgba(20, 184, 166, 0.2) 0%, rgba(176, 210, 168, 0.14) 65%)',
  earth: 'radial-gradient(circle at 75% 25%, rgba(217, 119, 6, 0.22) 0%, rgba(180, 150, 96, 0.16) 65%)',
  ice: 'radial-gradient(circle at 75% 25%, rgba(6, 182, 212, 0.2) 0%, rgba(186, 214, 220, 0.16) 65%)',
  lightning: 'radial-gradient(circle at 75% 25%, rgba(234, 179, 8, 0.2) 0%, rgba(196, 186, 150, 0.16) 65%)',
  dark: 'radial-gradient(circle at 75% 25%, rgba(168, 85, 247, 0.2) 0%, rgba(140, 130, 150, 0.16) 65%)',
  light: 'radial-gradient(circle at 75% 25%, rgba(253, 224, 71, 0.22) 0%, rgba(220, 210, 170, 0.16) 65%)',
};

const ELEMENT_GROUND: Record<BeastElement, GroundKind> = {
  fire: 'lava',
  water: 'sand',
  nature: 'moss',
  wind: 'path',
  earth: 'pebble',
  ice: 'water',
  lightning: 'pebble',
  dark: 'pebble',
  light: 'path',
};

export const BeastCombatStage: React.FC<BeastCombatStageProps> = ({
  playerSpeciesId,
  playerName,
  playerElement,
  playerLevel,
  playerCurrentHp,
  playerMaxHp,
  playerEnergy,
  playerBarrierHp = 0,
  playerIsShiny = false,
  playerStatusIcons = [],
  playerRarity,
  playerGroup,

  oppSpeciesId,
  oppName,
  oppElement,
  oppLevel,
  oppCurrentHp,
  oppMaxHp,
  oppEnergy: _oppEnergy,
  oppBarrierHp = 0,
  oppIsShiny = false,
  oppStatusIcons = [],
  oppRarity,
  oppGroup,

  playerState,
  oppState,
  floatingText,
  activeVfx,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // HiDPI / Retina Anti-Aliased Canvas VFX Particle System
  useEffect(() => {
    if (!activeVfx) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();

    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.scale(dpr, dpr);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    const startX = activeVfx.from === 'player' ? rect.width * 0.25 : rect.width * 0.75;
    const startY = activeVfx.from === 'player' ? rect.height * 0.70 : rect.height * 0.35;
    const targetX = activeVfx.from === 'player' ? rect.width * 0.75 : rect.width * 0.25;
    const targetY = activeVfx.from === 'player' ? rect.height * 0.35 : rect.height * 0.70;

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
      ctx.clearRect(0, 0, rect.width, rect.height);

      progress += 0.045;
      const curX = startX + (targetX - startX) * progress;
      const curY = startY + (targetY - startY) * progress;

      // Projectile glow with smooth radial gradient
      if (progress < 1) {
        ctx.save();
        const radGrad = ctx.createRadialGradient(curX, curY, 2, curX, curY, 20);
        radGrad.addColorStop(0, '#ffffff');
        radGrad.addColorStop(0.4, color);
        radGrad.addColorStop(1, 'transparent');
        ctx.fillStyle = radGrad;
        ctx.beginPath();
        ctx.arc(curX, curY, 20, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        for (let i = 0; i < 3; i++) {
          particles.push({
            x: curX,
            y: curY,
            vx: (Math.random() - 0.5) * 4,
            vy: (Math.random() - 0.5) * 4,
            alpha: 1,
            size: Math.random() * 5 + 2,
          });
        }
      } else if (progress >= 1 && progress < 1.09) {
        // Impact burst
        for (let i = 0; i < 40; i++) {
          const angle = Math.random() * Math.PI * 2;
          const speed = Math.random() * 8 + 3;
          particles.push({
            x: targetX,
            y: targetY,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            alpha: 1,
            size: Math.random() * 7 + 3,
          });
        }
      }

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
        ctx.shadowBlur = 8;
        ctx.fill();
        ctx.restore();
      }

      if (progress < 1.7) {
        animId = requestAnimationFrame(renderVfx);
      } else {
        ctx.clearRect(0, 0, rect.width, rect.height);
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
        height: { xs: 350, md: 440 },
        borderRadius: 3,
        overflow: 'hidden',
        backgroundImage: `${ARENA_ENV_BACKGROUNDS[oppElement]}, url(${GROUND_DIFF_URL[ELEMENT_GROUND[oppElement]]})`,
        backgroundSize: 'cover, 280px 280px',
        backgroundColor: '#090e17',
        border: `1px solid ${ELEMENT_COLOR_MAP[oppElement]}44`,
        boxShadow: '0 12px 40px rgba(0, 0, 0, 0.35), inset 0 0 28px rgba(40, 28, 12, 0.18)',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        userSelect: 'none',
      }}
    >
      {/* 3D Battle Arena Ground Platform */}
      <Box
        sx={{
          position: 'absolute',
          inset: 0,
          opacity: 0.55,
          backgroundImage: `
            radial-gradient(circle at 50% 50%, ${ELEMENT_COLOR_MAP[oppElement]}40 0%, transparent 65%),
            url(${GROUND_DIFF_URL[ELEMENT_GROUND[oppElement]]})
          `,
          backgroundSize: '100% 100%, 220px 220px',
          perspective: 600,
          transform: 'rotateX(42deg) translateY(45px)',
          pointerEvents: 'none',
        }}
      />

      {/* HiDPI Canvas VFX Layer */}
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

      {/* TOP: Opponent Status Bar & Sprite */}
      <Box sx={{ position: 'relative', p: { xs: 1.5, sm: 2 }, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', zIndex: 5 }}>
        {/* Opponent Info Box */}
        <Box
          sx={{
            background: 'rgba(15, 23, 42, 0.90)',
            border: `1.5px solid ${oppRarity ? RARITY_CONFIG[oppRarity]?.color : ELEMENT_COLOR_MAP[oppElement]}`,
            borderRadius: 2,
            p: 1.4,
            minWidth: { xs: 185, sm: 245 },
            backdropFilter: 'blur(10px)',
            boxShadow: `0 4px 20px rgba(0,0,0,0.6), 0 0 10px ${oppRarity ? RARITY_CONFIG[oppRarity]?.glow : 'transparent'}`,
          }}
        >
          {/* Rarity & Group Header Tag */}
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 0.6 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
              {oppRarity && (
                <Box
                  component="span"
                  sx={{
                    fontSize: '0.55rem',
                    fontWeight: 900,
                    px: 0.45,
                    py: 0.05,
                    borderRadius: 0.6,
                    bgcolor: `${RARITY_CONFIG[oppRarity]?.color || '#94a3b8'}22`,
                    color: RARITY_CONFIG[oppRarity]?.color || '#cbd5e1',
                    border: `1px solid ${RARITY_CONFIG[oppRarity]?.color || '#94a3b8'}66`,
                    lineHeight: 1.1,
                  }}
                >
                  {RARITY_CONFIG[oppRarity]?.label || oppRarity}
                </Box>
              )}
              {oppGroup && GROUP_CONFIG[oppGroup] && (
                <Box
                  component="span"
                  sx={{
                    fontSize: '0.55rem',
                    fontWeight: 800,
                    px: 0.45,
                    py: 0.05,
                    borderRadius: 0.6,
                    bgcolor: `${GROUP_CONFIG[oppGroup].color}25`,
                    color: '#e2e8f0',
                    border: `1px solid ${GROUP_CONFIG[oppGroup].color}55`,
                    lineHeight: 1.1,
                  }}
                >
                  {GROUP_CONFIG[oppGroup].icon} {GROUP_CONFIG[oppGroup].label}
                </Box>
              )}
            </Box>
            <Box
              component="span"
              sx={{
                fontSize: '0.55rem',
                fontWeight: 900,
                color: ELEMENT_CONFIG[oppElement]?.color || ELEMENT_COLOR_MAP[oppElement],
              }}
            >
              {ELEMENT_CONFIG[oppElement]?.icon} {ELEMENT_CONFIG[oppElement]?.label}
            </Box>
          </Box>

          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 0.5 }}>
            <Typography variant="subtitle2" fontWeight={900} sx={{ color: '#f8fafc', fontSize: '0.88rem' }}>
              {oppName} {oppIsShiny && '✨'}
            </Typography>
            <Typography variant="caption" sx={{ color: '#94a3b8', fontWeight: 800 }}>
              Lv.{oppLevel}
            </Typography>
          </Box>

          {/* HP Bar & Shield Overlay */}
          <Box sx={{ width: '100%', height: 9, bgcolor: 'rgba(255,255,255,0.1)', borderRadius: 1, overflow: 'hidden', position: 'relative' }}>
            <Box
              sx={{
                width: `${oppHpPct}%`,
                height: '100%',
                bgcolor: oppHpPct > 50 ? '#22c55e' : oppHpPct > 25 ? '#eab308' : '#ef4444',
                transition: 'width 0.35s ease-out',
                boxShadow: '0 0 10px currentColor',
              }}
            />
            {oppBarrierHp > 0 && (
              <Box
                sx={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  width: `${Math.min(100, (oppBarrierHp / oppMaxHp) * 100)}%`,
                  height: '100%',
                  bgcolor: 'rgba(56, 189, 248, 0.8)',
                  boxShadow: '0 0 8px #38bdf8',
                }}
              />
            )}
          </Box>

          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mt: 0.4 }}>
            <Box sx={{ display: 'flex', gap: 0.4 }}>
              {oppStatusIcons.map((ic, i) => (
                <Typography key={i} variant="caption" sx={{ fontSize: '0.75rem' }}>
                  {ic}
                </Typography>
              ))}
            </Box>
            <Typography variant="caption" sx={{ color: '#94a3b8', fontSize: '0.72rem', fontWeight: 700 }}>
              {oppCurrentHp} {oppBarrierHp > 0 ? `(+${oppBarrierHp}🛡️)` : ''} / {oppMaxHp}
            </Typography>
          </Box>
        </Box>

        {/* Opponent Sprite Stage with Zero-Aliasing Aura Glow */}
        <Box
          sx={{
            position: 'absolute',
            right: { xs: '12%', sm: '18%' },
            top: { xs: 55, sm: 65 },
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            transition: 'transform 0.25s ease, filter 0.2s ease',
            transform:
              oppState === 'attacking'
                ? 'translate(-45px, 35px) scale(1.15)'
                : oppState === 'hurt'
                ? 'translate(30px, -10px) scale(0.95)'
                : 'none',
            filter: oppState === 'hurt' ? 'brightness(1.8) drop-shadow(0 0 20px #ef4444)' : 'none',
          }}
        >
          {/* Soft Ground Shadow */}
          <Box
            sx={{
              position: 'absolute',
              bottom: -6,
              width: 85,
              height: 24,
              borderRadius: '50%',
              bgcolor: 'rgba(0,0,0,0.6)',
              filter: 'blur(6px)',
              zIndex: 1,
            }}
          />

          {/* Front Animated 3D/2D Sprite with Anti-Aliasing Smoothing */}
          <Box
            component="img"
            src={getBeastFrontSpriteUrl(oppSpeciesId, oppIsShiny)}
            alt={oppName}
            sx={{
              width: { xs: 95, sm: 125 },
              height: { xs: 95, sm: 125 },
              objectFit: 'contain',
              zIndex: 2,
              filter: `drop-shadow(0 6px 14px rgba(0,0,0,0.6)) drop-shadow(0 0 10px ${ELEMENT_COLOR_MAP[oppElement]}55)`,
              imageRendering: 'auto',
            }}
          />

          {/* Floating Damage Number */}
          {floatingText && floatingText.target === 'opp' && (
            <Box
              key={floatingText.id}
              sx={{
                position: 'absolute',
                top: -26,
                left: '50%',
                transform: 'translateX(-50%)',
                animation: 'floatUp 0.85s ease-out forwards',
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
                  textShadow: '0 2px 10px rgba(0,0,0,0.95), 0 0 14px currentColor',
                  fontSize: floatingText.isCrit ? '1.45rem' : '1.15rem',
                  whiteSpace: 'nowrap',
                }}
              >
                {floatingText.text}
              </Typography>
              {floatingText.elementRating === 'super_effective' && (
                <Typography variant="caption" fontWeight={900} sx={{ color: '#f97316', display: 'block', textShadow: '0 1px 4px #000' }}>
                  🔥 KHẮC HỆ (x1.4)
                </Typography>
              )}
              {floatingText.elementRating === 'resisted' && (
                <Typography variant="caption" fontWeight={900} sx={{ color: '#94a3b8', display: 'block', textShadow: '0 1px 4px #000' }}>
                  🛡️ BỊ KHÁNG (x0.75)
                </Typography>
              )}
            </Box>
          )}
        </Box>
      </Box>

      {/* BOTTOM: Player Back Sprite & Status Bar */}
      <Box sx={{ position: 'relative', p: { xs: 1.5, sm: 2 }, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', zIndex: 5 }}>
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
                ? 'translate(50px, -35px) scale(1.15)'
                : playerState === 'hurt'
                ? 'translate(-30px, 15px) scale(0.95)'
                : 'none',
            filter: playerState === 'hurt' ? 'brightness(1.8) drop-shadow(0 0 20px #ef4444)' : 'none',
          }}
        >
          <Box
            sx={{
              position: 'absolute',
              bottom: -8,
              width: 95,
              height: 26,
              borderRadius: '50%',
              bgcolor: 'rgba(0,0,0,0.65)',
              filter: 'blur(7px)',
              zIndex: 1,
            }}
          />

          <Box
            component="img"
            src={getBeastBackSpriteUrl(playerSpeciesId, playerIsShiny)}
            alt={playerName}
            sx={{
              width: { xs: 115, sm: 148 },
              height: { xs: 115, sm: 148 },
              objectFit: 'contain',
              zIndex: 2,
              filter: `drop-shadow(0 8px 16px rgba(0,0,0,0.6)) drop-shadow(0 0 12px ${ELEMENT_COLOR_MAP[playerElement]}55)`,
              imageRendering: 'auto',
            }}
          />

          {floatingText && floatingText.target === 'player' && (
            <Box
              key={floatingText.id}
              sx={{
                position: 'absolute',
                top: -26,
                left: '50%',
                transform: 'translateX(-50%)',
                animation: 'floatUp 0.85s ease-out forwards',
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
                  textShadow: '0 2px 10px rgba(0,0,0,0.95), 0 0 14px currentColor',
                  fontSize: floatingText.isCrit ? '1.45rem' : '1.15rem',
                  whiteSpace: 'nowrap',
                }}
              >
                {floatingText.text}
              </Typography>
            </Box>
          )}
        </Box>

        <Box sx={{ width: 100 }} />

        {/* Player Status Bar */}
        <Box
          sx={{
            background: 'rgba(15, 23, 42, 0.90)',
            border: `1.5px solid ${playerRarity ? RARITY_CONFIG[playerRarity]?.color : ELEMENT_COLOR_MAP[playerElement]}`,
            borderRadius: 2,
            p: 1.4,
            minWidth: { xs: 190, sm: 250 },
            backdropFilter: 'blur(10px)',
            boxShadow: `0 4px 20px rgba(0,0,0,0.6), 0 0 10px ${playerRarity ? RARITY_CONFIG[playerRarity]?.glow : 'transparent'}`,
          }}
        >
          {/* Rarity & Group Header Tag */}
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 0.6 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
              {playerRarity && (
                <Box
                  component="span"
                  sx={{
                    fontSize: '0.55rem',
                    fontWeight: 900,
                    px: 0.45,
                    py: 0.05,
                    borderRadius: 0.6,
                    bgcolor: `${RARITY_CONFIG[playerRarity]?.color || '#94a3b8'}22`,
                    color: RARITY_CONFIG[playerRarity]?.color || '#cbd5e1',
                    border: `1px solid ${RARITY_CONFIG[playerRarity]?.color || '#94a3b8'}66`,
                    lineHeight: 1.1,
                  }}
                >
                  {RARITY_CONFIG[playerRarity]?.label || playerRarity}
                </Box>
              )}
              {playerGroup && GROUP_CONFIG[playerGroup] && (
                <Box
                  component="span"
                  sx={{
                    fontSize: '0.55rem',
                    fontWeight: 800,
                    px: 0.45,
                    py: 0.05,
                    borderRadius: 0.6,
                    bgcolor: `${GROUP_CONFIG[playerGroup].color}25`,
                    color: '#e2e8f0',
                    border: `1px solid ${GROUP_CONFIG[playerGroup].color}55`,
                    lineHeight: 1.1,
                  }}
                >
                  {GROUP_CONFIG[playerGroup].icon} {GROUP_CONFIG[playerGroup].label}
                </Box>
              )}
            </Box>
            <Box
              component="span"
              sx={{
                fontSize: '0.55rem',
                fontWeight: 900,
                color: ELEMENT_CONFIG[playerElement]?.color || ELEMENT_COLOR_MAP[playerElement],
              }}
            >
              {ELEMENT_CONFIG[playerElement]?.icon} {ELEMENT_CONFIG[playerElement]?.label}
            </Box>
          </Box>

          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 0.5 }}>
            <Typography variant="subtitle2" fontWeight={900} sx={{ color: '#f8fafc', fontSize: '0.92rem' }}>
              {playerName} {playerIsShiny && '✨'}
            </Typography>
            <Typography variant="caption" sx={{ color: '#38bdf8', fontWeight: 800 }}>
              Lv.{playerLevel}
            </Typography>
          </Box>

          {/* HP Bar with Barrier Overlay */}
          <Box sx={{ width: '100%', height: 9, bgcolor: 'rgba(255,255,255,0.1)', borderRadius: 1, overflow: 'hidden', position: 'relative' }}>
            <Box
              sx={{
                width: `${playerHpPct}%`,
                height: '100%',
                bgcolor: playerHpPct > 50 ? '#22c55e' : playerHpPct > 25 ? '#eab308' : '#ef4444',
                transition: 'width 0.35s ease-out',
                boxShadow: '0 0 10px currentColor',
              }}
            />
            {playerBarrierHp > 0 && (
              <Box
                sx={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  width: `${Math.min(100, (playerBarrierHp / playerMaxHp) * 100)}%`,
                  height: '100%',
                  bgcolor: 'rgba(56, 189, 248, 0.8)',
                  boxShadow: '0 0 8px #38bdf8',
                }}
              />
            )}
          </Box>

          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mt: 0.4 }}>
            <Box sx={{ display: 'flex', gap: 0.4 }}>
              {playerStatusIcons.map((ic, i) => (
                <Typography key={i} variant="caption" sx={{ fontSize: '0.75rem' }}>
                  {ic}
                </Typography>
              ))}
            </Box>
            <Typography variant="caption" sx={{ color: '#f1f5f9', fontSize: '0.72rem', fontWeight: 700 }}>
              {playerCurrentHp} {playerBarrierHp > 0 ? `(+${playerBarrierHp}🛡️)` : ''} / {playerMaxHp}
            </Typography>
          </Box>

          {/* Energy Segments */}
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
                  boxShadow: playerEnergy >= slot ? '0 0 8px #38bdf8' : 'none',
                  transition: 'background-color 0.2s',
                }}
              />
            ))}
          </Box>
        </Box>
      </Box>

      <style>
        {`
          @keyframes floatUp {
            0% { opacity: 0; transform: translate(-50%, 10px) scale(0.85); }
            20% { opacity: 1; transform: translate(-50%, -5px) scale(1.1); }
            80% { opacity: 1; transform: translate(-50%, -22px) scale(1.0); }
            100% { opacity: 0; transform: translate(-50%, -38px) scale(0.9); }
          }
        `}
      </style>
    </Box>
  );
};
