import React from 'react';
import { Box, Chip, IconButton, Slider, Stack, Tooltip, Typography } from '@mui/material';
import { RotateRight as RotateRightIcon, Refresh as RefreshIcon, ViewInAr as ViewInArIcon } from '@mui/icons-material';
import { useReducedMotion } from '../lib/useReducedMotion';
import { useRenderMode } from '../lib/useRenderMode';
import { PLUSHIES, type PlushieDef, type HCPlushieAccessory } from '../theme';
import type { PlushieExpression } from './PlushieAvatar';
import { Plushie360Preview3D } from '../three/Plushie360Preview3D';

interface Plushie360PreviewProps {
  plushieId: string;
  customColor?: string | null;
  accessory?: HCPlushieAccessory;
  expression?: PlushieExpression;
  playerName?: string;
  size?: number;
  vi?: boolean;
}

interface DrawPart {
  z: number;
  draw: (ctx: CanvasRenderingContext2D) => void;
}

function shadeHex(hex: string, amount: number): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return hex;
  const num = parseInt(clean, 16);
  const clamp = (v: number) => Math.max(0, Math.min(255, v));
  const r = clamp(((num >> 16) & 0xff) + amount);
  const g = clamp(((num >> 8) & 0xff) + amount);
  const b = clamp((num & 0xff) + amount);
  return `rgb(${r}, ${g}, ${b})`;
}

/**
 * Projects a 3D point relative to character center with Y-axis turntable rotation (yawRad)
 * and slight isometric pitch (~14deg) so depth, ears, snout, and tail read in 2.5D.
 */
function project3D(
  lx: number,
  ly: number,
  lz: number,
  yawRad: number,
  cx: number,
  cy: number,
  scale: number,
): { sx: number; sy: number; z: number } {
  const cosY = Math.cos(yawRad);
  const sinY = Math.sin(yawRad);
  const rx = lx * cosY + lz * sinY;
  const rz = -lx * sinY + lz * cosY;

  const pitch = 0.24; // ~14deg downward camera tilt
  const cosP = Math.cos(pitch);
  const sinP = Math.sin(pitch);
  const py = ly * cosP - rz * sinP;
  const pz = ly * sinP + rz * cosP;

  return {
    sx: cx + rx * scale,
    sy: cy + py * scale,
    z: pz,
  };
}

function drawSpherePart(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  rx: number,
  ry: number,
  baseColor: string,
  outlineColor = 'rgba(15,23,42,0.28)',
) {
  const grad = ctx.createRadialGradient(
    sx - rx * 0.3,
    sy - ry * 0.35,
    Math.max(1, rx * 0.1),
    sx,
    sy,
    Math.max(rx, ry) * 1.05,
  );
  grad.addColorStop(0, shadeHex(baseColor, 38));
  grad.addColorStop(0.65, baseColor);
  grad.addColorStop(1, shadeHex(baseColor, -34));

  ctx.beginPath();
  ctx.ellipse(sx, sy, Math.max(1, rx), Math.max(1, ry), 0, 0, Math.PI * 2);
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = outlineColor;
  ctx.stroke();
}

