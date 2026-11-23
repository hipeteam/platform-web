import { clampViewportToWorld, getWallProximity } from '../../slitherCollision';
import { computeOffScreenCompassPosition } from './slitherMath';
import { SLITHER_CANVAS_COLORS, getSkinById } from './slitherPalette';
import {
  WORLD_SIZE,
  type FoodPellet,
  type Point,
  type SlitherQualityMode,
  type Snake,
} from './slitherTypes';

const meadowFloor = typeof Image !== 'undefined' ? new Image() : null;
if (meadowFloor) {
  meadowFloor.src = '/assets/textures/ground/moss_diff_1k.jpg';
}
let meadowPattern: CanvasPattern | null = null;

export interface SlitherRenderFrameParams {
  viewW: number;
  viewH: number;
  camera: Point;
  zoom: number;
  quality: SlitherQualityMode;
  player: Snake | null;
  bots: readonly Snake[];
  remoteSnakes: ReadonlyMap<string, Snake>;
  allActiveSnakes: readonly Snake[];
  foods: readonly FoodPellet[];
  nowMs?: number;
}

export function renderSlitherIdleCanvas(
  ctx: CanvasRenderingContext2D,
  viewW: number,
  viewH: number,
): void {
  ctx.fillStyle = SLITHER_CANVAS_COLORS.arenaVoid;
  ctx.fillRect(0, 0, viewW, viewH);
}

