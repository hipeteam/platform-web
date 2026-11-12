import { BEAST_CATALOG } from './beastCatalog';
import { hasSuitableBeastModel, resolveBeastModelUrl } from './beastModelCatalog';
import { resolveBeastThumbnailUrl } from '../components/BeastThumbnail';

export type CreaturePresentation = '3d' | '2.5d' | '2d';

/**
 * Explicit 2.5D targets identified in Phase 4C presentation audit:
 * Distinctive Epics/Rares intended for rich layered animated cards / billboards.
 */
export const TARGET_2_5D_SPECIES = new Set<string>([
  'eclipse_empress',
  'coral_manta',
  'spark_rodent',
]);

/**
 * 16 Common standalone filler species identified in Phase 4C presentation audit:
 * Intended for 2D presentation across combat, Dex, and team benches without 3D overhead.
 */
export const TARGET_2D_SPECIES = new Set<string>([
  'bog_newt',
  'cinder_newt',
  'iron_beetle',
  'leech_ray',
  'cinder_hawk',
  'magma_boar',
  'flare_ibis',
  'spark_eel',
  'rime_priest',
  'polar_bear',
  'frost_lantern',
  'umbral_ox',
  'shade_priest',
  'iron_owl',
  'mangrove_ray',
  'obsidian_crab',
]);

/**
 * Pure policy resolver for creature presentation tier.
 * Returns '3d', '2.5d', or '2d'.
 * Deterministic for all 122 runtime species.
 * Unknown or invalid speciesId safely falls back to '2d'.
 */
export function resolveCreaturePresentation(speciesId: string): CreaturePresentation {
  if (!speciesId || typeof speciesId !== 'string') {
    return '2d';
  }

  // Check explicit 2D policy
  if (TARGET_2D_SPECIES.has(speciesId)) {
    return '2d';
  }

  // Check explicit 2.5D policy
  if (TARGET_2_5D_SPECIES.has(speciesId)) {
    return '2.5d';
  }

  // If species is in catalog, target policy is '3d'
  if (speciesId in BEAST_CATALOG) {
    return '3d';
  }

  // Unknown species fallback
  return '2d';
}

/**
 * Effective runtime presentation resolver taking current asset availability into account.
 * If target policy is '3d' but no suitable 3D model asset exists, safely yields '2d' fallback.
 */
export function resolveEffectivePresentation(speciesId: string): CreaturePresentation {
  const policy = resolveCreaturePresentation(speciesId);
  if (policy === '3d' && !hasSuitableBeastModel(speciesId)) {
    return '2d';
  }
  return policy;
}

/**
 * Detailed presentation info bundle for a creature species.
 * Provides complete metadata without coupling gameplay data to presentation.
 */
export function getCreaturePresentationInfo(speciesId: string) {
  const policy = resolveCreaturePresentation(speciesId);
  const hasModel = hasSuitableBeastModel(speciesId);
  const effective = resolveEffectivePresentation(speciesId);
  const modelUrl = resolveBeastModelUrl(speciesId);
  const thumbnailUrl = resolveBeastThumbnailUrl(speciesId);

  return {
    speciesId,
    policy,
    effective,
    hasModel,
    modelUrl,
    thumbnailUrl,
  };
}
