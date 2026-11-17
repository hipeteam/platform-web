import React from 'react';
import { Box, Tooltip } from '@mui/material';
import { useReducedMotion } from '../lib/useReducedMotion';
import { plushieForPlayer, type PlushieDef, PLUSHIES, type HCPlushieAccessory } from '../theme';
import type { HCPlushieId } from '../types';
export type { PlushieDef, HCPlushieAccessory };

interface PlushieAvatarProps {
  name: string;
  playerId: string;
  /** Override plushie species id instead of hashing playerId. */
  plushieId?: HCPlushieId | null;
  /** Override body/fur color for live customization. */
  customColor?: string | null;
  /** Accessory equipped on the plushie. */
  accessory?: HCPlushieAccessory;
  size?: number;
  isYou?: boolean;
  isHost?: boolean;
  online?: boolean;
  /** Current expression state for the facial expression state machine. */
  expression?: PlushieExpression;
  /** Movement direction for eye gaze and waddle (-1 to 1). */
  moveDir?: { x: number; y: number };
  /** Whether the plushie is currently moving. */
  isMoving?: boolean;
  /** Speed of movement (0-1) for waddle intensity. */
  moveSpeed?: number;
  /** Show name label below avatar. */
  showName?: boolean;
  /** Variant: 'game' (small, for arena) | 'lobby' (large, for selection) | 'podium' (large with effects). */
  variant?: 'game' | 'lobby' | 'podium';
  /** Custom className for additional styling. */
  className?: string;
}

/** 6 Facial Expression States matching the plan. */
export type PlushieExpression =
  | 'idle'       // Mắt tròn long lanh, miệng cười mỉm :3
  | 'walk'       // Mắt tròn, miệng hơi mở, thở đều
  | 'anticipation' // Mắt nhắm tịt > <, má phồng, người thu lùn
  | 'dash'       // Mắt mở to quyết tâm, mồm mở lớn
  | 'slap'       // Mắt cười gian xảo, nụ cười đắc thắng
  | 'bump'       // Mắt cười gian xảo, nụ cười đắc thắng
  | 'panic'      // Mắt mở to, mồ hôi túa ra
  | 'stunned'    // Mắt xoắn ốc @ @, lưỡi thè nhẹ, sao vàng quay tròn
  | 'victory';   // Mắt vòng cung ^ ^, hai tay tung hoa

/** Spring physics for follow-through (ears, tail, accessories). */
interface SpringState {
  x: number;
  y: number;
  vx: number;
  vy: number;
}

const SPRING_STIFFNESS = 0.15;
const SPRING_DAMPING = 0.85;

