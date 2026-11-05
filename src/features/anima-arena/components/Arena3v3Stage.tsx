import { useEffect, useRef } from 'react';
import { Box, Typography, Chip } from '@mui/material';
import type { BeastElement, BeastRole, CreatureGroup, BeastRarity } from '../types/beast.types';
import { ROLE_CONFIG, GROUP_CONFIG } from '../services/beastCatalog';
import { MythicBeastVisual } from './MythicBeastVisual';

export interface CombatBeastUnit {
  instanceId: string;
  speciesId: string;
  name: string;
  group?: CreatureGroup;
  element: BeastElement;
  role: BeastRole;
  stage: 1 | 2 | 3;
  rarity: BeastRarity;
  level: number;
  stars: number;
  spd: number;
  currentHp: number;
  maxHp: number;
  barrierHp: number;
  energy: number;
  isShiny: boolean;
  isFainted: boolean;
  burnTurnsLeft: number;
  freezeTurnsLeft: number;
  isStunned: boolean;
  atkUpTurnsLeft: number;
  defBreakTurnsLeft: number;
  statusIcons: string[];
}

export interface TurnOrderItem {
  side: 'player' | 'opp';
  index: number;
  name: string;
  speciesId: string;
  element: BeastElement;
  spd: number;
  isCurrent: boolean;
}

