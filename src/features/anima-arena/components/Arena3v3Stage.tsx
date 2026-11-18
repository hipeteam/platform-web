import React, { useEffect, useRef, useState } from 'react';
import { Box, Typography, Chip, Button } from '@mui/material';
import * as THREE from 'three';
import type { BeastElement, BeastRole, CreatureGroup, BeastRarity, SpiritRuneType } from '../types/beast.types';
import { ELEMENT_CONFIG, ROLE_CONFIG, RARITY_CONFIG } from '../services/beastCatalog';
import { BeastThumbnail } from './BeastThumbnail';
import { beastFacingYaw } from '../services/beastFacing';
import {
  createBeast3DInstance,
  loadEnvironmentProp3D,
  ELEMENT_3D_COLORS,
  type Beast3DInstance,
} from '../services/threeModelCache';
import {
  disposeObject3D,
  disposeScene,
  disposeRenderer,
  resetWebGLAvailabilityCache,
  setupWebGLContextLossHandlers,
} from '../services/threeDisposeUtils';
import {
  applyGroundPbr,
  biomeGroundKind,
  createNaturalTree,
  createRoundedArenaFloor,
  createSkyDome,
} from '../services/organicScenery';
import {
  ARENA_SKIN_CATALOG,
  buildCustomPedestalMesh,
  type ArenaSkinId,
  type PedestalSkinId,
} from '../services/arenaCosmeticsCatalog';
import { beastInventoryService } from '../services/beastInventoryService';

export interface CombatBeastUnit {
  instanceId: string;
  speciesId: string;
  name: string;
  group?: CreatureGroup;
  element: BeastElement;
  role: BeastRole;
  stage: 1 | 2 | 3;
  rarity: BeastRarity;
  level: number;
  stars: number;
  bond?: number;
  spd: number;
  atb?: number; // 0 to 100 Action Gauge
  currentHp: number;
  maxHp: number;
  barrierHp: number;
  barrierTurnsLeft: number;
  energy: number;
  isShiny: boolean;
  isFainted: boolean;
  burnTurnsLeft: number;
  freezeTurnsLeft: number;
  isStunned: boolean;
  atkUpTurnsLeft: number;
  defBreakTurnsLeft: number;
  tauntTurnsLeft: number;
  markTurnsLeft: number;
  counterTurnsLeft: number;
  statusIcons: string[];
  equippedRune?: SpiritRuneType;
  passiveId?: string;
  passiveUsedOnce?: Record<string, boolean>;
  passiveStacks?: number;
  firstHitTaken?: boolean;
  formationSlot?: number;
  visualScale?: number;
}

export interface TurnOrderItem {
  side: 'player' | 'opp';
  index: number;
  name: string;
  speciesId: string;
  element: BeastElement;
  spd: number;
  atb?: number;
  isCurrent: boolean;
}

type CombatVfxTargetGroup = {
  side: 'player' | 'opp';
  indices: number[];
  kind: 'attack' | 'heal' | 'support';
};

export interface Arena3v3StageProps {
  stageTheme: 'volcano' | 'ocean' | 'forest' | 'void';
  stageTitle: string;
  turnNumber: number;
  turnOrderQueue: TurnOrderItem[];
  playerTeam: CombatBeastUnit[];
  oppTeam: CombatBeastUnit[];
  activeUnit: { side: 'player' | 'opp'; index: number };
  selectedTargetIdx: number;
  onSelectTarget: (idx: number) => void;
  attackingUnit: { side: 'player' | 'opp'; index: number } | null;
  hurtUnit: { side: 'player' | 'opp'; index: number } | null;
  floatingText: {
    targetSide: 'player' | 'opp';
    targetIdx: number;
    text: string;
    subText?: string;
    color?: string;
    isCrit?: boolean;
    id: number;
  } | null;
  activeVfx: {
    type: BeastElement;
    fromSide: 'player' | 'opp';
    fromIdx: number;
    toIdx: number;
    isAoe?: boolean;
    isHeal?: boolean;
    skillStyle?: 'melee_dash' | 'beam_stream' | 'meteor_aoe' | 'shield_pillar' | 'control_prison';
    targetGroups?: CombatVfxTargetGroup[];
    durationMs?: number;
    id: number;
  } | null;
  hoveredSkillType?: 'single' | 'aoe' | 'buff' | null;
  showTurnHud?: boolean;
  pedestalSkin?: PedestalSkinId;
  arenaSkin?: ArenaSkinId;
}

const STADIUM_3D_CONFIG = {
  volcano: {
    bgHex: 0x160505,
    fogHex: 0x2a0808,
    floorHex: 0xc47a52,
    rimHex: 0xef4444,
    liquidHex: 0xf97316,
    ambientHex: 0xffedd5,
    ringCss: '#ef4444',
    label: 'Hỏa sơn',
  },
  forest: {
    bgHex: 0x041a10,
    fogHex: 0x062e1b,
    floorHex: 0xb7d48a,
    rimHex: 0x22c55e,
    liquidHex: 0x10b981,
    ambientHex: 0xdcfce7,
    ringCss: '#22c55e',
    label: 'Rừng',
  },
  ocean: {
    bgHex: 0x041428,
    fogHex: 0x082848,
    floorHex: 0xe2d2a8,
    rimHex: 0x38bdf8,
    liquidHex: 0x0284c7,
    ambientHex: 0xe0f2fe,
    ringCss: '#38bdf8',
    label: 'Đầm',
  },
  void: {
    bgHex: 0x0c051d,
    fogHex: 0x190936,
    floorHex: 0xb8a8c9,
    rimHex: 0xa855f7,
    liquidHex: 0x7e22ce,
    ambientHex: 0xf3e8ff,
    ringCss: '#a855f7',
    label: 'Hư không',
  },
};

// One arena: the player stands on +Z and the enemy stands on -Z.
// 4 columns evenly spaced: ΔX = 3.70 between adjacent slots.
// Vertical gap between rows: ΔZ = 2.90 (<= ΔX 3.70, satisfying vertical <= horizontal rule).
const PLAYER_SLOTS: [number, number, number][] = [
  [-5.55, 0, 4.1],
  [-1.85, 0, 4.1],
  [1.85, 0, 4.1],
  [5.55, 0, 4.1],
  [-5.55, 0, 7.0],
  [-1.85, 0, 7.0],
  [1.85, 0, 7.0],
  [5.55, 0, 7.0],
];

const OPP_SLOTS: [number, number, number][] = [
  [-5.55, 0, -3.8],
  [-1.85, 0, -3.8],
  [1.85, 0, -3.8],
  [5.55, 0, -3.8],
  [-5.55, 0, -6.7],
  [-1.85, 0, -6.7],
  [1.85, 0, -6.7],
  [5.55, 0, -6.7],
];

const ARENA_WIDTH = 22.4;
const ARENA_DEPTH = 21.2;

/** Player on +Z looks toward the enemy line. Species yaw corrects meshes that face the other way. */
function standFacing(side: 'player' | 'opp', speciesId: string, stage: 1 | 2 | 3): number {
  return (side === 'player' ? Math.PI : 0) + beastFacingYaw(speciesId, stage);
}

// Fallback initial screen percentages before first 3D projection frame
const INITIAL_PLAYER_HUD = [
  { left: '16%', top: '58%' },
  { left: '38%', top: '58%' },
  { left: '60%', top: '58%' },
  { left: '82%', top: '58%' },
  { left: '16%', top: '76%' },
  { left: '38%', top: '76%' },
  { left: '60%', top: '76%' },
  { left: '82%', top: '76%' },
];

const INITIAL_OPP_HUD = [
  { left: '16%', top: '30%' },
  { left: '38%', top: '30%' },
  { left: '60%', top: '30%' },
  { left: '82%', top: '30%' },
  { left: '16%', top: '16%' },
  { left: '38%', top: '16%' },
  { left: '60%', top: '16%' },
  { left: '82%', top: '16%' },
];

const RARITY_3D_HEX: Record<BeastRarity, number> = {
  Common: 0x94a3b8,
  Rare: 0x38bdf8,
  Epic: 0xc084fc,
  Legendary: 0xf59e0b,
  Mythic: 0xef4444,
};

interface PedestalRig {
  group: THREE.Group;
  ringMat: THREE.MeshBasicMaterial;
  beamMesh: THREE.Mesh;
  beamMat: THREE.MeshBasicMaterial;
  basePos: THREE.Vector3;
}

// ============================================================================
// DISTINCT 3D ELEMENTAL SKILL GEOMETRY GENERATORS (9 Elements x Unique Meshes)
// ============================================================================