function useSpringPhysics(targetX: number, targetY: number, reduced: boolean): SpringState {
  const ref = React.useRef<SpringState>({ x: 0, y: 0, vx: 0, vy: 0 });
  const lastTimeRef = React.useRef<number>(performance.now());

  React.useEffect(() => {
    if (reduced) return;
    let raf: number;
    const tick = (now: number) => {
      const dt = Math.min((now - lastTimeRef.current) / 1000, 0.1); // cap at 100ms
      lastTimeRef.current = now;
      const state = ref.current;
      const fx = (targetX - state.x) * SPRING_STIFFNESS;
      const fy = (targetY - state.y) * SPRING_STIFFNESS;
      state.vx = (state.vx + fx) * SPRING_DAMPING;
      state.vy = (state.vy + fy) * SPRING_DAMPING;
      state.x += state.vx * dt * 60;
      state.y += state.vy * dt * 60;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [targetX, targetY, reduced]);

  return ref.current;
}

/** Blink timer hook — random blink every 2.8–4.5s. */
function useBlink(reduced: boolean): boolean {
  const [blink, setBlink] = React.useState(false);
  const blinkRef = React.useRef(false);
  const nextBlinkRef = React.useRef<number>(0);
  const rafRef = React.useRef<number>();
  const timeoutRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  React.useEffect(() => {
    if (reduced) return;
    const scheduleNext = () => {
      nextBlinkRef.current = performance.now() + 2800 + Math.random() * 1700;
    };
    const tick = (now: number) => {
      if (now >= nextBlinkRef.current && !blinkRef.current) {
        blinkRef.current = true;
        setBlink(true);
        timeoutRef.current = setTimeout(() => {
          blinkRef.current = false;
          setBlink(false);
        }, 150);
        scheduleNext();
      }
      rafRef.current = requestAnimationFrame(tick);
    };
    scheduleNext();
    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current != null) cancelAnimationFrame(rafRef.current);
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, [reduced]);

  return blink;
}

/** Expression auto-transition based on game state. */
function useAutoExpression(
  expression: PlushieExpression | undefined,
  isMoving: boolean,
  moveSpeed: number,
): PlushieExpression {
  const [autoExpr, setAutoExpr] = React.useState<PlushieExpression>('idle');

  React.useEffect(() => {
    if (expression) {
      setAutoExpr(expression);
      return;
    }
    if (!isMoving) {
      setAutoExpr('idle');
    } else if (moveSpeed > 0.8) {
      setAutoExpr('dash');
    } else {
      setAutoExpr('walk');
    }
  }, [expression, isMoving, moveSpeed]);

  return expression ?? autoExpr;
}

/** Waddle cycle: body bobs up/down and tilts side-to-side when moving. */
function useWaddleCycle(isMoving: boolean, moveSpeed: number, moveDir: { x: number; y: number }, reduced: boolean) {
  const [cycle, setCycle] = React.useState({ bob: 0, tilt: 0 });
  const rafRef = React.useRef<number>();

  React.useEffect(() => {
    if (reduced || !isMoving) {
      setCycle({ bob: 0, tilt: 0 });
      return;
    }
    const tick = (now: number) => {
      const freq = 4 * moveSpeed;
      const bob = Math.abs(Math.sin((now / 1000) * freq * Math.PI * 2)) * 0.12 * moveSpeed;
      const tilt = Math.sin((now / 1000) * freq * Math.PI) * 0.12 * moveDir.x * moveSpeed;
      setCycle({ bob, tilt });
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current != null) cancelAnimationFrame(rafRef.current);
    };
  }, [isMoving, moveSpeed, moveDir.x, reduced]);

  return cycle;
}

const SPARKLE_POSITIONS: ReadonlyArray<{ left: number; top: number }> = [
  { left: 15, top: 20 },
  { left: 82, top: 18 },
  { left: 12, top: 72 },
  { left: 85, top: 68 },
  { left: 48, top: 10 },
  { left: 52, top: 84 },
];

export function PlushieAvatar({
  name,
  playerId,
  plushieId,
  customColor,
  accessory = 'none',
  size = 48,
  isYou: _isYou = false,
  isHost: _isHost = false,
  online,
  expression,
  moveDir = { x: 0, y: 0 },
  isMoving = false,
  moveSpeed = 0,
  showName = false,
  variant = 'game',
  className = '',
}: PlushieAvatarProps): React.JSX.Element {
  const reduced = useReducedMotion();
  const basePlushie = plushieId
    ? (PLUSHIES.find((p) => p.id === plushieId) ?? plushieForPlayer(playerId))
    : plushieForPlayer(playerId);
  const plushie: PlushieDef = customColor
    ? { ...basePlushie, color: customColor }
    : basePlushie;
  const blink = useBlink(reduced);
  const currentExpression = useAutoExpression(expression, isMoving, moveSpeed);
  const waddle = useWaddleCycle(isMoving, moveSpeed, moveDir, reduced);
  const spring = useSpringPhysics(moveDir.x * 0.3, moveDir.y * 0.2, reduced);

  const baseSize = variant === 'podium' ? size * 1.3 : variant === 'lobby' ? size * 1.5 : size;
  const scale = variant === 'podium' ? 1.15 : 1;

  const eyeGazeX = moveDir.x * 0.35 + spring.x;
  const eyeGazeY = moveDir.y * 0.35 + spring.y;

  return (
    <Box
      sx={{
        position: 'relative',
        width: baseSize,
        height: baseSize,
        flexShrink: 0,
        transform: `scale(${scale})`,
        transition: reduced ? 'none' : 'transform 120ms ease-out',
        ...(className ? { className } : {}),
      }}
    >
      {/* Shadow */}
      <Box
        sx={{
          position: 'absolute',
          bottom: baseSize * -0.08,
          left: '50%',
          transform: 'translateX(-50%) scaleX(0.6)',
          width: baseSize * 0.55,
          height: baseSize * 0.12,
          borderRadius: '50%',
          bgcolor: 'rgba(0,0,0,0.15)',
          filter: 'blur(4px)',
          zIndex: -1,
          pointerEvents: 'none',
        }}
      />

      {/* Main Body Container — applies waddle transform */}
      <Box
        sx={{
          position: 'relative',
          width: '100%',
          height: '100%',
          transformOrigin: 'center bottom',
          transform: reduced
            ? 'none'
            : `translateY(${-waddle.bob * baseSize}px) rotate(${waddle.tilt * 180 / Math.PI}deg)`,
          transition: reduced ? 'none' : 'transform 50ms linear',
          animation: isMoving && !reduced ? 'hcBreathe 3s ease-in-out infinite' : 'none',
        }}
      >
        {/* Ears / Hair / Accessories — follow-through with spring physics */}
        {renderEarsAccessories(plushie, baseSize, spring, reduced, currentExpression)}

        {/* Equipped Accessory */}
        {renderAccessory(accessory, baseSize, plushie.color, plushie.accent, reduced, currentExpression)}

        {/* Body */}
        <Box
          sx={{
            position: 'absolute',
            inset: 0,
            borderRadius: '48% 48% 44% 44%',
            bgcolor: plushie.color,
            border: '2px solid rgba(11,18,32,0.18)',
            boxShadow: 'inset 0 -4px 0 rgba(0,0,0,0.12), inset 0 3px 0 rgba(255,255,255,0.35), 0 4px 12px rgba(0,0,0,0.18)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1,
          }}
        >
          {/* Cheeks (blush) */}
          <Box
            sx={{
              position: 'absolute',
              bottom: baseSize * 0.35,
              left: baseSize * 0.15,
              width: baseSize * 0.2,
              height: baseSize * 0.12,
              borderRadius: '50%',
              bgcolor: plushie.accent,
              opacity: currentExpression === 'panic' ? 1 : currentExpression === 'anticipation' ? 0.9 : 0.5,
              filter: 'blur(2px)',
              transform: currentExpression === 'anticipation' ? 'scale(1.3)' : 'none',
              transition: reduced ? 'none' : 'opacity 200ms ease, transform 200ms ease',
            }}
          />
          <Box
            sx={{
              position: 'absolute',
              bottom: baseSize * 0.35,
              right: baseSize * 0.15,
              width: baseSize * 0.2,
              height: baseSize * 0.12,
              borderRadius: '50%',
              bgcolor: plushie.accent,
              opacity: currentExpression === 'panic' ? 1 : currentExpression === 'anticipation' ? 0.9 : 0.5,
              filter: 'blur(2px)',
              transform: currentExpression === 'anticipation' ? 'scale(1.3)' : 'none',
              transition: reduced ? 'none' : 'opacity 200ms ease, transform 200ms ease',
            }}
          />

          {/* Eyes */}
          <Box
            sx={{
              position: 'relative',
              display: 'flex',
              gap: baseSize * 0.12,
              zIndex: 2,
            }}
          >
            {(['left', 'right'] as const).map((side) => (
              <Box
                key={side}
                sx={{
                  position: 'relative',
                  width: baseSize * 0.22,
                  height: baseSize * 0.22,
                  borderRadius: '50%',
                  bgcolor: '#0B1220',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  overflow: 'hidden',
                  transform: blink ? 'scaleY(0.1)' : 'none',
                  transition: reduced ? 'none' : 'transform 50ms ease',
                }}
              >
                {/* Pupil with gaze */}
                <Box
                  sx={{
                    position: 'absolute',
                    width: baseSize * 0.11,
                    height: baseSize * 0.11,
                    borderRadius: '50%',
                    bgcolor: '#FFFFFF',
                    left: `calc(50% + ${eyeGazeX * baseSize * 0.08}px)`,
                    top: `calc(50% + ${eyeGazeY * baseSize * 0.08}px)`,
                    transform: 'translate(-50%, -50%)',
                    transition: reduced ? 'none' : 'left 80ms ease-out, top 80ms ease-out',
                    // Stunned: spiral eyes
                    animation: currentExpression === 'stunned' && !reduced ? 'hcSpiral 1s linear infinite' : 'none',
                    border: currentExpression === 'stunned' ? '2px solid #0B1220' : 'none',
                  }}
                >
                  {/* Catchlight */}
                  <Box
                    sx={{
                      position: 'absolute',
                      width: baseSize * 0.045,
                      height: baseSize * 0.045,
                      borderRadius: '50%',
                      bgcolor: '#FFFFFF',
                      left: '20%',
                      top: '20%',
                      opacity: currentExpression === 'stunned' ? 0 : 1,
                    }}
                  />
                </Box>
                {/* Eyelid for expressions */}
                {renderEyelid(currentExpression, baseSize, side, blink, reduced)}
              </Box>
            ))}
          </Box>

          {/* Mouth */}
          <Box
            sx={{
              position: 'relative',
              marginTop: baseSize * 0.05,
              ...renderMouth(currentExpression, baseSize, plushie.accent),
            }}
          />

          {/* Stunned stars */}
          {currentExpression === 'stunned' && !reduced && (
            <Box
              sx={{
                position: 'absolute',
                top: baseSize * -0.15,
                left: '50%',
                transform: 'translateX(-50%)',
                display: 'flex',
                gap: baseSize * 0.08,
                animation: 'hcStarOrbit 1.2s linear infinite',
                pointerEvents: 'none',
              }}
            >
              {'★★★'.split('').map((star, i) => (
                <Box
                  key={i}
                  sx={{
                    fontSize: baseSize * 0.18,
                    color: '#FFD43B',
                    textShadow: '0 2px 4px rgba(0,0,0,0.3)',
                    animationDelay: `${i * 0.3}s`,
                  }}
                >
                  {star}
                </Box>
              ))}
            </Box>
          )}

          {/* Panic sweat */}
          {currentExpression === 'panic' && !reduced && (
            <Box
              sx={{
                position: 'absolute',
                top: baseSize * 0.05,
                right: baseSize * 0.1,
                display: 'flex',
                flexDirection: 'column',
                gap: 2,
                animation: 'hcSweatDrip 0.8s ease-in-out infinite',
              }}
            >
              {'💦💦'.split('').map((drop, i) => (
                <Box key={i} sx={{ fontSize: baseSize * 0.12 }}>{drop}</Box>
              ))}
            </Box>
          )}

          {/* Victory sparkles */}
          {currentExpression === 'victory' && !reduced && (
            <Box
              sx={{
                position: 'absolute',
                inset: 0,
                pointerEvents: 'none',
              }}
            >
              {SPARKLE_POSITIONS.map((pos, i) => (
                <Box
                  key={i}
                  sx={{
                    position: 'absolute',
                    left: `${pos.left}%`,
                    top: `${pos.top}%`,
                    fontSize: baseSize * 0.15,
                    color: '#FFD43B',
                    animation: `hcSparkle 1s ease-in-out ${i * 0.15}s infinite`,
                    transformOrigin: 'center',
                  }}
                >
                  ✨
                </Box>
              ))}
            </Box>
          )}
        </Box>

        {/* Tail — follow-through */}
        {renderTail(plushie, baseSize, spring, reduced, currentExpression)}

        {/* Paws (visible when waddling) */}
        {isMoving && !reduced && renderPaws(baseSize, plushie.color, waddle)}
      </Box>

      {/* Online indicator */}
      {online !== undefined && (
        <Box
          sx={{
            position: 'absolute',
            right: variant === 'podium' ? -4 : -2,
            bottom: variant === 'podium' ? -4 : -2,
            width: Math.max(10, baseSize * 0.22),
            height: Math.max(10, baseSize * 0.22),
            borderRadius: '50%',
            bgcolor: online ? '#22c55e' : '#94a3b8',
            border: `2px solid`,
            borderColor: 'background.paper',
            boxShadow: '0 1px 4px rgba(0,0,0,0.3)',
            zIndex: 10,
          }}
        />
      )}

      {/* Name label */}
      {showName && (
        <Box
          sx={{
            position: 'absolute',
            bottom: baseSize * -0.35,
            left: '50%',
            transform: 'translateX(-50%)',
            whiteSpace: 'nowrap',
            px: 1,
            py: 0.25,
            borderRadius: 1,
            bgcolor: 'rgba(11,18,32,0.9)',
            color: '#fff',
            fontSize: baseSize * 0.22,
            fontWeight: 700,
            fontFamily: 'inherit',
            textShadow: '0 1px 2px rgba(0,0,0,0.5)',
            pointerEvents: 'none',
            userSelect: 'none',
            zIndex: 5,
          }}
        >
          {name}
        </Box>
      )}

      {/* Keyframes injected once */}
      <style>{keyframes}</style>
    </Box>
  );
}

function renderEyelid(
  expr: PlushieExpression,
  _baseSize: number,
  _side: 'left' | 'right',
  blink: boolean,
  reduced: boolean
) {
  if (blink) return null; // blink handled by pupil scaleY

  const eyelids: Record<PlushieExpression, React.CSSProperties | null> = {
    idle:       null,
    walk:       null,
    anticipation: {
      position: 'absolute',
      inset: 0,
      borderRadius: '50%',
      background: 'linear-gradient(180deg, transparent 40%, #0B1220 40%)',
      opacity: 0.9,
    },
    dash:       null,
    slap:       {
      position: 'absolute',
      inset: 0,
      borderRadius: '50%',
      background: 'linear-gradient(0deg, transparent 30%, #0B1220 30%)',
      opacity: 0.7,
    },
    bump:       {
      position: 'absolute',
      inset: 0,
      borderRadius: '50%',
      background: 'linear-gradient(0deg, transparent 30%, #0B1220 30%)',
      opacity: 0.7,
    },
    panic:      null,
    stunned:    null,
    victory:    {
      position: 'absolute',
      inset: 0,
      borderRadius: '50%',
      background: 'linear-gradient(180deg, transparent 60%, #0B1220 60%)',
      opacity: 0.6,
    },
  };

  const style = eyelids[expr];
  if (!style) return null;

  return <Box sx={{ ...style, pointerEvents: 'none', transition: reduced ? 'none' : 'opacity 150ms ease' }} />;
}

function renderMouth(expr: PlushieExpression, baseSize: number, accentColor: string) {
  const mouths: Record<PlushieExpression, React.CSSProperties> = {
    idle: {
      width: baseSize * 0.25,
      height: baseSize * 0.1,
      borderRadius: '0 0 50% 50%',
      border: `2px solid #0B1220`,
      borderTop: 'none',
      background: 'transparent',
    },
    walk: {
      width: baseSize * 0.2,
      height: baseSize * 0.08,
      borderRadius: '0 0 50% 50%',
      border: `2px solid #0B1220`,
      borderTop: 'none',
      background: 'transparent',
    },
    anticipation: {
      width: baseSize * 0.3,
      height: baseSize * 0.15,
      borderRadius: '50%',
      border: `2px solid #0B1220`,
      background: 'transparent',
    },
    dash: {
      width: baseSize * 0.35,
      height: baseSize * 0.18,
      borderRadius: '0 0 50% 50%',
      border: `2px solid #0B1220`,
      borderTop: 'none',
      background: accentColor,
      opacity: 0.4,
    },
    slap: {
      width: baseSize * 0.3,
      height: baseSize * 0.12,
      borderRadius: '0 0 50% 50%',
      border: `2px solid #0B1220`,
      borderTop: 'none',
      background: 'transparent',
    },
    bump: {
      width: baseSize * 0.3,
      height: baseSize * 0.12,
      borderRadius: '0 0 50% 50%',
      border: `2px solid #0B1220`,
      borderTop: 'none',
      background: 'transparent',
    },
    panic: {
      width: baseSize * 0.25,
      height: baseSize * 0.15,
      borderRadius: '50%',
      border: `2px solid #0B1220`,
      background: 'transparent',
    },
    stunned: {
      width: baseSize * 0.2,
      height: baseSize * 0.08,
      borderRadius: '0 0 50% 50%',
      border: `2px solid #0B1220`,
      borderTop: 'none',
      background: '#FFB3D9', // tongue
    },
    victory: {
      width: baseSize * 0.35,
      height: baseSize * 0.12,
      borderRadius: '0 0 50% 50%',
      border: `2px solid #0B1220`,
      borderTop: 'none',
      background: 'transparent',
    },
  };

  return mouths[expr] ?? mouths.idle;
}

function renderEarsAccessories(
  plushie: PlushieDef,
  baseSize: number,
  spring: { x: number; y: number },
  reduced: boolean,
  expr: PlushieExpression
) {
  const earBaseStyle: React.CSSProperties = {
    position: 'absolute',
    top: baseSize * 0.05,
    width: baseSize * 0.22,
    height: baseSize * 0.28,
    borderRadius: '50% 50% 40% 40%',
    background: plushie.color,
    zIndex: 0,
    transformOrigin: 'center bottom',
    transition: reduced ? 'none' : 'transform 100ms ease-out',
  };

  // Anticipation: ears pull back
  const earPullBack = expr === 'anticipation' ? 0.3 : 0;
  const earFlatten = expr === 'panic' ? 0.5 : expr === 'stunned' ? 0.4 : 0;

  return (
    <>
      {/* Left ear */}
      <Box
        sx={{
          ...earBaseStyle,
          left: baseSize * 0.12,
          transform: `rotate(${-25 - earPullBack * 30 + spring.x * 15 - earFlatten * 45}deg)`,
          borderBottom: `3px solid ${plushie.accent}`,
        }}
      >
        {/* Inner ear */}
        <Box
          sx={{
            position: 'absolute',
            inset: baseSize * 0.03,
            borderRadius: '50% 50% 40% 40%',
            background: plushie.accent,
            opacity: 0.5,
          }}
        />
      </Box>

      {/* Right ear */}
      <Box
        sx={{
          ...earBaseStyle,
          right: baseSize * 0.12,
          transform: `rotate(${25 + earPullBack * 30 - spring.x * 15 + earFlatten * 45}deg)`,
          borderBottom: `3px solid ${plushie.accent}`,
        }}
      >
        <Box
          sx={{
            position: 'absolute',
            inset: baseSize * 0.03,
            borderRadius: '50% 50% 40% 40%',
            background: plushie.accent,
            opacity: 0.5,
          }}
        />
      </Box>

      {/* Species-specific accessories */}
      {plushie.id === 'hatde' && (
        // Capybara: orange on head
        <Box
          sx={{
            position: 'absolute',
            top: baseSize * -0.08,
            left: '50%',
            transform: `translateX(-50%) rotate(${spring.x * 10}deg)`,
            width: baseSize * 0.4,
            height: baseSize * 0.25,
            borderRadius: '50% 50% 0 0',
            background: '#FF922B',
            zIndex: 0,
            transition: reduced ? 'none' : 'transform 100ms ease-out',
          }}
        >
          <Box
            sx={{
              position: 'absolute',
              bottom: 0,
              left: '50%',
              transform: 'translateX(-50%)',
              width: baseSize * 0.15,
              height: baseSize * 0.1,
              borderRadius: '50%',
              background: '#8B6B4A',
            }}
          />
        </Box>
      )}

      {plushie.id === 'bu' && (
        // Dino: spine spikes
        <Box
          sx={{
            position: 'absolute',
            top: baseSize * 0.1,
            left: '50%',
            transform: 'translateX(-50%)',
            display: 'flex',
            gap: baseSize * 0.02,
            zIndex: 0,
          }}
        >
          {[0, 1, 2, 3].map((i) => (
            <Box
              key={i}
              sx={{
                width: baseSize * 0.08,
                height: baseSize * 0.12,
                clipPath: 'polygon(50% 0%, 0% 100%, 100% 100%)',
                background: plushie.accent,
                transformOrigin: 'center top',
                transform: `rotate(${spring.x * 10 + (i - 1.5) * 5}deg)`,
                transition: reduced ? 'none' : 'transform 100ms ease-out',
              }}
            />
          ))}
        </Box>
      )}

      {plushie.id === 'bong' && (
        // Red Panda: ear tufts
        <Box
          sx={{
            position: 'absolute',
            top: baseSize * -0.02,
            left: '50%',
            transform: 'translateX(-50%)',
            display: 'flex',
            gap: baseSize * 0.04,
            zIndex: 0,
          }}
        >
          {[0, 1].map((i) => (
            <Box
              key={i}
              sx={{
                width: baseSize * 0.1,
                height: baseSize * 0.1,
                borderRadius: '50%',
                background: plushie.accent,
                opacity: 0.6,
                transform: `translateY(${spring.y * 8}px)`,
                transition: reduced ? 'none' : 'transform 100ms ease-out',
              }}
            />
          ))}
        </Box>
      )}
    </>
  );
}

function renderTail(
  plushie: PlushieDef,
  baseSize: number,
  spring: { x: number; y: number },
  reduced: boolean,
  _expr: PlushieExpression
) {
  const tails: Record<string, React.ReactElement | null> = {
    miu: (
      // Cat: long curved tail
      <Box
        sx={{
          position: 'absolute',
          right: baseSize * 0.05,
          bottom: baseSize * 0.15,
          width: baseSize * 0.12,
          height: baseSize * 0.5,
          borderRadius: '50% 50% 50% 50% / 20% 20% 80% 80%',
          background: `linear-gradient(180deg, ${plushie.color} 0%, ${plushie.accent} 100%)`,
          transformOrigin: 'top center',
          transform: `rotate(${spring.x * 25 - 15}deg)`,
          transition: reduced ? 'none' : 'transform 120ms ease-out',
          zIndex: -1,
        }}
      >
        {/* Tail tip */}
        <Box
          sx={{
            position: 'absolute',
            bottom: 0,
            left: '50%',
            transform: 'translateX(-50%)',
            width: baseSize * 0.18,
            height: baseSize * 0.18,
            borderRadius: '50%',
            background: plushie.accent,
          }}
        />
      </Box>
    ),
    mochi: (
      // Rabbit: fluffy tail
      <Box
        sx={{
          position: 'absolute',
          right: baseSize * 0.02,
          bottom: baseSize * 0.2,
          width: baseSize * 0.18,
          height: baseSize * 0.18,
          borderRadius: '50%',
          background: plushie.color,
          border: `2px solid ${plushie.accent}`,
          boxShadow: `inset 0 -2px 4px ${plushie.accent}44`,
          transform: `translateY(${spring.y * 10}px) scale(${1 + Math.abs(spring.x) * 0.1})`,
          transition: reduced ? 'none' : 'transform 100ms ease-out',
          zIndex: -1,
        }}
      />
    ),
    bep: (
      // Duck: tail feathers
      <Box
        sx={{
          position: 'absolute',
          right: baseSize * 0.05,
          bottom: baseSize * 0.15,
          display: 'flex',
          flexDirection: 'column',
          gap: baseSize * 0.01,
          transformOrigin: 'top center',
          transform: `rotate(${spring.x * 20}deg)`,
          transition: reduced ? 'none' : 'transform 100ms ease-out',
          zIndex: -1,
        }}
      >
        {[0, 1, 2].map((i) => (
          <Box
            key={i}
            sx={{
              width: baseSize * (0.12 - i * 0.02),
              height: baseSize * 0.05,
              borderRadius: '0 50% 50% 0',
              background: i % 2 === 0 ? plushie.color : plushie.accent,
              transformOrigin: 'left center',
              transform: `rotate(${i * 5 + spring.x * 10}deg)`,
            }}
          />
        ))}
      </Box>
    ),
    bong: (
      // Red Panda: striped fluffy tail
      <Box
        sx={{
          position: 'absolute',
          right: baseSize * 0.05,
          bottom: baseSize * 0.1,
          width: baseSize * 0.14,
          height: baseSize * 0.45,
          borderRadius: '20%',
          background: `repeating-linear-gradient(180deg, ${plushie.color} 0, ${plushie.color} ${baseSize * 0.06}px, ${plushie.accent} ${baseSize * 0.06}px, ${plushie.accent} ${baseSize * 0.12}px)`,
          transformOrigin: 'top center',
          transform: `rotate(${spring.x * 15}deg)`,
          transition: reduced ? 'none' : 'transform 120ms ease-out',
          zIndex: -1,
        }}
      />
    ),
    bu: (
      // Dino: thick tail
      <Box
        sx={{
          position: 'absolute',
          right: baseSize * 0.02,
          bottom: baseSize * 0.15,
          width: baseSize * 0.2,
          height: baseSize * 0.35,
          borderRadius: '50% 50% 50% 50% / 30% 30% 70% 70%',
          background: plushie.color,
          transformOrigin: 'top left',
          transform: `rotate(${spring.x * 15 - 10}deg)`,
          transition: reduced ? 'none' : 'transform 120ms ease-out',
          zIndex: -1,
        }}
      >
        {/* Spikes on tail */}
        <Box
          sx={{
            position: 'absolute',
            top: 0,
            right: baseSize * 0.02,
            display: 'flex',
            flexDirection: 'column',
            gap: baseSize * 0.04,
          }}
        >
          {[0, 1, 2].map((i) => (
            <Box
              key={i}
              sx={{
                width: baseSize * 0.06,
                height: baseSize * 0.08,
                clipPath: 'polygon(50% 0%, 0% 100%, 100% 100%)',
                background: plushie.accent,
              }}
            />
          ))}
        </Box>
      </Box>
    ),
  };

  return tails[plushie.id] ?? null;
}

function renderPaws(baseSize: number, color: string, waddle: { bob: number; tilt: number }) {
  return (
    <Box
      sx={{
        position: 'absolute',
        bottom: baseSize * 0.02,
        left: '50%',
        transform: 'translateX(-50%)',
        display: 'flex',
        gap: baseSize * 0.18,
        pointerEvents: 'none',
        zIndex: -1,
      }}
    >
      {['left', 'right'].map((side) => (
        <Box
          key={side}
          sx={{
            width: baseSize * 0.15,
            height: baseSize * 0.1,
            borderRadius: '50% 50% 0 0',
            background: color,
            transformOrigin: 'center top',
            animation: `hcPawStep 0.6s ease-in-out infinite ${side === 'right' ? '0.3s' : ''}`,
            transform: `translateY(${waddle.bob * baseSize * 0.5}px)`,
          }}
        />
      ))}
    </Box>
  );
}

function renderAccessory(
  accessory: HCPlushieAccessory,
  baseSize: number,
  plushieColor: string,
  plushieAccent: string,
  reduced: boolean,
  expr: PlushieExpression
) {
  if (accessory === 'none') return null;

  const accessoryStyles: Record<HCPlushieAccessory, React.CSSProperties> = {
    crown: {
      position: 'absolute',
      top: baseSize * -0.12,
      left: '50%',
      transform: `translateX(-50%) ${expr === 'anticipation' ? 'rotate(-15deg)' : ''}`,
      fontSize: baseSize * 0.35,
      filter: 'drop-shadow(0 2px 4px rgba(255,212,59,0.6))',
      transition: reduced ? 'none' : 'transform 100ms ease-out',
      zIndex: 5,
    },
    sunglasses: {
      position: 'absolute',
      top: baseSize * 0.18,
      left: '50%',
      transform: 'translateX(-50%)',
      fontSize: baseSize * 0.3,
      filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.3))',
      zIndex: 4,
    },
    headphones: {
      position: 'absolute',
      top: baseSize * 0.05,
      left: '50%',
      transform: 'translateX(-50%)',
      fontSize: baseSize * 0.35,
      filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.2))',
      zIndex: 4,
    },
    sprout: {
      position: 'absolute',
      top: baseSize * -0.15,
      right: baseSize * 0.1,
      fontSize: baseSize * 0.28,
      transformOrigin: 'center bottom',
      animation: reduced ? 'none' : 'hcSproutSway 2s ease-in-out infinite',
      zIndex: 4,
    },
    ribbon: {
      position: 'absolute',
      top: baseSize * 0.02,
      left: baseSize * 0.1,
      fontSize: baseSize * 0.25,
      color: plushieAccent,
      filter: 'drop-shadow(0 1px 2px rgba(0,0,0,0.2))',
      zIndex: 4,
    },
    none: {},
  };

  const icons: Record<HCPlushieAccessory, string> = {
    crown: '👑',
    sunglasses: '🕶️',
    headphones: '🎧',
    sprout: '🌱',
    ribbon: '🎀',
    none: '',
  };

  const style = accessoryStyles[accessory];
  if (!style) return null;

  return (
    <Box
      sx={style}
      aria-hidden="true"
    >
      {icons[accessory]}
    </Box>
  );
}

