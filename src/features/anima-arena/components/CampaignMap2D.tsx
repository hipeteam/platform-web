import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Box, Button, IconButton, Typography } from '@mui/material';
import {
  Add as ZoomInIcon,
  Remove as ZoomOutIcon,
  Lock as LockIcon,
  MyLocation as RecenterIcon,
  Star as StarIcon,
} from '@mui/icons-material';
import type { CampaignMapNode } from './CampaignIslandMap';
import { GROUND_DIFF_URL, type GroundKind } from '../services/groundAssets';

interface CampaignMap2DProps {
  nodes: CampaignMapNode[];
  selectedNodeId: number;
  unlockedThroughId: number;
  onSelectNode: (nodeId: number) => void;
}

type Biome = 'forest' | 'meadow' | 'ocean' | 'volcano' | 'thunder' | 'void';

interface IslandSpec {
  id: number;
  name: string;
  from: number;
  to: number;
  x: number;
  y: number;
  w: number;
  h: number;
  side: 'left' | 'right';
  tex: GroundKind;
  tint: string;
  biome: Biome;
}

const WORLD = { w: 760, h: 3180 };
const ZOOM_MIN = 0.7;
const ZOOM_MAX = 1.7;
const ZOOM_DEFAULT = 1;
const MIN_READABLE_SCALE = 0.9;
const NODE_SIZE = 64;

const BIOME_CAPTION: Record<Biome, string> = {
  forest: 'Rừng',
  meadow: 'Đồng',
  ocean: 'Biển',
  volcano: 'Núi lửa',
  thunder: 'Sấm',
  void: 'Hư không',
};

const ISLAND_META: Omit<IslandSpec, 'id' | 'from' | 'to' | 'x' | 'y' | 'w' | 'h'>[] = [
  { name: 'Bìa rừng', side: 'left', tex: 'moss', tint: '#86efac', biome: 'forest' },
  { name: 'Đồng gió', side: 'right', tex: 'path', tint: '#bbf7d0', biome: 'meadow' },
  { name: 'Vịnh san hô', side: 'left', tex: 'sand', tint: '#7dd3fc', biome: 'ocean' },
  { name: 'Hỏa sơn', side: 'right', tex: 'lava', tint: '#fdba74', biome: 'volcano' },
  { name: 'Rừng sấm', side: 'left', tex: 'pebble', tint: '#fde68a', biome: 'thunder' },
  { name: 'Tâm mộc', side: 'right', tex: 'moss', tint: '#4ade80', biome: 'forest' },
  { name: 'Cung lạnh', side: 'left', tex: 'sand', tint: '#a5f3fc', biome: 'ocean' },
  { name: 'Đỉnh gió', side: 'right', tex: 'path', tint: '#bef264', biome: 'meadow' },
  { name: 'Sương tím', side: 'left', tex: 'pebble', tint: '#d8b4fe', biome: 'void' },
  { name: 'Hư không', side: 'right', tex: 'pebble', tint: '#c4b5fd', biome: 'void' },
];

const ISLAND_W = 318;
const ISLAND_H = 268;
const ISLAND_STEP = 292;

const ISLANDS: IslandSpec[] = ISLAND_META.map((meta, i) => ({
  ...meta,
  id: i,
  from: i * 3,
  to: i * 3 + 2,
  x: meta.side === 'left' ? 24 : 418,
  y: WORLD.h - 64 - ISLAND_H - i * ISLAND_STEP,
  w: ISLAND_W,
  h: ISLAND_H,
}));

const LAND_SHAPE: Record<Biome, string> = {
  forest: '63% 37% 58% 42% / 48% 62% 38% 52%',
  meadow: '48% 52% 46% 54% / 38% 42% 58% 62%',
  ocean: '50% 50% 52% 48% / 46% 54% 48% 52%',
  volcano: '46% 54% 38% 62% / 22% 28% 72% 78%',
  thunder: '58% 42% 64% 36% / 44% 56% 40% 60%',
  void: '40% 60% 35% 65% / 55% 35% 60% 45%',
};