function drawSnakeOnCanvas(
  ctx: CanvasRenderingContext2D,
  s: Snake,
  player: Snake | null,
  cam: Point,
  halfW: number,
  halfH: number,
  isSmooth: boolean,
): void {
  if (s.isDead || s.segments.length === 0) return;

  const head = s.segments[0];
  const maxSpan = s.segments.length * 11 + 60;
  if (
    head.x < cam.x - halfW - maxSpan ||
    head.x > cam.x + halfW + maxSpan ||
    head.y < cam.y - halfH - maxSpan ||
    head.y > cam.y + halfH + maxSpan
  ) {
    return;
  }

  const skin = getSkinById(s.skinId);
  const segmentStride = s.isRemote && isSmooth ? 2 : 1;
  const minX = cam.x - halfW - 24;
  const maxX = cam.x + halfW + 24;
  const minY = cam.y - halfH - 24;
  const maxY = cam.y + halfH + 24;

  for (let i = s.segments.length - 1; i >= 0; i -= segmentStride) {
    const seg = s.segments[i];
    if (seg.x < minX || seg.x > maxX || seg.y < minY || seg.y > maxY) continue;
    const radius = i === 0 ? 14 : Math.max(7, 13 - (i / s.segments.length) * 4);

    ctx.beginPath();
    ctx.arc(seg.x, seg.y, radius, 0, Math.PI * 2);
    ctx.fillStyle = skin.bodyColors[i % skin.bodyColors.length];
    ctx.fill();

    if (i % 3 === 0 || i === 0) {
      ctx.strokeStyle = SLITHER_CANVAS_COLORS.segmentStroke;
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
  }

  // Head
  ctx.save();
  ctx.translate(head.x, head.y);
  ctx.rotate(s.angle);

  ctx.beginPath();
  ctx.ellipse(0, 0, 16, 13, 0, 0, Math.PI * 2);
  ctx.fillStyle = skin.headColor;
  ctx.fill();
  ctx.strokeStyle = SLITHER_CANVAS_COLORS.headStroke;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Eyes
  ctx.fillStyle = SLITHER_CANVAS_COLORS.eyeWhite;
  ctx.beginPath();
  ctx.arc(5, -6, 4, 0, Math.PI * 2);
  ctx.arc(5, 6, 4, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = SLITHER_CANVAS_COLORS.eyePupil;
  ctx.beginPath();
  ctx.arc(6, -6, 2, 0, Math.PI * 2);
  ctx.arc(6, 6, 2, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();

  // Nameplate
  const displayName = s.name && s.name.length > 20 ? `${s.name.slice(0, 18)}…` : (s.name || 'Chiến Xà');
  ctx.font = 'bold 11px Inter, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = SLITHER_CANVAS_COLORS.nameShadow;
  ctx.fillText(displayName, head.x + 1, head.y - 19);
  ctx.fillStyle = s === player ? SLITHER_CANVAS_COLORS.namePlayer : SLITHER_CANVAS_COLORS.nameOther;
  ctx.fillText(displayName, head.x, head.y - 20);
}

export function renderSlitherFrame(
  ctx: CanvasRenderingContext2D,
  params: SlitherRenderFrameParams,
): void {
  const {
    viewW,
    viewH,
    camera,
    zoom,
    quality,
    player,
    bots,
    remoteSnakes,
    allActiveSnakes,
    foods,
    nowMs = Date.now(),
  } = params;

  const halfW = viewW / 2 / zoom;
  const halfH = viewH / 2 / zoom;
  const clamped = clampViewportToWorld(camera.x, camera.y, WORLD_SIZE, viewW, viewH, zoom);
  camera.x = clamped.x;
  camera.y = clamped.y;

  renderSlitherIdleCanvas(ctx, viewW, viewH);
  const isSmooth = quality === 'smooth';

  ctx.save();
  ctx.translate(viewW / 2, viewH / 2);
  ctx.scale(zoom, zoom);
  ctx.translate(-camera.x, -camera.y);

  // Arena Floor & Grid
  if (!meadowPattern && meadowFloor && meadowFloor.complete && meadowFloor.naturalWidth > 0) {
    meadowPattern = ctx.createPattern(meadowFloor, 'repeat');
  }
  ctx.fillStyle = meadowPattern || SLITHER_CANVAS_COLORS.meadowFallback;
  ctx.fillRect(0, 0, WORLD_SIZE, WORLD_SIZE);
  ctx.fillStyle = SLITHER_CANVAS_COLORS.meadowOverlay;
  ctx.fillRect(0, 0, WORLD_SIZE, WORLD_SIZE);

  ctx.strokeStyle = SLITHER_CANVAS_COLORS.gridStroke;
  ctx.lineWidth = 1;
  const gridSize = isSmooth ? 140 : 80;
  const clipLeft = Math.max(0, Math.floor(Math.max(0, camera.x - halfW) / gridSize) * gridSize);
  const clipRight = Math.min(WORLD_SIZE, camera.x + halfW);
  const clipTop = Math.max(0, Math.floor(Math.max(0, camera.y - halfH) / gridSize) * gridSize);
  const clipBottom = Math.min(WORLD_SIZE, camera.y + halfH);

  ctx.beginPath();
  for (let x = clipLeft; x <= clipRight; x += gridSize) {
    ctx.moveTo(x, clipTop);
    ctx.lineTo(x, clipBottom);
  }
  for (let y = clipTop; y <= clipBottom; y += gridSize) {
    ctx.moveTo(clipLeft, y);
    ctx.lineTo(clipRight, y);
  }
  ctx.stroke();

  // World Boundary Neon Border
  ctx.strokeStyle = SLITHER_CANVAS_COLORS.borderCore;
  ctx.lineWidth = 8;
  ctx.strokeRect(0, 0, WORLD_SIZE, WORLD_SIZE);
  ctx.strokeStyle = SLITHER_CANVAS_COLORS.borderGlow;
  ctx.lineWidth = 24;
  ctx.strokeRect(0, 0, WORLD_SIZE, WORLD_SIZE);

  // Edge Danger Warning Pulse
  if (player && !player.isDead) {
    const wallProx = getWallProximity({ x: player.x, y: player.y }, WORLD_SIZE, 180);
    if (wallProx.isNear) {
      ctx.save();
      const pulse = (Math.sin(nowMs / 120) + 1) * 0.5;
      ctx.strokeStyle = `rgba(239, 68, 68, ${0.4 + wallProx.dangerIntensity * 0.4 * pulse})`;
      ctx.lineWidth = 14 + wallProx.dangerIntensity * 18 * pulse;
      ctx.strokeRect(0, 0, WORLD_SIZE, WORLD_SIZE);
      ctx.restore();
    }
  }

  // Batched Food Rendering by color
  const foodBuckets: Record<string, FoodPellet[]> = {};
  for (let i = 0; i < foods.length; i++) {
    const f = foods[i];
    if (
      f.x < camera.x - halfW - 25 ||
      f.x > camera.x + halfW + 25 ||
      f.y < camera.y - halfH - 25 ||
      f.y > camera.y + halfH + 25
    ) {
      continue;
    }
    (foodBuckets[f.color] ||= []).push(f);
  }

  for (const [color, bucket] of Object.entries(foodBuckets)) {
    ctx.fillStyle = color;
    ctx.beginPath();
    for (let i = 0; i < bucket.length; i++) {
      const f = bucket[i];
      ctx.moveTo(f.x + f.radius, f.y);
      ctx.arc(f.x, f.y, f.radius, 0, Math.PI * 2);
    }
    ctx.fill();
  }

  // Snakes
  bots.forEach((b) => drawSnakeOnCanvas(ctx, b, player, camera, halfW, halfH, isSmooth));
  remoteSnakes.forEach((r) => drawSnakeOnCanvas(ctx, r, player, camera, halfW, halfH, isSmooth));
  if (player && !player.isDead) {
    drawSnakeOnCanvas(ctx, player, player, camera, halfW, halfH, isSmooth);
  }

  ctx.restore();

  // Screen-Space Directional Compass for off-screen remote players
  const cx = viewW / 2;
  const cy = viewH / 2;
  remoteSnakes.forEach((remote) => {
    if (remote.isDead) return;
    const screenX = cx + (remote.x - camera.x) * zoom;
    const screenY = cy + (remote.y - camera.y) * zoom;
    const compass = computeOffScreenCompassPosition(screenX, screenY, viewW, viewH, 48);
    if (!compass) return;

    const distMeters = Math.max(1, Math.round(Math.hypot(remote.x - camera.x, remote.y - camera.y) / 35));

    ctx.save();
    ctx.translate(compass.clampX, compass.clampY);
    ctx.rotate(compass.angle);
    ctx.fillStyle = SLITHER_CANVAS_COLORS.compassArrow;
    ctx.beginPath();
    ctx.moveTo(10, 0);
    ctx.lineTo(-6, -6);
    ctx.lineTo(-3, 0);
    ctx.lineTo(-6, 6);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.translate(compass.clampX, compass.clampY);
    ctx.font = 'bold 10px Inter, sans-serif';
    const tag = `${remote.name.slice(0, 10)} (${distMeters}m)`;
    const textW = ctx.measureText(tag).width;
    ctx.fillStyle = SLITHER_CANVAS_COLORS.compassTagBg;
    ctx.fillRect(-textW / 2 - 4, 10, textW + 8, 16);
    ctx.strokeStyle = SLITHER_CANVAS_COLORS.compassTagBorder;
    ctx.lineWidth = 1;
    ctx.strokeRect(-textW / 2 - 4, 10, textW + 8, 16);
    ctx.fillStyle = SLITHER_CANVAS_COLORS.compassTagText;
    ctx.textAlign = 'center';
    ctx.fillText(tag, 0, 22);
    ctx.restore();
  });

  // Mini-map radar (bottom-left)
  const mapSize = 110;
  const mapX = 20;
  const mapY = viewH - mapSize - 20;

  ctx.fillStyle = SLITHER_CANVAS_COLORS.minimapBg;
  ctx.strokeStyle = SLITHER_CANVAS_COLORS.minimapBorder;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(mapX + mapSize / 2, mapY + mapSize / 2, mapSize / 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  const scale = mapSize / WORLD_SIZE;
  allActiveSnakes.forEach((s) => {
    const dotX = mapX + s.x * scale;
    const dotY = mapY + s.y * scale;
    ctx.fillStyle =
      s === player
        ? SLITHER_CANVAS_COLORS.minimapPlayer
        : s.isBot
          ? SLITHER_CANVAS_COLORS.minimapBot
          : SLITHER_CANVAS_COLORS.minimapRemote;
    ctx.beginPath();
    ctx.arc(dotX, dotY, s === player ? 3.5 : 2, 0, Math.PI * 2);
    ctx.fill();
  });
}
