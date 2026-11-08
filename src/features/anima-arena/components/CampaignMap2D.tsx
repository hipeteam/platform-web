import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Box, IconButton, Typography } from '@mui/material';
import {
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

const WORLD_W = 1180;
const MIN_SCALE = 0.55;
const MAP_ZOOM_FACTOR = 0.86;
const NODE_SIZE = 64;

const ISLAND_META: Omit<IslandSpec, 'id' | 'from' | 'to' | 'x' | 'y' | 'w' | 'h'>[] = [
  { name: 'Bìa rừng', side: 'left', tex: 'moss', tint: '#86efac', biome: 'forest' },
  { name: 'Đồng gió', side: 'right', tex: 'path', tint: '#bbf7d0', biome: 'meadow' },
  { name: 'Vịnh san hô', side: 'left', tex: 'sand', tint: '#7dd3fc', biome: 'ocean' },
  { name: 'Hỏa sơn', side: 'right', tex: 'lava', tint: '#fdba74', biome: 'volcano' },
  { name: 'Rừng sấm', side: 'left', tex: 'rock', tint: '#94a3b8', biome: 'thunder' },
  { name: 'Tâm mộc', side: 'right', tex: 'moss', tint: '#4ade80', biome: 'forest' },
  { name: 'Cung lạnh', side: 'left', tex: 'sand', tint: '#a5f3fc', biome: 'ocean' },
  { name: 'Đỉnh gió', side: 'right', tex: 'path', tint: '#bef264', biome: 'meadow' },
  { name: 'Sương tím', side: 'left', tex: 'pebble', tint: '#d8b4fe', biome: 'void' },
  { name: 'Hư không', side: 'right', tex: 'pebble', tint: '#c4b5fd', biome: 'void' },
];

const ISLAND_W = 300;
const ISLAND_H = 360;
const EDGE = 40;
const GAP_X = (WORLD_W - EDGE * 2 - ISLAND_W * 3) / 2;
const STAGGER = 150;
const ROW_SPAN = ISLAND_H + STAGGER * 2;
const ROW_GAP = 90;
const MAP_PAD = 28;
const ROW_COUNT = Math.ceil(ISLAND_META.length / 3);
const WORLD = {
  w: WORLD_W,
  h: MAP_PAD * 2 + ROW_COUNT * ROW_SPAN + (ROW_COUNT - 1) * ROW_GAP,
};

function islandAnchor(index: number): { x: number; y: number; side: 'left' | 'right' } {
  const row = Math.floor(index / 3);
  const step = index % 3;
  const returning = row % 2 === 1;
  const column = (returning ? 2 - step : step) as 0 | 1 | 2;
  return {
    x: EDGE + column * (ISLAND_W + GAP_X),
    y: WORLD.h - MAP_PAD - ISLAND_H - row * (ROW_SPAN + ROW_GAP) - step * STAGGER,
    side: column === 2 ? 'right' : 'left',
  };
}

const ISLANDS: IslandSpec[] = ISLAND_META.map((meta, i) => {
  const anchor = islandAnchor(i);
  return {
    ...meta,
    id: i,
    from: i * 3,
    to: i * 3 + 2,
    side: anchor.side,
    x: anchor.x,
    y: anchor.y,
    w: ISLAND_W,
    h: ISLAND_H,
  };
});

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
  const islandIndex = Math.max(0, ISLANDS.indexOf(island));
  const k = Math.max(0, Math.min(2, nodeId - island.from));
  const returning = Math.floor(islandIndex / 3) % 2 === 1;
  const pad = 72;
  const x0 = returning ? island.x + island.w - pad : island.x + pad;
  const x2 = returning ? island.x + pad : island.x + island.w - pad;
  const x = k === 1 ? (x0 + x2) / 2 : k === 0 ? x0 : x2;
  const y = island.y + 250 - k * 85;
  return { x, y, side: island.side };
}