function createRangedProjectile3D(element: BeastElement, vfxColor: number): THREE.Group {
  const g = new THREE.Group();

  switch (element) {
    case 'fire': {
      // Roaring Flame Meteor Core with 4 outward flame spikes
      const coreGeo = new THREE.IcosahedronGeometry(0.36, 1);
      const coreMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
      g.add(new THREE.Mesh(coreGeo, coreMat));

      const auraGeo = new THREE.SphereGeometry(0.48, 12, 12);
      const auraMat = new THREE.MeshBasicMaterial({ color: vfxColor, transparent: true, opacity: 0.85 });
      g.add(new THREE.Mesh(auraGeo, auraMat));

      const spikeGeo = new THREE.ConeGeometry(0.16, 0.55, 4);
      const spikeMat = new THREE.MeshBasicMaterial({ color: 0xfb923c });
      for (let i = 0; i < 4; i++) {
        const spike = new THREE.Mesh(spikeGeo, spikeMat);
        const ang = (i / 4) * Math.PI * 2;
        spike.position.set(Math.cos(ang) * 0.35, Math.sin(ang) * 0.35, 0);
        spike.rotation.z = ang - Math.PI / 2;
        g.add(spike);
      }
      break;
    }
    case 'water': {
      // Aqua Bubble Orb: Translucent glass water sphere + twin swirling wave rings
      const bubbleGeo = new THREE.SphereGeometry(0.46, 16, 16);
      const bubbleMat = new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.78,
        roughness: 0.1,
        metalness: 0.2,
      });
      g.add(new THREE.Mesh(bubbleGeo, bubbleMat));

      const ring1Geo = new THREE.TorusGeometry(0.64, 0.05, 8, 24);
      const ringMat = new THREE.MeshBasicMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.85 });
      const ring1 = new THREE.Mesh(ring1Geo, ringMat);
      ring1.rotation.x = Math.PI * 0.25;
      g.add(ring1);

      const ring2 = new THREE.Mesh(ring1Geo, ringMat);
      ring2.rotation.y = Math.PI * 0.35;
      g.add(ring2);

      const pearlGeo = new THREE.SphereGeometry(0.18, 10, 10);
      const pearlMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
      g.add(new THREE.Mesh(pearlGeo, pearlMat));
      break;
    }
    case 'ice': {
      // Glacial 3-Pronged Icicle Javelin: Diamond crystal cone + orbiting frost shards
      const javelinGeo = new THREE.ConeGeometry(0.24, 1.85, 5);
      javelinGeo.rotateX(Math.PI / 2);
      const iceMat = new THREE.MeshStandardMaterial({
        color: 0xcffafe,
        emissive: 0x06b6d4,
        emissiveIntensity: 0.6,
        roughness: 0.2,
        metalness: 0.4,
      });
      g.add(new THREE.Mesh(javelinGeo, iceMat));

      const shardGeo = new THREE.ConeGeometry(0.12, 0.85, 4);
      shardGeo.rotateX(Math.PI / 2);
      const leftShard = new THREE.Mesh(shardGeo, iceMat);
      leftShard.position.set(-0.35, 0.15, -0.3);
      g.add(leftShard);

      const rightShard = new THREE.Mesh(shardGeo, iceMat);
      rightShard.position.set(0.35, 0.15, -0.3);
      g.add(rightShard);

      const hexRingGeo = new THREE.TorusGeometry(0.48, 0.04, 6, 6);
      const hexMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
      g.add(new THREE.Mesh(hexRingGeo, hexMat));
      break;
    }
    case 'lightning': {
      // True Segmented Zig-Zag Lightning Bolt with plasma core
      const boltGroup = new THREE.Group();
      const segGeo = new THREE.CylinderGeometry(0.07, 0.07, 0.65, 5);
      const boltMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });

      const seg1 = new THREE.Mesh(segGeo, boltMat);
      seg1.rotation.z = 0.55;
      seg1.position.set(-0.16, 0, -0.55);
      boltGroup.add(seg1);

      const seg2 = new THREE.Mesh(segGeo, boltMat);
      seg2.rotation.z = -0.55;
      seg2.position.set(0.16, 0, 0);
      boltGroup.add(seg2);

      const seg3 = new THREE.Mesh(segGeo, boltMat);
      seg3.rotation.z = 0.55;
      seg3.position.set(-0.12, 0, 0.55);
      boltGroup.add(seg3);

      const tipGeo = new THREE.ConeGeometry(0.18, 0.48, 4);
      tipGeo.rotateX(Math.PI / 2);
      const tipMesh = new THREE.Mesh(tipGeo, boltMat);
      tipMesh.position.set(0, 0, 0.95);
      boltGroup.add(tipMesh);

      const plasmaCoreGeo = new THREE.DodecahedronGeometry(0.24, 0);
      const plasmaMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
      boltGroup.add(new THREE.Mesh(plasmaCoreGeo, plasmaMat));

      g.add(boltGroup);
      break;
    }
    case 'nature': {
      // 4-Bladed Razor Leaf Shuriken (Phi Tiêu Lá Cắt)
      const leafGroup = new THREE.Group();
      const leafGeo = new THREE.ConeGeometry(0.18, 0.82, 3);
      const leafMat = new THREE.MeshBasicMaterial({ color: 0x22c55e });

      for (let i = 0; i < 4; i++) {
        const leaf = new THREE.Mesh(leafGeo, leafMat);
        const ang = (i / 4) * Math.PI * 2;
        leaf.position.set(Math.cos(ang) * 0.42, Math.sin(ang) * 0.42, 0);
        leaf.rotation.z = ang - Math.PI / 2;
        leaf.scale.set(1, 1, 0.25);
        leafGroup.add(leaf);
      }

      const seedGeo = new THREE.SphereGeometry(0.2, 10, 10);
      const seedMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
      leafGroup.add(new THREE.Mesh(seedGeo, seedMat));

      g.add(leafGroup);
      break;
    }
    case 'earth': {
      // Craggy Faceted Boulder with tumbling debris
      const rockGeo = new THREE.DodecahedronGeometry(0.52, 0);
      const rockMat = new THREE.MeshStandardMaterial({
        color: 0xd97706,
        roughness: 0.85,
        metalness: 0.1,
      });
      g.add(new THREE.Mesh(rockGeo, rockMat));

      const miniRockGeo = new THREE.DodecahedronGeometry(0.15, 0);
      const mini1 = new THREE.Mesh(miniRockGeo, rockMat);
      mini1.position.set(-0.48, 0.35, 0.2);
      g.add(mini1);

      const mini2 = new THREE.Mesh(miniRockGeo, rockMat);
      mini2.position.set(0.48, -0.25, -0.2);
      g.add(mini2);
      break;
    }
    case 'wind': {
      // Spiral Gale Drill (Mũi Khoan Gió Lốc)
      const drillGeo = new THREE.ConeGeometry(0.48, 1.85, 12, 1, true);
      drillGeo.rotateX(-Math.PI / 2);
      const drillMat = new THREE.MeshBasicMaterial({
        color: 0x14b8a6,
        wireframe: true,
        transparent: true,
        opacity: 0.7,
      });
      g.add(new THREE.Mesh(drillGeo, drillMat));

      const ringSpiralGeo = new THREE.TorusGeometry(0.56, 0.05, 6, 20, Math.PI * 1.5);
      const spiralMat = new THREE.MeshBasicMaterial({ color: 0x99f6e4 });
      const spiralMesh = new THREE.Mesh(ringSpiralGeo, spiralMat);
      spiralMesh.rotation.x = Math.PI * 0.4;
      g.add(spiralMesh);
      break;
    }
    case 'dark': {
      // Void Singularity (Hố Đen Hư Không)
      const voidCoreGeo = new THREE.SphereGeometry(0.38, 16, 16);
      const voidCoreMat = new THREE.MeshStandardMaterial({
        color: 0x0f0b1e,
        roughness: 0.2,
      });
      g.add(new THREE.Mesh(voidCoreGeo, voidCoreMat));

      const diskGeo = new THREE.RingGeometry(0.46, 0.88, 24);
      const diskMat = new THREE.MeshBasicMaterial({
        color: 0xa855f7,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.85,
      });
      const diskMesh = new THREE.Mesh(diskGeo, diskMat);
      diskMesh.rotation.x = Math.PI * 0.3;
      g.add(diskMesh);
      break;
    }
    case 'light':
    default: {
      // Holy Saint Greatsword (Thánh Kiếm Hoàng Kim)
      const bladeGeo = new THREE.BoxGeometry(0.1, 1.75, 0.26);
      bladeGeo.rotateX(Math.PI / 2);
      const bladeMat = new THREE.MeshStandardMaterial({
        color: 0xfef08a,
        emissive: 0xfde047,
        emissiveIntensity: 0.7,
        metalness: 0.8,
        roughness: 0.2,
      });
      g.add(new THREE.Mesh(bladeGeo, bladeMat));

      const guardGeo = new THREE.BoxGeometry(0.52, 0.08, 0.12);
      const guardMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
      const guardMesh = new THREE.Mesh(guardGeo, guardMat);
      guardMesh.position.z = -0.45;
      g.add(guardMesh);

      const haloGeo = new THREE.TorusGeometry(0.42, 0.04, 8, 24);
      const haloMat = new THREE.MeshBasicMaterial({ color: 0xfde047 });
      const haloMesh = new THREE.Mesh(haloGeo, haloMat);
      haloMesh.position.z = -0.45;
      g.add(haloMesh);
      break;
    }
  }

  return g;
}

function createAoeMesh3D(element: BeastElement, vfxColor: number): THREE.Group {
  const g = new THREE.Group();

  switch (element) {
    case 'water': {
      // Giant Tidal Hydro Sphere crashing down with wave rings
      const sphereGeo = new THREE.SphereGeometry(0.85, 16, 16);
      const sphereMat = new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.8,
        roughness: 0.1,
      });
      g.add(new THREE.Mesh(sphereGeo, sphereMat));

      const waveRingGeo = new THREE.TorusGeometry(1.2, 0.09, 8, 24);
      const waveMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85 });
      g.add(new THREE.Mesh(waveRingGeo, waveMat));
      break;
    }
    case 'ice': {
      // Glacial Comet Cluster (Giant ice octahedron with frost spikes)
      const cometGeo = new THREE.OctahedronGeometry(0.85, 0);
      const cometMat = new THREE.MeshStandardMaterial({
        color: 0xcffafe,
        emissive: 0x06b6d4,
        emissiveIntensity: 0.9,
      });
      g.add(new THREE.Mesh(cometGeo, cometMat));
      break;
    }
    case 'lightning': {
      // Sky Thunder Pillar crashing down
      const boltGeo = new THREE.CylinderGeometry(0.18, 0.35, 3.2, 6);
      const boltMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
      g.add(new THREE.Mesh(boltGeo, boltMat));

      const sparkGeo = new THREE.DodecahedronGeometry(0.7, 0);
      const sparkMat = new THREE.MeshBasicMaterial({ color: 0xffffff, wireframe: true });
      g.add(new THREE.Mesh(sparkGeo, sparkMat));
      break;
    }
    case 'nature': {
      // Solar Seed Blossom crashing down with orbiting leaf ring
      const coreGeo = new THREE.DodecahedronGeometry(0.72, 0);
      const coreMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x15803d });
      g.add(new THREE.Mesh(coreGeo, coreMat));

      const leafRingGeo = new THREE.TorusGeometry(1.05, 0.08, 6, 12);
      const leafMat = new THREE.MeshBasicMaterial({ color: 0x4ade80 });
      g.add(new THREE.Mesh(leafRingGeo, leafMat));
      break;
    }
    case 'earth': {
      // Ancient Monolith Megalith Slab
      const slabGeo = new THREE.BoxGeometry(0.85, 1.8, 0.85);
      const slabMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.9 });
      g.add(new THREE.Mesh(slabGeo, slabMat));
      break;
    }
    case 'dark': {
      // Oblivion Void Supernova Sphere
      const voidGeo = new THREE.SphereGeometry(0.8, 16, 16);
      const voidMat = new THREE.MeshStandardMaterial({ color: 0x1e1b4b, roughness: 0.2 });
      g.add(new THREE.Mesh(voidGeo, voidMat));

      const haloGeo = new THREE.RingGeometry(0.9, 1.45, 24);
      const haloMat = new THREE.MeshBasicMaterial({ color: 0xa855f7, side: THREE.DoubleSide });
      g.add(new THREE.Mesh(haloGeo, haloMat));
      break;
    }
    case 'light': {
      // Giant Holy Excalibur Greatsword plunging from heavens
      const swordGeo = new THREE.BoxGeometry(0.2, 2.8, 0.45);
      const swordMat = new THREE.MeshStandardMaterial({
        color: 0xfef08a,
        emissive: 0xfde047,
        emissiveIntensity: 0.9,
      });
      g.add(new THREE.Mesh(swordGeo, swordMat));
      break;
    }
    case 'fire':
    default: {
      // Craggy Molten Lava Meteor with Flaming Cone Tail
      const meteorGeo = new THREE.DodecahedronGeometry(0.78, 1);
      const meteorMat = new THREE.MeshStandardMaterial({
        color: vfxColor,
        emissive: vfxColor,
        emissiveIntensity: 1.2,
        roughness: 0.3,
      });
      g.add(new THREE.Mesh(meteorGeo, meteorMat));

      const tailGeo = new THREE.ConeGeometry(0.55, 2.2, 8);
      const tailMat = new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.75 });
      const tailMesh = new THREE.Mesh(tailGeo, tailMat);
      tailMesh.position.y = 1.1;
      g.add(tailMesh);
      break;
    }
  }

  return g;
}

