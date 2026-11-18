import React from 'react';
import { Box } from '@mui/material';
import { useTheme } from '@mui/material/styles';
import { GUMMY_TILE_COLORS, PLUSHIES, type HCPlushieAccessory } from '../theme';
import { HC_CR_GRID_COLS, HC_CR_GRID_ROWS, type HCGameMode } from '../types';
import type { DioramaMode, LiveRenderFrame } from '../three/BonkimalsDiorama3D';

interface ObliqueArena25DProps {
  mode: DioramaMode;
  plushieId?: string;
  customColor?: string | null;
  accessory?: HCPlushieAccessory;
  gameMode?: HCGameMode;
  renderFrameRef?: React.MutableRefObject<LiveRenderFrame | null>;
}

const DEFAULT_DEMO_GRID: string[][] = Array.from({ length: HC_CR_GRID_ROWS }, (_, r) =>
  Array.from({ length: HC_CR_GRID_COLS }, (_, c) => {
    const keys = ['red', 'blue', 'green', 'yellow', 'purple', 'orange'];
    return keys[(r * 3 + c * 5) % keys.length];
  }),
);

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function drawFullBodyPlushie25D(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  sz: number,
  scale: number,
  plushieId: string,
  customColor: string | null,
  yaw: number,
  walkPhase: number,
  name: string,
  isMe: boolean,
  squashY = 1,
  mash?: { presses: number; required: number } | null,
  carried = false,
  ghost = false,
  actionState = 'idle',
  t = 0,
) {
  const def = PLUSHIES.find((p) => p.id === plushieId) ?? PLUSHIES[0];
  const bodyColor = customColor ?? def.color;
  const accentColor = def.accent;
  const isRagdoll = actionState === 'ragdoll' || actionState === 'tumbling';
  const isStunned = actionState === 'stunned';
  const isDashing = actionState === 'dashing';
  const isSlapping = actionState === 'slapping';
  const isGrabbing = actionState === 'grabbing' || actionState === 'throwing';
  const isLedge = actionState === 'ledge_hanging' || actionState === 'ledge_climbing';
  const isGhost = ghost || actionState === 'ghost' || actionState === 'eliminated';

  const hop = isGhost
    ? Math.sin(t * 3.5) * scale * 0.1
    : Math.abs(Math.sin(walkPhase)) * scale * (isDashing ? 0.18 : 0.14);
  const tilt = isRagdoll
    ? Math.sin(t * 9) * 0.45 + 0.35
    : isDashing
      ? Math.sin(yaw) * 0.22
      : isStunned
        ? Math.sin(t * 6) * 0.16
        : Math.sin(walkPhase) * 0.08;
  const drawY = sy - sz * scale * 0.65 - hop;
  const squash = Math.max(0.5, Math.min(1.6, squashY));
  const sxScale = 1 / squash;

  ctx.save();
  if (isGhost) ctx.globalAlpha = 0.45;

  // Contact shadow on ground
  ctx.save();
  ctx.beginPath();
  const shadowScale = Math.max(0.35, 1 - Math.max(0, sz) * 0.22) * sxScale;
  ctx.ellipse(sx, sy + scale * 0.14, scale * 0.42 * shadowScale, scale * 0.16 * shadowScale, 0, 0, Math.PI * 2);
  ctx.fillStyle = isGhost ? 'rgba(56, 189, 248, 0.25)' : 'rgba(15, 23, 42, 0.32)';
  ctx.fill();
  ctx.restore();

  // Dash speed lines
  if (isDashing) {
    ctx.save();
    ctx.strokeStyle = 'rgba(248, 250, 252, 0.65)';
    ctx.lineWidth = 2;
    for (let i = -1; i <= 1; i += 1) {
      ctx.beginPath();
      ctx.moveTo(sx - Math.sin(yaw) * scale * 0.5, drawY + i * scale * 0.14);
      ctx.lineTo(sx - Math.sin(yaw) * scale * 0.95, drawY + i * scale * 0.14);
      ctx.stroke();
    }
    ctx.restore();
  }

  ctx.save();
  ctx.translate(sx, drawY);
  ctx.rotate(tilt);
  // Squash & stretch: compress vertically, expand horizontally to preserve volume.
  ctx.scale(sxScale, squash);

  // Feet
  const footStride = Math.sin(walkPhase) * scale * 0.1;
  ctx.fillStyle = accentColor;
  ctx.beginPath();
  ctx.ellipse(-scale * 0.16, scale * 0.28 + footStride, scale * 0.13, scale * 0.09, 0, 0, Math.PI * 2);
  ctx.ellipse(scale * 0.16, scale * 0.28 - footStride, scale * 0.13, scale * 0.09, 0, 0, Math.PI * 2);
  ctx.fill();

  // Chubby Torso
  ctx.fillStyle = bodyColor;
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.25)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.ellipse(0, scale * 0.04, scale * 0.34, scale * 0.28, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Ears
  const earH = plushieId === 'mochi' ? scale * 0.26 : scale * 0.14;
  ctx.fillStyle = plushieId === 'bo' ? accentColor : bodyColor;
  ctx.beginPath();
  ctx.ellipse(-scale * 0.24, -scale * 0.56, scale * 0.1, earH, -0.2, 0, Math.PI * 2);
  ctx.ellipse(scale * 0.24, -scale * 0.56, scale * 0.1, earH, 0.2, 0, Math.PI * 2);
  ctx.fill();

  // Big Chibi Head
  ctx.fillStyle = bodyColor;
  ctx.beginPath();
  ctx.ellipse(0, -scale * 0.3, scale * 0.4, scale * 0.35, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Eyes & cheeks when facing forward-ish
  const faceShift = Math.sin(yaw) * scale * 0.12;
  if (Math.cos(yaw) > -0.25) {
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(-scale * 0.14 + faceShift, -scale * 0.32, scale * 0.05, 0, Math.PI * 2);
    ctx.arc(scale * 0.14 + faceShift, -scale * 0.32, scale * 0.05, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(255, 107, 139, 0.55)';
    ctx.beginPath();
    ctx.ellipse(-scale * 0.22 + faceShift, -scale * 0.22, scale * 0.06, scale * 0.035, 0, 0, Math.PI * 2);
    ctx.ellipse(scale * 0.22 + faceShift, -scale * 0.22, scale * 0.06, scale * 0.035, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();

  // State-specific juice overlays (slap arc, grab/ledge arms, stunned stars)
  if (isSlapping) {
    ctx.save();
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.85)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(sx + Math.sin(yaw) * scale * 0.25, drawY - scale * 0.1, scale * 0.48, -0.7, 0.7);
    ctx.stroke();
    ctx.restore();
  } else if (isGrabbing || isLedge) {
    ctx.save();
    ctx.fillStyle = accentColor;
    const armY = isLedge ? drawY - scale * 0.48 : drawY - scale * 0.08;
    ctx.beginPath();
    ctx.arc(sx - scale * 0.34, armY, scale * 0.1, 0, Math.PI * 2);
    ctx.arc(sx + scale * 0.34, armY, scale * 0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  if (isStunned || isRagdoll) {
    ctx.save();
    ctx.fillStyle = '#ffd43b';
    for (let i = 0; i < 3; i += 1) {
      const a = t * 4.5 + (i / 3) * Math.PI * 2;
      const starX = sx + Math.cos(a) * scale * 0.32;
      const starY = drawY - scale * 0.78 + Math.sin(a) * scale * 0.08;
      ctx.beginPath();
      ctx.arc(starX, starY, scale * 0.06, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  if (name) {
    ctx.save();
    ctx.font = '700 11px Inter, sans-serif';
    const textW = ctx.measureText(name).width;
    const pillW = textW + 14;
    const pillX = sx - pillW / 2;
    const pillY = drawY - scale * 0.92;
    drawRoundedRect(ctx, pillX, pillY, pillW, 18, 9);
    ctx.fillStyle = isMe ? '#FFD43B' : 'rgba(15, 23, 42, 0.78)';
    ctx.fill();
    ctx.fillStyle = isMe ? '#0b1220' : '#f8fafc';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(name, sx, pillY + 9);
    ctx.restore();
  }

  // Carried badge: victim rides above the carrier's head.
  if (carried) {
    ctx.save();
    ctx.font = '700 9px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const tagY = drawY - scale * (name ? 1.28 : 0.92);
    ctx.fillStyle = 'rgba(250, 204, 21, 0.92)';
    ctx.beginPath();
    ctx.roundRect(sx - 20, tagY - 7, 40, 14, 7);
    ctx.fill();
    ctx.fillStyle = '#0b1220';
    ctx.fillText('CARRIED', sx, tagY);
    ctx.restore();
  }

  // Mash progress ring: shows how close a stunned/carried player is to breaking free.
  if (mash && mash.required > 0) {
    const progress = Math.max(0, Math.min(1, mash.presses / mash.required));
    ctx.save();
    const barW = scale * 0.9;
    const barH = 5;
    const barX = sx - barW / 2;
    const barY = drawY - scale * (carried ? 1.55 : name ? 1.28 : 0.92);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.7)';
    ctx.beginPath();
    ctx.roundRect(barX - 1, barY - 1, barW + 2, barH + 2, 3);
    ctx.fill();
    ctx.fillStyle = progress >= 1 ? '#22c55e' : '#f59e0b';
    ctx.beginPath();
    ctx.roundRect(barX, barY, Math.max(1, barW * progress), barH, 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.restore();
}

function drawGroundItem25D(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  scale: number,
  kind: string,
  fuse: number,
  t: number,
) {
  const bob = Math.sin(t * 4) * scale * 0.05;
  const cy = sy - scale * 0.18 + bob;
  ctx.save();
  ctx.translate(sx, cy);
  // Ground shadow
  ctx.beginPath();
  ctx.ellipse(0, scale * 0.22, scale * 0.2, scale * 0.08, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(15, 23, 42, 0.25)';
  ctx.fill();

  if (kind === 'banana') {
    ctx.fillStyle = '#facc15';
    ctx.strokeStyle = '#a16207';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(0, 0, scale * 0.22, scale * 0.11, -0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (kind === 'bomb') {
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.arc(0, 0, scale * 0.18, 0, Math.PI * 2);
    ctx.fill();
    // Fuse
    ctx.strokeStyle = '#f97316';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -scale * 0.18);
    ctx.lineTo(scale * 0.08, -scale * 0.3);
    ctx.stroke();
    if (fuse > 0 && fuse < 1.2 && Math.sin(t * 20) > 0) {
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(scale * 0.08, -scale * 0.3, scale * 0.05, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (kind === 'water_balloon') {
    const grad = ctx.createRadialGradient(-scale * 0.05, -scale * 0.05, scale * 0.02, 0, 0, scale * 0.2);
    grad.addColorStop(0, '#7dd3fc');
    grad.addColorStop(1, '#0284c7');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, scale * 0.18, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'toy_hammer') {
    ctx.fillStyle = '#b45309';
    ctx.fillRect(-scale * 0.05, -scale * 0.05, scale * 0.1, scale * 0.3);
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.roundRect(-scale * 0.2, -scale * 0.22, scale * 0.4, scale * 0.16, 4);
    ctx.fill();
  } else {
    ctx.fillStyle = '#94a3b8';
    ctx.beginPath();
    ctx.arc(0, 0, scale * 0.16, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function ObliqueArena25D({
  mode,
  plushieId = 'bo',
  customColor = null,
  gameMode = 'color_rush',
  renderFrameRef,
}: ObliqueArena25DProps): React.JSX.Element {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const containerRef = React.useRef<HTMLDivElement | null>(null);
  const canvasRef = React.useRef<HTMLCanvasElement | null>(null);

  const modeRef = React.useRef(mode);
  modeRef.current = mode;
  const gameModeRef = React.useRef(gameMode);
  gameModeRef.current = gameMode;
  const lobbySelRef = React.useRef({ plushieId, customColor });
  lobbySelRef.current = { plushieId, customColor };

  const lobbyYawRef = React.useRef(0.3);
  const dragRef = React.useRef<{ active: boolean; lastX: number }>({ active: false, lastX: 0 });

  React.useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const smoothPos = new Map<string, { x: number; y: number; z: number; yaw: number; walk: number }>();

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(container);

    let rafId = 0;
    let lastNow = performance.now();

    const draw = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
      lastNow = now;
      const t = now / 1000;
      const w = container.clientWidth;
      const h = container.clientHeight;

      // Ambient gradient background
      const bgGrad = ctx.createLinearGradient(0, 0, 0, h);
      if (isDark) {
        bgGrad.addColorStop(0, '#070b14');
        bgGrad.addColorStop(1, '#111c33');
      } else {
        bgGrad.addColorStop(0, '#fef3c7');
        bgGrad.addColorStop(1, '#e2e8f0');
      }
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, w, h);

      // Oblique 2.5D projection parameters (compressed Y + 14px tile bevel depth)
      const tileW = Math.min((w * 0.86) / HC_CR_GRID_COLS, (h * 0.72) / (HC_CR_GRID_ROWS * 0.72));
      const tileH = tileW * 0.72;
      const boardW = tileW * HC_CR_GRID_COLS;
      const boardH = tileH * HC_CR_GRID_ROWS;
      const ox = (w - boardW) / 2;
      const oy = (h - boardH) / 2 + 12;

      const activeMode = modeRef.current;

      if (activeMode === 'lobby') {
        // Draw soft circular pedestal in center
        ctx.save();
        ctx.beginPath();
        ctx.ellipse(w / 2, h * 0.62, 110, 40, 0, 0, Math.PI * 2);
        ctx.fillStyle = isDark ? 'rgba(56, 189, 248, 0.16)' : 'rgba(3, 105, 161, 0.12)';
        ctx.fill();
        ctx.restore();

        const sel = lobbySelRef.current;
        drawFullBodyPlushie25D(
          ctx,
          w / 2,
          h * 0.58,
          0,
          Math.min(w, h) * 0.22,
          sel.plushieId,
          sel.customColor,
          lobbyYawRef.current,
          t * 2,
          '',
          false,
        );
      } else {
        const frame = renderFrameRef?.current;
        const gMode = frame?.mode ?? gameModeRef.current;

        if (gMode === 'plushie_knockout') {
          ctx.save();
          ctx.beginPath();
          ctx.ellipse(w / 2, h / 2 + 12, boardW * 0.44, boardH * 0.44, 0, 0, Math.PI * 2);
          ctx.fillStyle = '#c2410c';
          ctx.fill();
          ctx.beginPath();
          ctx.ellipse(w / 2, h / 2, boardW * 0.44, boardH * 0.44, 0, 0, Math.PI * 2);
          ctx.fillStyle = '#f4a261';
          ctx.fill();
          ctx.restore();
        } else {
          const grid = frame?.tileGrid ?? DEFAULT_DEMO_GRID;
          const isResolve = frame?.phase === 'RESOLVE';
          const safe = frame?.safeColor;
          for (let r = 0; r < HC_CR_GRID_ROWS; r += 1) {
            for (let c = 0; c < HC_CR_GRID_COLS; c += 1) {
              const colorKey = grid[r]?.[c] ?? 'blue';
              if (isResolve && safe && colorKey !== safe) continue;
              const palette = GUMMY_TILE_COLORS[colorKey] ?? GUMMY_TILE_COLORS.blue;
              const tx = ox + c * tileW + 2;
              const ty = oy + r * tileH + 2;
              const tw = tileW - 4;
              const th = tileH - 4;
              // 3D bevel edge
              drawRoundedRect(ctx, tx, ty + 6, tw, th, 8);
              ctx.fillStyle = palette.bevel;
              ctx.fill();
              // Top surface
              drawRoundedRect(ctx, tx, ty, tw, th, 8);
              ctx.fillStyle = palette.surface;
              ctx.fill();
            }
          }
        }

        // Ground items (bananas, bombs, water balloons, toy hammers) render beneath players.
        const groundItems = frame?.groundItems ?? [];
        for (const it of groundItems) {
          drawGroundItem25D(
            ctx,
            ox + it.x * tileW,
            oy + it.y * tileH - it.z * tileH,
            tileW * 0.72,
            it.kind,
            it.fuse,
            t,
          );
        }

        // Players Y-sorted with 60fps exponential interpolation
        const players = frame?.players ?? [];
        const sorted = [...players].sort((a, b) => a.y - b.y);
        const alpha = 1 - Math.exp(-18 * dt);

        for (const p of sorted) {
          let sp = smoothPos.get(p.id);
          if (!sp) {
            sp = { x: p.x, y: p.y, z: p.z, yaw: p.yaw, walk: 0 };
            smoothPos.set(p.id, sp);
          }
          sp.x += (p.x - sp.x) * alpha;
          sp.y += (p.y - sp.y) * alpha;
          sp.z += (p.z - sp.z) * alpha;
          const speed = Math.hypot(p.vx, p.vy);
          if (speed > 0.15) sp.walk += dt * (6 + speed * 2);
          if (speed > 0.35) {
            let diff = ((p.yaw - sp.yaw + Math.PI) % (Math.PI * 2)) - Math.PI;
            if (diff < -Math.PI) diff += Math.PI * 2;
            sp.yaw += diff * Math.min(1, dt * 16);
          }

          const isCarried = Boolean(p.carriedPlayerId);
          const mash =
            isCarried || p.actionState === 'stunned'
              ? { presses: p.mashPresses ?? 0, required: p.mashRequired ?? 12 }
              : null;

          drawFullBodyPlushie25D(
            ctx,
            ox + sp.x * tileW,
            oy + sp.y * tileH,
            sp.z,
            tileW * 0.72,
            p.plushieId,
            p.color,
            sp.yaw,
            sp.walk,
            p.name,
            p.isMe,
            p.squashY ?? 1,
            mash,
            isCarried,
            p.actionState === 'ghost' || p.eliminated === true,
            p.actionState || 'idle',
            t,
          );
        }
      }

      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [isDark, renderFrameRef]);

  return (
    <Box
      data-testid={`bonkimals-oblique25d-${mode}`}
      onPointerDown={(e) => {
        if (mode !== 'lobby') return;
        dragRef.current = { active: true, lastX: e.clientX };
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        if (mode !== 'lobby' || !dragRef.current.active) return;
        const dx = e.clientX - dragRef.current.lastX;
        dragRef.current.lastX = e.clientX;
        lobbyYawRef.current += dx * 0.014;
      }}
      onPointerUp={() => { dragRef.current.active = false; }}
      onPointerCancel={() => { dragRef.current.active = false; }}
      sx={{
        width: '100%',
        height: '100%',
        cursor: mode === 'lobby' ? 'grab' : 'default',
        touchAction: mode === 'lobby' ? 'none' : 'auto',
      }}
    >
      <canvas ref={canvasRef} style={{ width: '100%', height: '100%', display: 'block' }} />
    </Box>
  );
}
