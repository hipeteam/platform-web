export const MAP_WIDTH = 1600;
export const MAP_HEIGHT = 900;
export const PLAYER_RADIUS = 18;

export interface MapCollisionRect {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  kind: 'wall' | 'ruin' | 'wreck';
  faction?: 'BLUE' | 'RED';
}

export interface FactionBase {
  centerX: number;
  centerY: number;
  gateX: number;
  flagX: number;
  flagY: number;
}

export interface SpawnPoints {
  BLUE: readonly { x: number; y: number }[];
  RED: readonly { x: number; y: number }[];
  ZOMBIE: readonly { x: number; y: number }[];
}

export interface ControlPoint {
  id: string;
  x: number;
  y: number;
  radius: number;
}

export interface MapDefinition {
  id: string;
  label: string;
  width: number;
  height: number;
  variant: MapVariantId;
  bases: Record<'BLUE' | 'RED', FactionBase>;
  spawnPoints: SpawnPoints;
  collisionRects: readonly MapCollisionRect[];
  controlPoints: readonly ControlPoint[];
  cameraBounds: { x: number; y: number; width: number; height: number };
}

export type MapVariantId = 'PLAINS_VALLEY' | 'ROCKY_HIGHLANDS' | 'FOREST_EDGE' | 'GRAVEYARD_FOG';

export type MatchMode = 'CTF' | 'CONTROL';

export const MAP_VARIANT_PALETTES: Record<MapVariantId, { sky: number; far: number; ground: number; grave: number }> = {
  PLAINS_VALLEY: { sky: 0x202c36, far: 0x3c5056, ground: 0x685638, grave: 0x51534b },
  ROCKY_HIGHLANDS: { sky: 0x242c38, far: 0x4a4b51, ground: 0x5d5044, grave: 0x55515b },
  FOREST_EDGE: { sky: 0x1b2b2c, far: 0x344c3e, ground: 0x554b32, grave: 0x495144 },
  GRAVEYARD_FOG: { sky: 0x242734, far: 0x494754, ground: 0x564c43, grave: 0x686578 },
};

const BASE_BLUE_BASE: FactionBase = { centerX: 164, centerY: 505, gateX: 220, flagX: 118, flagY: 510 };
const BASE_RED_BASE: FactionBase = { centerX: MAP_WIDTH - 164, centerY: 505, gateX: MAP_WIDTH - 220, flagX: MAP_WIDTH - 118, flagY: 510 };

const BASE_BLUE_SPAWNS = [
  { x: 300, y: 360 }, { x: 300, y: 422 }, { x: 300, y: 484 }, { x: 300, y: 546 },
  { x: 348, y: 360 }, { x: 348, y: 422 },
] as const;

const BASE_RED_SPAWNS = [
  { x: MAP_WIDTH - 300, y: 360 }, { x: MAP_WIDTH - 300, y: 422 }, { x: MAP_WIDTH - 300, y: 484 }, { x: MAP_WIDTH - 300, y: 546 },
  { x: MAP_WIDTH - 348, y: 360 }, { x: MAP_WIDTH - 348, y: 422 },
] as const;

const BASE_ZOMBIE_SPAWNS = [
  { x: 740, y: 380 }, { x: 800, y: 380 }, { x: 860, y: 380 },
  { x: 740, y: 446 }, { x: 800, y: 446 }, { x: 860, y: 446 },
] as const;

const BASE_SPAWN_POINTS: SpawnPoints = {
  BLUE: BASE_BLUE_SPAWNS,
  RED: BASE_RED_SPAWNS,
  ZOMBIE: BASE_ZOMBIE_SPAWNS,
};

