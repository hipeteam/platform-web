export const MAP_DESIGN_WIDTH = 1600;
export const MAP_DESIGN_HEIGHT = 900;
export const MAX_MAP_SEED = 0xffff_ffff;

export const mapVariantIds = [
  'PLAINS_VALLEY',
  'ROCKY_HIGHLANDS',
  'FOREST_EDGE',
  'GRAVEYARD_FOG',
] as const;

export type MapVariantId = (typeof mapVariantIds)[number];

export const mapVariants: Record<MapVariantId, { label: string; sky: number; far: number; ground: number; grave: number }> = {
  PLAINS_VALLEY: {
    label: 'Plains Valley',
    sky: 0x202c36,
    far: 0x3c5056,
    ground: 0x685638,
    grave: 0x51534b,
  },
  ROCKY_HIGHLANDS: {
    label: 'Rocky Highlands',
    sky: 0x242c38,
    far: 0x4a4b51,
    ground: 0x5d5044,
    grave: 0x55515b,
  },
  FOREST_EDGE: {
    label: 'Forest Edge',
    sky: 0x1b2b2c,
    far: 0x344c3e,
    ground: 0x554b32,
    grave: 0x495144,
  },
  GRAVEYARD_FOG: {
    label: 'Graveyard Fog',
    sky: 0x242734,
    far: 0x494754,
    ground: 0x564c43,
    grave: 0x686578,
  },
};

export type MapNodeId =
  | 'blueSpawn'
  | 'blueGate'
  | 'blueFrontier'
  | 'blueFlag'
  | 'centralValley'
  | 'redFrontier'
  | 'redGate'
  | 'redFlag'
  | 'redSpawn'
  | 'westGraveyard'
  | 'westDescent'
  | 'eastGraveyard'
  | 'eastDescent';

export interface MapPoint {
  x: number;
  y: number;
}

export interface MapRouteNode {
  id: MapNodeId;
  position: MapPoint;
}

export interface MapRouteEdge {
  from: MapNodeId;
  to: MapNodeId;
  distance: number;
  kind: 'castle-approach' | 'main-route' | 'graveyard-connector' | 'flag-room';
  requiresBreach?: boolean;
  oneWay?: boolean;
}

export interface BackgroundDecoration {
  x: number;
  y: number;
  size: number;
  kind: 'hill' | 'tree' | 'rock';
}

const fixedPositions: Record<MapNodeId, MapPoint> = {
  blueSpawn: { x: 118, y: 510 },
  blueGate: { x: 205, y: 555 },
  blueFrontier: { x: 500, y: 590 },
  blueFlag: { x: 105, y: 520 },
  centralValley: { x: 800, y: 590 },
  redFrontier: { x: 1100, y: 590 },
  redGate: { x: 1395, y: 555 },
  redFlag: { x: 1495, y: 520 },
  redSpawn: { x: 1482, y: 510 },
  westGraveyard: { x: 380, y: 315 },
  westDescent: { x: 440, y: 465 },
  eastGraveyard: { x: 1220, y: 315 },
  eastDescent: { x: 1160, y: 465 },
};

const fixedRouteEdges: readonly MapRouteEdge[] = [
  { from: 'blueSpawn', to: 'blueGate', distance: 90, kind: 'castle-approach', oneWay: true },
  { from: 'blueGate', to: 'blueFrontier', distance: 290, kind: 'main-route', oneWay: true },
  { from: 'blueFrontier', to: 'centralValley', distance: 300, kind: 'main-route' },
  { from: 'centralValley', to: 'redFrontier', distance: 300, kind: 'main-route' },
  { from: 'redFrontier', to: 'redGate', distance: 290, kind: 'main-route', requiresBreach: true, oneWay: true },
  { from: 'redGate', to: 'redFlag', distance: 90, kind: 'flag-room', oneWay: true },
  { from: 'redSpawn', to: 'redGate', distance: 90, kind: 'castle-approach', oneWay: true },
  { from: 'redGate', to: 'redFrontier', distance: 290, kind: 'main-route', oneWay: true },
  { from: 'blueFrontier', to: 'blueGate', distance: 290, kind: 'main-route', requiresBreach: true, oneWay: true },
  { from: 'blueGate', to: 'blueFlag', distance: 90, kind: 'flag-room', oneWay: true },
  { from: 'westGraveyard', to: 'westDescent', distance: 170, kind: 'graveyard-connector' },
  { from: 'westDescent', to: 'blueFrontier', distance: 175, kind: 'graveyard-connector' },
  { from: 'eastGraveyard', to: 'eastDescent', distance: 170, kind: 'graveyard-connector' },
  { from: 'eastDescent', to: 'redFrontier', distance: 175, kind: 'graveyard-connector' },
];

