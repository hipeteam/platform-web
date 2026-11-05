import { useEffect, useRef } from 'react';
import { Box, Typography } from '@mui/material';
import type { BeastElement } from '../types/beast.types';
import { MythicBeastVisual } from './MythicBeastVisual';

export interface CombatBeastUnit {
  instanceId: string;
  speciesId: string;
  name: string;
  element: BeastElement;
  stage: 1 | 2 | 3;
  rarity: 'R' | 'SR' | 'SSR' | 'UR';
  level: number;
  currentHp: number;
  maxHp: number;
  barrierHp: number;
  energy: number;
  isShiny: boolean;
  isFainted: boolean;
  statusIcons: string[];
}

export interface Arena3v3StageProps {
  playerTeam: CombatBeastUnit[];
  oppTeam: CombatBeastUnit[];
  activePlayerIdx: number;
  selectedTargetIdx: number;
  onSelectTarget: (idx: number) => void;
  attackingUnit: { side: 'player' | 'opp'; index: number } | null;
  hurtUnit: { side: 'player' | 'opp'; index: number } | null;
  floatingText: {
    targetSide: 'player' | 'opp';
    targetIdx: number;
    text: string;
    isCrit?: boolean;
    rating?: string;
    id: number;
  } | null;
  activeVfx: {
    type: BeastElement;
    fromSide: 'player' | 'opp';
    fromIdx: number;
    toIdx: number;
    isAoe?: boolean;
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

export const Arena3v3Stage: React.FC<Arena3v3StageProps> = ({
  playerTeam,
  oppTeam,
  activePlayerIdx,
  selectedTargetIdx,
  onSelectTarget,
  attackingUnit,
  hurtUnit,
  floatingText,
  activeVfx,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // HiDPI Multi-Target & AoE Canvas VFX Particle System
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

    const startX = activeVfx.fromSide === 'player' ? rect.width * 0.22 : rect.width * 0.78;
    const startY = rect.height * (0.35 + activeVfx.fromIdx * 0.25);

    const targetX = activeVfx.fromSide === 'player' ? rect.width * 0.78 : rect.width * 0.22;
    const targetY = rect.height * (0.35 + activeVfx.toIdx * 0.25);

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
      progress += 0.05;

      const curX = startX + (targetX - startX) * progress;
      const curY = startY + (targetY - startY) * progress;

      if (progress < 1) {
        ctx.save();
        const radGrad = ctx.createRadialGradient(curX, curY, 2, curX, curY, 22);
        radGrad.addColorStop(0, '#ffffff');
        radGrad.addColorStop(0.4, color);
        radGrad.addColorStop(1, 'transparent');
        ctx.fillStyle = radGrad;
        ctx.beginPath();
        ctx.arc(curX, curY, 22, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        for (let i = 0; i < 3; i++) {
          particles.push({
            x: curX,
            y: curY,
            vx: (Math.random() - 0.5) * 4,
            vy: (Math.random() - 0.5) * 4,
            alpha: 1,
            size: Math.random() * 6 + 2,
          });
        }
      } else if (progress >= 1 && progress < 1.1) {
        // Impact Burst
        for (let i = 0; i < (activeVfx.isAoe ? 60 : 35); i++) {
          const angle = Math.random() * Math.PI * 2;
          const speed = Math.random() * 8 + 3;
          particles.push({
            x: targetX,
            y: activeVfx.isAoe ? rect.height * (0.2 + Math.random() * 0.6) : targetY,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            alpha: 1,
            size: Math.random() * 8 + 3,
          });
        }
      }

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.alpha -= 0.04;
        if (p.alpha <= 0) {
          particles.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.fill();
        ctx.restore();
      }

      if (progress < 1.6) {
        animId = requestAnimationFrame(renderVfx);
      } else {
        ctx.clearRect(0, 0, rect.width, rect.height);
      }
    };

    animId = requestAnimationFrame(renderVfx);
    return () => cancelAnimationFrame(animId);
  }, [activeVfx]);

  return (
    <Box
      sx={{
        position: 'relative',
        width: '100%',
        height: { xs: 380, sm: 460 },
        borderRadius: 3,
        overflow: 'hidden',
        background: 'radial-gradient(circle at 50% 30%, #1e1b4b 0%, #090e17 70%)',
        border: '1px solid rgba(56, 189, 248, 0.35)',
        boxShadow: '0 16px 40px rgba(0,0,0,0.8), inset 0 0 60px rgba(0,0,0,0.9)',
        userSelect: 'none',
      }}
    >
      {/* 3D Battle Floor Grid */}
      <Box
        sx={{
          position: 'absolute',
          inset: 0,
          opacity: 0.18,
          backgroundImage: `
            linear-gradient(rgba(56, 189, 248, 0.2) 1px, transparent 1px),
            linear-gradient(90deg, rgba(56, 189, 248, 0.2) 1px, transparent 1px)
          `,
          backgroundSize: '40px 40px',
          perspective: 600,
          transform: 'rotateX(46deg) translateY(60px)',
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
          zIndex: 15,
        }}
      />

      {/* 3V3 STAGE: LEFT TEAM (PLAYER) VS RIGHT TEAM (OPPONENT) */}
      <Box
        sx={{
          position: 'relative',
          width: '100%',
          height: '100%',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          px: { xs: 1.5, sm: 4 },
          zIndex: 5,
        }}
      >
        {/* LEFT COLUMN: 3 PLAYER BEASTS */}
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: { xs: 1.5, sm: 2.5 } }}>
          {playerTeam.map((unit, idx) => {
            const isAttacking = attackingUnit?.side === 'player' && attackingUnit.index === idx;
            const isHurt = hurtUnit?.side === 'player' && hurtUnit.index === idx;
            const isActive = activePlayerIdx === idx;
            const hpPct = Math.max(0, Math.min(100, (unit.currentHp / unit.maxHp) * 100));

            return (
              <Box
                key={unit.instanceId}
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 1.5,
                  opacity: unit.isFainted ? 0.35 : 1,
                  position: 'relative',
                }}
              >
                {/* Mythic Vector Beast */}
                <Box sx={{ position: 'relative' }}>
                  {isActive && (
                    <Box
                      sx={{
                        position: 'absolute',
                        top: -12,
                        left: '50%',
                        transform: 'translateX(-50%)',
                        color: '#38bdf8',
                        fontSize: '0.8rem',
                        fontWeight: 900,
                        animation: 'bounce 1s infinite alternate',
                      }}
                    >
                      ▼ ĐẾN LƯỢT
                    </Box>
                  )}
                  <MythicBeastVisual
                    speciesId={unit.speciesId}
                    element={unit.element}
                    stage={unit.stage}
                    rarity={unit.rarity}
                    isShiny={unit.isShiny}
                    size={idx === 0 ? 115 : 95} // Tanker slightly larger
                    isAttacking={isAttacking}
                    isHurt={isHurt}
                    isFainted={unit.isFainted}
                  />

                  {/* Floating Damage on this unit */}
                  {floatingText && floatingText.targetSide === 'player' && floatingText.targetIdx === idx && (
                    <Box
                      key={floatingText.id}
                      sx={{
                        position: 'absolute',
                        top: -15,
                        left: '50%',
                        transform: 'translateX(-50%)',
                        animation: 'floatUp 0.8s ease-out forwards',
                        zIndex: 25,
                      }}
                    >
                      <Typography
                        variant="h6"
                        fontWeight={900}
                        sx={{ color: floatingText.isCrit ? '#ef4444' : '#f8fafc', whiteSpace: 'nowrap' }}
                      >
                        {floatingText.text}
                      </Typography>
                    </Box>
                  )}
                </Box>

                {/* Status Bar */}
                <Box
                  sx={{
                    bgcolor: 'rgba(15, 23, 42, 0.85)',
                    p: 0.8,
                    borderRadius: 1.5,
                    border: `1px solid ${isActive ? '#38bdf8' : 'rgba(255,255,255,0.1)'}`,
                    minWidth: { xs: 90, sm: 110 },
                  }}
                >
                  <Typography variant="caption" fontWeight={800} sx={{ color: '#f8fafc', fontSize: '0.72rem', display: 'block' }}>
                    {unit.name}
                  </Typography>
                  <Box sx={{ width: '100%', height: 5, bgcolor: 'rgba(255,255,255,0.1)', borderRadius: 0.5, overflow: 'hidden', my: 0.3 }}>
                    <Box sx={{ width: `${hpPct}%`, height: '100%', bgcolor: hpPct > 50 ? '#22c55e' : '#ef4444' }} />
                  </Box>
                  <Typography variant="caption" sx={{ color: '#94a3b8', fontSize: '0.65rem' }}>
                    {unit.currentHp}/{unit.maxHp}
                  </Typography>
                </Box>
              </Box>
            );
          })}
        </Box>

        {/* VS ICON IN CENTER */}
        <Box
          sx={{
            display: { xs: 'none', md: 'flex' },
            flexDirection: 'column',
            alignItems: 'center',
            opacity: 0.4,
          }}
        >
          <Typography variant="h3" fontWeight={900} sx={{ color: '#38bdf8', letterSpacing: '0.1em' }}>
            3V3
          </Typography>
          <Typography variant="caption" sx={{ color: '#94a3b8' }}>
            CLICK ĐỊCH ĐỂ CHỌN MỤC TIÊU
          </Typography>
        </Box>

        {/* RIGHT COLUMN: 3 OPPONENT BEASTS */}
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: { xs: 1.5, sm: 2.5 } }}>
          {oppTeam.map((unit, idx) => {
            const isAttacking = attackingUnit?.side === 'opp' && attackingUnit.index === idx;
            const isHurt = hurtUnit?.side === 'opp' && hurtUnit.index === idx;
            const isSelected = selectedTargetIdx === idx;
            const hpPct = Math.max(0, Math.min(100, (unit.currentHp / unit.maxHp) * 100));

            return (
              <Box
                key={unit.instanceId}
                onClick={() => !unit.isFainted && onSelectTarget(idx)}
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 1.5,
                  opacity: unit.isFainted ? 0.35 : 1,
                  position: 'relative',
                  cursor: unit.isFainted ? 'default' : 'pointer',
                  p: 0.5,
                  borderRadius: 2,
                  border: isSelected ? '2px dashed #f97316' : '2px solid transparent',
                  bgcolor: isSelected ? 'rgba(249, 115, 22, 0.12)' : 'transparent',
                  transition: 'all 0.2s',
                  '&:hover': { bgcolor: unit.isFainted ? undefined : 'rgba(255,255,255,0.05)' },
                }}
              >
                {/* Status Bar */}
                <Box
                  sx={{
                    bgcolor: 'rgba(15, 23, 42, 0.85)',
                    p: 0.8,
                    borderRadius: 1.5,
                    border: '1px solid rgba(255,255,255,0.1)',
                    minWidth: { xs: 90, sm: 110 },
                    textAlign: 'right',
                  }}
                >
                  <Typography variant="caption" fontWeight={800} sx={{ color: '#f8fafc', fontSize: '0.72rem', display: 'block' }}>
                    {unit.name}
                  </Typography>
                  <Box sx={{ width: '100%', height: 5, bgcolor: 'rgba(255,255,255,0.1)', borderRadius: 0.5, overflow: 'hidden', my: 0.3 }}>
                    <Box sx={{ width: `${hpPct}%`, height: '100%', bgcolor: hpPct > 50 ? '#22c55e' : '#ef4444' }} />
                  </Box>
                  <Typography variant="caption" sx={{ color: '#94a3b8', fontSize: '0.65rem' }}>
                    {unit.currentHp}/{unit.maxHp}
                  </Typography>
                </Box>

                {/* Mythic Vector Beast */}
                <Box sx={{ position: 'relative' }}>
                  {isSelected && (
                    <Box
                      sx={{
                        position: 'absolute',
                        top: -14,
                        left: '50%',
                        transform: 'translateX(-50%)',
                        color: '#f97316',
                        fontSize: '0.8rem',
                        fontWeight: 900,
                        whiteSpace: 'nowrap',
                      }}
                    >
                      🎯 MỤC TIÊU
                    </Box>
                  )}
                  <MythicBeastVisual
                    speciesId={unit.speciesId}
                    element={unit.element}
                    stage={unit.stage}
                    rarity={unit.rarity}
                    isShiny={unit.isShiny}
                    size={idx === 0 ? 115 : 95}
                    isAttacking={isAttacking}
                    isHurt={isHurt}
                    isFainted={unit.isFainted}
                    isOpponent
                  />

                  {/* Floating Damage on this unit */}
                  {floatingText && floatingText.targetSide === 'opp' && floatingText.targetIdx === idx && (
                    <Box
                      key={floatingText.id}
                      sx={{
                        position: 'absolute',
                        top: -15,
                        left: '50%',
                        transform: 'translateX(-50%)',
                        animation: 'floatUp 0.8s ease-out forwards',
                        zIndex: 25,
                      }}
                    >
                      <Typography
                        variant="h6"
                        fontWeight={900}
                        sx={{ color: floatingText.isCrit ? '#fde047' : '#f8fafc', whiteSpace: 'nowrap' }}
                      >
                        {floatingText.text}
                      </Typography>
                    </Box>
                  )}
                </Box>
              </Box>
            );
          })}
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
          @keyframes bounce {
            0% { transform: translate(-50%, 0); }
            100% { transform: translate(-50%, -6px); }
          }
        `}
      </style>
    </Box>
  );
};