const keyframes = `
@keyframes hcBreathe {
  0%, 100% { transform: scale(1); }
  50% { transform: scale(1.02); }
}
@keyframes hcSpiral {
  0% { transform: translate(-50%, -50%) rotate(0deg); }
  100% { transform: translate(-50%, -50%) rotate(360deg); }
}
@keyframes hcStarOrbit {
  0% { transform: translateX(-50%) rotate(0deg) translateY(-20px) rotate(0deg); }
  100% { transform: translateX(-50%) rotate(360deg) translateY(-20px) rotate(-360deg); }
}
@keyframes hcSweatDrip {
  0% { transform: translateY(0); opacity: 1; }
  100% { transform: translateY(15px); opacity: 0; }
}
@keyframes hcSparkle {
  0%, 100% { transform: scale(0) rotate(0deg); opacity: 0; }
  50% { transform: scale(1.2) rotate(180deg); opacity: 1; }
}
@keyframes hcPawStep {
  0%, 100% { transform: translateY(0) scaleY(1); }
  50% { transform: translateY(-8px) scaleY(0.7); }
}
@keyframes hcSproutSway {
  0%, 100% { transform: rotate(-5deg); }
  50% { transform: rotate(5deg); }
}
@keyframes hcSelectedPulse {
  0%, 100% { transform: scale(1); box-shadow: 0 0 0 0 rgba(255,212,59,0.55); }
  50% { transform: scale(1.12); box-shadow: 0 0 0 6px rgba(255,212,59,0); }
}
`;