export interface Arena3v3StageProps {
  stageTheme: 'volcano' | 'ocean' | 'forest' | 'void';
  stageTitle: string;
  turnNumber: number;
  turnOrderQueue: TurnOrderItem[];
  playerTeam: CombatBeastUnit[];
  oppTeam: CombatBeastUnit[];
  activeUnit: { side: 'player' | 'opp'; index: number };
  selectedTargetIdx: number;
  onSelectTarget: (idx: number) => void;
  attackingUnit: { side: 'player' | 'opp'; index: number } | null;
  hurtUnit: { side: 'player' | 'opp'; index: number } | null;
  floatingText: {
    targetSide: 'player' | 'opp';
    targetIdx: number;
    text: string;
    subText?: string;
    color?: string;
    isCrit?: boolean;
    id: number;
  } | null;
  activeVfx: {
    type: BeastElement;
    fromSide: 'player' | 'opp';
    fromIdx: number;
    toIdx: number;
    isAoe?: boolean;
    isHeal?: boolean;
    id: number;
  } | null;
  hoveredSkillType?: 'single' | 'aoe' | 'buff' | null;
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

const STADIUM_THEMES = {
  volcano: {
    skyGrad: 'linear-gradient(180deg, #1a0505 0%, #450a0a 42%, #180909 100%)',
    floorGrad: 'radial-gradient(ellipse at 50% 55%, rgba(239, 68, 68, 0.32) 0%, rgba(127, 29, 29, 0.45) 55%, #090d16 95%)',
    ringColor: '#ef4444',
    pedestalTop: 'linear-gradient(180deg, #7f1d1d 0%, #450a0a 100%)',
    pedestalBorder: '#f97316',
    label: '🌋 LÔI ĐÀI HỎA SƠN CỐC',
  },
  ocean: {
    skyGrad: 'linear-gradient(180deg, #041326 0%, #0c4a6e 45%, #07192b 100%)',
    floorGrad: 'radial-gradient(ellipse at 50% 55%, rgba(56, 189, 248, 0.32) 0%, rgba(12, 74, 110, 0.45) 55%, #090d16 95%)',
    ringColor: '#38bdf8',
    pedestalTop: 'linear-gradient(180deg, #0369a1 0%, #082f49 100%)',
    pedestalBorder: '#38bdf8',
    label: '🌊 THÁNH ĐIỆN THỦY CUNG',
  },
  forest: {
    skyGrad: 'linear-gradient(180deg, #041f12 0%, #14532d 45%, #071c10 100%)',
    floorGrad: 'radial-gradient(ellipse at 50% 55%, rgba(34, 197, 94, 0.30) 0%, rgba(20, 83, 45, 0.45) 55%, #090d16 95%)',
    ringColor: '#22c55e',
    pedestalTop: 'linear-gradient(180deg, #15803d 0%, #052e16 100%)',
    pedestalBorder: '#4ade80',
    label: '🌿 ĐẤU TRƯỜNG CỔ THỤ LINH ĐÀN',
  },
  void: {
    skyGrad: 'linear-gradient(180deg, #0d0521 0%, #3b0764 45%, #090514 100%)',
    floorGrad: 'radial-gradient(ellipse at 50% 55%, rgba(168, 85, 247, 0.35) 0%, rgba(59, 7, 100, 0.5) 55%, #090d16 95%)',
    ringColor: '#a855f7',
    pedestalTop: 'linear-gradient(180deg, #581c87 0%, #2e1065 100%)',
    pedestalBorder: '#c084fc',
    label: '🌌 THÁNH ĐỊA HƯ KHÔNG VÔ CỰC',
  },
};

// Tactical V-Formation Coordinates (% within stage)
// Index 0 = Frontline Tank (Nhô lên trước)
// Index 1 = Backline Top (Lùi về sau cánh trên)
// Index 2 = Backline Bottom (Lùi về sau cánh dưới)
const PLAYER_FORMATION_POS = [
  { left: '22%', top: '46%', label: 'TIỀN TUYẾN' },
  { left: '6%', top: '23%', label: 'HẬU TUYẾN' },
  { left: '6%', top: '67%', label: 'HẬU TUYẾN' },
];

const OPP_FORMATION_POS = [
  { right: '22%', top: '46%', label: 'TIỀN TUYẾN' },
  { right: '6%', top: '23%', label: 'HẬU TUYẾN' },
  { right: '6%', top: '67%', label: 'HẬU TUYẾN' },
];

export const Arena3v3Stage: React.FC<Arena3v3StageProps> = ({
  stageTheme,
  stageTitle,
  turnNumber,
  turnOrderQueue,
  playerTeam,
  oppTeam,
  activeUnit,
  selectedTargetIdx,
  onSelectTarget,
  attackingUnit,
  hurtUnit,
  floatingText,
  activeVfx,
  hoveredSkillType,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const theme = STADIUM_THEMES[stageTheme] || STADIUM_THEMES.volcano;

  // Map formation slot to pixel coordinates for VFX projectile trajectory
  const getSlotPixelCoords = (side: 'player' | 'opp', idx: number, width: number, height: number) => {
    const safeIdx = Math.min(2, Math.max(0, idx));
    const yRatios = [0.54, 0.32, 0.76];
    const xRatio = side === 'player' ? (safeIdx === 0 ? 0.28 : 0.13) : safeIdx === 0 ? 0.72 : 0.87;
    return { x: width * xRatio, y: height * yRatios[safeIdx] };
  };

  // HiDPI Multi-Target, Heal & AoE Canvas VFX Particle System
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

    const start = getSlotPixelCoords(activeVfx.fromSide, activeVfx.fromIdx, rect.width, rect.height);
    const targetSide = activeVfx.isHeal ? activeVfx.fromSide : activeVfx.fromSide === 'player' ? 'opp' : 'player';
    const end = getSlotPixelCoords(targetSide, activeVfx.toIdx, rect.width, rect.height);

    let progress = 0;
    const color = activeVfx.isHeal ? '#4ade80' : ELEMENT_COLOR_MAP[activeVfx.type] || '#38bdf8';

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
      progress += 0.055;

      const curX = start.x + (end.x - start.x) * Math.min(1, progress);
      const curY = start.y + (end.y - start.y) * Math.min(1, progress);

      if (progress < 1 && !activeVfx.isHeal) {
        // Energy Beam / Projectile
        ctx.save();
        const radGrad = ctx.createRadialGradient(curX, curY, 2, curX, curY, 26);
        radGrad.addColorStop(0, '#ffffff');
        radGrad.addColorStop(0.45, color);
        radGrad.addColorStop(1, 'transparent');
        ctx.fillStyle = radGrad;
        ctx.beginPath();
        ctx.arc(curX, curY, 26, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        for (let i = 0; i < 4; i++) {
          particles.push({
            x: curX,
            y: curY,
            vx: (Math.random() - 0.5) * 4,
            vy: (Math.random() - 0.5) * 4,
            alpha: 1,
            size: Math.random() * 6 + 2.5,
          });
        }
      } else if (progress >= 1 && progress < 1.12) {
        // Impact or Heal Burst
        if (activeVfx.isAoe) {
          // Explode on all 3 enemy slots
          [0, 1, 2].forEach((slotIdx) => {
            const pos = getSlotPixelCoords(targetSide, slotIdx, rect.width, rect.height);
            for (let i = 0; i < 25; i++) {
              const angle = Math.random() * Math.PI * 2;
              const speed = Math.random() * 8 + 2;
              particles.push({
                x: pos.x,
                y: pos.y,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                alpha: 1,
                size: Math.random() * 8 + 3,
              });
            }
          });
        } else {
          for (let i = 0; i < 36; i++) {
            const angle = Math.random() * Math.PI * 2;
            const speed = Math.random() * 7 + 2;
            particles.push({
              x: end.x,
              y: end.y,
              vx: Math.cos(angle) * speed,
              vy: Math.sin(angle) * speed,
              alpha: 1,
              size: Math.random() * 7 + 3,
            });
          }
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

      if (progress < 1.65) {
        animId = requestAnimationFrame(renderVfx);
      } else {
        ctx.clearRect(0, 0, rect.width, rect.height);
      }
    };

    animId = requestAnimationFrame(renderVfx);
    return () => cancelAnimationFrame(animId);
  }, [activeVfx]);

  // Helper to render a single unit on its 3D Isometric Battle Pedestal
  const renderBattleUnit = (unit: CombatBeastUnit, idx: number, side: 'player' | 'opp') => {
    const pos = side === 'player' ? PLAYER_FORMATION_POS[idx] : OPP_FORMATION_POS[idx];
    const isCurrentTurn = activeUnit.side === side && activeUnit.index === idx && !unit.isFainted;
    const isSelectedTarget = side === 'opp' && selectedTargetIdx === idx && !unit.isFainted;
    const isHoveredAoe = side === 'opp' && hoveredSkillType === 'aoe' && !unit.isFainted;
    const isHoveredBuff = side === 'player' && hoveredSkillType === 'buff' && !unit.isFainted;
    const isAttacking = attackingUnit?.side === side && attackingUnit.index === idx;
    const isHurt = hurtUnit?.side === side && hurtUnit.index === idx;
    const hpPct = Math.max(0, Math.min(100, (unit.currentHp / unit.maxHp) * 100));
    const shieldPct = Math.max(0, Math.min(100, (unit.barrierHp / unit.maxHp) * 100));

    return (
      <Box
        key={unit.instanceId}
        onClick={() => {
          if (side === 'opp' && !unit.isFainted) {
            onSelectTarget(idx);
          }
        }}
        sx={{
          position: 'absolute',
          ...(side === 'player'
            ? { left: (pos as { left: string; top: string }).left }
            : { right: (pos as { right: string; top: string }).right }),
          top: pos.top,
          transform: 'translateY(-45%)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          cursor: side === 'opp' && !unit.isFainted ? 'pointer' : 'default',
          zIndex: idx === 0 ? 8 : 6,
          opacity: unit.isFainted ? 0.32 : 1,
          transition: 'transform 0.2s, filter 0.2s',
          '&:hover': side === 'opp' && !unit.isFainted ? { filter: 'brightness(1.22)' } : undefined,
        }}
      >
        {/* Tactical Spotlight Beam from above on active unit */}
        {isCurrentTurn && (
          <Box
            sx={{
              position: 'absolute',
              bottom: 12,
              width: 100,
              height: 230,
              background: 'linear-gradient(0deg, rgba(56, 189, 248, 0.45) 0%, rgba(56, 189, 248, 0.02) 100%)',
              clipPath: 'polygon(25% 0%, 75% 0%, 100% 100%, 0% 100%)',
              pointerEvents: 'none',
              animation: 'pulse 1.6s ease-in-out infinite alternate',
              zIndex: 1,
            }}
          />
        )}

        {/* OVERHEAD HUD: Name, Lv, HP Bar, Shield Bar, Energy Orbs & Status Icons */}
        <Box
          sx={{
            mb: -0.5,
            px: 1,
            py: 0.5,
            borderRadius: 1.5,
            bgcolor: 'rgba(9, 14, 23, 0.92)',
            border: `1.5px solid ${
              isCurrentTurn
                ? '#38bdf8'
                : isHoveredAoe
                ? '#a855f7'
                : isHoveredBuff
                ? '#22c55e'
                : isSelectedTarget
                ? '#f97316'
                : 'rgba(255,255,255,0.16)'
            }`,
            boxShadow: isCurrentTurn
              ? '0 0 16px rgba(56, 189, 248, 0.8)'
              : isHoveredAoe
              ? '0 0 18px rgba(168, 85, 247, 0.8)'
              : isHoveredBuff
              ? '0 0 18px rgba(34, 197, 94, 0.8)'
              : isSelectedTarget
              ? '0 0 16px rgba(249, 115, 22, 0.8)'
              : '0 4px 10px rgba(0,0,0,0.6)',
            minWidth: { xs: 98, sm: 128 },
            zIndex: 12,
          }}
        >
          {/* Active Turn or Target Lock Indicator */}
          {isCurrentTurn && (
            <Typography
              variant="caption"
              sx={{
                display: 'block',
                textAlign: 'center',
                color: '#38bdf8',
                fontWeight: 900,
                fontSize: '0.62rem',
                letterSpacing: '0.04em',
              }}
            >
              ⚡ ĐANG HÀNH ĐỘNG
            </Typography>
          )}
          {isHoveredAoe && (
            <Typography
              variant="caption"
              sx={{
                display: 'block',
                textAlign: 'center',
                color: '#e879f9',
                fontWeight: 900,
                fontSize: '0.62rem',
                letterSpacing: '0.04em',
              }}
            >
              💥 TOÀN THỂ AOE
            </Typography>
          )}
          {isHoveredBuff && (
            <Typography
              variant="caption"
              sx={{
                display: 'block',
                textAlign: 'center',
                color: '#4ade80',
                fontWeight: 900,
                fontSize: '0.62rem',
                letterSpacing: '0.04em',
              }}
            >
              🛡️ BUFF ĐỒNG ĐỘI
            </Typography>
          )}
          {!isHoveredAoe && isSelectedTarget && (
            <Typography
              variant="caption"
              sx={{
                display: 'block',
                textAlign: 'center',
                color: '#f97316',
                fontWeight: 900,
                fontSize: '0.62rem',
                letterSpacing: '0.04em',
              }}
            >
              🎯 MỤC TIÊU KHÓA
            </Typography>
          )}

          {/* Unit Name & Level */}
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 0.5 }}>
            <Typography
              variant="caption"
              fontWeight={800}
              sx={{
                color: '#f8fafc',
                fontSize: '0.7rem',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                maxWidth: 95,
              }}
            >
              {unit.group ? GROUP_CONFIG[unit.group]?.icon : ''}{ROLE_CONFIG[unit.role]?.icon || ''} {unit.name}
            </Typography>
            <Typography variant="caption" sx={{ color: '#fde047', fontWeight: 900, fontSize: '0.65rem' }}>
              Lv.{unit.level}
            </Typography>
          </Box>

          {/* HP + Shield Bar */}
          <Box
            sx={{
              width: '100%',
              height: 6,
              bgcolor: 'rgba(255,255,255,0.12)',
              borderRadius: 1,
              overflow: 'hidden',
              position: 'relative',
              my: 0.3,
            }}
          >
            <Box
              sx={{
                width: `${hpPct}%`,
                height: '100%',
                bgcolor: hpPct > 50 ? '#22c55e' : hpPct > 25 ? '#eab308' : '#ef4444',
                transition: 'width 0.35s ease',
              }}
            />
            {shieldPct > 0 && (
              <Box
                sx={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  width: `${shieldPct}%`,
                  height: '100%',
                  bgcolor: 'rgba(56, 189, 248, 0.85)',
                }}
              />
            )}
          </Box>

          {/* Bottom row: HP numbers, Energy dots & Status Effect Icons */}
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Typography variant="caption" sx={{ color: '#cbd5e1', fontSize: '0.62rem', fontWeight: 700 }}>
              {unit.currentHp}
              {unit.barrierHp > 0 ? `+${unit.barrierHp}🛡️` : ''}
            </Typography>

            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.3 }}>
              {unit.statusIcons.map((ic, i) => (
                <span key={i} style={{ fontSize: '0.68rem' }}>
                  {ic}
                </span>
              ))}
              {/* 3 Energy pips */}
              {[1, 2, 3].map((pip) => (
                <Box
                  key={pip}
                  sx={{
                    width: 5,
                    height: 5,
                    borderRadius: '50%',
                    bgcolor: unit.energy >= pip ? '#fde047' : 'rgba(255,255,255,0.18)',
                    boxShadow: unit.energy >= pip ? '0 0 4px #fde047' : 'none',
                  }}
                />
              ))}
            </Box>
          </Box>
        </Box>

        {/* MYTHIC BEAST RIG */}
        <Box sx={{ position: 'relative', zIndex: 5 }}>
          <MythicBeastVisual
            speciesId={unit.speciesId}
            element={unit.element}
            stage={unit.stage}
            rarity={unit.rarity}
            isShiny={unit.isShiny}
            size={idx === 0 ? 105 : 88}
            isAttacking={isAttacking}
            isHurt={isHurt}
            isFainted={unit.isFainted}
            isOpponent={side === 'opp'}
          />

          {/* Floating Combat Popup (Damage / Heal / Buff / Crit) */}
          {floatingText && floatingText.targetSide === side && floatingText.targetIdx === idx && (
            <Box
              key={floatingText.id}
              sx={{
                position: 'absolute',
                top: -18,
                left: '50%',
                transform: 'translateX(-50%)',
                animation: 'floatUp 0.9s ease-out forwards',
                zIndex: 30,
                textAlign: 'center',
                pointerEvents: 'none',
              }}
            >
              <Typography
                variant="subtitle1"
                fontWeight={900}
                sx={{
                  color: floatingText.color || (floatingText.isCrit ? '#fde047' : '#ffffff'),
                  textShadow: '0 2px 8px #000, 0 0 12px currentColor',
                  fontSize: floatingText.isCrit ? '1.3rem' : '1.05rem',
                  whiteSpace: 'nowrap',
                  lineHeight: 1.1,
                }}
              >
                {floatingText.text}
              </Typography>
              {floatingText.subText && (
                <Typography
                  variant="caption"
                  fontWeight={900}
                  sx={{
                    color: '#fb923c',
                    textShadow: '0 1px 4px #000',
                    display: 'block',
                    whiteSpace: 'nowrap',
                    fontSize: '0.68rem',
                  }}
                >
                  {floatingText.subText}
                </Typography>
              )}
            </Box>
          )}
        </Box>

        {/* 3D ISOMETRIC STONE BATTLE PEDESTAL (BỤC ĐÁ ĐẤU TRƯỜNG) */}
        <Box
          sx={{
            mt: -2.2,
            width: idx === 0 ? { xs: 88, sm: 112 } : { xs: 74, sm: 94 },
            height: 28,
            borderRadius: '50%',
            background: theme.pedestalTop,
            border: `2px solid ${
              isCurrentTurn
                ? '#38bdf8'
                : isSelectedTarget
                ? '#f97316'
                : ELEMENT_COLOR_MAP[unit.element]
            }`,
            boxShadow: isCurrentTurn
              ? '0 0 22px #38bdf8, 0 8px 0 #0f172a'
              : isSelectedTarget
              ? '0 0 22px #f97316, 0 8px 0 #0f172a'
              : `0 6px 0 #090d16, 0 10px 18px rgba(0,0,0,0.75)`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 2,
          }}
        >
          {/* Inner Magic Rune Ring on Pedestal */}
          <Box
            sx={{
              width: '72%',
              height: '58%',
              borderRadius: '50%',
              border: `1px dashed ${ELEMENT_COLOR_MAP[unit.element]}aa`,
            }}
          />
        </Box>
      </Box>
    );
  };

  return (
    <Box
      sx={{
        position: 'relative',
        width: '100%',
        height: { xs: 430, sm: 500 },
        borderRadius: 3,
        overflow: 'hidden',
        background: theme.skyGrad,
        border: `1.5px solid ${theme.ringColor}66`,
        boxShadow: '0 18px 45px rgba(0,0,0,0.85), inset 0 0 60px rgba(0,0,0,0.8)',
        userSelect: 'none',
      }}
    >
      {/* THEMED RICH BACKGROUND SCENERY SVG (Cây cối, Núi đá, Đuốc lửa, San hô, Tinh vân) */}
      <svg
        width="100%"
        height="55%"
        viewBox="0 0 1000 280"
        preserveAspectRatio="none"
        style={{ position: 'absolute', top: 0, left: 0, opacity: 0.65, pointerEvents: 'none' }}
      >
        {stageTheme === 'volcano' && (
          <g>
            <polygon points="0,280 120,60 250,280" fill="#450a0a" />
            <polygon points="180,280 360,20 540,280" fill="#7f1d1d" />
            <polygon points="460,280 640,40 820,280" fill="#450a0a" />
            <polygon points="720,280 880,80 1000,280" fill="#7f1d1d" />
            <ellipse cx="360" cy="20" rx="35" ry="12" fill="#ef4444" />
            <ellipse cx="360" cy="15" rx="20" ry="8" fill="#fde047" />
            <path d="M355 28 Q340 100 320 200 Q310 260 290 280" stroke="#f97316" strokeWidth="6" fill="none" opacity="0.8" />
            <path d="M365 28 Q390 120 410 210 Q420 270 440 280" stroke="#ef4444" strokeWidth="5" fill="none" opacity="0.75" />
            <polygon points="80,90 65,280 95,280" fill="#180909" stroke="#ef4444" strokeWidth="1.5" />
            <polygon points="920,90 905,280 935,280" fill="#180909" stroke="#ef4444" strokeWidth="1.5" />
            <circle cx="80" cy="85" r="10" fill="#fde047" />
            <circle cx="80" cy="85" r="18" fill="#ef4444" opacity="0.4" />
            <circle cx="920" cy="85" r="10" fill="#fde047" />
            <circle cx="920" cy="85" r="18" fill="#ef4444" opacity="0.4" />
          </g>
        )}

        {stageTheme === 'forest' && (
          <g>
            <path d="M460 280 Q480 140 470 50 Q480 0 520 0 Q530 50 520 140 Q540 280 560 280 Z" fill="#14532d" />
            <ellipse cx="500" cy="50" rx="260" ry="85" fill="#166534" opacity="0.7" />
            <ellipse cx="500" cy="40" rx="200" ry="60" fill="#22c55e" opacity="0.4" />
            <polygon points="0,280 80,110 160,280" fill="#052e16" opacity="0.6" />
            <polygon points="120,280 220,130 320,280" fill="#064e3b" opacity="0.6" />
            <polygon points="680,280 780,120 880,280" fill="#064e3b" opacity="0.6" />
            <polygon points="840,280 920,100 1000,280" fill="#052e16" opacity="0.6" />
            <path d="M380 80 Q370 160 380 220" stroke="#4ade80" strokeWidth="3" fill="none" opacity="0.6" />
            <path d="M620 80 Q630 170 620 230" stroke="#4ade80" strokeWidth="3" fill="none" opacity="0.6" />
            <rect x="75" y="120" width="22" height="160" rx="4" fill="#0f172a" stroke="#22c55e" strokeWidth="1.5" />
            <rect x="903" y="120" width="22" height="160" rx="4" fill="#0f172a" stroke="#22c55e" strokeWidth="1.5" />
            <circle cx="86" cy="115" r="10" fill="#4ade80" />
            <circle cx="86" cy="115" r="18" fill="#22c55e" opacity="0.3" />
            <circle cx="914" cy="115" r="10" fill="#4ade80" />
            <circle cx="914" cy="115" r="18" fill="#22c55e" opacity="0.3" />
          </g>
        )}

        {stageTheme === 'ocean' && (
          <g>
            <rect x="180" y="70" width="28" height="210" fill="#075985" opacity="0.6" />
            <rect x="340" y="70" width="28" height="210" fill="#075985" opacity="0.6" />
            <path d="M180 70 Q260 25 340 70" stroke="#38bdf8" strokeWidth="6" fill="none" opacity="0.6" />
            <rect x="630" y="70" width="28" height="210" fill="#075985" opacity="0.6" />
            <rect x="790" y="70" width="28" height="210" fill="#075985" opacity="0.6" />
            <path d="M630 70 Q710 25 790 70" stroke="#38bdf8" strokeWidth="6" fill="none" opacity="0.6" />
            <path d="M60 280 Q70 190 110 170 Q100 230 120 280" fill="#ec4899" opacity="0.65" />
            <path d="M880 280 Q910 200 940 170 Q930 230 950 280" fill="#06b6d4" opacity="0.65" />
            <path d="M40 280 Q20 210 50 150" stroke="#10b981" strokeWidth="5" fill="none" opacity="0.5" />
            <path d="M960 280 Q980 200 950 140" stroke="#10b981" strokeWidth="5" fill="none" opacity="0.5" />
            <circle cx="280" cy="130" r="6" fill="#bae6fd" opacity="0.6" />
            <circle cx="720" cy="150" r="7" fill="#bae6fd" opacity="0.6" />
          </g>
        )}

        {stageTheme === 'void' && (
          <g>
            <polygon points="120,110 240,100 200,150 140,145" fill="#3b0764" stroke="#a855f7" strokeWidth="2" />
            <polygon points="760,100 880,110 860,155 790,145" fill="#3b0764" stroke="#a855f7" strokeWidth="2" />
            <polygon points="180,50 195,100 165,100" fill="#c084fc" />
            <polygon points="820,40 835,100 805,100" fill="#c084fc" />
            <circle cx="500" cy="80" r="60" stroke="#a855f7" strokeWidth="3" strokeDasharray="14 10" opacity="0.75" />
            <circle cx="500" cy="80" r="38" stroke="#e879f9" strokeWidth="2.5" strokeDasharray="8 6" opacity="0.85" />
            <circle cx="500" cy="80" r="14" fill="#f43f5e" />
          </g>
        )}
      </svg>

      {/* 2.5D STADIUM ARENA FLOOR & CENTRAL MAGIC CIRCLE */}
      <Box
        sx={{
          position: 'absolute',
          bottom: -30,
          left: '-8%',
          width: '116%',
          height: '76%',
          borderRadius: '50% 50% 0 0',
          background: theme.floorGrad,
          borderTop: `3px solid ${theme.ringColor}88`,
          boxShadow: `0 -10px 40px ${theme.ringColor}33`,
          pointerEvents: 'none',
        }}
      >
        {/* Central Colosseum Ring */}
        <Box
          sx={{
            position: 'absolute',
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%) rotateX(55deg)',
            width: { xs: 220, sm: 360 },
            height: { xs: 220, sm: 360 },
            borderRadius: '50%',
            border: `2px dashed ${theme.ringColor}55`,
          }}
        />
      </Box>

      {/* TOP BAR OVERLAY: Stage Title + Turn Order Timeline (ATB Bar) */}
      <Box
        sx={{
          position: 'relative',
          zIndex: 20,
          px: 2,
          py: 1,
          background: 'linear-gradient(180deg, rgba(9, 14, 23, 0.92) 0%, rgba(9, 14, 23, 0) 100%)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 1,
        }}
      >
        {/* Left: Stadium Name & Turn Counter */}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <Chip
            label={theme.label}
            size="small"
            sx={{
              bgcolor: 'rgba(15, 23, 42, 0.9)',
              color: '#f8fafc',
              border: `1px solid ${theme.ringColor}`,
              fontWeight: 900,
              fontSize: '0.68rem',
            }}
          />
          <Typography variant="caption" fontWeight={800} sx={{ color: '#cbd5e1' }}>
            {stageTitle} • Hiệp {turnNumber}
          </Typography>
        </Box>

        {/* Right: Turn Order Queue (Thanh Thứ Tự Lượt Đi theo SPD) */}
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: 0.6,
            bgcolor: 'rgba(15, 23, 42, 0.85)',
            px: 1.2,
            py: 0.4,
            borderRadius: 2,
            border: '1px solid rgba(255,255,255,0.12)',
          }}
        >
          <Typography variant="caption" sx={{ color: '#94a3b8', fontWeight: 800, fontSize: '0.65rem', mr: 0.5 }}>
            LƯỢT ĐI (SPD):
          </Typography>
          {turnOrderQueue.map((item, qIdx) => (
            <Box
              key={`${item.side}_${item.index}_${qIdx}`}
              sx={{
                px: 0.8,
                py: 0.2,
                borderRadius: 1,
                bgcolor: item.isCurrent
                  ? '#38bdf8'
                  : item.side === 'player'
                  ? 'rgba(34, 197, 94, 0.2)'
                  : 'rgba(239, 68, 68, 0.2)',
                color: item.isCurrent ? '#000' : '#f8fafc',
                border: `1px solid ${item.side === 'player' ? '#22c55e' : '#ef4444'}`,
                fontSize: '0.65rem',
                fontWeight: 900,
                whiteSpace: 'nowrap',
              }}
            >
              {qIdx === 0 ? '▶ ' : ''}
              {item.name.split(' ')[0]} ({item.spd})
            </Box>
          ))}
        </Box>
      </Box>

      {/* HiDPI Canvas VFX Overlay */}
      <canvas
        ref={canvasRef}
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: '100%',
          height: '100%',
          pointerEvents: 'none',
          zIndex: 22,
        }}
      />

      {/* RENDER 3 PLAYER UNITS (LEFT V-FORMATION) */}
      {playerTeam.map((unit, idx) => renderBattleUnit(unit, idx, 'player'))}

      {/* RENDER 3 OPPONENT UNITS (RIGHT V-FORMATION) */}
      {oppTeam.map((unit, idx) => renderBattleUnit(unit, idx, 'opp'))}

      <style>
        {`
          @keyframes floatUp {
            0% { opacity: 0; transform: translate(-50%, 8px) scale(0.85); }
            20% { opacity: 1; transform: translate(-50%, -6px) scale(1.12); }
            80% { opacity: 1; transform: translate(-50%, -22px) scale(1.0); }
            100% { opacity: 0; transform: translate(-50%, -36px) scale(0.9); }
          }
        `}
      </style>
    </Box>
  );
};
