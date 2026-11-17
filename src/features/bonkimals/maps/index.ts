export * from './mapSchema';
export { default as gummyPlains } from './gummy_plains';
export { default as cottonPeaks } from './cotton_peaks';
export { default as bouncyArena } from './bouncy_arena';
export { default as velvetValley } from './velvet_valley';
export { default as sweetCanyon } from './sweet_canyon';
export { default as marshmallowMaze } from './marshmallow_maze';

export function loadAllMaps(): void {
  // Maps are auto-registered on import
}