function createMeleeMesh3D(element: BeastElement, vfxColor: number): THREE.Group {
  const g = new THREE.Group();

  const crescentGeo = new THREE.TorusGeometry(0.95, 0.12, 8, 24, Math.PI * 1.15);
  const crescentMat = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide });
  g.add(new THREE.Mesh(crescentGeo, crescentMat));

  if (element === 'ice') {
    const iceEdgeGeo = new THREE.TorusGeometry(1.15, 0.08, 6, 6, Math.PI * 1.25);
    const iceMat = new THREE.MeshBasicMaterial({ color: 0x06b6d4, transparent: true, opacity: 0.9 });
    g.add(new THREE.Mesh(iceEdgeGeo, iceMat));
  } else if (element === 'lightning') {
    const boltGeo = new THREE.TorusGeometry(1.12, 0.08, 4, 16, Math.PI * 1.3);
    const boltMat = new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.95 });
    g.add(new THREE.Mesh(boltGeo, boltMat));
  } else if (element === 'nature') {
    const leafWaveGeo = new THREE.TorusGeometry(1.12, 0.1, 5, 18, Math.PI * 1.25);
    const leafMat = new THREE.MeshBasicMaterial({ color: 0x22c55e, transparent: true, opacity: 0.85 });
    g.add(new THREE.Mesh(leafWaveGeo, leafMat));
  } else {
    const outerBladeGeo = new THREE.TorusGeometry(1.12, 0.08, 8, 24, Math.PI * 1.25);
    const outerBladeMat = new THREE.MeshBasicMaterial({ color: vfxColor, transparent: true, opacity: 0.85 });
    g.add(new THREE.Mesh(outerBladeGeo, outerBladeMat));
  }

  return g;
}

function createControlPrisonMesh3D(element: BeastElement, vfxColor: number): THREE.Group {
  const g = new THREE.Group();

  if (element === 'ice') {
    const bergGeo = new THREE.CylinderGeometry(1.2, 1.28, 2.7, 6);
    const bergMat = new THREE.MeshStandardMaterial({
      color: 0xcffafe,
      transparent: true,
      opacity: 0.65,
      roughness: 0.15,
      metalness: 0.3,
    });
    g.add(new THREE.Mesh(bergGeo, bergMat));

    const wireMat = new THREE.MeshBasicMaterial({ color: 0xffffff, wireframe: true });
    g.add(new THREE.Mesh(bergGeo, wireMat));
  } else if (element === 'lightning') {
    const ringGeo = new THREE.TorusGeometry(1.18, 0.05, 8, 24);
    const ringMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    const r1 = new THREE.Mesh(ringGeo, ringMat);
    const r2 = new THREE.Mesh(ringGeo, ringMat);
    r2.rotation.x = Math.PI * 0.5;
    const r3 = new THREE.Mesh(ringGeo, ringMat);
    r3.rotation.y = Math.PI * 0.5;
    g.add(r1, r2, r3);
  } else if (element === 'dark') {
    const spireGeo = new THREE.OctahedronGeometry(1.25, 0);
    const spireMat = new THREE.MeshBasicMaterial({
      color: 0xa855f7,
      wireframe: true,
      transparent: true,
      opacity: 0.9,
    });
    g.add(new THREE.Mesh(spireGeo, spireMat));

    const innerGeo = new THREE.SphereGeometry(0.85, 12, 12);
    const innerMat = new THREE.MeshBasicMaterial({ color: 0x1e1b4b, transparent: true, opacity: 0.7 });
    g.add(new THREE.Mesh(innerGeo, innerMat));
  } else {
    const prisonGeo = new THREE.OctahedronGeometry(1.15, 0);
    const prisonMat = new THREE.MeshBasicMaterial({
      color: vfxColor,
      wireframe: true,
      transparent: true,
      opacity: 0.9,
    });
    g.add(new THREE.Mesh(prisonGeo, prisonMat));
  }

  return g;
}

function createShieldPillarMesh3D(_element: BeastElement, vfxColor: number): THREE.Group {
  const g = new THREE.Group();

  const pillarGeo = new THREE.CylinderGeometry(1.15, 1.15, 3.8, 16, 1, true);
  const pillarMat = new THREE.MeshBasicMaterial({
    color: vfxColor,
    transparent: true,
    opacity: 0.45,
    side: THREE.DoubleSide,
  });
  g.add(new THREE.Mesh(pillarGeo, pillarMat));

  const domeGeo = new THREE.IcosahedronGeometry(1.25, 1);
  const domeMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    wireframe: true,
    transparent: true,
    opacity: 0.75,
  });
  g.add(new THREE.Mesh(domeGeo, domeMat));

  return g;
}

interface Active3DVfx {
  mesh: THREE.Group;
  startPos: THREE.Vector3;
  targetPositions: THREE.Vector3[];
  color: number;
  startTime: number;
  duration: number;
  isAoe: boolean;
  skillStyle: 'melee_dash' | 'beam_stream' | 'meteor_aoe' | 'shield_pillar' | 'control_prison';
  shockwaves: { mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial }[];
  impacted: boolean;
}

