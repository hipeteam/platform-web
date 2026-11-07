const SPECIES_MODEL_URLS: Record<string, string> = {
  ember_lizard: '/assets/models/beasts/ember-lizard.glb',
  phoenix_solar: '/assets/models/beasts/phoenix-solar.glb',
  aqua_turtle: '/assets/models/beasts/aqua-turtle.glb',
  caldera_tyrant: '/assets/models/beasts/caldera-tyrant.glb',
  fox_spirit: '/assets/models/beasts/fox-spirit.glb',
  nimbus_fox: '/assets/models/beasts/fox-spirit.glb',
  gleam_fox: '/assets/models/beasts/fox-spirit.glb',
  rabbit_moon: '/assets/models/beasts/rabbit-moon.glb',
  gale_hare: '/assets/models/beasts/rabbit-moon.glb',
  lumen_hare: '/assets/models/beasts/rabbit-moon.glb',
  halo_crane: '/assets/models/beasts/halo-crane.glb',
  dusk_crane: '/assets/models/beasts/halo-crane.glb',
  peat_toad: '/assets/models/beasts/peat-toad.glb',
  glacier_toad: '/assets/models/beasts/qm-Frog.gltf',
  granite_boar: '/assets/models/beasts/swamp-boar.glb',
  dawn_lion: '/assets/models/beasts/downloaded-lion.glb',
  mire_wisp: '/assets/models/beasts/qm-Ghost.gltf',
  ember_parrot: '/assets/models/beasts/parrot.glb',
  bone_sentinel: '/assets/models/beasts/skeleton.glb',
  spore_mushnub: '/assets/models/beasts/qm-Mushnub.gltf',
  gaia_wisp: '/assets/models/beasts/gaia-titan.glb',
  rex_primordial: '/assets/models/beasts/rex-primordial.glb',
  flame_raptor: '/assets/models/beasts/raptor.glb',
  aurora_wyrm: '/assets/models/beasts/dragon.glb',
  silt_serpent: '/assets/models/beasts/aurora-wyrm.glb',
  obsidian_lynx: '/assets/models/beasts/white-tiger.glb',
  slag_crab: '/assets/models/beasts/qm-Crab.glb',
  seed_sprout: '/assets/models/beasts/seed-sprout.glb',
  bloom_beast: '/assets/models/beasts/bloom-beast.glb',
  cloud_ram: '/assets/models/beasts/qilin.glb',
  eclipse_stag: '/assets/models/beasts/Stag.gltf',
  thunder_stag: '/assets/models/beasts/Stag.gltf',
  rift_wolf: '/assets/models/beasts/Wolf.gltf',
  aberrant_wolf: '/assets/models/beasts/Wolf.gltf',
  soot_bat: '/assets/models/beasts/bat.glb',
  dew_moth: '/assets/models/beasts/qm-Armabee.gltf',
  prism_moth: '/assets/models/beasts/qm-Armabee.gltf',
  gale_falcon: '/assets/models/beasts/qm-Birb.gltf',
  pumice_golem: '/assets/models/beasts/qm-Goleling.gltf',
  golem_rune: '/assets/models/beasts/qm-Goleling-Evolved.gltf',
  rabbit_battle: '/assets/models/beasts/qm-Bunny.gltf',
  void_emperor: '/assets/models/beasts/aberrant.glb',
};

export function resolveBeastModelUrl(speciesId: string): string | null {
  return SPECIES_MODEL_URLS[speciesId] ?? null;
}

export function hasSuitableBeastModel(speciesId: string): boolean {
  return resolveBeastModelUrl(speciesId) !== null;
}