function nodeWorldPos(nodeId: number): { x: number; y: number; side: 'left' | 'right' } {
  const island = ISLANDS.find((isle) => nodeId >= isle.from && nodeId <= isle.to) ?? ISLANDS[0];
  const k = nodeId - island.from;
  const inward = island.side === 'left' ? 1 : -1;
  return {
    x: island.x + island.w * (island.side === 'left' ? 0.4 : 0.6) + inward * (k - 1) * 10,
    y: island.y + island.h - 58 - k * 78,
    side: island.side,
  };
}

function withWaterBridges(points: { x: number; y: number }[]): { x: number; y: number }[] {
  const out: { x: number; y: number }[] = [];
  points.forEach((point, i) => {
    out.push(point);
    const next = points[i + 1];
    if (!next) return;
    if (Math.abs(next.x - point.x) < 90) return;
    out.push({
      x: WORLD.w / 2 + (point.x < next.x ? -18 : 18),
      y: (point.y + next.y) / 2,
    });
  });
  return out;
}

function catmullRomPath(points: { x: number; y: number }[]): string {
  if (points.length === 0) return '';
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
  let d = `M ${points[0].x} ${points[0].y}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i - 1] ?? points[i];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[i + 2] ?? p2;
    const wide = Math.abs(p2.x - p1.x) > 80 ? 1.25 : 0.9;
    const c1x = p1.x + ((p2.x - p0.x) * wide) / 6;
    const c1y = p1.y + ((p2.y - p0.y) * wide) / 6;
    const c2x = p2.x - ((p3.x - p1.x) * wide) / 6;
    const c2y = p2.y - ((p3.y - p1.y) * wide) / 6;
    d += ` C ${c1x.toFixed(1)} ${c1y.toFixed(1)}, ${c2x.toFixed(1)} ${c2y.toFixed(1)}, ${p2.x} ${p2.y}`;
  }
  return d;
}

function Tree({ left, top, size, leaf }: { left: number; top: number; size: number; leaf: string }) {
  return (
    <Box sx={{ position: 'absolute', left, top, width: size, height: size * 1.45, pointerEvents: 'none' }}>
      <Box
        sx={{
          position: 'absolute',
          left: '42%',
          bottom: 0,
          width: '16%',
          height: '42%',
          backgroundImage: `url(${GROUND_DIFF_URL.bark})`,
          backgroundSize: 'cover',
          clipPath: 'polygon(28% 0, 72% 0, 92% 100%, 8% 100%)',
        }}
      />
      {[
        { l: '6%', t: '4%', w: '62%', h: '48%' },
        { l: '38%', t: '0%', w: '58%', h: '44%' },
        { l: '18%', t: '22%', w: '70%', h: '46%' },
      ].map((clump, i) => (
        <Box
          key={i}
          sx={{
            position: 'absolute',
            left: clump.l,
            top: clump.t,
            width: clump.w,
            height: clump.h,
            backgroundImage: `linear-gradient(180deg, ${leaf}66, transparent 75%), url(${GROUND_DIFF_URL.leaf})`,
            backgroundSize: 'cover',
            clipPath: 'polygon(18% 8%, 48% 0, 82% 10%, 100% 42%, 78% 88%, 46% 100%, 12% 86%, 0 44%)',
            boxShadow: '0 4px 8px rgba(0,20,8,0.22)',
          }}
        />
      ))}
    </Box>
  );
}

function IslandArt({ isle }: { isle: IslandSpec }) {
  const leaf = isle.biome === 'thunder' ? '#4d7c0f' : isle.biome === 'meadow' ? '#84cc16' : '#166534';
  const showReef = isle.biome === 'ocean' || isle.biome === 'meadow' || isle.biome === 'forest';
  return (
    <Box sx={{ position: 'absolute', left: isle.x, top: isle.y, width: isle.w, height: isle.h, pointerEvents: 'none' }}>
      <Box
        sx={{
          position: 'absolute',
          inset: '-6% -8% -4% -8%',
          borderRadius: '46%',
          bgcolor: isle.tint,
          opacity: 0.18,
          filter: 'blur(18px)',
        }}
      />
      <Box
        sx={{
          position: 'absolute',
          left: '12%',
          top: '62%',
          width: '76%',
          height: '34%',
          borderRadius: '50%',
          bgcolor: isle.biome === 'void' ? 'rgba(40, 12, 64, 0.4)' : 'rgba(6, 28, 44, 0.32)',
          filter: 'blur(16px)',
        }}
      />
      {showReef && (
        <Box
          sx={{
            position: 'absolute',
            inset: isle.biome === 'ocean' ? '-10% -8% -2% -8%' : '-4% -3% 2% -3%',
            borderRadius: LAND_SHAPE[isle.biome],
            backgroundImage: `url(${GROUND_DIFF_URL.sand})`,
            backgroundSize: '200px 200px',
            opacity: isle.biome === 'ocean' ? 0.92 : 0.4,
          }}
        />
      )}
      <Box
        sx={{
          position: 'absolute',
          inset: isle.biome === 'ocean' ? '14% 16% 18% 16%' : '8% 10% 12% 9%',
          borderRadius: LAND_SHAPE[isle.biome],
          backgroundImage: `linear-gradient(180deg, ${isle.tint}55, rgba(255,255,255,0.06) 40%, rgba(8,16,12,0.16)), url(${GROUND_DIFF_URL[isle.tex]})`,
          backgroundSize: 'cover, 150px 150px',
          boxShadow: 'inset 0 12px 16px rgba(255,255,255,0.16), inset 0 -14px 18px rgba(0,0,0,0.14)',
        }}
      />
      {isle.biome === 'forest' && (
        <>
          <Tree left={isle.w * 0.1} top={isle.h * 0.18} size={44} leaf={leaf} />
          <Tree left={isle.w * 0.2} top={isle.h * 0.08} size={36} leaf={leaf} />
          <Tree left={isle.w * 0.7} top={isle.h * 0.1} size={48} leaf={leaf} />
          <Tree left={isle.w * 0.78} top={isle.h * 0.26} size={32} leaf={leaf} />
        </>
      )}
      {isle.biome === 'meadow' && (
        <>
          <Tree left={isle.w * 0.14} top={isle.h * 0.22} size={28} leaf={leaf} />
          <Tree left={isle.w * 0.74} top={isle.h * 0.18} size={30} leaf={leaf} />
          {[0, 1, 2, 3, 4].map((i) => (
            <Box
              key={i}
              sx={{
                position: 'absolute',
                left: 40 + i * 44,
                top: 52 + (i % 2) * 18,
                width: 16,
                height: 12,
                backgroundImage: `url(${GROUND_DIFF_URL.leaf})`,
                backgroundSize: 'cover',
                clipPath: 'polygon(50% 0, 88% 38%, 72% 100%, 28% 100%, 12% 38%)',
                opacity: 0.9,
              }}
            />
          ))}
        </>
      )}
      {isle.biome === 'ocean' && (
        <>
          <Box
            sx={{
              position: 'absolute',
              left: '28%',
              top: '26%',
              width: '44%',
              height: '34%',
              clipPath: 'polygon(12% 42%, 28% 8%, 62% 0, 92% 22%, 100% 58%, 78% 92%, 38% 100%, 4% 74%)',
              backgroundImage: `url(${GROUND_DIFF_URL.water})`,
              backgroundSize: 'cover',
              boxShadow: 'inset 0 0 10px rgba(12,74,110,0.45)',
            }}
          />
        </>
      )}
      {isle.biome === 'volcano' && (
        <Box
          sx={{
            position: 'absolute',
            left: '32%',
            top: '6%',
            width: '36%',
            height: '40%',
            clipPath: 'polygon(50% 0%, 92% 100%, 8% 100%)',
            backgroundImage: `linear-gradient(180deg, #fb923c, transparent 55%), url(${GROUND_DIFF_URL.dirt})`,
            backgroundSize: 'cover',
            boxShadow: '0 0 22px rgba(249,115,22,0.45)',
          }}
        />
      )}
      {isle.biome === 'thunder' && (
        <>
          <Tree left={isle.w * 0.12} top={isle.h * 0.16} size={34} leaf={leaf} />
          <Tree left={isle.w * 0.72} top={isle.h * 0.12} size={38} leaf={leaf} />
          {[0, 1, 2].map((i) => (
            <Box
              key={i}
              sx={{
                position: 'absolute',
                left: 70 + i * 70,
                top: 36 + (i % 2) * 20,
                width: 3,
                height: 22,
                bgcolor: '#facc15',
                transform: `rotate(${i * 18 - 12}deg)`,
                opacity: 0.85,
                boxShadow: '0 0 8px #fde047',
              }}
            />
          ))}
        </>
      )}
      {isle.biome === 'void' && (
        <>
          {[0, 1, 2].map((i) => (
            <Box
              key={i}
              sx={{
                position: 'absolute',
                left: 54 + i * 72,
                top: 28 + (i % 2) * 16,
                width: 16,
                height: 22,
                clipPath: 'polygon(50% 0%, 100% 50%, 50% 100%, 0 50%)',
                bgcolor: i === 1 ? '#c4b5fd' : '#a855f7',
                boxShadow: '0 0 12px rgba(168,85,247,0.7)',
              }}
            />
          ))}
          <Box
            sx={{
              position: 'absolute',
              inset: '18% 20% 28% 20%',
              borderRadius: '50%',
              bgcolor: 'rgba(88, 28, 135, 0.28)',
              filter: 'blur(8px)',
            }}
          />
        </>
      )}
      <Box
        sx={{
          position: 'absolute',
          left: isle.side === 'left' ? 10 : 'auto',
          right: isle.side === 'right' ? 10 : 'auto',
          top: 8,
          px: 1.1,
          py: 0.4,
          borderRadius: 2,
          bgcolor: 'rgba(255,252,245,0.94)',
          boxShadow: '0 4px 10px rgba(0,0,0,0.12)',
          borderLeft: `4px solid ${isle.tint}`,
        }}
      >
        <Typography component="span" sx={{ display: 'block', color: '#0f172a', fontWeight: 900, fontSize: 15, lineHeight: 1.15 }}>
          {isle.name}
        </Typography>
        <Typography component="span" sx={{ display: 'block', color: '#475569', fontWeight: 800, fontSize: 11 }}>
          {BIOME_CAPTION[isle.biome]} · ải {isle.from + 1}–{isle.to + 1}
        </Typography>
      </Box>
    </Box>
  );
}

