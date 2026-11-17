import React from 'react';
import { Box } from '@mui/material';
import { useReducedMotion } from '../lib/useReducedMotion';

interface VirtualJoystickProps {
  /** Callback when direction changes. dx, dy are in range [-1, 1]. */
  onChange: (dx: number, dy: number) => void;
  /** Whether the joystick is active (game in progress). */
  active: boolean;
  /** Size of the joystick base in pixels. */
  size?: number;
  /** Position: 'bottom-left' | 'bottom-right'. */
  position?: 'bottom-left' | 'bottom-right';
  /** Theme color. */
  color?: string;
}

export function VirtualJoystick({
  onChange,
  active,
  size = 120,
  position = 'bottom-left',
  color = '#4DABF7',
}: VirtualJoystickProps): React.JSX.Element | null {
  const reduced = useReducedMotion();
  const [knobPos, setKnobPos] = React.useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = React.useState(false);
  const baseRef = React.useRef<HTMLDivElement>(null);
  const animationRef = React.useRef<number>();

  const maxKnobDistance = size * 0.35;

  const updateKnobFromClient = React.useCallback((clientX: number, clientY: number) => {
    if (!baseRef.current) return;
    const rect = baseRef.current.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    let dx = clientX - centerX;
    let dy = clientY - centerY;
    const distance = Math.sqrt(dx * dx + dy * dy);

    if (distance > maxKnobDistance) {
      const angle = Math.atan2(dy, dx);
      dx = Math.cos(angle) * maxKnobDistance;
      dy = Math.sin(angle) * maxKnobDistance;
    }

    setKnobPos({ x: dx, y: dy });
    onChange(dx / maxKnobDistance, dy / maxKnobDistance);
  }, [maxKnobDistance, onChange]);

  const handlePointerDown = React.useCallback((e: React.PointerEvent<HTMLDivElement> | React.TouchEvent<HTMLDivElement>) => {
    if (!active) return;
    e.preventDefault();
    setIsDragging(true);
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;
    updateKnobFromClient(clientX, clientY);
  }, [active, updateKnobFromClient]);

  const handlePointerMove = React.useCallback((clientX: number, clientY: number) => {
    if (!isDragging) return;
    updateKnobFromClient(clientX, clientY);
  }, [isDragging, updateKnobFromClient]);

  const handlePointerUp = React.useCallback(() => {
    setIsDragging(false);
    if (!reduced) {
      // Animate knob back to center
      const startTime = performance.now();
      const startX = knobPos.x;
      const startY = knobPos.y;
      const animate = (now: number) => {
        const elapsed = now - startTime;
        const progress = Math.min(elapsed / 200, 1);
        const eased = 1 - Math.pow(1 - progress, 3); // easeOutCubic
        setKnobPos({
          x: startX * (1 - eased),
          y: startY * (1 - eased),
        });
        onChange(startX * (1 - eased) / maxKnobDistance, startY * (1 - eased) / maxKnobDistance);
        if (progress < 1) {
          animationRef.current = requestAnimationFrame(animate);
        }
      };
      animationRef.current = requestAnimationFrame(animate);
    } else {
      setKnobPos({ x: 0, y: 0 });
      onChange(0, 0);
    }
  }, [knobPos, maxKnobDistance, onChange, reduced]);

  // Attach global listeners when dragging
  React.useEffect(() => {
    if (!isDragging) return;
    const onPointerMove = (e: PointerEvent) => {
      handlePointerMove(e.clientX, e.clientY);
    };
    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length > 0) {
        handlePointerMove(e.touches[0].clientX, e.touches[0].clientY);
      }
    };
    const onUp = () => handlePointerUp();

    window.addEventListener('pointermove', onPointerMove, { passive: false });
    window.addEventListener('touchmove', onTouchMove, { passive: false });
    window.addEventListener('pointerup', onUp);
    window.addEventListener('touchend', onUp);
    window.addEventListener('touchcancel', onUp);

    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('touchend', onUp);
      window.removeEventListener('touchcancel', onUp);
    };
  }, [isDragging, handlePointerMove, handlePointerUp]);

  // Cleanup animation on unmount
  React.useEffect(() => {
    return () => {
      if (animationRef.current) cancelAnimationFrame(animationRef.current);
    };
  }, []);

  if (!active) return null;

  const isLeft = position === 'bottom-left';
  const baseStyle: React.CSSProperties = {
    position: 'fixed',
    bottom: 24,
    [isLeft ? 'left' : 'right']: 24,
    width: size,
    height: size,
    touchAction: 'none',
    userSelect: 'none',
    zIndex: 100,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    pointerEvents: 'auto',
  };

  return (
    <Box
      ref={baseRef}
      onPointerDown={handlePointerDown}
      onTouchStart={handlePointerDown}
      sx={baseStyle}
      role="joystick"
      aria-label="Virtual joystick"
    >
      {/* Base ring */}
      <Box
        sx={{
          position: 'absolute',
          inset: 0,
          borderRadius: '50%',
          background: 'rgba(255,255,255,0.15)',
          border: `3px solid ${color}88`,
          boxShadow: `
            inset 0 4px 16px rgba(0,0,0,0.3),
            0 4px 24px rgba(0,0,0,0.2),
            0 0 0 1px rgba(255,255,255,0.1)
          `,
          backdropFilter: 'blur(8px)',
        }}
      >
        {/* Cardinal direction indicators */}
        {['N', 'E', 'S', 'W'].map((dir, i) => (
          <Box
            key={dir}
            sx={{
              position: 'absolute',
              top: i === 0 ? 8 : i === 2 ? 'auto' : '50%',
              bottom: i === 2 ? 8 : 'auto',
              left: i === 1 ? 'auto' : i === 3 ? 8 : '50%',
              right: i === 3 ? 8 : 'auto',
              transform: i === 0 || i === 2 ? 'translateX(-50%)' : 'translateY(-50%)',
              width: 4,
              height: 4,
              borderRadius: '50%',
              background: `${color}66`,
              pointerEvents: 'none',
            }}
          />
        ))}
      </Box>

      {/* Knob */}
      <Box
        sx={{
          position: 'absolute',
          width: size * 0.5,
          height: size * 0.5,
          borderRadius: '50%',
          background: `radial-gradient(circle at 30% 30%, ${color}EE 0%, ${color} 60%, ${color}AA 100%)`,
          border: `2px solid ${color}`,
          boxShadow: `
            inset 0 -4px 8px rgba(0,0,0,0.3),
            inset 0 4px 8px rgba(255,255,255,0.3),
            0 4px 16px ${color}66,
            0 0 0 2px rgba(255,255,255,0.2)
          `,
          transform: `translate(${knobPos.x}px, ${knobPos.y}px)`,
          transition: reduced ? 'none' : 'transform 100ms cubic-bezier(0.16,1,0.3,1)',
          pointerEvents: 'none',
        }}
      >
        {/* Inner highlight */}
        <Box
          sx={{
            position: 'absolute',
            inset: size * 0.08,
            borderRadius: '50%',
            background: 'radial-gradient(circle at 30% 30%, rgba(255,255,255,0.4) 0%, transparent 70%)',
            pointerEvents: 'none',
          }}
        />
      </Box>

      {/* Action buttons hint */}
      <Box
        sx={{
          position: 'absolute',
          bottom: size + 16,
          left: isLeft ? 0 : 'auto',
          right: isLeft ? 'auto' : 0,
          display: 'flex',
          gap: 8,
          pointerEvents: 'none',
        }}
      >
        <Box
          sx={{
            width: 40,
            height: 40,
            borderRadius: '50%',
            background: 'rgba(255,107,107,0.9)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '1rem',
            boxShadow: '0 2px 8px rgba(255,107,107,0.4)',
          }}
        >
          💨
        </Box>
        <Box
          sx={{
            width: 40,
            height: 40,
            borderRadius: '50%',
            background: 'rgba(255,212,59,0.9)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '1rem',
            boxShadow: '0 2px 8px rgba(255,212,59,0.4)',
          }}
        >
          🥊
        </Box>
      </Box>
    </Box>
  );
}