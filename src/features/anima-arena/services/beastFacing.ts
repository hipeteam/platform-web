import { resolveBeastModelUrl } from './beastModelCatalog';

/**
 * Per-file correction that points the mesh nose toward +Z (viewer/camera).
 * Keep corrections asset-specific: different GLBs use different forward axes.
 */
const FILE_YAW: Record<string, number> = {
  'phoenix-solar.glb': -Math.PI / 2,
  'phoenix.glb': Math.PI,
  'static-finch.glb': -Math.PI / 2,
  'swamp-boar.glb': Math.PI / 2,
  'saber-tooth-tiger.glb': Math.PI / 2,
  'halo-crane.glb': Math.PI / 2,
  'rabbit-moon.glb': Math.PI / 2,
  'fox-spirit.glb': Math.PI / 2,
  'rex-primordial.glb': -Math.PI / 2,
};

export function beastFacingYaw(speciesId: string, _stage?: 1 | 2 | 3): number {
  const url = resolveBeastModelUrl(speciesId);
  if (!url) return 0;
  const file = url.slice(url.lastIndexOf('/') + 1);
  return FILE_YAW[file] ?? 0;
}