const fixedRouteNodes: readonly MapRouteNode[] = [
  { id: 'blueSpawn', position: fixedPositions.blueSpawn },
  { id: 'blueGate', position: fixedPositions.blueGate },
  { id: 'blueFrontier', position: fixedPositions.blueFrontier },
  { id: 'blueFlag', position: fixedPositions.blueFlag },
  { id: 'centralValley', position: fixedPositions.centralValley },
  { id: 'redFrontier', position: fixedPositions.redFrontier },
  { id: 'redGate', position: fixedPositions.redGate },
  { id: 'redFlag', position: fixedPositions.redFlag },
  { id: 'redSpawn', position: fixedPositions.redSpawn },
  { id: 'westGraveyard', position: fixedPositions.westGraveyard },
  { id: 'westDescent', position: fixedPositions.westDescent },
  { id: 'eastGraveyard', position: fixedPositions.eastGraveyard },
  { id: 'eastDescent', position: fixedPositions.eastDescent },
];

function createRandom(seed: number): () => number {
  let state = seed >>> 0;

  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 0x1_0000_0000;
  };
}

function createBackgroundDecorations(seed: number): BackgroundDecoration[] {
  const random = createRandom(seed);
  const decorations: BackgroundDecoration[] = [];
  const kinds: BackgroundDecoration['kind'][] = ['hill', 'tree', 'rock'];

  for (let index = 0; index < 8; index += 1) {
    const x = 190 + Math.floor(random() * 360);
    const y = 145 + Math.floor(random() * 125);
    const size = 18 + Math.floor(random() * 32);
    const kind = kinds[Math.floor(random() * kinds.length)];
    decorations.push({ x, y, size, kind }, { x: MAP_DESIGN_WIDTH - x, y, size, kind });
  }

  return decorations;
}

export interface MapBlockoutModel {
  seed: number;
  variant: MapVariantId;
  width: number;
  height: number;
  positions: Readonly<Record<MapNodeId, MapPoint>>;
  routeNodes: readonly MapRouteNode[];
  routeEdges: readonly MapRouteEdge[];
  backgroundDecorations: readonly BackgroundDecoration[];
}

export function createMapBlockout(seed: number, variant: MapVariantId): MapBlockoutModel {
  if (!Number.isInteger(seed) || seed < 0 || seed > MAX_MAP_SEED) {
    throw new RangeError(`Map seed must be an unsigned 32-bit integer between 0 and ${MAX_MAP_SEED}`);
  }

  if (!mapVariantIds.includes(variant)) {
    throw new RangeError(`Unknown map variant: ${variant}`);
  }

  return {
    seed,
    variant,
    width: MAP_DESIGN_WIDTH,
    height: MAP_DESIGN_HEIGHT,
    positions: fixedPositions,
    routeNodes: fixedRouteNodes,
    routeEdges: fixedRouteEdges,
    backgroundDecorations: createBackgroundDecorations(seed),
  };
}

export function findMapRoute(
  model: MapBlockoutModel,
  start: MapNodeId,
  destination: MapNodeId,
  allowBreachedGates = false,
): MapNodeId[] | null {
  const queue: MapNodeId[] = [start];
  const previous = new Map<MapNodeId, MapNodeId | null>([[start, null]]);

  for (let index = 0; index < queue.length; index += 1) {
    const current = queue[index];
    if (current === destination) break;

    for (const edge of model.routeEdges) {
      if (edge.requiresBreach && !allowBreachedGates) continue;

      const next = edge.from === current
        ? edge.to
        : !edge.oneWay && edge.to === current
          ? edge.from
          : null;

      if (next && !previous.has(next)) {
        previous.set(next, current);
        queue.push(next);
      }
    }
  }

  if (!previous.has(destination)) return null;

  const path: MapNodeId[] = [];
  let current: MapNodeId | null = destination;
  while (current) {
    path.unshift(current);
    current = previous.get(current) ?? null;
  }
  return path;
}

export function getMapRouteDistance(
  model: MapBlockoutModel,
  start: MapNodeId,
  destination: MapNodeId,
): number | null {
  const distances = new Map<MapNodeId, number>([[start, 0]]);
  const unvisited = new Set(model.routeNodes.map(({ id }) => id));

  while (unvisited.size > 0) {
    let current: MapNodeId | null = null;
    let currentDistance = Number.POSITIVE_INFINITY;
    for (const node of unvisited) {
      const distance = distances.get(node) ?? Number.POSITIVE_INFINITY;
      if (distance < currentDistance) {
        current = node;
        currentDistance = distance;
      }
    }

    if (current === null || currentDistance === Number.POSITIVE_INFINITY) break;
    if (current === destination) return currentDistance;
    unvisited.delete(current);

    for (const edge of model.routeEdges) {
      const next = edge.from === current
        ? edge.to
        : !edge.oneWay && edge.to === current
          ? edge.from
          : null;
      if (!next || !unvisited.has(next)) continue;

      const candidate = currentDistance + edge.distance;
      if (candidate < (distances.get(next) ?? Number.POSITIVE_INFINITY)) {
        distances.set(next, candidate);
      }
    }
  }

  return null;
}