export const Arena3v3Stage: React.FC<Arena3v3StageProps> = ({
  stageTheme,
  stageTitle: _stageTitle,
  turnNumber,
  turnOrderQueue,
  playerTeam,
  oppTeam,
  activeUnit,
  selectedTargetIdx,
  onSelectTarget,
  attackingUnit,
  hurtUnit,
  floatingText,
  activeVfx,
  hoveredSkillType,
  showTurnHud: _showTurnHud = true,
  pedestalSkin,
  arenaSkin,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [cameraMode, setCameraMode] = useState<'cinematic' | 'tactical'>('tactical');
  const [webglGeneration, setWebglGeneration] = useState(0);
  const [webglUnavailable, setWebglUnavailable] = useState(false);
  const webglLiveRef = useRef(true);
  const webglRetriesRef = useRef(0);
  const activePedestalSkin = pedestalSkin || beastInventoryService.getEquippedPedestal();
  const activeArenaSkin = arenaSkin || beastInventoryService.getEquippedArena();
  const arenaSkinDef = ARENA_SKIN_CATALOG[activeArenaSkin];
  const effectiveThemeKey =
    activeArenaSkin !== 'meadow_glade' && arenaSkinDef?.stageThemeOverride
      ? arenaSkinDef.stageThemeOverride
      : stageTheme;
  const baseThemeCfg = STADIUM_3D_CONFIG[effectiveThemeKey] || STADIUM_3D_CONFIG.volcano;
  const themeCfg =
    activeArenaSkin !== 'meadow_glade' && arenaSkinDef
      ? {
          ...baseThemeCfg,
          floorHex: arenaSkinDef.primaryHex,
          rimHex: arenaSkinDef.accentHex,
          ringCss: arenaSkinDef.cssColor,
        }
      : baseThemeCfg;

  // Map of DOM elements for real-time 60fps 3D -> 2D Screen Projection
  const hudDomRefs = useRef<Map<string, HTMLDivElement>>(new Map());

  const combatStateRef = useRef({
    playerTeam,
    oppTeam,
    activeUnit,
    selectedTargetIdx,
    attackingUnit,
    hurtUnit,
    hoveredSkillType,
    cameraMode,
    activeVfx,
  });
  combatStateRef.current = {
    playerTeam,
    oppTeam,
    activeUnit,
    selectedTargetIdx,
    attackingUnit,
    hurtUnit,
    hoveredSkillType,
    cameraMode,
    activeVfx,
  };

  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const vfxQueueRef = useRef<Active3DVfx[]>([]);
  const cameraShakeRef = useRef<number>(0);
  const impactFlashLightRef = useRef<THREE.PointLight | null>(null);
  const beastInstancesRef = useRef<Map<string, { key: string; inst: Beast3DInstance }>>(new Map());
  const pedestalsRef = useRef<{ player: PedestalRig[]; opp: PedestalRig[] }>({ player: [], opp: [] });

  const retryWebGL = () => {
    resetWebGLAvailabilityCache();
    webglRetriesRef.current = 0;
    webglLiveRef.current = true;
    setWebglUnavailable(false);
    setWebglGeneration((generation) => generation + 1);
  };

  // Build & Run the Full 3D WebGL Colosseum Scene
  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const instances = beastInstancesRef.current;

    webglLiveRef.current = true;

    const existingGl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (existingGl?.isContextLost()) {
      if (webglRetriesRef.current >= 2) {
        webglLiveRef.current = false;
        setWebglUnavailable(true);
        return;
      }
      webglRetriesRef.current += 1;
      setWebglGeneration((generation) => generation + 1);
      return;
    }

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: true,
        powerPreference: 'high-performance',
        failIfMajorPerformanceCaveat: false,
      });
    } catch {
      webglLiveRef.current = false;
      setWebglUnavailable(true);
      return;
    }
    setWebglUnavailable(false);

    const gl = renderer.getContext();
    const unbindLoss = setupWebGLContextLossHandlers(
      canvas,
      () => {
        if (!gl.isContextLost()) return;
        webglLiveRef.current = false;
        if (webglRetriesRef.current >= 2) {
          setWebglUnavailable(true);
          return;
        }
        webglRetriesRef.current += 1;
        setWebglGeneration((generation) => generation + 1);
      },
      () => {
        webglLiveRef.current = true;
        setWebglUnavailable(false);
      }
    );

    const lowPowerDevice = window.matchMedia('(max-width: 768px)').matches || (navigator.hardwareConcurrency || 4) <= 4;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, lowPowerDevice ? 1.35 : 1.75));
    renderer.shadowMap.enabled = !lowPowerDevice;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(stageTheme === 'void' ? 0x2a2448 : 0xc5dff0);
    scene.fog = new THREE.FogExp2(stageTheme === 'void' ? 0x2a2448 : 0xc5dff0, 0.014);
    sceneRef.current = scene;
    const camera = new THREE.PerspectiveCamera(42, container.clientWidth / Math.max(1, container.clientHeight), 0.1, 160);
    cameraRef.current = camera;
    const defaultCamPos = new THREE.Vector3(0, 23.5, 16.5);
    const currentCamPos = defaultCamPos.clone();
    const currentLookAt = new THREE.Vector3(0, 0.1, 1.9);
    camera.position.copy(currentCamPos);
    camera.lookAt(currentLookAt);

    // 1. 3D Volumetric Lighting & Shadows
    const hemiLight = new THREE.HemisphereLight(themeCfg.ambientHex, 0x8a7a62, 1.55);
    scene.add(hemiLight);

    const dirLight = new THREE.DirectionalLight(0xffffff, 2.25);
    dirLight.position.set(8, 16, 10);
    dirLight.castShadow = !lowPowerDevice;
    dirLight.shadow.mapSize.width = lowPowerDevice ? 512 : 1024;
    dirLight.shadow.mapSize.height = lowPowerDevice ? 512 : 1024;
    dirLight.shadow.camera.near = 1;
    dirLight.shadow.camera.far = 40;
    const d = 12;
    dirLight.shadow.camera.left = -d;
    dirLight.shadow.camera.right = d;
    dirLight.shadow.camera.top = d;
    dirLight.shadow.camera.bottom = -d;
    scene.add(dirLight);

    const rimLightLeft = new THREE.PointLight(themeCfg.rimHex, 3.5, 22);
    rimLightLeft.position.set(-9, 4, -4);
    scene.add(rimLightLeft);

    const rimLightRight = new THREE.PointLight(themeCfg.liquidHex, 3.5, 22);
    rimLightRight.position.set(9, 4, -4);
    scene.add(rimLightRight);

    // Dynamic Impact Explosion PointLight
    const impactLight = new THREE.PointLight(0xfde047, 0, 18);
    impactLight.position.set(0, 2.5, 0);
    scene.add(impactLight);
    impactFlashLightRef.current = impactLight;

    scene.add(createSkyDome());
    const fieldGeo = new THREE.PlaneGeometry(120, 120, 16, 16);
    const fieldMat = new THREE.MeshStandardMaterial({
      color: themeCfg.floorHex,
      roughness: 0.86,
      metalness: 0.02,
    });
    applyGroundPbr(fieldMat, biomeGroundKind(stageTheme), 10);
    const fieldMesh = new THREE.Mesh(fieldGeo, fieldMat);
    fieldMesh.rotation.x = -Math.PI / 2;
    fieldMesh.position.y = -0.28;
    scene.add(fieldMesh);

    const rectWidth = ARENA_WIDTH;
    const rectDepth = ARENA_DEPTH;
    const meadow = createRoundedArenaFloor(
      rectWidth,
      rectDepth,
      themeCfg.floorHex,
      biomeGroundKind(stageTheme)
    );
    meadow.position.y = 0;
    scene.add(meadow);

    // Central Dividing Stream / Tactical Midline & Center Emblem
    const midLineGeo = new THREE.PlaneGeometry(
      rectWidth - 0.8,
      0.35
    );
    const outerRingMat = new THREE.MeshBasicMaterial({
      color: themeCfg.rimHex,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.55,
    });
    const midLine = new THREE.Mesh(midLineGeo, outerRingMat);
    midLine.rotation.x = -Math.PI / 2;
    midLine.position.y = 0.02;
    scene.add(midLine);

    const centerCircleGeo = new THREE.RingGeometry(1.75, 2.05, 48);
    const centerCircle = new THREE.Mesh(centerCircleGeo, outerRingMat);
    centerCircle.rotation.x = -Math.PI / 2;
    centerCircle.position.y = 0.025;
    scene.add(centerCircle);

    // 3. Load Real 3D Environment Props (.glb trees, pillars, rocks, totems, plants) around the Colosseum
    let isCancelled = false;
    const envGroup = new THREE.Group();
    scene.add(envGroup);

    const perimeterSpots: [number, number, number][] = [
      // Cánh trái (chuyển dần sang 2 bên)
      [-8.0, 0, -8.5],
      [-9.8, 0, -5.5],
      [-10.6, 0, -1.8],
      [-10.6, 0, 2.2],
      [-9.8, 0, 6.0],
      // Cánh phải (chuyển dần sang 2 bên)
      [8.0, 0, -8.5],
      [9.8, 0, -5.5],
      [10.6, 0, -1.8],
      [10.6, 0, 2.2],
      [9.8, 0, 6.0],
    ];

    perimeterSpots.forEach(([px, py, pz], idx) => {
      const propKey =
        stageTheme === 'forest'
          ? idx % 3 === 0
            ? 'rock'
            : 'tree'
          : stageTheme === 'ocean'
            ? idx % 2 === 0
              ? 'pillar'
              : 'rock'
            : stageTheme === 'void'
              ? idx % 2 === 0
                ? 'totem'
                : 'rock'
              : idx % 2 === 0
                ? 'pillar'
                : 'rock';

      const targetH = propKey === 'tree' ? 3.6 : propKey === 'pillar' ? 3.3 : propKey === 'totem' ? 3.0 : 1.9;
      if (propKey === 'tree') {
        const tree = createNaturalTree(targetH, 1);
        tree.position.set(px, py, pz);
        tree.rotation.y = idx * 1.1;
        envGroup.add(tree);
        return;
      }
      loadEnvironmentProp3D(propKey, targetH).then((propObj) => {
        if (isCancelled) return;
        propObj.position.set(px, py, pz);
        propObj.rotation.y = idx * 1.1;
        envGroup.add(propObj);
      });
    });

    // 4. 3D Ambient Particles (Embers, Fireflies, Bubbles, Void Dust)
    const particleCount = 90;
    const pPositions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      pPositions[i * 3] = (Math.random() - 0.5) * 22;
      pPositions[i * 3 + 1] = Math.random() * 7;
      pPositions[i * 3 + 2] = (Math.random() - 0.5) * 14;
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPositions, 3));
    const pMat = new THREE.PointsMaterial({
      color: themeCfg.rimHex,
      size: 0.18,
      transparent: true,
      opacity: 0.75,
    });
    const particleSystem = new THREE.Points(pGeo, pMat);
    scene.add(particleSystem);

    // 5. Build 6 3D Stone Battle Pedestals (3 Player + 3 Opponent)
    const createPedestal = (coords: [number, number, number]): PedestalRig => {
      const group = new THREE.Group();
      const basePos = new THREE.Vector3(coords[0], coords[1], coords[2]);
      group.position.copy(basePos);

      const stone = buildCustomPedestalMesh(activePedestalSkin);
      group.add(stone);

      const ringGeo = new THREE.TorusGeometry(1.22, 0.06, 8, 32);
      const ringMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
      const ringMesh = new THREE.Mesh(ringGeo, ringMat);
      ringMesh.rotation.x = Math.PI / 2;
      ringMesh.position.y = 0.37;
      group.add(ringMesh);

      const beamGeo = new THREE.CylinderGeometry(1.05, 1.15, 2.2, 24, 1, true);
      const beamMat = new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const beamMesh = new THREE.Mesh(beamGeo, beamMat);
      beamMesh.position.y = 1.3;
      group.add(beamMesh);

      scene.add(group);
      return { group, ringMat, beamMesh, beamMat, basePos };
    };

    pedestalsRef.current = {
      player: PLAYER_SLOTS.map(createPedestal),
      opp: OPP_SLOTS.map(createPedestal),
    };

    const updateSize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (w > 0 && h > 0) {
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
      }
    };
    updateSize();
    window.addEventListener('resize', updateSize);

    // 6. Main 60FPS Three.js Render, Dynamic Camera & 3D->2D HUD Projection Loop
    let rafId = 0;
    let prevTime = performance.now();
    const projVec = new THREE.Vector3();
    const targetCamPos = new THREE.Vector3();
    const targetLookAt = new THREE.Vector3();

    const animate = (now: number) => {
      if (!webglLiveRef.current) {
        rafId = 0;
        return;
      }
      const dt = Math.min(0.1, (now - prevTime) / 1000);
      const elapsed = now / 1000;
      prevTime = now;

      const state = combatStateRef.current;
      const pSlots = PLAYER_SLOTS;
      const oSlots = OPP_SLOTS;
      const wide = state.cameraMode === 'tactical';

      // Camera stays behind the player line so a closer shot never looks from the enemy's back.
      if (state.cameraMode === 'cinematic' && state.attackingUnit) {
        const atkSide = state.attackingUnit.side;
        const atkSlots = atkSide === 'player' ? pSlots : oSlots;
        const atkUnit = (atkSide === 'player' ? state.playerTeam : state.oppTeam)[state.attackingUnit.index];
        const atkCoords = atkSlots[Math.min(atkSlots.length - 1, Math.max(0, atkUnit?.formationSlot ?? state.attackingUnit.index))];
        const activeVfxHasAoe = vfxQueueRef.current.some((v) => v.isAoe);

        if (activeVfxHasAoe) {
          targetCamPos.set(0, 15.2, 13.2);
          targetLookAt.set(0, 0.6, 0.4);
        } else {
          targetCamPos.set(atkCoords[0] * 0.08, 13.2, 12.2);
          targetLookAt.set(atkCoords[0] * 0.05, 0.7, 0.2);
        }
      } else {
        targetCamPos.set(
          Math.sin(elapsed * 0.45) * 0.08,
          (wide ? 23.5 : 19.5) + Math.cos(elapsed * 0.35) * 0.05,
          wide ? 16.5 : 14.5
        );
        targetLookAt.set(0, 0.1, wide ? 1.9 : 1.4);
      }

      currentCamPos.lerp(targetCamPos, dt * 5.5);
      currentLookAt.lerp(targetLookAt, dt * 6.5);

      let shakeX = 0;
      let shakeY = 0;
      if (cameraShakeRef.current > 0) {
        shakeX = Math.sin(now * 0.052) * cameraShakeRef.current * 0.32;
        shakeY = Math.cos(now * 0.041) * cameraShakeRef.current * 0.2;
        cameraShakeRef.current = Math.max(0, cameraShakeRef.current - dt * 2.8);
      }

      camera.position.set(currentCamPos.x + shakeX, currentCamPos.y + shakeY, currentCamPos.z);
      camera.lookAt(currentLookAt);
      camera.updateMatrixWorld();

      // Decay Impact Flash Light
      if (impactFlashLightRef.current && impactFlashLightRef.current.intensity > 0) {
        impactFlashLightRef.current.intensity = Math.max(0, impactFlashLightRef.current.intensity - dt * 18);
      }

      // Float ambient 3D particles upward
      const posAttr = pGeo.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < particleCount; i++) {
        let py = posAttr.getY(i) + dt * 0.85;
        if (py > 7.5) py = 0.2;
        posAttr.setY(i, py);
      }
      posAttr.needsUpdate = true;

      // Update Pedestal Highlights, Beast 3D Models & Real-Time 3D-to-2D HUD Screen Projection
      (['player', 'opp'] as const).forEach((side) => {
        const teamArr = side === 'player' ? state.playerTeam : state.oppTeam;
        const peds = pedestalsRef.current[side];

        peds.forEach((ped, slot) => {
          const denseIdx = teamArr.findIndex((item, index) => (item.formationSlot ?? index) === slot);
          const unit = denseIdx >= 0 ? teamArr[denseIdx] : undefined;
          const slotKey = `${side}_${slot}`;
          if (!unit) {
            ped.group.visible = true;
            ped.ringMat.color.setHex(0x64748b);
            ped.beamMat.opacity = 0;
            return;
          }
          ped.group.visible = true;

          const isCurrent = state.activeUnit.side === side && state.activeUnit.index === denseIdx && !unit.isFainted;
          const isTarget = side === 'opp' && state.selectedTargetIdx === denseIdx && !unit.isFainted;
          const isHoverAoe = side === 'opp' && state.hoveredSkillType === 'aoe' && !unit.isFainted;
          const isHoverBuff = side === 'player' && state.hoveredSkillType === 'buff' && !unit.isFainted;

          if (isCurrent) {
            ped.ringMat.color.setHex(0x38bdf8);
            ped.beamMat.color.setHex(0x38bdf8);
            ped.beamMat.opacity = 0.15 + Math.sin(elapsed * 4) * 0.04;
          } else if (isHoverAoe) {
            ped.ringMat.color.setHex(0xe879f9);
            ped.beamMat.color.setHex(0xe879f9);
            ped.beamMat.opacity = 0.16;
          } else if (isHoverBuff) {
            ped.ringMat.color.setHex(0x4ade80);
            ped.beamMat.color.setHex(0x4ade80);
            ped.beamMat.opacity = 0.15;
          } else if (isTarget) {
            ped.ringMat.color.setHex(0xf97316);
            ped.beamMat.color.setHex(0xf97316);
            ped.beamMat.opacity = 0.14;
          } else {
            const rarityHex = RARITY_3D_HEX[unit.rarity] || 0x94a3b8;
            ped.ringMat.color.setHex(rarityHex);
            if (unit.rarity === 'Mythic') {
              ped.beamMat.color.setHex(0xef4444);
              ped.beamMat.opacity = 0.12 + Math.sin(elapsed * 2.5) * 0.04;
            } else if (unit.rarity === 'Legendary') {
              ped.beamMat.color.setHex(0xf59e0b);
              ped.beamMat.opacity = 0.09 + Math.sin(elapsed * 2.0) * 0.03;
            } else if (unit.rarity === 'Epic') {
              ped.beamMat.color.setHex(0xc084fc);
              ped.beamMat.opacity = 0.06;
            } else {
              ped.beamMat.opacity = 0;
            }
          }

          const entry = beastInstancesRef.current.get(slotKey);
          let headWorldY = ped.basePos.y + 2.65;
          let currentWorldX = ped.basePos.x;
          let currentWorldZ = ped.basePos.z;

          if (entry) {
            const inst = entry.inst;
            const isAtk = state.attackingUnit?.side === side && state.attackingUnit.index === denseIdx;
            const isHrt = state.hurtUnit?.side === side && state.hurtUnit.index === denseIdx;

            inst.setHurtFlash(isHrt);
            if (unit.isFainted) {
              inst.setState('death');
            } else if (isAtk) {
              inst.setState('attack');
            } else if (isHrt) {
              inst.setState('hurt');
            } else {
              inst.setState('idle');
            }

            // Melee Dash & Lunge toward Target Position in 3D space
            let targetX = ped.basePos.x;
            let targetZ = ped.basePos.z;
            if (isAtk) {
              const curVfx = state.activeVfx;
              if (curVfx && curVfx.skillStyle === 'melee_dash') {
                const enemySlots = side === 'player' ? oSlots : pSlots;
                const tTeam = side === 'player' ? state.oppTeam : state.playerTeam;
                const tUnit = tTeam[curVfx.toIdx];
                const tCoord = enemySlots[Math.min(enemySlots.length - 1, Math.max(0, tUnit?.formationSlot ?? curVfx.toIdx))];
                targetX = THREE.MathUtils.lerp(ped.basePos.x, tCoord[0], 0.68);
                targetZ = THREE.MathUtils.lerp(ped.basePos.z, tCoord[2], 0.68);
              } else {
                targetZ = ped.basePos.z + (side === 'player' ? -1.4 : 1.4);
              }
            }
            inst.group.position.x = THREE.MathUtils.lerp(inst.group.position.x, targetX, dt * 13);
            inst.group.position.y = ped.basePos.y + 0.36;
            inst.group.position.z = THREE.MathUtils.lerp(inst.group.position.z, targetZ, dt * 13);
            inst.group.rotation.y = standFacing(side, unit.speciesId, unit.stage);

            inst.update(dt, elapsed);

            currentWorldX = inst.group.position.x;
            currentWorldZ = inst.group.position.z;
            headWorldY = inst.group.position.y + inst.headHeight;
          }

          // Project 3D Head Coordinates to 2D Screen Percentages for HUD Overlay
          const hudEl = hudDomRefs.current.get(slotKey);
          if (hudEl) {
            projVec.set(currentWorldX, headWorldY, currentWorldZ);
            projVec.project(camera);
            const pctX = Math.min(89, Math.max(11, (projVec.x * 0.5 + 0.5) * 100));
            const pctY = Math.min(84, Math.max(12, (-projVec.y * 0.5 + 0.5) * 100));
            const initialPos = side === 'player' ? INITIAL_PLAYER_HUD[slot] : INITIAL_OPP_HUD[slot];
            const offsetX = (pctX - Number.parseFloat(initialPos.left)) * container.clientWidth / 100;
            const offsetY = (pctY - Number.parseFloat(initialPos.top)) * container.clientHeight / 100;
            hudEl.style.transform = `translate3d(${offsetX.toFixed(1)}px, ${offsetY.toFixed(1)}px, 0) translate(-50%, -100%)`;
          }
        });
      });

      // Update Active 3D Skill Projectiles & 5 Distinct Choreography Styles
      for (let i = vfxQueueRef.current.length - 1; i >= 0; i--) {
        const vfx = vfxQueueRef.current[i];
        const progress = (now - vfx.startTime) / vfx.duration;

        if (progress <= 1) {
          vfx.targetPositions.forEach((tPos, tIdx) => {
            const childOrb = vfx.mesh.children[tIdx];
            if (!childOrb) return;

            if (vfx.skillStyle === 'meteor_aoe') {
              // Sky Meteor Barrage: Rain down from Y=9.5 diagonally onto each enemy
              const skyOrigin = new THREE.Vector3(tPos.x - 2.2, 9.5, tPos.z - 1.5);
              childOrb.position.lerpVectors(skyOrigin, tPos, progress);
              childOrb.rotation.x += dt * 12;
              childOrb.rotation.z += dt * 12;
            } else if (vfx.skillStyle === 'shield_pillar') {
              // Sanctuary Pillar & Hexagonal Dome rising at target
              childOrb.position.set(tPos.x, 0.4 + Math.sin(progress * Math.PI) * 0.8, tPos.z);
              childOrb.rotation.y += dt * 6;
              const s = 0.6 + Math.sin(progress * Math.PI) * 0.65;
              childOrb.scale.set(s, 1 + progress * 0.5, s);
            } else if (vfx.skillStyle === 'control_prison') {
              // Frost / Void Crystal Cage locking around target
              childOrb.position.set(tPos.x, 1.2, tPos.z);
              childOrb.rotation.y += dt * 9;
              const s = Math.min(1.25, progress * 1.6);
              childOrb.scale.setScalar(s);
            } else if (vfx.skillStyle === 'melee_dash') {
              // Melee Crescent Slash Arc at target
              childOrb.position.lerpVectors(vfx.startPos, tPos, Math.min(1, progress * 1.25));
              childOrb.rotation.z += dt * 18;
              childOrb.rotation.y += dt * 14;
            } else {
              // Beam Stream / Elemental Bolt
              childOrb.position.lerpVectors(vfx.startPos, tPos, progress);
              childOrb.position.y += Math.sin(progress * Math.PI) * 0.65;
              childOrb.rotation.x += dt * 10;
              childOrb.rotation.y += dt * 10;
            }
          });
        } else {
          if (!vfx.impacted) {
            vfx.impacted = true;
            cameraShakeRef.current = vfx.isAoe ? 0.28 : 0.16;
            if (impactFlashLightRef.current && vfx.targetPositions[0]) {
              impactFlashLightRef.current.color.setHex(vfx.color);
              impactFlashLightRef.current.position.copy(vfx.targetPositions[0]);
              impactFlashLightRef.current.position.y += 1.5;
              impactFlashLightRef.current.intensity = vfx.isAoe ? 9.5 : 5.5;
            }
            vfx.mesh.children.forEach((c) => {
              c.visible = false;
            });
            vfx.shockwaves.forEach((sw) => {
              sw.mesh.visible = true;
            });
          }
          const postProgress = (progress - 1) / 0.65;
          vfx.shockwaves.forEach((sw) => {
            const scale = 1 + postProgress * (vfx.isAoe ? 4.6 : 3.6);
            sw.mesh.scale.set(scale, scale, 1);
            sw.mat.opacity = Math.max(0, 0.9 * (1 - postProgress));
          });

          if (progress >= 1.65) {
            scene.remove(vfx.mesh);
            disposeObject3D(vfx.mesh);
            vfxQueueRef.current.splice(i, 1);
          }
        }
      }

      renderer.render(scene, camera);
      rafId = requestAnimationFrame(animate);
    };

    const handleDocumentVisibility = () => {
      if (document.hidden) {
        cancelAnimationFrame(rafId);
        rafId = 0;
        return;
      }
      if (rafId === 0 && webglLiveRef.current) {
        prevTime = performance.now();
        rafId = requestAnimationFrame(animate);
      }
    };
    document.addEventListener('visibilitychange', handleDocumentVisibility);
    rafId = requestAnimationFrame(animate);

    return () => {
      isCancelled = true;
      unbindLoss();
      cancelAnimationFrame(rafId);
      document.removeEventListener('visibilitychange', handleDocumentVisibility);
      window.removeEventListener('resize', updateSize);
      instances.forEach((entry) => entry.inst.dispose());
      instances.clear();
      for (const vfx of vfxQueueRef.current) {
        scene.remove(vfx.mesh);
        disposeObject3D(vfx.mesh);
      }
      vfxQueueRef.current = [];
      disposeScene(scene);
      disposeRenderer(renderer, true);
      sceneRef.current = null;
      cameraRef.current = null;
    };
  }, [stageTheme, activePedestalSkin, activeArenaSkin, webglGeneration, themeCfg.ambientHex, themeCfg.floorHex, themeCfg.liquidHex, themeCfg.rimHex]);

  // Synchronize 6 3D .glb Beast Models with playerTeam & oppTeam
  const teamSignature = [
    ...playerTeam.map((u, i) => `p_${i}_${u.speciesId}_${u.stage}_${u.level}_${u.isShiny}`),
    ...oppTeam.map((u, i) => `o_${i}_${u.speciesId}_${u.stage}_${u.level}_${u.isShiny}_${u.visualScale ?? 1}`),
  ].join('|');

  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;

    let isEffectCancelled = false;

    const syncSide = (side: 'player' | 'opp', units: CombatBeastUnit[], slots: [number, number, number][]) => {
      slots.forEach((coords, slot) => {
        const slotKey = `${side}_${slot}`;
        const unit = units.find((item, index) => (item.formationSlot ?? index) === slot);
        const existing = beastInstancesRef.current.get(slotKey);

        if (!unit) {
          if (existing) {
            scene.remove(existing.inst.group);
            existing.inst.dispose();
            beastInstancesRef.current.delete(slotKey);
          }
          return;
        }

        const unitSignature = `${unit.speciesId}_${unit.element}_${unit.stage}_${unit.level}_${unit.rarity}_${unit.isShiny}`;
        if (existing && existing.key === unitSignature) {
          return;
        }

        if (existing) {
          scene.remove(existing.inst.group);
          existing.inst.dispose();
          beastInstancesRef.current.delete(slotKey);
        }

        createBeast3DInstance({
          speciesId: unit.speciesId,
          element: unit.element,
          stage: unit.stage,
          level: unit.level,
          rarity: unit.rarity,
          isShiny: unit.isShiny,
          targetHeight: (unit.visualScale ?? 1) > 1.2 ? 2.15 : slot < 3 ? 1.62 : 1.42,
        }).then((inst) => {
          if (isEffectCancelled || !sceneRef.current) {
            inst.dispose();
            return;
          }
          const look = unit.visualScale ?? 1;
          inst.group.scale.multiplyScalar(look);
          inst.group.position.set(coords[0], coords[1] + 0.36, coords[2]);
          inst.group.rotation.y = standFacing(side, unit.speciesId, unit.stage);
          sceneRef.current.add(inst.group);
          beastInstancesRef.current.set(slotKey, { key: unitSignature, inst });
        });
      });
    };

    syncSide('player', playerTeam, PLAYER_SLOTS);
    syncSide('opp', oppTeam, OPP_SLOTS);

    return () => {
      isEffectCancelled = true;
    };
  }, [teamSignature, stageTheme, webglGeneration, playerTeam, oppTeam]);

  // Spawn target-accurate 3D skill effects. One action may create attack and ally-heal groups.
  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene || !activeVfx) return;

    const fromTeam = activeVfx.fromSide === 'player' ? playerTeam : oppTeam;
    const fromSlots = activeVfx.fromSide === 'player' ? PLAYER_SLOTS : OPP_SLOTS;
    const fromSlot = fromTeam[activeVfx.fromIdx]?.formationSlot ?? activeVfx.fromIdx;
    const startCoords = fromSlots[Math.min(fromSlots.length - 1, Math.max(0, fromSlot))];
    const startPos = new THREE.Vector3(startCoords[0], 1.4, startCoords[2]);
    const defaultTargetTeam = activeVfx.fromSide === 'player' ? oppTeam : playerTeam;
    const groups: CombatVfxTargetGroup[] = activeVfx.targetGroups?.length
      ? activeVfx.targetGroups
      : [{
          side: activeVfx.isHeal ? activeVfx.fromSide : activeVfx.fromSide === 'player' ? 'opp' : 'player',
          indices: activeVfx.isAoe
            ? defaultTargetTeam.flatMap((unit, index) => !unit.isFainted && unit.currentHp > 0 ? [index] : [])
            : [activeVfx.toIdx],
          kind: activeVfx.isHeal ? 'support' : 'attack',
        }];
    const elemColors = ELEMENT_3D_COLORS[activeVfx.type] || ELEMENT_3D_COLORS.fire;

    groups.forEach((targetGroup, groupIndex) => {
      const toTeam = targetGroup.side === 'player' ? playerTeam : oppTeam;
      const toSlots = targetGroup.side === 'player' ? PLAYER_SLOTS : OPP_SLOTS;
      const targetPositions = targetGroup.indices
        .filter((index) => toTeam[index] && !toTeam[index].isFainted && toTeam[index].currentHp > 0)
        .map((index) => {
          const slot = toSlots[Math.min(toSlots.length - 1, Math.max(0, toTeam[index].formationSlot ?? index))];
          return new THREE.Vector3(slot[0], 1.2, slot[2]);
        });
      if (targetPositions.length === 0) return;

      const isSupport = targetGroup.kind !== 'attack';
      const vfxColor = isSupport ? 0x4ade80 : elemColors.main;
      const isAoe = targetPositions.length > 1;
      const skillStyle = isSupport
        ? 'shield_pillar'
        : activeVfx.skillStyle || (isAoe ? 'meteor_aoe' : 'beam_stream');
      const vfxGroup = new THREE.Group();
      const shockwaves: { mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial }[] = [];

      targetPositions.forEach(() => {
        let orbGroup: THREE.Group;
        if (skillStyle === 'melee_dash') orbGroup = createMeleeMesh3D(activeVfx.type, vfxColor);
        else if (skillStyle === 'meteor_aoe') orbGroup = createAoeMesh3D(activeVfx.type, vfxColor);
        else if (skillStyle === 'shield_pillar') orbGroup = createShieldPillarMesh3D(activeVfx.type, vfxColor);
        else if (skillStyle === 'control_prison') orbGroup = createControlPrisonMesh3D(activeVfx.type, vfxColor);
        else orbGroup = createRangedProjectile3D(activeVfx.type, vfxColor);
        orbGroup.position.copy(startPos);
        vfxGroup.add(orbGroup);
      });

      targetPositions.forEach((tPos) => {
        const segments = activeVfx.type === 'ice' ? 6 : activeVfx.type === 'lightning' ? 8 : activeVfx.type === 'earth' ? 10 : 24;
        const swGeo = new THREE.RingGeometry(0.38, 0.82, segments);
        const swMat = new THREE.MeshBasicMaterial({ color: vfxColor, side: THREE.DoubleSide, transparent: true, opacity: 0.9 });
        const swMesh = new THREE.Mesh(swGeo, swMat);
        swMesh.rotation.x = -Math.PI / 2;
        swMesh.position.set(tPos.x, 0.42, tPos.z);
        swMesh.visible = false;
        vfxGroup.add(swMesh);
        shockwaves.push({ mesh: swMesh, mat: swMat });
      });

      scene.add(vfxGroup);
      vfxQueueRef.current.push({
        mesh: vfxGroup,
        startPos,
        targetPositions,
        color: vfxColor,
        startTime: performance.now() + groupIndex * 70,
        duration: activeVfx.durationMs ?? (isAoe ? 720 : 560),
        isAoe,
        skillStyle,
        shockwaves,
        impacted: false,
      });
    });
  }, [activeVfx, playerTeam, oppTeam]);

  // Render Floating Tactical HUD Card anchored over each 3D Beast via 3D->2D Screen Projection
  const renderUnitHudOverlay = (unit: CombatBeastUnit, idx: number, side: 'player' | 'opp', anchored = false) => {
    const boardSlot = unit.formationSlot ?? idx;
    const slotKey = `${side}_${boardSlot}`;
    const initPos = side === 'player' ? INITIAL_PLAYER_HUD[boardSlot] : INITIAL_OPP_HUD[boardSlot];
    if (!anchored && !initPos) return null;
    const isCurrentTurn = activeUnit.side === side && activeUnit.index === idx && !unit.isFainted;
    const isSelectedTarget = side === 'opp' && selectedTargetIdx === idx && !unit.isFainted;
    const isHoveredAoe = side === 'opp' && hoveredSkillType === 'aoe' && !unit.isFainted;
    const isHoveredBuff = side === 'player' && hoveredSkillType === 'buff' && !unit.isFainted;
    const hpPct = Math.max(0, Math.min(100, unit.maxHp > 0 ? (unit.currentHp / unit.maxHp) * 100 : 0));
    const visibleStatusIcons = unit.statusIcons.filter((icon) => !icon.includes('🛡')).slice(0, 3).join('');

    return (
      <Box
        key={unit.instanceId}
        title={`${unit.name} · ${ELEMENT_CONFIG[unit.element]?.label} · ${ROLE_CONFIG[unit.role]?.label || unit.role} · HP ${unit.currentHp}/${unit.maxHp}${unit.barrierHp > 0 ? ` · Khiên ${unit.barrierHp}` : ''}`}
        ref={(el: HTMLDivElement | null) => {
          if (anchored) return;
          if (el) hudDomRefs.current.set(slotKey, el);
          else hudDomRefs.current.delete(slotKey);
        }}
        onClick={() => {
          if (side === 'opp' && !unit.isFainted) {
            onSelectTarget(idx);
          }
        }}
        sx={{
          position: anchored ? 'relative' : 'absolute',
          left: anchored ? 'auto' : initPos.left,
          top: anchored ? 'auto' : initPos.top,
          transform: anchored ? 'none' : 'translate(-50%, -100%)',
          willChange: anchored ? 'auto' : 'transform',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          cursor: side === 'opp' && !unit.isFainted ? 'pointer' : 'default',
          zIndex: isCurrentTurn ? 18 : 12,
          opacity: unit.isFainted ? 0.32 : 1,
          transition: 'opacity 0.25s ease',
          pointerEvents: 'auto',
        }}
      >
        <Box
          sx={{
            position: 'relative',
            width: anchored ? '100%' : 'auto',
            minWidth: anchored ? { xs: 78, sm: 90 } : { xs: 86, sm: 102 },
            maxWidth: anchored ? 106 : 114,
            px: 0.5,
            pt: 0.35,
            pb: 0.35,
            borderRadius: 1.6,
            bgcolor: 'rgba(9, 13, 22, 0.94)',
            backdropFilter: 'blur(8px)',
            border: `1.5px solid ${
              isCurrentTurn
                ? '#38bdf8'
                : isHoveredAoe
                ? '#e879f9'
                : isHoveredBuff
                ? '#4ade80'
                : isSelectedTarget
                ? '#f97316'
                : (RARITY_CONFIG[unit.rarity]?.color || 'rgba(255,255,255,0.18)')
            }`,
            boxShadow: isCurrentTurn
              ? '0 0 14px rgba(56, 189, 248, 0.75)'
              : isSelectedTarget
              ? '0 0 12px rgba(249, 115, 22, 0.65)'
              : `0 3px 12px rgba(0,0,0,0.75), 0 0 8px ${RARITY_CONFIG[unit.rarity]?.glow || 'transparent'}`,
            transition: 'border-color 0.2s, box-shadow 0.2s',
          }}
        >
          {/* Header Row: Element Gem Badge + Lv.{unit.level} + Stars + Turn/Rarity Badge */}
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 0.3, mb: 0.2 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.35, minWidth: 0 }}>
              {/* Element Gem Badge */}
              <Box
                component="span"
                title={`Hệ: ${ELEMENT_CONFIG[unit.element]?.label || unit.element}`}
                sx={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  width: 13,
                  height: 13,
                  borderRadius: 99,
                  fontSize: '0.48rem',
                  lineHeight: 1,
                  bgcolor: `${ELEMENT_CONFIG[unit.element]?.color || '#38bdf8'}33`,
                  border: `1px solid ${ELEMENT_CONFIG[unit.element]?.color || '#38bdf8'}99`,
                  boxShadow: `0 0 4px ${ELEMENT_CONFIG[unit.element]?.color || '#38bdf8'}55`,
                  flexShrink: 0,
                }}
              >
                {ELEMENT_CONFIG[unit.element]?.icon}
              </Box>

              {/* Level Number */}
              <Typography
                variant="caption"
                sx={{
                  color: '#fde047',
                  fontWeight: 900,
                  fontSize: '0.54rem',
                  lineHeight: 1,
                  flexShrink: 0,
                  letterSpacing: '0.02em',
                }}
              >
                Lv.{unit.level}
              </Typography>

              {/* Stars on same line as Level */}
              {unit.stars > 1 && (
                <Box
                  component="span"
                  title={`${unit.stars} sao`}
                  sx={{
                    color: '#fbbf24',
                    fontSize: '0.50rem',
                    fontWeight: 900,
                    lineHeight: 1,
                    letterSpacing: '-0.05em',
                    filter: 'drop-shadow(0 0 2px rgba(251, 191, 36, 0.6))',
                    flexShrink: 0,
                  }}
                >
                  {'★'.repeat(unit.stars)}
                </Box>
              )}
            </Box>

            {/* Turn / Target Badge OR Rarity Jewel Gem */}
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.2, flexShrink: 0 }}>
              {(isCurrentTurn || isSelectedTarget || isHoveredAoe || isHoveredBuff) ? (
                <Box
                  sx={{
                    bgcolor: isCurrentTurn ? '#0284c7' : isSelectedTarget ? '#ea580c' : isHoveredAoe ? '#9333ea' : '#16a34a',
                    color: '#fff',
                    fontSize: '0.44rem',
                    fontWeight: 900,
                    px: 0.35,
                    py: 0.02,
                    borderRadius: 0.6,
                    whiteSpace: 'nowrap',
                    letterSpacing: '0.01em',
                  }}
                >
                  {isCurrentTurn ? 'Lượt' : isSelectedTarget ? 'Chọn' : isHoveredAoe ? 'AOE' : 'Buff'}
                </Box>
              ) : (
                <Box
                  sx={{
                    width: 6,
                    height: 6,
                    borderRadius: '50%',
                    bgcolor: RARITY_CONFIG[unit.rarity]?.color || '#94a3b8',
                    boxShadow: `0 0 5px ${RARITY_CONFIG[unit.rarity]?.color || '#94a3b8'}`,
                    border: '1px solid rgba(255,255,255,0.4)',
                  }}
                  title={`Độ hiếm: ${RARITY_CONFIG[unit.rarity]?.label || unit.rarity}`}
                />
              )}
            </Box>
          </Box>

          {/* Row 2: Beast Name (Unobstructed, full width, no stars crowding) */}
          <Box sx={{ display: 'flex', alignItems: 'center', mb: 0.2 }}>
            <Typography
              variant="caption"
              title={`${unit.name} · Lv.${unit.level} · ${RARITY_CONFIG[unit.rarity]?.label || unit.rarity}`}
              sx={{
                fontWeight: 900,
                fontSize: '0.60rem',
                color: '#f8fafc',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                lineHeight: 1.15,
                width: '100%',
              }}
            >
              {unit.name}
            </Typography>
          </Box>

          {/* HP Numbers & Shield */}
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 0.1 }}>
            <Typography variant="caption" sx={{ color: '#f87171', fontSize: '0.48rem', fontWeight: 900, lineHeight: 1 }}>
              ♥
            </Typography>
            <Typography variant="caption" sx={{ color: '#f8fafc', fontSize: '0.48rem', fontWeight: 800, lineHeight: 1 }}>
              {unit.currentHp.toLocaleString()}/{unit.maxHp.toLocaleString()}
              {unit.barrierHp > 0 && <Box component="span" sx={{ color: '#7dd3fc', ml: 0.2 }}>🛡{unit.barrierHp.toLocaleString()}</Box>}
            </Typography>
          </Box>

          {/* HP Progress Bar */}
          <Box
            role="progressbar"
            aria-label={`Máu ${unit.name}`}
            aria-valuenow={Math.round(hpPct)}
            aria-valuemin={0}
            aria-valuemax={100}
            sx={{ width: '100%', height: 4.5, bgcolor: 'rgba(255,255,255,0.14)', borderRadius: 99, overflow: 'hidden' }}
          >
            <Box
              sx={{
                width: `${hpPct}%`,
                height: '100%',
                background: hpPct > 50 ? 'linear-gradient(90deg, #16a34a, #22c55e)' : hpPct > 25 ? 'linear-gradient(90deg, #ca8a04, #eab308)' : 'linear-gradient(90deg, #b91c1c, #ef4444)',
                transition: 'width 0.3s ease',
              }}
            />
          </Box>

          {/* Energy Battery Pips & Buffs / Role */}
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mt: 0.25 }}>
            <Box sx={{ display: 'flex', gap: 0.3, alignItems: 'center' }} aria-label={`Năng lượng ${unit.energy} trên 3`}>
              {[1, 2, 3].map((pip) => (
                <Box
                  key={pip}
                  sx={{
                    width: 7,
                    height: 3.5,
                    borderRadius: 0.6,
                    bgcolor: unit.energy >= pip ? '#facc15' : 'rgba(255,255,255,0.18)',
                    boxShadow: unit.energy >= pip ? '0 0 4px #fde047' : 'none',
                    transition: 'all 0.2s ease',
                  }}
                />
              ))}
            </Box>

            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.25 }}>
              {visibleStatusIcons ? (
                <Typography variant="caption" aria-label={`Trạng thái: ${visibleStatusIcons}`} title={`Trạng thái: ${visibleStatusIcons}`} sx={{ fontSize: '0.50rem', lineHeight: 1, whiteSpace: 'nowrap' }}>
                  {visibleStatusIcons}
                </Typography>
              ) : (
                <Typography
                  variant="caption"
                  title={`Vai trò: ${ROLE_CONFIG[unit.role]?.label || unit.role}`}
                  sx={{ color: ROLE_CONFIG[unit.role]?.color || '#94a3b8', fontSize: '0.48rem', lineHeight: 1 }}
                >
                  {ROLE_CONFIG[unit.role]?.icon || '⚔️'}
                </Typography>
              )}
            </Box>
          </Box>
        </Box>

        {/* Floating Combat Damage / Status Popup */}
        {floatingText && floatingText.targetSide === side && floatingText.targetIdx === idx && (
          <Box
            key={floatingText.id}
            sx={{
              position: 'absolute',
              top: -28,
              left: '50%',
              transform: 'translateX(-50%)',
              animation: 'floatUp3D 0.9s ease-out forwards',
              zIndex: 30,
              textAlign: 'center',
              pointerEvents: 'none',
            }}
          >
            <Typography
              variant="subtitle1"
              fontWeight={900}
              sx={{
                color: floatingText.color || (floatingText.isCrit ? '#fde047' : '#ffffff'),
                textShadow: '0 2px 8px #000, 0 0 12px currentColor',
                fontSize: floatingText.isCrit ? '1.3rem' : '1.05rem',
                whiteSpace: 'nowrap',
                lineHeight: 1.1,
              }}
            >
              {floatingText.text}
            </Typography>
            {floatingText.subText && (
              <Typography
                variant="caption"
                fontWeight={900}
                sx={{
                  color: '#fb923c',
                  textShadow: '0 1px 4px #000',
                  display: 'block',
                  whiteSpace: 'nowrap',
                  fontSize: '0.68rem',
                }}
              >
                {floatingText.subText}
              </Typography>
            )}
          </Box>
        )}
      </Box>
    );
  };

  return (
    <Box
      ref={containerRef}
      sx={{
        position: 'relative',
        width: '100%',
        flex: 1,
        minHeight: 0,
        height: '100%',
        borderRadius: 0,
        overflow: 'hidden',
        bgcolor: '#090d16',
        border: `1.5px solid ${themeCfg.ringCss}66`,
        boxShadow: '0 18px 45px rgba(0,0,0,0.85)',
        userSelect: 'none',
      }}
    >
      {/* FULL-STAGE THREE.JS 3D WEBGL COLOSSEUM CANVAS — always mounted so retry can rebuild */}
      <canvas
        key={webglGeneration}
        ref={canvasRef}
        onClick={(event) => {
          const canvas = canvasRef.current;
          const camera = cameraRef.current;
          if (!canvas || !camera) return;
          const rect = canvas.getBoundingClientRect();
          if (rect.width <= 0 || rect.height <= 0) return;
          const pointer = new THREE.Vector2(
            ((event.clientX - rect.left) / rect.width) * 2 - 1,
            -((event.clientY - rect.top) / rect.height) * 2 + 1,
          );
          const raycaster = new THREE.Raycaster();
          raycaster.setFromCamera(pointer, camera);
          const roots: { side: string; idx: number; obj: THREE.Object3D }[] = [];
          beastInstancesRef.current.forEach((entry, key) => {
            const [side, idxText] = key.split('_');
            roots.push({ side, idx: Number(idxText), obj: entry.inst.group });
          });
          const hits = raycaster.intersectObjects(roots.map((root) => root.obj), true);
          const hit = hits[0]?.object;
          if (!hit) return;
          const owner = roots.find((root) => {
            let node: THREE.Object3D | null = hit;
            while (node) {
              if (node === root.obj) return true;
              node = node.parent;
            }
            return false;
          });
          if (!owner || owner.side !== 'opp') return;
          const dense = oppTeam.findIndex((unit, index) => (unit.formationSlot ?? index) === owner.idx);
          if (dense >= 0) onSelectTarget(dense);
        }}
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: '100%',
          height: '100%',
          display: 'block',
          zIndex: 1,
          cursor: 'pointer',
        }}
      />
      {webglUnavailable ? (
        <Box
          sx={{
            position: 'absolute',
            top: 10,
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 30,
            display: 'flex',
            alignItems: 'center',
            gap: 1,
            bgcolor: 'rgba(15, 23, 42, 0.92)',
            border: '1px solid rgba(56, 189, 248, 0.45)',
            borderRadius: 3,
            px: 1.5,
            py: 0.5,
          }}
        >
          <Typography variant="caption" sx={{ color: '#e0f2fe', fontWeight: 700, fontSize: '0.72rem' }}>
            Sân 3D đang dựng lại
          </Typography>
          <Button
            size="small"
            variant="text"
            onClick={retryWebGL}
            sx={{ color: '#38bdf8', fontSize: '0.68rem', py: 0, minWidth: 'auto', fontWeight: 800 }}
          >
            Dựng lại
          </Button>
        </Box>
      ) : null}

      <Box
        sx={{
          position: 'absolute',
          left: 12,
          right: 12,
          bottom: 56,
          zIndex: 20,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-end',
          gap: 1,
          pointerEvents: 'none',
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.8, flexWrap: 'wrap', pointerEvents: 'auto' }}>
          <Chip
            label={cameraMode === 'cinematic' ? 'Gần' : 'Toàn cảnh'}
            size="small"
            onClick={() => setCameraMode((prev) => (prev === 'cinematic' ? 'tactical' : 'cinematic'))}
            sx={{
              cursor: 'pointer',
              height: 22,
              bgcolor: 'rgba(15, 23, 42, 0.72)',
              color: '#7dd3fc',
              border: '1px solid rgba(255,255,255,0.16)',
              fontWeight: 800,
              fontSize: '0.62rem',
            }}
          />
          <Typography variant="caption" fontWeight={800} sx={{ color: '#f8fafc', textShadow: '0 1px 4px #000' }}>
            Hiệp {turnNumber}
          </Typography>
        </Box>

        {turnOrderQueue.length > 0 && (
          <Box
            aria-label={`Thứ tự lượt: ${turnOrderQueue.map((item) => item.name).join(', ')}`}
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 0.7,
              px: 0.8,
              py: 0.65,
              maxWidth: { xs: '72vw', sm: 'min(58vw, 440px)' },
              overflow: 'hidden',
              borderRadius: 2,
              bgcolor: 'rgba(8, 13, 22, 0.88)',
              border: '1px solid rgba(148,163,184,0.38)',
              boxShadow: '0 3px 14px rgba(0,0,0,0.48)',
              pointerEvents: 'auto',
            }}
          >
            <Typography sx={{ color: '#38bdf8', fontSize: '0.52rem', fontWeight: 900, letterSpacing: '0.04em', whiteSpace: 'nowrap' }}>
              LƯỢT ĐI
            </Typography>
            {turnOrderQueue.slice(0, 1).map((item) => (
              <Box key={`current_${item.side}_${item.index}`} sx={{ display: 'flex', alignItems: 'center', gap: 0.45, minWidth: 0 }}>
                <Box sx={{ width: 31, height: 31, flex: '0 0 auto', borderRadius: 1, overflow: 'hidden', border: `2px solid ${item.side === 'player' ? '#22c55e' : '#ef4444'}`, boxShadow: '0 0 0 2px rgba(56,189,248,0.55)' }}>
                  <BeastThumbnail speciesId={item.speciesId} element={item.element} size={31} alt={item.name} />
                </Box>
                <Typography title={`Đang lượt: ${item.name}`} sx={{ maxWidth: { xs: 58, sm: 88 }, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: '#fff', fontSize: '0.58rem', fontWeight: 900 }}>
                  {item.name}
                </Typography>
              </Box>
            ))}
            {turnOrderQueue.length > 1 && <Typography aria-hidden="true" sx={{ color: '#64748b', fontSize: '0.8rem', fontWeight: 900 }}>›</Typography>}
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.35, minWidth: 0, overflow: 'hidden' }}>
              {turnOrderQueue.slice(1, 5).map((item, index) => (
                <Box
                  key={`upcoming_${item.side}_${item.index}_${index}`}
                  title={`${index + 1}. ${item.name} · ${item.side === 'player' ? 'Đội bạn' : 'Đối thủ'}`}
                  aria-label={`Lượt ${index + 1} tiếp theo: ${item.name}, ${item.side === 'player' ? 'đội bạn' : 'đối thủ'}`}
                  sx={{ width: { xs: 23, sm: 27 }, height: { xs: 23, sm: 27 }, flex: '0 0 auto', borderRadius: 0.8, overflow: 'hidden', border: `1.5px solid ${item.side === 'player' ? '#22c55e' : '#ef4444'}`, opacity: 0.78 }}
                >
                  <BeastThumbnail speciesId={item.speciesId} element={item.element} size={27} alt={item.name} />
                </Box>
              ))}
              {turnOrderQueue.length > 5 && (
                <Typography title={`${turnOrderQueue.length - 5} lượt kế tiếp`} sx={{ color: '#cbd5e1', fontSize: '0.48rem', fontWeight: 800, whiteSpace: 'nowrap' }}>
                  +{turnOrderQueue.length - 5}
                </Typography>
              )}
            </Box>
          </Box>
        )}
      </Box>

      {/* HUD OVERLAYS PROJECTED ABOVE 3D BEAST HEADS */}
      {!webglUnavailable && playerTeam.map((unit, idx) => renderUnitHudOverlay(unit, idx, 'player'))}
      {!webglUnavailable && oppTeam.map((unit, idx) => renderUnitHudOverlay(unit, idx, 'opp'))}

      <style>
        {`
          @keyframes floatUp3D {
            0% { opacity: 0; transform: translate(-50%, 8px) scale(0.85); }
            20% { opacity: 1; transform: translate(-50%, -6px) scale(1.12); }
            80% { opacity: 1; transform: translate(-50%, -22px) scale(1.0); }
            100% { opacity: 0; transform: translate(-50%, -36px) scale(0.9); }
          }
        `}
      </style>
    </Box>
  );
};
