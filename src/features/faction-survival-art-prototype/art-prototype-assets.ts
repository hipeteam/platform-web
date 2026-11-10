import martialIdleUrl from './assets/characters/warrior/martial-idle.png';
import martialRunUrl from './assets/characters/warrior/martial-run.png';
import martialAttackUrl from './assets/characters/warrior/martial-attack.png';

import knightIdleUrl from './assets/characters/tank/knight-idle.png';
import knightWalkUrl from './assets/characters/tank/knight-walk.png';
import knightAttackUrl from './assets/characters/tank/knight-attack.png';
import knightShieldUrl from './assets/characters/tank/knight-shield.png';

import rangerIdleUrl from './assets/characters/ranger/ranger-idle.png';
import rangerWalkUrl from './assets/characters/ranger/ranger-walk.png';
import rangerAttackUrl from './assets/characters/ranger/ranger-attack.png';

import minotaurIdleUrl from './assets/characters/boss/minotaur-idle.png';
import minotaurWalkUrl from './assets/characters/boss/minotaur-walk.png';
import minotaurAttackUrl from './assets/characters/boss/minotaur-attack.png';

import slimeWalkUrl from './assets/characters/monsters/slime-walk.png';
import eyeballFloatUrl from './assets/characters/monsters/eyeball-float.png';
import eyeballAttackUrl from './assets/characters/monsters/eyeball-attack.png';

import undeadSheetUrl from './assets/characters/undead/reemax-zombie-skeleton.png';
import zombieWalkUrl from './assets/characters/undead/zombie-walk.png';
import skeletonWalkUrl from './assets/characters/undead/skeleton-walk.png';

import spikeTrapStripUrl from './assets/traps/spike-trap-strip.png';
import spikeTrapArmedUrl from './assets/traps/spike-trap-armed.png';
import spikeTrapSprungUrl from './assets/traps/spike-trap-sprung.png';

import castleArchedGateUrl from './assets/environment/castle-structures/castle-arched-gate.png';
import castleBannerUrl from './assets/environment/castle-structures/castle-banner.png';
import stoneWallBlockUrl from './assets/environment/castle-structures/stone-wall-block.png';

import castlePart1Url from './assets/environment/castle/castle-part1.png';
import castlePart2Url from './assets/environment/castle/castle-part2.png';
import castlePart3Url from './assets/environment/castle/castle-part3.png';

import forestLayer0Url from './assets/environment/dead-forest/forest-layer-0.png';
import forestLayer1Url from './assets/environment/dead-forest/forest-layer-1.png';
import forestLayer2Url from './assets/environment/dead-forest/forest-layer-2.png';
import forestLayer3Url from './assets/environment/dead-forest/forest-layer-3.png';
import forestLayer4Url from './assets/environment/dead-forest/forest-layer-4.png';
import forestLayer5Url from './assets/environment/dead-forest/forest-layer-5.png';
import forestLayer6Url from './assets/environment/dead-forest/forest-layer-6.png';

import swordSlashUrl from './assets/effects/sword-slash.png';
import swordSlashData from './assets/effects/sword-slash.json';
import poisonCloudUrl from './assets/effects/poison-cloud.png';
import poisonCloudData from './assets/effects/poison-cloud.json';
import healingRingUrl from './assets/effects/healing-ring.png';
import healingRingData from './assets/effects/healing-ring.json';
import explosionUrl from './assets/effects/small-explosion.png';
import explosionData from './assets/effects/small-explosion.json';
import pixelFxLicense from './assets/effects/LICENSE.txt?raw';
import pixelFxNotice from './assets/effects/NOTICE.txt?raw';

// Icons
import iconGoldUrl from './assets/icons/icon-gold.png';
import iconMaterialUrl from './assets/icons/icon-material.png';
import iconXpUrl from './assets/icons/icon-xp.png';
import iconRareCoreUrl from './assets/icons/icon-rare-core.png';
import iconCureSuppliesUrl from './assets/icons/icon-cure-supplies.png';
import iconBiomassUrl from './assets/icons/icon-biomass.png';
import iconPotionUrl from './assets/icons/icon-potion.png';
import iconAntidoteUrl from './assets/icons/icon-antidote.png';
import iconBombUrl from './assets/icons/icon-bomb.png';
import iconBarricadeUrl from './assets/icons/icon-barricade.png';
import iconRepairKitUrl from './assets/icons/icon-repair-kit.png';
import iconTrapKitUrl from './assets/icons/icon-trap-kit.png';
import classWarriorUrl from './assets/icons/class-warrior.png';
import classRangerUrl from './assets/icons/class-ranger.png';
import classTankUrl from './assets/icons/class-tank.png';
import classZombieUrl from './assets/icons/class-zombie.png';