function smoothPath(points: { x: number; y: number }[]): string {
  if (points.length === 0) return '';
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
  let d = `M ${points[0].x} ${points[0].y}`;
  const tension = 0.22;
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i];
    const b = points[i + 1];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.hypot(dx, dy) || 1;
    if (Math.abs(dy) > 200) {
      const nx = -dy / len;
      const ny = dx / len;
      const midX = (a.x + b.x) / 2;
      const seaDir = WORLD.w / 2 - midX;
      const sign = Math.sign(nx * seaDir || seaDir) || 1;
      const bulge = 64 * sign;
      const c1x = a.x + dx * 0.35 + nx * bulge;
      const c1y = a.y + dy * 0.35 + ny * bulge;
      const c2x = b.x - dx * 0.35 + nx * bulge;
      const c2y = b.y - dy * 0.35 + ny * bulge;
      d += ` C ${c1x.toFixed(1)} ${c1y.toFixed(1)}, ${c2x.toFixed(1)} ${c2y.toFixed(1)}, ${b.x} ${b.y}`;
      continue;
    }
    const prev = points[i - 1] ?? { x: a.x * 2 - b.x, y: a.y * 2 - b.y };
    const next = points[i + 2] ?? { x: b.x * 2 - a.x, y: b.y * 2 - a.y };
    const c1x = a.x + (b.x - prev.x) * tension;
    const c1y = a.y + (b.y - prev.y) * tension;
    const c2x = b.x - (next.x - a.x) * tension;
    const c2y = b.y - (next.y - a.y) * tension;
    d += ` C ${c1x.toFixed(1)} ${c1y.toFixed(1)}, ${c2x.toFixed(1)} ${c2y.toFixed(1)}, ${b.x} ${b.y}`;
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

function BiomeLandmark({ isle }: { isle: IslandSpec }) {
  const position = {
    position: 'absolute' as const,
    left: isle.side === 'left' ? '4%' : 'auto',
    right: isle.side === 'right' ? '4%' : 'auto',
    top: '42%',
    width: 82,
    height: 92,
    opacity: 0.88,
    filter: 'drop-shadow(0 3px 4px rgba(15,23,42,0.45))',
    pointerEvents: 'none' as const,
  };

  if (isle.biome === 'meadow') {
    return (
      <Box sx={position} aria-hidden="true">
        <svg viewBox="0 0 82 92" width="100%" height="100%">
          <path d="M41 38v48" stroke="#713f12" strokeWidth="5" strokeLinecap="round" />
          <circle cx="41" cy="32" r="5" fill="#fef3c7" stroke="#854d0e" strokeWidth="2" />
          {[0, 1, 2, 3].map((blade) => (
            <path
              key={blade}
              d="M41 30 Q35 11 39 4 Q44 10 43 29Z"
              fill={blade % 2 ? '#a3e635' : '#fef08a'}
              stroke="#4d7c0f"
              strokeWidth="1.5"
              transform={`rotate(${blade * 90} 41 32)`}
            />
          ))}
          <path d="M31 86h20" stroke="#365314" strokeWidth="4" strokeLinecap="round" />
          <path d="M13 74q8-10 16 0M57 69q7-9 13 0" fill="none" stroke="#ecfccb" strokeWidth="3" strokeLinecap="round" />
        </svg>
      </Box>
    );
  }

  if (isle.biome === 'ocean') {
    return (
      <Box sx={position} aria-hidden="true">
        <svg viewBox="0 0 82 92" width="100%" height="100%">
          <path d="M40 86V57m0 15-13-13m13 6 14-16m-14 6-2-20m-11 37-10-9m38 0 11-11" fill="none" stroke="#fb7185" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M20 86h42" stroke="#fde68a" strokeWidth="4" strokeLinecap="round" />
          <path d="M19 36c-8-7-2-17 5-10 7-7 13 3 5 10l-5 5z" fill="#fff7ed" stroke="#f59e0b" strokeWidth="2" />
          <circle cx="61" cy="27" r="4" fill="#bae6fd" />
          <circle cx="68" cy="16" r="2.5" fill="#e0f2fe" />
        </svg>
      </Box>
    );
  }

  if (isle.biome === 'volcano') {
    return (
      <Box sx={position} aria-hidden="true">
        <svg viewBox="0 0 82 92" width="100%" height="100%">
          <path d="m8 83 24-47 9 15 10-23 24 55Z" fill="#57534e" stroke="#292524" strokeWidth="3" strokeLinejoin="round" />
          <path d="m31 44 10 14 10-19 8 30-13-8-8 15-12-18Z" fill="#fb923c" stroke="#facc15" strokeWidth="2" strokeLinejoin="round" />
          <path d="M29 30q-8-7 0-12m9 7q-5-9 3-15m8 17q-3-8 4-12" fill="none" stroke="#cbd5e1" strokeWidth="4" strokeLinecap="round" opacity="0.75" />
        </svg>
      </Box>
    );
  }

  if (isle.biome === 'thunder') {
    return (
      <Box sx={position} aria-hidden="true">
        <svg viewBox="0 0 82 92" width="100%" height="100%">
          <path d="m13 83 16-49 12 17 10-37 20 69Z" fill="#475569" stroke="#cbd5e1" strokeWidth="2.5" strokeLinejoin="round" />
          <path d="m52 13-17 37h12l-8 25 25-39H51l8-23Z" fill="#fde047" stroke="#fef9c3" strokeWidth="2" strokeLinejoin="round" />
          <path d="M9 86h65" stroke="#94a3b8" strokeWidth="4" strokeLinecap="round" />
        </svg>
      </Box>
    );
  }

  if (isle.biome === 'void') {
    return (
      <Box sx={position} aria-hidden="true">
        <svg viewBox="0 0 82 92" width="100%" height="100%">
          <path d="M17 66 39 28l25 31-30 10Z" fill="none" stroke="#c4b5fd" strokeWidth="2" opacity="0.8" />
          <circle cx="17" cy="66" r="4" fill="#f5d0fe" />
          <circle cx="39" cy="28" r="5" fill="#e9d5ff" />
          <circle cx="64" cy="59" r="4" fill="#a5f3fc" />
          <circle cx="34" cy="69" r="3" fill="#fef08a" />
          <path d="m62 16 2 6 6 2-6 2-2 6-2-6-6-2 6-2Z" fill="#fff" />
        </svg>
      </Box>
    );
  }

  return null;
}

