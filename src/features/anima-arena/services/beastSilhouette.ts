export interface SilhouetteScale {
  x: number;
  y: number;
  z: number;
}

const UNIT: SilhouetteScale = { x: 1, y: 1, z: 1 };

/** Only stretch a mesh when it is still standing in for a different body. */
export function beastSilhouette(speciesId: string): SilhouetteScale {
  if (speciesId === 'tempest_hydra') return { x: 1, y: 1.45, z: 1 };
  if (speciesId === 'halo_crane' || speciesId === 'dusk_crane') return { x: 1.55, y: 2, z: 1.45 };
  if (speciesId === 'rabbit_moon' || speciesId === 'gale_hare' || speciesId === 'lumen_hare') {
    return { x: 1, y: 1.6, z: 1 };
  }
  if (speciesId === 'fen_crocodile' || speciesId === 'marsh_leviathan') return { x: 1, y: 1.5, z: 1 };
  if (/(^|_)bat(_|$)/.test(speciesId)) return { x: 1.0, y: 0.9, z: 1.0 };
  if (speciesId.includes('turtle') || speciesId.includes('tortoise')) return { x: 0.95, y: 0.9, z: 0.95 };
  if (speciesId.includes('finch') || speciesId.includes('bird')) return { x: 1.15, y: 1.15, z: 1.15 };
  if (speciesId.includes('serpent')) return { x: 0.65, y: 0.62, z: 1.55 };
  if (speciesId === 'shade_naga') return { x: 0.72, y: 1.45, z: 0.72 };
  if (speciesId === 'sky_dragon') return { x: 0.82, y: 0.9, z: 1.35 };
  if (speciesId.includes('tyrant')) return { x: 1.25, y: 1.2, z: 1.25 };
  if (speciesId === 'void_emperor') return { x: 1.05, y: 1.35, z: 0.9 };
  if (speciesId === 'eclipse_empress') return { x: 0.88, y: 1.4, z: 1.05 };
  if (speciesId === 'obsidian_crab') return { x: 1.45, y: 0.42, z: 1.2 };
  if (speciesId.includes('boar')) return { x: 1.15, y: 1.1, z: 1.15 };
  if (speciesId === 'ember_parrot') return { x: 1.65, y: 1.65, z: 1.65 };
  if (speciesId === 'polar_bear') return { x: 1.15, y: 1.2, z: 1.35 };
  if (speciesId === 'moss_slug') return { x: 1.35, y: 0.42, z: 1.25 };
  return UNIT;
}