export type CharacterClass = 'warrior' | 'ranger' | 'tank' | 'zombie' | 'boss';
export const characterClasses: readonly CharacterClass[] = ['warrior', 'ranger', 'tank', 'zombie', 'boss'];

export type CharacterAnimation = 'idle' | 'run' | 'attack';
export const characterAnimations: readonly CharacterAnimation[] = ['idle', 'run', 'attack'];

export type PixelFxEffectName =
  | 'sword-slash'
  | 'poison-cloud'
  | 'healing-ring'
  | 'small-explosion';

export interface PixelFxEffect {
  label: string;
  url: string;
  frameWidth: number;
  frameHeight: number;
  frameCount: number;
  frameRate: number;
  pivotX: number;
  pivotY: number;
  loop: boolean;
}

interface PixelFxMetadata {
  frames: unknown[];
  meta: {
    pixelfx: {
      name: string;
      frames: number;
      fps: number;
      loop: boolean;
      frameSize: number[];
      pivot: number[];
    };
  };
}

function readPair(values: number[], field: string): [number, number] {
  const [first, second] = values;
  if (!Number.isInteger(first) || !Number.isInteger(second)) {
    throw new Error(`PixelFx metadata has an invalid ${field} pair`);
  }

  return [first, second];
}

function defineEffect(url: string, data: PixelFxMetadata): PixelFxEffect {
  const metadata = data.meta.pixelfx;
  const [frameWidth, frameHeight] = readPair(metadata.frameSize, 'frame size');
  const [pivotX, pivotY] = readPair(metadata.pivot, 'pivot');

  if (
    metadata.frames < 1
    || metadata.frames !== data.frames.length
    || metadata.fps < 1
    || frameWidth < 1
    || frameHeight < 1
  ) {
    throw new Error(`PixelFx metadata is inconsistent for ${metadata.name}`);
  }

  return {
    label: metadata.name,
    url,
    frameWidth,
    frameHeight,
    frameCount: metadata.frames,
    frameRate: metadata.fps,
    pivotX,
    pivotY,
    loop: metadata.loop,
  };
}

export const pixelFxEffectNames: readonly PixelFxEffectName[] = [
  'sword-slash',
  'poison-cloud',
  'healing-ring',
  'small-explosion',
];

export const pixelFxEffects: Record<PixelFxEffectName, PixelFxEffect> = {
  'sword-slash': defineEffect(swordSlashUrl, swordSlashData),
  'poison-cloud': defineEffect(poisonCloudUrl, poisonCloudData),
  'healing-ring': defineEffect(healingRingUrl, healingRingData),
  'small-explosion': defineEffect(explosionUrl, explosionData),
};

export const warriorSpriteSheets = {
  idle: { url: martialIdleUrl, frameCount: 8, frameWidth: 200, frameHeight: 200 },
  run: { url: martialRunUrl, frameCount: 8, frameWidth: 200, frameHeight: 200 },
  attack: { url: martialAttackUrl, frameCount: 6, frameWidth: 200, frameHeight: 200 },
};

export const tankSpriteSheets = {
  idle: { url: knightIdleUrl, frameCount: 1, frameWidth: 32, frameHeight: 32 },
  run: { url: knightWalkUrl, frameCount: 5, frameWidth: 32, frameHeight: 32 },
  attack: { url: knightAttackUrl, frameCount: 5, frameWidth: 32, frameHeight: 32 },
  shield: { url: knightShieldUrl, frameCount: 5, frameWidth: 32, frameHeight: 32 },
};

export const rangerSpriteSheets = {
  idle: { url: rangerIdleUrl, frameCount: 10, frameWidth: 32, frameHeight: 32 },
  run: { url: rangerWalkUrl, frameCount: 10, frameWidth: 32, frameHeight: 32 },
  attack: { url: rangerAttackUrl, frameCount: 10, frameWidth: 32, frameHeight: 32 },
};

