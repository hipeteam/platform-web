import { BEAST_CATALOG } from './beastCatalog';
import { resolveBeastGlbUrl } from './threeModelCache';
import type { BeastArchetype } from '../types/beast.types';

/**
 * Yaw that points the mesh nose to +Z. Measured with the camera on +Z.
 * Species that share a file share this yaw.
 */
const FILE_YAW: Record<string, number> = {
  'phoenix-solar.glb': -Math.PI / 2,
  'phoenix.glb': Math.PI,
  'fen-crocodile.glb': Math.PI / 2,
  'qilin.glb': -Math.PI / 2,
  'halo-crane.glb': Math.PI / 2,
  'rabbit-moon.glb': Math.PI / 2,
  'fox-spirit.glb': Math.PI / 2,
  'rex-primordial.glb': -Math.PI / 2,
};

export function beastFacingYaw(speciesId: string, stage?: 1 | 2 | 3): number {
  const species = BEAST_CATALOG[speciesId];
  const archetype = (species?.archetype ?? 'dragon') as BeastArchetype;
  const resolvedStage = stage ?? species?.stage ?? 1;
  const url = resolveBeastGlbUrl(speciesId, archetype, resolvedStage);
  const file = url.slice(url.lastIndexOf('/') + 1);
  return FILE_YAW[file] ?? 0;
}
