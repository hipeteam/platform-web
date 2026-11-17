export type HCTileType = 
  | 'gummy'      // Standard gummy tile - normal physics
  | 'cotton'     // Soft tile - low friction, high bounce
  | 'bouncy'     // Spring tile - launches players upward
  | 'velvet'     // Smooth tile - high speed, low friction
  | 'candy'      // Sticky tile - slows players, hard to move
  | 'marshmallow' // Soft tile - sinks slightly, cushions falls
  | 'hazard'     // Danger tile - damages/stuns players
  | 'conveyor'   // Moving tile - pushes players in direction
  | 'ledge'      // Edge tile - can be grabbed
  | 'spawn';     // Player spawn point

export interface HCTile {
  type: HCTileType;
  variant?: number;        // Visual variant (0-3)
  conveyorDir?: { x: number; y: number }; // For conveyor tiles
  hazardDamage?: number;   // For hazard tiles
  ledgeNormal?: { x: number; y: number }; // For ledge tiles
}

export interface HCMapData {
  id: string;
  name: string;
  description: string;
  mode: 'color_rush' | 'plushie_knockout' | 'gummy_candy_rush' | 'party_cup';
  width: 12;
  height: 8;
  tiles: HCTile[][];       // 12x8 grid, row-major [y][x]
  spawnPoints: { x: number; y: number; team?: number }[];
  metadata: {
    gravity: number;
    friction: number;
    bounce: number;
    timeLimit: number;     // Seconds
    teamCount?: number;    // For team modes
  };
}

export const HC_MAPS: Record<string, HCMapData> = {};

export function registerMap(map: HCMapData): void {
  HC_MAPS[map.id] = map;
}

export function getMap(mapId: string): HCMapData | undefined {
  return HC_MAPS[mapId];
}

export function getMapsByMode(mode: HCMapData['mode']): HCMapData[] {
  return Object.values(HC_MAPS).filter(m => m.mode === mode || m.mode === 'party_cup');
}

export function createEmptyMap(id: string, name: string, mode: HCMapData['mode']): HCMapData {
  const tiles: HCTile[][] = [];
  for (let y = 0; y < 8; y++) {
    tiles[y] = [];
    for (let x = 0; x < 12; x++) {
      tiles[y][x] = { type: 'gummy', variant: 0 };
    }
  }
  return {
    id,
    name,
    description: '',
    mode,
    width: 12,
    height: 8,
    tiles,
    spawnPoints: [],
    metadata: {
      gravity: 1.0,
      friction: 0.8,
      bounce: 0.3,
      timeLimit: 120,
    },
  };
}