export const bossSpriteSheets = {
  idle: { url: minotaurIdleUrl, frameCount: 10, frameWidth: 48, frameHeight: 48 },
  run: { url: minotaurWalkUrl, frameCount: 10, frameWidth: 48, frameHeight: 48 },
  attack: { url: minotaurAttackUrl, frameCount: 10, frameWidth: 48, frameHeight: 48 },
};

export const monsterSpriteSheets = {
  slime: { url: slimeWalkUrl, frameCount: 4, frameWidth: 22, frameHeight: 32 },
  eyeballFloat: { url: eyeballFloatUrl, frameCount: 8, frameWidth: 32, frameHeight: 32 },
  eyeballAttack: { url: eyeballAttackUrl, frameCount: 8, frameWidth: 32, frameHeight: 32 },
};

export const undeadSpriteSheets = {
  zombieWalk: { url: zombieWalkUrl, frameCount: 3, frameWidth: 32, frameHeight: 64 },
  skeletonWalk: { url: skeletonWalkUrl, frameCount: 3, frameWidth: 32, frameHeight: 64 },
};

export const trapAssets = {
  strip: { url: spikeTrapStripUrl, frameCount: 8, frameWidth: 48, frameHeight: 64 },
  armed: { url: spikeTrapArmedUrl },
  sprung: { url: spikeTrapSprungUrl },
};

export const castleStructureAssets = {
  gate: { url: castleArchedGateUrl },
  wall: { url: stoneWallBlockUrl },
  banner: { url: castleBannerUrl },
};

export const hudIcons = {
  gold: { url: iconGoldUrl, label: 'Vàng (Gold)' },
  material: { url: iconMaterialUrl, label: 'Vật liệu (Material)' },
  xp: { url: iconXpUrl, label: 'Kinh nghiệm (XP)' },
  rareCore: { url: iconRareCoreUrl, label: 'Lõi hiếm (Rare Core)' },
  cureSupplies: { url: iconCureSuppliesUrl, label: 'Vật tư giải độc (Cure Supplies)' },
  biomass: { url: iconBiomassUrl, label: 'Sinh khối (Biomass)' },
  potion: { url: iconPotionUrl, label: 'Bình máu (Potion)' },
  antidote: { url: iconAntidoteUrl, label: 'Thuốc giải (Antidote)' },
  bomb: { url: iconBombUrl, label: 'Bom nổ (Bomb)' },
  barricade: { url: iconBarricadeUrl, label: 'Chướng ngại (Barricade)' },
  repairKit: { url: iconRepairKitUrl, label: 'Bộ sửa chữa (Repair Kit)' },
  trapKit: { url: iconTrapKitUrl, label: 'Bộ đặt bẫy (Trap Kit)' },
  classWarrior: { url: classWarriorUrl, label: 'Chiến binh (Warrior)' },
  classRanger: { url: classRangerUrl, label: 'Cung thủ (Ranger)' },
  classTank: { url: classTankUrl, label: 'Giáp nặng (Tank)' },
  classZombie: { url: classZombieUrl, label: 'Thây ma (Zombie)' },
};

export const deadForestLayers = [
  { key: 'dead-forest-6', url: forestLayer6Url },
  { key: 'dead-forest-5', url: forestLayer5Url },
  { key: 'dead-forest-4', url: forestLayer4Url },
  { key: 'dead-forest-3', url: forestLayer3Url },
  { key: 'dead-forest-2', url: forestLayer2Url },
  { key: 'dead-forest-1', url: forestLayer1Url },
  { key: 'dead-forest-0', url: forestLayer0Url },
] as const;

export const staticArtSamples = {
  undead: {
    url: undeadSheetUrl,
    alt: 'Reemax Zombie and Skeleton pixel-art sprite sheet (CC0)',
  },
  castle: [
    { url: castlePart1Url, alt: 'Castle tileset sheet with stone and structural pieces' },
    { url: castlePart2Url, alt: 'Castle tileset sheet with chains, traps and decorations' },
    { url: castlePart3Url, alt: 'Castle tileset sheet with doors, gates, flags and stone blocks' },
  ],
};

export const pixelFxNotices = {
  license: pixelFxLicense,
  notice: pixelFxNotice,
};