export const CampaignMap2D: React.FC<CampaignMap2DProps> = ({
  nodes,
  selectedNodeId,
  unlockedThroughId,
  onSelectNode,
}) => {
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const [fitScale, setFitScale] = useState(1);
  const [zoom, setZoom] = useState(ZOOM_DEFAULT);
  const scale = Math.min(1.35, Math.max(MIN_READABLE_SCALE, fitScale * zoom));
  const scaleRef = useRef(scale);
  const zoomRef = useRef(zoom);
  scaleRef.current = scale;
  zoomRef.current = zoom;
  const pendingScroll = useRef<{ worldY: number; originY: number } | null>(null);
  const dragRef = useRef({ active: false, moved: false, lastY: 0, lastX: 0 });

  const points = useMemo(
    () => nodes.map((node) => ({ id: node.id, ...nodeWorldPos(node.id), kind: node.kind })),
    [nodes]
  );
  const pathD = useMemo(() => catmullRomPath(withWaterBridges(points)), [points]);
  const unlockedPathD = useMemo(
    () => catmullRomPath(withWaterBridges(points.filter((p) => p.id <= unlockedThroughId))),
    [points, unlockedThroughId]
  );

  const centerOn = useCallback((nodeId: number) => {
    const marker = viewportRef.current?.querySelector(`[data-stage="${nodeId}"]`);
    marker?.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }, []);

  const applyZoom = useCallback((nextZoom: number, originY: number) => {
    const el = viewportRef.current;
    if (!el) return;
    const clamped = Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, nextZoom));
    pendingScroll.current = {
      worldY: (el.scrollTop + originY) / scaleRef.current,
      originY,
    };
    setZoom(clamped);
  }, []);

  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const fit = () => {
      const fill = el.clientWidth / WORLD.w;
      setFitScale(el.clientWidth < 480 ? Math.max(fill, MIN_READABLE_SCALE) : fill);
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useLayoutEffect(() => {
    const el = viewportRef.current;
    const pending = pendingScroll.current;
    if (!el || !pending) return;
    el.scrollTop = pending.worldY * scale - pending.originY;
    pendingScroll.current = null;
  }, [scale]);

  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      const rect = el.getBoundingClientRect();
      const originY = event.clientY - rect.top;
      const factor = event.deltaY > 0 ? 0.9 : 1.11;
      applyZoom(zoomRef.current * factor, originY);
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [applyZoom]);

  useEffect(() => {
    const t = window.setTimeout(() => centerOn(unlockedThroughId), 80);
    return () => window.clearTimeout(t);
  }, [centerOn, unlockedThroughId]);

  return (
    <Box sx={{ position: 'relative', width: '100%', height: '100%', minHeight: { xs: 460, sm: 560 } }}>
    <Box
      ref={viewportRef}
      onPointerDown={(event) => {
        if ((event.target as HTMLElement).closest('button')) return;
        dragRef.current = { active: true, moved: false, lastY: event.clientY, lastX: event.clientX };
        (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
      }}
      onPointerMove={(event) => {
        if (!dragRef.current.active) return;
        const dy = event.clientY - dragRef.current.lastY;
        const dx = event.clientX - dragRef.current.lastX;
        if (Math.abs(dy) > 4 || Math.abs(dx) > 4) dragRef.current.moved = true;
        dragRef.current.lastY = event.clientY;
        dragRef.current.lastX = event.clientX;
        event.currentTarget.scrollTop -= dy;
        event.currentTarget.scrollLeft -= dx;
      }}
      onPointerUp={() => {
        dragRef.current.active = false;
      }}
      sx={{
        position: 'relative',
        width: '100%',
        height: '100%',
        overflowX: 'auto',
        overflowY: 'auto',
        overscrollBehavior: 'contain',
        cursor: 'grab',
        backgroundColor: '#4e9bb8',
        backgroundImage: `
          radial-gradient(ellipse at 20% 8%, rgba(255,255,255,0.28), transparent 42%),
          linear-gradient(180deg, #7ec8e8 0%, #3d8fb3 42%, #2b6d8a 100%),
          url(${GROUND_DIFF_URL.water})
        `,
        backgroundSize: '100% 100%, 100% 100%, 240px 240px',
        backgroundAttachment: 'local',
      }}
    >
      <Box sx={{ position: 'relative', width: WORLD.w * scale, height: WORLD.h * scale, mx: 'auto' }}>
        <Box
          sx={{
            position: 'absolute',
            left: 0,
            top: 0,
            width: WORLD.w,
            height: WORLD.h,
            transform: `scale(${scale})`,
            transformOrigin: 'top left',
          }}
        >
          {[0, 1, 2, 3, 4].map((c) => (
            <Box
              key={c}
              sx={{
                position: 'absolute',
                left: 40 + (c % 2) * 280,
                top: 120 + c * 620,
                width: 110 + (c % 3) * 20,
                height: 36,
                borderRadius: '50%',
                bgcolor: 'rgba(255,255,255,0.42)',
                filter: 'blur(1px)',
                pointerEvents: 'none',
              }}
            />
          ))}

          {ISLANDS.map((isle) => (
            <IslandArt key={isle.id} isle={isle} />
          ))}

          <svg
            width={WORLD.w}
            height={WORLD.h}
            viewBox={`0 0 ${WORLD.w} ${WORLD.h}`}
            style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
            aria-hidden
          >
            <path d={pathD} fill="none" stroke="rgba(120, 90, 50, 0.28)" strokeWidth={20} strokeLinecap="round" strokeLinejoin="round" />
            <path d={pathD} fill="none" stroke="#e7d5b3" strokeWidth={11} strokeLinecap="round" strokeLinejoin="round" />
            <path d={unlockedPathD} fill="none" stroke="#eab308" strokeWidth={7} strokeLinecap="round" strokeLinejoin="round" />
          </svg>

          {points.map((point) => {
            const node = nodes[point.id];
            const completed = point.id < unlockedThroughId;
            const current = point.id === unlockedThroughId;
            const locked = point.id > unlockedThroughId;
            const selected = point.id === selectedNodeId;
            const boss = node?.kind === 'boss' || node?.kind === 'final';
            const ring = completed ? '#facc15' : current ? '#4ade80' : boss && !locked ? '#f87171' : '#94a3b8';
            return (
              <Box
                key={point.id}
                component="button"
                type="button"
                data-stage={point.id}
                aria-label={`${node?.shortLabel || `Ải ${point.id + 1}`}${locked ? ', khóa' : completed ? ', đã xong' : ', đang mở'}`}
                onClick={() => onSelectNode(point.id)}
                sx={{
                  position: 'absolute',
                  left: point.x - NODE_SIZE / 2,
                  top: point.y - NODE_SIZE / 2,
                  width: NODE_SIZE,
                  height: NODE_SIZE,
                  borderRadius: '50%',
                  border: `4px solid ${ring}`,
                  p: 0,
                  cursor: 'pointer',
                  bgcolor: locked ? '#e2e8f0' : completed ? '#fff7ed' : current ? '#ecfdf5' : '#fff1f2',
                  color: locked ? '#64748b' : '#1e293b',
                  boxShadow: selected
                    ? `0 0 0 5px ${ring}66, 0 8px 16px rgba(0,0,0,0.22)`
                    : '0 6px 12px rgba(0,0,0,0.2)',
                  fontWeight: 900,
                  fontSize: 16,
                  zIndex: selected ? 4 : 2,
                  animation: current ? 'stagePulse 1.8s ease-out infinite' : 'none',
                  '@keyframes stagePulse': {
                    '0%': { boxShadow: `0 0 0 0 ${ring}99` },
                    '100%': { boxShadow: `0 0 0 14px ${ring}00` },
                  },
                  '@media (prefers-reduced-motion: reduce)': { animation: 'none' },
                }}
              >
                {locked ? (
                  <LockIcon sx={{ fontSize: 20 }} />
                ) : completed ? (
                  <StarIcon sx={{ fontSize: 22, color: '#eab308' }} />
                ) : (
                  point.id + 1
                )}
                <Box
                  component="span"
                  sx={{
                    position: 'absolute',
                    left: '50%',
                    top: '108%',
                    transform: 'translateX(-50%)',
                    whiteSpace: 'nowrap',
                    fontSize: 13,
                    fontWeight: 800,
                    color: '#0f172a',
                    bgcolor: 'rgba(255,252,245,0.94)',
                    px: 0.8,
                    py: 0.2,
                    borderRadius: 1,
                    pointerEvents: 'none',
                    boxShadow: '0 2px 6px rgba(0,0,0,0.16)',
                  }}
                >
                  {node?.shortLabel || `Ải ${point.id + 1}`}
                  {completed ? '' : current ? ' · mới' : ''}
                </Box>
              </Box>
            );
          })}
        </Box>
      </Box>
    </Box>

      <Box
        sx={{
          position: 'absolute',
          right: 10,
          bottom: 10,
          zIndex: 5,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'flex-end',
          gap: 0.8,
        }}
      >
        <Box
          sx={{
            display: 'flex',
            flexDirection: 'column',
            bgcolor: 'rgba(255,252,245,0.94)',
            borderRadius: 2,
            boxShadow: '0 6px 14px rgba(0,0,0,0.16)',
            overflow: 'hidden',
          }}
        >
          <IconButton
            size="small"
            aria-label="Phóng to bản đồ"
            disabled={zoom >= ZOOM_MAX}
            onClick={() => {
              const el = viewportRef.current;
              applyZoom(zoom * 1.18, el ? el.clientHeight / 2 : 0);
            }}
            sx={{ color: '#334155', borderRadius: 0 }}
          >
            <ZoomInIcon />
          </IconButton>
          <IconButton
            size="small"
            aria-label="Thu nhỏ bản đồ"
            disabled={zoom <= ZOOM_MIN}
            onClick={() => {
              const el = viewportRef.current;
              applyZoom(zoom / 1.18, el ? el.clientHeight / 2 : 0);
            }}
            sx={{ color: '#334155', borderRadius: 0, borderTop: '1px solid rgba(15,23,42,0.08)' }}
          >
            <ZoomOutIcon />
          </IconButton>
        </Box>
        <Button
          size="small"
          startIcon={<RecenterIcon sx={{ fontSize: 16 }} />}
          onClick={() => centerOn(unlockedThroughId)}
          sx={{
            bgcolor: 'rgba(255,252,245,0.92)',
            color: '#334155',
            fontWeight: 800,
            textTransform: 'none',
            borderRadius: 2,
            boxShadow: '0 6px 14px rgba(0,0,0,0.16)',
            '&:hover': { bgcolor: '#fff' },
          }}
        >
          Ải đang mở
        </Button>
      </Box>
    </Box>
  );
};

export default CampaignMap2D;
