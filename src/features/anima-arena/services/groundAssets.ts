export const GROUND_TEXTURE_ROOT = '/assets/textures/ground';

export type GroundKind =
  | 'grass'
  | 'rock'
  | 'sand'
  | 'dirt'
  | 'bark'
  | 'leaf'
  | 'water'
  | 'moss'
  | 'pebble'
  | 'path'
  | 'lava';

export const GROUND_DIFF_URL: Record<GroundKind, string> = {
  grass: `${GROUND_TEXTURE_ROOT}/grass_diff_1k.jpg`,
  rock: `${GROUND_TEXTURE_ROOT}/rock_diff_1k.jpg`,
  sand: `${GROUND_TEXTURE_ROOT}/sand_diff_1k.jpg`,
  dirt: `${GROUND_TEXTURE_ROOT}/dirt_diff_1k.jpg`,
  bark: `${GROUND_TEXTURE_ROOT}/bark_diff_1k.jpg`,
  leaf: `${GROUND_TEXTURE_ROOT}/leaf_diff_1k.jpg`,
  water: `${GROUND_TEXTURE_ROOT}/water_diff_1k.jpg`,
  moss: `${GROUND_TEXTURE_ROOT}/moss_diff_1k.jpg`,
  pebble: `${GROUND_TEXTURE_ROOT}/pebble_diff_1k.jpg`,
  path: `${GROUND_TEXTURE_ROOT}/path_diff_1k.jpg`,
  lava: `${GROUND_TEXTURE_ROOT}/lava_diff_1k.jpg`,
};