/** PlushieAvatarCard for lobby character selection. */
export interface PlushieAvatarCardProps {
  plushie: PlushieDef;
  isSelected: boolean;
  onSelect: () => void;
  size?: number;
}

export function PlushieAvatarCard({ plushie, isSelected, onSelect, size = 104 }: PlushieAvatarCardProps): React.JSX.Element {
  const reduced = useReducedMotion();
  const [hover, setHover] = React.useState(false);
  const compact = size < 84;

  return (
    <Tooltip title={`${plushie.name} (${plushie.species}) — ${plushie.desc}`} arrow>
      <Box
        role="button"
        tabIndex={0}
        aria-pressed={isSelected}
        aria-label={`${plushie.name} (${plushie.species})`}
        onClick={onSelect}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onSelect();
          }
        }}
        onMouseEnter={() => setHover(true)}
        onMouseLeave={() => setHover(false)}
        sx={{
          position: 'relative',
          width: size,
          minHeight: Math.round(size * 1.2),
          borderRadius: '18px',
          background: isSelected
            ? 'linear-gradient(135deg, rgba(255,212,59,0.22) 0%, rgba(177,151,252,0.18) 100%)'
            : 'linear-gradient(135deg, rgba(255,255,255,0.08) 0%, rgba(255,255,255,0.02) 100%)',
          border: isSelected ? '2px solid #FFD43B' : '1px solid',
          borderColor: isSelected ? '#FFD43B' : 'divider',
          cursor: 'pointer',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '4px',
          p: compact ? '8px 6px' : '12px 8px',
          transition: reduced ? 'none' : 'transform 180ms cubic-bezier(0.16,1,0.3,1), box-shadow 180ms ease, border-color 180ms ease',
          transform: hover && !reduced ? 'translateY(-3px)' : 'none',
          boxShadow: hover
            ? '0 10px 28px rgba(255,212,59,0.22)'
            : isSelected
              ? '0 6px 20px rgba(255,212,59,0.22)'
              : '0 4px 12px rgba(0,0,0,0.08)',
          overflow: 'hidden',
          '&:focus-visible': {
            outline: '2px solid #FFD43B',
            outlineOffset: 2,
          },
        }}
      >
        {/* Selection indicator */}
        {isSelected && (
          <Box
            sx={{
              position: 'absolute',
              top: 6,
              right: 6,
              width: 12,
              height: 12,
              borderRadius: '50%',
              background: '#FFD43B',
              border: '2px solid #fff',
              animation: reduced ? 'none' : 'hcSelectedPulse 1.5s ease-in-out infinite',
            }}
          />
        )}

        {/* Plushie emoji */}
        <Box
          sx={{
            fontSize: `${Math.round(size * 0.38)}px`,
            lineHeight: 1.1,
            filter: 'drop-shadow(0 3px 6px rgba(0,0,0,0.18))',
            transform: hover && !reduced ? 'scale(1.08) rotate(-4deg)' : 'none',
            transition: reduced ? 'none' : 'transform 180ms ease-out',
            userSelect: 'none',
          }}
        >
          {plushie.emoji}
        </Box>

        {/* Name */}
        <Box
          sx={{
            fontWeight: 800,
            fontSize: `${Math.max(11, Math.round(size * 0.135))}px`,
            lineHeight: 1.2,
            color: 'text.primary',
            textAlign: 'center',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            maxWidth: '100%',
          }}
        >
          {plushie.name}
        </Box>

        {/* Species */}
        <Box
          sx={{
            fontSize: `${Math.max(10, Math.round(size * 0.105))}px`,
            lineHeight: 1.2,
            color: 'text.secondary',
            textAlign: 'center',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            maxWidth: '100%',
          }}
        >
          {plushie.species}
        </Box>

        {/* Personality badge (shown on regular/large cards) */}
        {!compact && (
          <Box
            sx={{
              mt: '2px',
              px: '8px',
              py: '2px',
              borderRadius: '999px',
              fontSize: '10px',
              fontWeight: 800,
              letterSpacing: '0.04em',
              background: `linear-gradient(135deg, ${plushie.color} 0%, ${plushie.accent} 100%)`,
              color: '#0B1220',
              whiteSpace: 'nowrap',
            }}
          >
            {plushie.personality.toUpperCase()}
          </Box>
        )}
      </Box>
    </Tooltip>
  );
}

/** Export the plushie list for lobby selection. */
export { PLUSHIES };