function IslandArt({ isle }: { isle: IslandSpec }) {
  const leaf = isle.biome === 'thunder' ? '#365314' : isle.biome === 'meadow' ? '#84cc16' : '#166534';
  const showReef = isle.biome === 'ocean';
  const inland = isle.side === 'left';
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
          backgroundImage: `linear-gradient(165deg, rgba(255,255,255,0.42), ${isle.tint}99 38%, rgba(15,23,42,0.18)), url(${GROUND_DIFF_URL[isle.tex]})`,
          backgroundSize: 'cover, 150px 150px',
          boxShadow: 'inset 0 12px 16px rgba(255,255,255,0.16), inset 0 -14px 18px rgba(0,0,0,0.14)',
        }}
      />
      <BiomeLandmark isle={isle} />
      {isle.id === 0 && (
        <>
          <Tree left={inland ? 18 : isle.w * 0.48} top={isle.h * 0.18} size={78} leaf={leaf} />
          <Tree left={inland ? 78 : isle.w * 0.62} top={isle.h * 0.42} size={52} leaf="#14532d" />
        </>
      )}
      {isle.id === 1 &&
        ['#f472b6', '#facc15', '#f8fafc', '#fb7185', '#86efac', '#c4b5fd'].map((color, i) => (
          <Box
            key={color}
            sx={{
              position: 'absolute',
              left: (inland ? 28 : isle.w * 0.5) + (i % 3) * 36,
              top: 90 + Math.floor(i / 3) * 48,
              width: 18,
              height: 18,
              borderRadius: '50% 50% 50% 0',
              bgcolor: color,
              transform: 'rotate(-45deg)',
              boxShadow: '0 8px 0 2px #4d7c0f',
            }}
          />
        ))}
      {isle.id === 2 && (
        <>
          <Box
            sx={{
              position: 'absolute',
              left: inland ? '8%' : '46%',
              top: '28%',
              width: '40%',
              height: '36%',
              borderRadius: '46%',
              backgroundImage: `url(${GROUND_DIFF_URL.water})`,
              backgroundSize: 'cover',
              boxShadow: 'inset 0 0 14px rgba(12,74,110,0.55)',
            }}
          />
          <Tree left={inland ? isle.w * 0.08 : isle.w * 0.52} top={isle.h * 0.48} size={64} leaf="#15803d" />
        </>
      )}
      {isle.id === 3 && (
        <Box
          sx={{
            position: 'absolute',
            left: inland ? '6%' : '48%',
            top: '12%',
            width: '42%',
            height: '58%',
            clipPath: 'polygon(50% 0%, 100% 78%, 82% 100%, 18% 100%, 0 78%)',
            backgroundImage: `linear-gradient(180deg, #fed7aa 0%, #ea580c 28%, #7c2d12 46%, #44403c 47%), url(${GROUND_DIFF_URL.lava})`,
            backgroundSize: 'cover',
            boxShadow: '0 0 22px rgba(249,115,22,0.55)',
          }}
        />
      )}
      {isle.id === 4 && (
        <>
          <Box
            sx={{
              position: 'absolute',
              inset: '18% 8% 16% 8%',
              borderRadius: LAND_SHAPE.thunder,
              bgcolor: 'rgba(15, 23, 42, 0.45)',
            }}
          />
          <Box
            sx={{
              position: 'absolute',
              left: inland ? 16 : isle.w * 0.5,
              top: 36,
              width: 132,
              height: 64,
              borderRadius: '50%',
              bgcolor: '#0f172a',
              boxShadow: '0 12px 0 #334155',
            }}
          />
          <Box
            sx={{
              position: 'absolute',
              left: inland ? 58 : isle.w * 0.58,
              top: 78,
              width: 18,
              height: 92,
              bgcolor: '#facc15',
              clipPath: 'polygon(40% 0, 100% 0, 62% 42%, 100% 42%, 20% 100%, 48% 52%, 8% 52%)',
              filter: 'drop-shadow(0 0 8px #fde047)',
            }}
          />
          <Tree left={inland ? 8 : isle.w * 0.46} top={isle.h * 0.48} size={58} leaf="#365314" />
        </>
      )}
      {isle.id === 5 && (
        <>
          <Box
            sx={{
              position: 'absolute',
              left: inland ? 12 : isle.w * 0.46,
              top: 28,
              width: 128,
              height: 150,
              borderRadius: '70px 70px 40px 40px',
              bgcolor: '#14532d',
              boxShadow: 'inset -16px -18px 0 #052e16, 0 8px 0 #166534',
            }}
          />
          <Box
            sx={{
              position: 'absolute',
              left: inland ? 64 : isle.w * 0.62,
              top: 150,
              width: 22,
              height: 70,
              borderRadius: 1,
              bgcolor: '#78350f',
            }}
          />
          {[0, 1, 2, 3].map((i) => (
            <Box
              key={i}
              sx={{
                position: 'absolute',
                left: (inland ? 24 : isle.w * 0.5) + i * 22,
                top: isle.h * 0.62,
                width: 18,
                height: 14,
                borderRadius: '40%',
                bgcolor: '#78716c',
              }}
            />
          ))}
        </>
      )}
      {isle.id === 6 && (
        <>
          <Box
            sx={{
              position: 'absolute',
              left: inland ? '10%' : '50%',
              top: '32%',
              width: '36%',
              height: '28%',
              borderRadius: '50%',
              bgcolor: '#f0f9ff',
              boxShadow: 'inset 0 0 0 8px #7dd3fc, 0 0 16px rgba(224,242,254,0.8)',
            }}
          />
          {[0, 1, 2].map((i) => (
            <Box
              key={i}
              sx={{
                position: 'absolute',
                left: (inland ? 36 : isle.w * 0.55) + i * 28,
                top: 150 + (i % 2) * 18,
                width: 18,
                height: 36,
                clipPath: 'polygon(50% 0, 100% 100%, 0 100%)',
                bgcolor: i === 1 ? '#ffffff' : '#bae6fd',
              }}
            />
          ))}
        </>
      )}
      {isle.id === 7 && (
        <>
          <Box sx={{ position: 'absolute', left: inland ? 36 : isle.w * 0.58, top: 70, width: 6, height: 120, bgcolor: '#a16207' }} />
          {[0, 1, 2].map((i) => (
            <Box
              key={i}
              sx={{
                position: 'absolute',
                left: inland ? 42 : isle.w * 0.6,
                top: 74 + i * 28,
                width: 70,
                height: 16,
                bgcolor: i === 1 ? '#fef08a' : '#84cc16',
                clipPath: 'polygon(0 0, 100% 50%, 0 100%)',
              }}
            />
          ))}
        </>
      )}
      {isle.id === 8 && (
        <>
          <Box sx={{ position: 'absolute', left: inland ? 28 : isle.w * 0.52, top: 90, width: 16, height: 110, bgcolor: '#6d28d9', borderRadius: 1 }} />
          <Box sx={{ position: 'absolute', left: inland ? 108 : isle.w * 0.72, top: 90, width: 16, height: 110, bgcolor: '#6d28d9', borderRadius: 1 }} />
          <Box sx={{ position: 'absolute', left: inland ? 24 : isle.w * 0.5, top: 78, width: 104, height: 16, bgcolor: '#7c3aed', borderRadius: 1 }} />
        </>
      )}
      {isle.id === 9 && (
        <Box
          sx={{
            position: 'absolute',
            left: inland ? 24 : isle.w * 0.48,
            top: 80,
            width: 110,
            height: 110,
            borderRadius: '50%',
            border: '14px solid #c4b5fd',
            boxShadow: '0 0 18px rgba(167,139,250,0.8), inset 0 0 0 18px #1e1b4b',
          }}
        />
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
  const scale = Math.max(MIN_SCALE, fitScale * MAP_ZOOM_FACTOR);
  const dragRef = useRef({ active: false, moved: false, lastY: 0, lastX: 0 });

  const points = useMemo(
    () => nodes.map((node) => ({ id: node.id, ...nodeWorldPos(node.id), kind: node.kind })),
    [nodes]
  );
  const pathD = useMemo(() => smoothPath(points), [points]);
  const unlockedPathD = useMemo(
    () => smoothPath(points.filter((p) => p.id <= unlockedThroughId)),
    [points, unlockedThroughId]
  );

  const centerOn = useCallback((nodeId: number) => {
    const marker = viewportRef.current?.querySelector(`[data-stage="${nodeId}"]`);
    marker?.scrollIntoView({ block: 'end', behavior: 'smooth' });
  }, []);

  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const fit = () => {
      setFitScale(el.clientWidth / WORLD.w);
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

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
      <Box sx={{ position: 'relative', width: Math.max(WORLD.w * fitScale, WORLD.w * scale), height: WORLD.h * scale }}>
        <Box
          sx={{
            position: 'absolute',
            left: `calc((${WORLD.w * fitScale}px - ${WORLD.w * scale}px) / 2)`,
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
                top: 80 + c * 320,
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
                  left: point.x - (current ? 36 : NODE_SIZE / 2),
                  top: point.y - (current ? 36 : NODE_SIZE / 2),
                  width: current ? 72 : NODE_SIZE,
                  height: current ? 72 : NODE_SIZE,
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
                  fontSize: current ? 20 : 16,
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
                {(current || selected) && (
                <Box
                  component="span"
                  sx={{
                    position: 'absolute',
                    left: point.side === 'right' ? '112%' : 'auto',
                    right: point.side === 'left' ? '112%' : 'auto',
                    top: '50%',
                    transform: 'translateY(-50%)',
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
                  {boss ? ' · trùm' : ''}
                </Box>
                )}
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
          top: 10,
          zIndex: 5,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'flex-end',
          gap: 0.8,
        }}
      >
        <IconButton
          size="small"
          aria-label="Về ải đang mở"
          onClick={() => centerOn(unlockedThroughId)}
          sx={{
            bgcolor: 'rgba(255,252,245,0.92)',
            color: '#334155',
            boxShadow: '0 6px 14px rgba(0,0,0,0.16)',
            '&:hover': { bgcolor: '#fff' },
          }}
        >
          <RecenterIcon sx={{ fontSize: 18 }} />
        </IconButton>
      </Box>
      {unlockedThroughId === 0 && (
        <Box
          role="note"
          sx={{
            position: 'absolute',
            top: 12,
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 4,
            px: 1.25,
            py: 0.65,
            borderRadius: 99,
            bgcolor: 'rgba(15, 23, 42, 0.88)',
            border: '1px solid rgba(255,255,255,0.22)',
            color: '#f8fafc',
            fontSize: { xs: 11, sm: 13 },
            fontWeight: 800,
            whiteSpace: 'nowrap',
            pointerEvents: 'none',
            boxShadow: '0 4px 14px rgba(0,0,0,0.25)',
          }}
        >
          Ải 1 đang mở · Chọn ải rồi nhấn Chiến
        </Box>
      )}
    </Box>
  );
};

export default CampaignMap2D;
