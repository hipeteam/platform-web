import { resolveBeastModelUrl } from './beastModelCatalog';

/**
 * Yaw that points the mesh nose to +Z. Measured with the camera on +Z.
 * Species that share a file share this yaw.
 */
const FILE_YAW: Record<string, number> = {
  'phoenix-solar.glb': -Math.PI / 2,
  'phoenix.glb': Math.PI,
  'swamp-boar.glb': Math.PI / 2,
  'qilin.glb': -Math.PI / 2,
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