const BASE_COLLISION_RECTS: readonly MapCollisionRect[] = [
  { id: 'west-bastion', x: 54, y: 394, width: 42, height: 78, kind: 'wall', faction: 'BLUE' },
  { id: 'west-wall', x: 54, y: 472, width: 22, height: 124, kind: 'wall', faction: 'BLUE' },
  { id: 'north-wall', x: 84, y: 394, width: 126, height: 20, kind: 'wall', faction: 'BLUE' },
  { id: 'south-wall', x: 84, y: 596, width: 126, height: 20, kind: 'wall', faction: 'BLUE' },
  { id: 'gate-north', x: 198, y: 414, width: 22, height: 62, kind: 'wall', faction: 'BLUE' },
  { id: 'gate-south', x: 198, y: 534, width: 22, height: 62, kind: 'wall', faction: 'BLUE' },
  { id: 'red-west-bastion', x: MAP_WIDTH - 54 - 42, y: 394, width: 42, height: 78, kind: 'wall', faction: 'RED' },
  { id: 'red-west-wall', x: MAP_WIDTH - 54 - 22, y: 472, width: 22, height: 124, kind: 'wall', faction: 'RED' },
  { id: 'red-north-wall', x: MAP_WIDTH - 84 - 126, y: 394, width: 126, height: 20, kind: 'wall', faction: 'RED' },
  { id: 'red-south-wall', x: MAP_WIDTH - 84 - 126, y: 596, width: 126, height: 20, kind: 'wall', faction: 'RED' },
  { id: 'red-gate-north', x: MAP_WIDTH - 198 - 22, y: 414, width: 22, height: 62, kind: 'wall', faction: 'RED' },
  { id: 'red-gate-south', x: MAP_WIDTH - 198 - 22, y: 534, width: 22, height: 62, kind: 'wall', faction: 'RED' },
  { id: 'north-ruin-west', x: 660, y: 154, width: 72, height: 56, kind: 'ruin' },
  { id: 'north-ruin-east', x: 868, y: 154, width: 72, height: 56, kind: 'ruin' },
  { id: 'south-barricade-west', x: 660, y: 690, width: 72, height: 56, kind: 'ruin' },
  { id: 'south-barricade-east', x: 868, y: 690, width: 72, height: 56, kind: 'ruin' },
  { id: 'siege-wreck', x: 770, y: 778, width: 60, height: 44, kind: 'wreck' },
];

const BASE_CONTROL_POINTS: readonly ControlPoint[] = [
  { id: 'central', x: 800, y: 450, radius: 180 },
];

function createMapDefinition(variant: MapVariantId): MapDefinition {
  return {
    id: variant.toLowerCase(),
    label: variant.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase()),
    width: MAP_WIDTH,
    height: MAP_HEIGHT,
    variant,
    bases: { BLUE: BASE_BLUE_BASE, RED: BASE_RED_BASE },
    spawnPoints: BASE_SPAWN_POINTS,
    collisionRects: BASE_COLLISION_RECTS,
    controlPoints: BASE_CONTROL_POINTS,
    cameraBounds: { x: 0, y: 0, width: MAP_WIDTH, height: MAP_HEIGHT },
  };
}

export const MAP_DEFINITIONS: Record<MapVariantId, MapDefinition> = {
  PLAINS_VALLEY: createMapDefinition('PLAINS_VALLEY'),
  ROCKY_HIGHLANDS: createMapDefinition('ROCKY_HIGHLANDS'),
  FOREST_EDGE: createMapDefinition('FOREST_EDGE'),
  GRAVEYARD_FOG: createMapDefinition('GRAVEYARD_FOG'),
};

export const DEFAULT_MAP_VARIANT: MapVariantId = 'PLAINS_VALLEY';
export const DEFAULT_MATCH_MODE: MatchMode = 'CTF';

export function getMapDefinition(variant: MapVariantId = DEFAULT_MAP_VARIANT): MapDefinition {
  return MAP_DEFINITIONS[variant] ?? MAP_DEFINITIONS[DEFAULT_MAP_VARIANT];
}

export function getAllMapVariants(): MapVariantId[] {
  return Object.keys(MAP_DEFINITIONS) as MapVariantId[];
}

export function isValidMapVariant(variant: string): variant is MapVariantId {
  return variant in MAP_DEFINITIONS;
}

export function isValidMatchMode(mode: string): mode is MatchMode {
  return mode === 'CTF' || mode === 'CONTROL';
}