function drawPlushie25D(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  plushie: PlushieDef,
  yawRad: number,
  timeSec: number,
  expr: PlushieExpression,
) {
  ctx.clearRect(0, 0, w, h);

  const cx = w / 2;
  const cy = h * 0.53;
  const scale = Math.min(w, h) * 0.34;
  const bob = Math.sin(timeSec * 3.2) * 0.04;
  const bodyColor = plushie.color;
  const accentColor = plushie.accent;
  const bellyColor = plushie.id === 'mochi' ? '#FFE4EF' : '#FFF8EE';

  // Ground turntable shadow + ring
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(cx, cy + scale * 1.18, scale * 0.92, scale * 0.24, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(255, 212, 59, 0.45)';
  ctx.stroke();
  ctx.restore();

  const parts: DrawPart[] = [];

  // Torso (chubby rounded lower body)
  const torso = project3D(0, 0.48 + bob * 0.6, 0, yawRad, cx, cy, scale);
  parts.push({
    z: torso.z,
    draw: (c) => drawSpherePart(c, torso.sx, torso.sy, scale * 0.56, scale * 0.46, bodyColor),
  });

  // Belly patch (front of torso)
  const belly = project3D(0, 0.5 + bob * 0.6, 0.42, yawRad, cx, cy, scale);
  if (belly.z > -0.15) {
    parts.push({
      z: belly.z + 0.05,
      draw: (c) => {
        const foreshorten = Math.max(0.2, Math.cos(yawRad));
        drawSpherePart(c, belly.sx, belly.sy, scale * 0.36 * foreshorten, scale * 0.3, bellyColor, 'rgba(0,0,0,0.08)');
      },
    });
  }

  // Head (big chibi plushie head)
  const head = project3D(0, -0.22 + bob, 0, yawRad, cx, cy, scale);
  parts.push({
    z: head.z + 0.02,
    draw: (c) => drawSpherePart(c, head.sx, head.sy, scale * 0.62, scale * 0.56, bodyColor),
  });

  // Stubby Arms & Feet
  const armSwing = expr === 'victory' ? -0.35 : Math.sin(timeSec * 4) * 0.08;
  ([-1, 1] as const).forEach((side) => {
    const arm = project3D(side * 0.58, 0.42 + armSwing * side + bob, 0.12, yawRad, cx, cy, scale);
    parts.push({
      z: arm.z,
      draw: (c) => drawSpherePart(c, arm.sx, arm.sy, scale * 0.19, scale * 0.16, bodyColor),
    });

    const foot = project3D(side * 0.28, 0.94, 0.12, yawRad, cx, cy, scale);
    parts.push({
      z: foot.z,
      draw: (c) => drawSpherePart(c, foot.sx, foot.sy, scale * 0.2, scale * 0.13, accentColor),
    });
  });

  // Ears (customized per species)
  const earH = plushie.id === 'mochi' ? 0.38 : plushie.id === 'bep' ? 0.12 : 0.22;
  const earW = plushie.id === 'mochi' ? 0.14 : plushie.id === 'bo' ? 0.2 : 0.17;
  if (plushie.id !== 'bep') {
    ([-1, 1] as const).forEach((side) => {
      const earY = plushie.id === 'bo' ? -0.38 : plushie.id === 'mochi' ? -0.88 : -0.68;
      const earX = plushie.id === 'bo' ? side * 0.56 : side * 0.4;
      const ear = project3D(earX, earY + bob, -0.05, yawRad, cx, cy, scale);
      parts.push({
        z: ear.z - 0.02,
        draw: (c) => {
          drawSpherePart(c, ear.sx, ear.sy, scale * earW, scale * earH, plushie.id === 'bo' ? accentColor : bodyColor);
          if (plushie.id !== 'bo') {
            drawSpherePart(c, ear.sx, ear.sy, scale * earW * 0.55, scale * earH * 0.55, accentColor, 'transparent');
          }
        },
      });
    });
  } else {
    // Duck head tuft + side wings
    const tuft = project3D(0, -0.82 + bob, 0, yawRad, cx, cy, scale);
    parts.push({
      z: tuft.z,
      draw: (c) => drawSpherePart(c, tuft.sx, tuft.sy, scale * 0.12, scale * 0.15, accentColor),
    });
  }

  // Tail (on back -z)
  const tailWag = Math.sin(timeSec * 6) * 0.14;
  const tail = project3D(tailWag, 0.56 + bob * 0.6, -0.58, yawRad, cx, cy, scale);
  parts.push({
    z: tail.z,
    draw: (c) => {
      const tailW = plushie.id === 'miu' || plushie.id === 'bong' ? scale * 0.16 : scale * 0.22;
      const tailH = plushie.id === 'miu' || plushie.id === 'bong' ? scale * 0.34 : scale * 0.2;
      drawSpherePart(c, tail.sx, tail.sy, tailW, tailH, accentColor);
    },
  });

  // Species Back / Top Accessories (great for 360 rotation!)
  if (plushie.id === 'hatde') {
    // Capybara tangerine on head
    const orange = project3D(0, -0.82 + bob, 0.05, yawRad, cx, cy, scale);
    parts.push({
      z: orange.z + 0.05,
      draw: (c) => {
        drawSpherePart(c, orange.sx, orange.sy, scale * 0.22, scale * 0.18, '#FF922B');
        c.beginPath();
        c.ellipse(orange.sx + scale * 0.06, orange.sy - scale * 0.18, scale * 0.1, scale * 0.05, -0.4, 0, Math.PI * 2);
        c.fillStyle = '#51CF66';
        c.fill();
      },
    });
  }
  if (plushie.id === 'bu') {
    // Dino felt spikes along back of head & spine
    [
      { y: -0.72, z: -0.25 },
      { y: -0.45, z: -0.54 },
      { y: 0.05, z: -0.58 },
      { y: 0.38, z: -0.58 },
    ].forEach((sp) => {
      const spike = project3D(0, sp.y + bob, sp.z, yawRad, cx, cy, scale);
      parts.push({
        z: spike.z + 0.03,
        draw: (c) => drawSpherePart(c, spike.sx, spike.sy, scale * 0.12, scale * 0.13, accentColor),
      });
    });
  }

  // BACK-FACE DETAILS (visible at 180°, 90°, 270°)
  const facingCos = Math.cos(yawRad);
  const isBackView = facingCos < -0.3; // roughly > 100° from front
  const isSideView = Math.abs(facingCos) < 0.3; // roughly 90° or 270°

  // Back seam stitch line (visible when facing away)
  if (isBackView || isSideView) {
    const seamTop = project3D(0, -0.7 + bob, -0.48, yawRad, cx, cy, scale);
    const seamMid = project3D(0, -0.1 + bob, -0.48, yawRad, cx, cy, scale);
    const seamBot = project3D(0, 0.6 + bob, -0.48, yawRad, cx, cy, scale);
    parts.push({
      z: seamTop.z + 0.04,
      draw: (c) => {
        c.strokeStyle = 'rgba(15,23,42,0.35)';
        c.lineWidth = 2;
        c.lineCap = 'round';
        c.beginPath();
        c.moveTo(seamTop.sx, seamTop.sy);
        c.lineTo(seamMid.sx, seamMid.sy);
        c.lineTo(seamBot.sx, seamBot.sy);
        c.stroke();
        // Stitch marks
        [seamTop, seamMid, seamBot].forEach((p) => {
          c.beginPath();
          c.arc(p.sx, p.sy, 2, 0, Math.PI * 2);
          c.fillStyle = 'rgba(15,23,42,0.25)';
          c.fill();
        });
      },
    });
  }

  // Species-specific back details
  if (isBackView) {
    // Corgi heart-shaped butt
    if (plushie.id === 'bo') {
      const butt = project3D(0, 0.5 + bob, -0.45, yawRad, cx, cy, scale);
      parts.push({
        z: butt.z + 0.03,
        draw: (c) => {
          const size = scale * 0.18;
          c.fillStyle = '#FFB3D9';
          c.beginPath();
          // Heart shape using two circles + triangle
          c.arc(butt.sx - size * 0.3, butt.sy - size * 0.15, size * 0.35, 0, Math.PI * 2);
          c.arc(butt.sx + size * 0.3, butt.sy - size * 0.15, size * 0.35, 0, Math.PI * 2);
          c.fill();
          c.beginPath();
          c.moveTo(butt.sx - size * 0.6, butt.sy);
          c.lineTo(butt.sx, butt.sy + size * 0.5);
          c.lineTo(butt.sx + size * 0.6, butt.sy);
          c.closePath();
          c.fill();
        },
      });
    }
    // Red Panda striped tail (already handled in tail, but add rings on back)
    if (plushie.id === 'bong') {
      const tailBase = project3D(0, 0.6 + bob, -0.55, yawRad, cx, cy, scale);
      parts.push({
        z: tailBase.z + 0.02,
        draw: (c) => {
          c.strokeStyle = '#C92A2A';
          c.lineWidth = 3;
          for (let i = 0; i < 3; i++) {
            c.beginPath();
            c.arc(tailBase.sx, tailBase.sy + i * scale * 0.12, scale * 0.15, 0, Math.PI * 2);
            c.stroke();
          }
        },
      });
    }
    // Dino felt spikes (already added above, visible from back)
    if (plushie.id === 'bu') {
      // Additional back detail: small felt plates
      const plate = project3D(0, 0.1 + bob, -0.5, yawRad, cx, cy, scale);
      parts.push({
        z: plate.z + 0.01,
        draw: (c) => {
          c.fillStyle = accentColor;
          c.beginPath();
          c.ellipse(plate.sx, plate.sy, scale * 0.25, scale * 0.12, 0, 0, Math.PI * 2);
          c.fill();
        },
      });
    }
    // Capybara tangerine on head (already added above)
    // Mochi rabbit tail puff (already in tail)
  }

  // Facial features (only visible when facing toward camera)
  if (facingCos > -0.15) {
    // Eyes
    const blink = Math.sin(timeSec * 1.4) > 0.97;
    ([-1, 1] as const).forEach((side) => {
      const eyeY = plushie.id === 'com' ? -0.52 : -0.26;
      const eyeX = side * 0.22;
      const eye = project3D(eyeX, eyeY + bob, 0.56, yawRad, cx, cy, scale);
      parts.push({
        z: eye.z + 0.1,
        draw: (c) => {
          const ew = scale * 0.1 * Math.max(0.25, facingCos);
          const eh = blink || expr === 'victory' ? scale * 0.025 : scale * 0.11;
          c.beginPath();
          c.ellipse(eye.sx, eye.sy, ew, eh, 0, 0, Math.PI * 2);
          c.fillStyle = '#0F172A';
          c.fill();
          if (!blink && expr !== 'victory' && expr !== 'stunned') {
            c.beginPath();
            c.arc(eye.sx - ew * 0.25, eye.sy - eh * 0.25, Math.max(1.5, ew * 0.32), 0, Math.PI * 2);
            c.fillStyle = '#FFFFFF';
            c.fill();
          }
          if (expr === 'stunned') {
            c.strokeStyle = '#FFD43B';
            c.lineWidth = 1.6;
            c.beginPath();
            c.arc(eye.sx, eye.sy, ew * 0.6, timeSec * 8, timeSec * 8 + Math.PI * 1.3);
            c.stroke();
          }
        },
      });

      // Rosy blush cheeks
      const cheek = project3D(side * 0.36, -0.1 + bob, 0.5, yawRad, cx, cy, scale);
      parts.push({
        z: cheek.z + 0.08,
        draw: (c) => {
          c.beginPath();
          c.ellipse(cheek.sx, cheek.sy, scale * 0.1 * Math.max(0.2, facingCos), scale * 0.06, 0, 0, Math.PI * 2);
          c.fillStyle = 'rgba(255, 107, 139, 0.45)';
          c.fill();
        },
      });
    });

    // Snout / Beak / Muzzle
    const snout = project3D(0, -0.08 + bob, 0.62, yawRad, cx, cy, scale);
    parts.push({
      z: snout.z + 0.12,
      draw: (c) => {
        const fw = Math.max(0.25, facingCos);
        if (plushie.id === 'bep') {
          drawSpherePart(c, snout.sx, snout.sy, scale * 0.18 * fw, scale * 0.1, '#FF922B');
        } else {
          drawSpherePart(c, snout.sx, snout.sy + scale * 0.03, scale * 0.2 * fw, scale * 0.14, bellyColor, 'rgba(0,0,0,0.12)');
          // Nose
          c.beginPath();
          c.ellipse(snout.sx, snout.sy - scale * 0.02, scale * 0.07 * fw, scale * 0.045, 0, 0, Math.PI * 2);
          c.fillStyle = plushie.id === 'mochi' || plushie.id === 'miu' ? '#FF85A1' : '#1E293B';
          c.fill();
        }
      },
    });
  }

  // Painter's algorithm depth sort (back-to-front)
  parts.sort((a, b) => a.z - b.z);
  for (const part of parts) {
    part.draw(ctx);
  }
}

export function Plushie360Preview({
  plushieId,
  customColor,
  accessory = 'none',
  expression = 'idle',
  playerName,
  size = 210,
  vi = true,
}: Plushie360PreviewProps): React.JSX.Element {
  const reduced = useReducedMotion();
  const { renderMode, setRenderMode, webglSupported } = useRenderMode();
  const canvasRef = React.useRef<HTMLCanvasElement | null>(null);
  const [yawDeg, setYawDeg] = React.useState(15); // Default 15° (slightly turned)
  const [pitchDeg, setPitchDeg] = React.useState(0);
  const [autoSpin, setAutoSpin] = React.useState(false); // DISABLED by default
  const dragStateRef = React.useRef<{ active: boolean; lastX: number; lastY: number; velocityX: number; velocityY: number }>({ active: false, lastX: 0, lastY: 0, velocityX: 0, velocityY: 0 });
  const yawRef = React.useRef(15);
  const pitchRef = React.useRef(0);
  const lastTimeRef = React.useRef(performance.now());
  yawRef.current = yawDeg;
  pitchRef.current = pitchDeg;

  const basePlushie = PLUSHIES.find((p) => p.id === plushieId) ?? PLUSHIES[0];
  const plushie: PlushieDef = React.useMemo(
    () => (customColor ? { ...basePlushie, color: customColor } : basePlushie),
    [basePlushie, customColor],
  );

  // Inertia damping animation loop (for both yaw and pitch)
  React.useEffect(() => {
    if (reduced) return;
    let rafId = 0;
    const animate = (now: number) => {
      const dt = Math.min(0.05, (now - lastTimeRef.current) / 1000);
      lastTimeRef.current = now;
      const state = dragStateRef.current;
      if (!state.active) {
        // Yaw inertia damping: ω *= 0.90 per frame (at 60fps)
        if (Math.abs(state.velocityX) > 0.1) {
          const damping = Math.pow(0.90, dt * 60);
          state.velocityX *= damping;
          const nextDeg = (yawRef.current + state.velocityX * dt) % 360;
          yawRef.current = nextDeg < 0 ? nextDeg + 360 : nextDeg;
          setYawDeg(Math.round(yawRef.current));
        }
        // Pitch inertia damping
        if (Math.abs(state.velocityY) > 0.1) {
          const damping = Math.pow(0.90, dt * 60);
          state.velocityY *= damping;
          const nextPitch = pitchRef.current - state.velocityY * dt;
          pitchRef.current = Math.max(-15, Math.min(25, nextPitch));
          setPitchDeg(Math.round(pitchRef.current));
        }
      }
      rafId = requestAnimationFrame(animate);
    };
    rafId = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(rafId);
  }, [reduced]);

  React.useEffect(() => {
    if (webglSupported) return; // WebGL 3D mode uses its own canvas
    
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    let rafId = 0;
    let lastNow = performance.now();

    const renderFrame = (now: number) => {
      const dt = Math.min(0.05, (now - lastNow) / 1000);
      lastNow = now;
      if (autoSpin && !dragStateRef.current.active && !reduced) {
        const nextDeg = (yawRef.current + dt * 55) % 360;
        yawRef.current = nextDeg;
        setYawDeg(Math.round(nextDeg));
      }
      drawPlushie25D(ctx, size, size, plushie, (yawRef.current * Math.PI) / 180, now / 1000, expression);
      if (!reduced) {
        rafId = requestAnimationFrame(renderFrame);
      }
    };

    if (reduced) {
      drawPlushie25D(ctx, size, size, plushie, (yawRef.current * Math.PI) / 180, 0, expression);
      return undefined;
    }

    rafId = requestAnimationFrame(renderFrame);
    return () => cancelAnimationFrame(rafId);
  }, [plushie, expression, size, autoSpin, reduced, webglSupported]);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    dragStateRef.current = { active: true, lastX: e.clientX, lastY: e.clientY, velocityX: 0, velocityY: 0 };
    setAutoSpin(false);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!dragStateRef.current.active) return;
    const dx = e.clientX - dragStateRef.current.lastX;
    const dy = e.clientY - dragStateRef.current.lastY;
    dragStateRef.current.lastX = e.clientX;
    dragStateRef.current.lastY = e.clientY;
    // Update velocity for inertia (degrees per second)
    dragStateRef.current.velocityX = dx * 1.2 * 60; // scale to deg/s
    dragStateRef.current.velocityY = dy * 0.8 * 60;
    setYawDeg((prev) => {
      const next = (prev + dx * 1.2) % 360;
      return next < 0 ? next + 360 : Math.round(next);
    });
    setPitchDeg((prev) => {
      const next = Math.max(-15, Math.min(25, prev - dy * 0.8));
      return Math.round(next);
    });
  };

  const handlePointerUp = () => {
    dragStateRef.current.active = false;
  };

  const resetToFront = () => {
    dragStateRef.current.velocityX = 0;
    dragStateRef.current.velocityY = 0;
    // Smooth animate to 0°
    const startYaw = yawRef.current;
    const startPitch = pitchRef.current;
    const duration = 400; // ms
    const startTime = performance.now();
    const animate = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / duration);
      // Ease out cubic
      const eased = 1 - Math.pow(1 - progress, 3);
      const nextYaw = startYaw + (0 - startYaw) * eased;
      const nextPitch = startPitch + (0 - startPitch) * eased;
      yawRef.current = nextYaw;
      pitchRef.current = nextPitch;
      setYawDeg(Math.round(nextYaw));
      setPitchDeg(Math.round(nextPitch));
      if (progress < 1) requestAnimationFrame(animate);
    };
    requestAnimationFrame(animate);
  };

  const is3D = webglSupported;
  const isGlb = renderMode === '3d-glb';

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: '100%' }}>
      <Box sx={{ position: 'relative', width: size, height: size, cursor: 'grab', '&:active': { cursor: 'grabbing' } }}>
        {/* 2.5D Canvas */}
        {!is3D && (
          <canvas
            ref={canvasRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            onPointerLeave={handlePointerUp}
            style={{ width: size, height: size, touchAction: 'none', display: 'block' }}
            aria-label={vi ? `Xem trước thú bông ${plushie.name} xoay 360 độ` : `360 preview of ${plushie.name}`}
          />
        )}
        
        {/* 3D WebGL Canvas */}
        {is3D && (
          <Plushie360Preview3D
            plushieId={plushieId}
            customColor={customColor}
            accessory={accessory}
            expression={expression}
            meshStyle={renderMode}
            size={size}
            yawDeg={yawDeg}
            pitchDeg={pitchDeg}
            onYawChange={setYawDeg}
            onPitchChange={setPitchDeg}
            vi={vi}
          />
        )}
        
        <Chip
          size="small"
          label={`${yawDeg}°`}
          sx={{
            position: 'absolute',
            top: 4,
            left: 4,
            height: 22,
            fontSize: '0.68rem',
            fontWeight: 800,
            bgcolor: 'rgba(15,23,42,0.72)',
            color: '#f8fafc',
          }}
        />
        
        {/* Render mode toggle — dev-only, hidden in production */}
        {import.meta.env.DEV && (
        <Tooltip title={isGlb ? (vi ? 'Chuyển sang 3D Hình học' : 'Switch to 3D Geo') : (vi ? 'Chuyển sang 3D GLB' : 'Switch to 3D GLB')}>
          <IconButton
            size="small"
            onClick={() => setRenderMode(isGlb ? '3d-geo' : '3d-glb')}
            disabled={!webglSupported}
            aria-label={vi ? 'Chuyển đổi 3D GLB / 3D Hình học' : 'Toggle 3D GLB / 3D Geo'}
            sx={{
              position: 'absolute',
              top: 4,
              right: 36,
              bgcolor: isGlb ? 'rgba(236,72,153,0.8)' : 'rgba(77,171,247,0.8)',
              color: '#fff',
              '&:hover': { bgcolor: isGlb ? 'rgba(236,72,153,1)' : 'rgba(77,171,247,1)' },
              opacity: !webglSupported ? 0.5 : 1,
            }}
          >
            <ViewInArIcon fontSize="small" />
          </IconButton>
        </Tooltip>
        )}
        
        <Tooltip title={autoSpin ? (vi ? 'Tạm dừng xoay' : 'Pause rotation') : (vi ? 'Tự động xoay 360°' : 'Auto-rotate 360°')}>
          <IconButton
            size="small"
            onClick={() => setAutoSpin((s) => !s)}
            aria-label={vi ? 'Bật/tắt tự xoay 360 độ' : 'Toggle 360 auto-rotate'}
            sx={{
              position: 'absolute',
              top: 4,
              right: is3D ? 4 : 72,
              bgcolor: 'rgba(15,23,42,0.72)',
              color: '#FFD43B',
              '&:hover': { bgcolor: 'rgba(15,23,42,0.9)' },
            }}
          >
            {autoSpin ? <RotateRightIcon fontSize="small" /> : <RotateRightIcon fontSize="small" />}
          </IconButton>
        </Tooltip>
        
        <Tooltip title={vi ? 'Quay về chính diện (0°)' : 'Reset to front (0°)'}>
          <IconButton
            size="small"
            onClick={resetToFront}
            aria-label={vi ? 'Chính diện 0°' : 'Front 0°'}
            sx={{
              position: 'absolute',
              top: 4,
              right: is3D ? 40 : 108,
              bgcolor: 'rgba(15,23,42,0.72)',
              color: '#51CF66',
              '&:hover': { bgcolor: 'rgba(15,23,42,0.9)' },
            }}
          >
            <RefreshIcon fontSize="small" />
          </IconButton>
        </Tooltip>
      </Box>

      <Stack direction="row" spacing={1.5} alignItems="center" sx={{ width: '100%', px: 1.5, mt: -0.5 }}>
        <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 700, whiteSpace: 'nowrap' }}>
          360°
        </Typography>
        <Slider
          size="small"
          min={0}
          max={359}
          value={yawDeg}
          onChange={(_, val) => {
            setAutoSpin(false);
            dragStateRef.current.velocityX = 0;
            setYawDeg(typeof val === 'number' ? val : val[0]);
          }}
          aria-label={vi ? 'Góc xoay 360 độ' : '360 rotation angle'}
          sx={{ color: '#FFD43B' }}
        />
      </Stack>

      <Box sx={{ textAlign: 'center', mt: 0.5 }}>
        <Typography sx={{ fontWeight: 900, fontSize: '1.05rem' }}>
          {plushie.emoji} {playerName ? `${playerName} (${plushie.name})` : plushie.name}
        </Typography>
        <Typography variant="caption" color="text.secondary">
          {vi ? 'Kéo chuột để xoay 360°' : 'Drag to rotate 360°'} • {plushie.species}
        </Typography>
      </Box>
    </Box>
  );
}