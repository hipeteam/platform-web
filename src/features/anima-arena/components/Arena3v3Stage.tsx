import React, { useEffect, useRef, useState } from 'react';
import { Box, Typography, Chip, Button } from '@mui/material';
import * as THREE from 'three';
import type { BeastElement, BeastRole, CreatureGroup, BeastRarity, SpiritRuneType } from '../types/beast.types';
import { ELEMENT_CONFIG } from '../services/beastCatalog';
import { MythicBeastVisual } from './MythicBeastVisual';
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
  createSoftPedestal,
  createSkyDome,
} from '../services/organicScenery';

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
  spd: number;
  atb?: number; // 0 to 100 Action Gauge
  currentHp: number;
  maxHp: number;
  barrierHp: number;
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
    id: number;
  } | null;
  hoveredSkillType?: 'single' | 'aoe' | 'buff' | null;
  showTurnHud?: boolean;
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

// 3D World Coordinates for Horizontal (Side-by-Side) vs Vertical Rectangular (Tactical Front-Back) Stadium
const PLAYER_SLOTS_HORIZONTAL: [number, number, number][] = [
  [-4.8, 0, 0],
  [-7.6, 0, -3.6],
  [-7.6, 0, 3.6],
];

const OPP_SLOTS_HORIZONTAL: [number, number, number][] = [
  [4.8, 0, 0],
  [7.6, 0, -3.6],
  [7.6, 0, 3.6],
];

const PLAYER_SLOTS_VERTICAL: [number, number, number][] = [
  [0, 0, 4.4],
  [-3.8, 0, 6.9],
  [3.8, 0, 6.9],
];

const OPP_SLOTS_VERTICAL: [number, number, number][] = [
  [0, 0, -4.4],
  [3.8, 0, -6.9],
  [-3.8, 0, -6.9],
];

// Fallback initial screen percentages before first 3D projection frame
const INITIAL_PLAYER_HUD = [
  { left: '42%', top: '64%' },
  { left: '18%', top: '78%' },
  { left: '66%', top: '76%' },
];

const INITIAL_OPP_HUD = [
  { left: '58%', top: '34%' },
  { left: '34%', top: '22%' },
  { left: '82%', top: '20%' },
];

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
  stageTitle,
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
  showTurnHud = true,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [cameraMode, setCameraMode] = useState<'cinematic' | 'tactical' | 'orbit'>('tactical');
  const [layoutMode, setLayoutMode] = useState<'vertical' | 'horizontal'>('vertical');
  const [webglGeneration, setWebglGeneration] = useState(0);
  const [webglUnavailable, setWebglUnavailable] = useState(false);
  const webglLiveRef = useRef(true);
  const themeCfg = STADIUM_3D_CONFIG[stageTheme] || STADIUM_3D_CONFIG.volcano;

  const currentPlayerSlots = layoutMode === 'vertical' ? PLAYER_SLOTS_VERTICAL : PLAYER_SLOTS_HORIZONTAL;
  const currentOppSlots = layoutMode === 'vertical' ? OPP_SLOTS_VERTICAL : OPP_SLOTS_HORIZONTAL;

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
    layoutMode,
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
    layoutMode,
    activeVfx,
  };

  const sceneRef = useRef<THREE.Scene | null>(null);
  const vfxQueueRef = useRef<Active3DVfx[]>([]);
  const cameraShakeRef = useRef<number>(0);
  const impactFlashLightRef = useRef<THREE.PointLight | null>(null);
  const beastInstancesRef = useRef<Map<string, { key: string; inst: Beast3DInstance }>>(new Map());
  const pedestalsRef = useRef<{ player: PedestalRig[]; opp: PedestalRig[] }>({ player: [], opp: [] });

  const retryWebGL = () => {
    resetWebGLAvailabilityCache();
    webglLiveRef.current = true;
    setWebglUnavailable(false);
    setWebglGeneration((generation) => generation + 1);
  };

  // Build & Run the Full 3D WebGL Colosseum Scene
  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    webglLiveRef.current = true;

    const unbindLoss = setupWebGLContextLossHandlers(
      canvas,
      () => {
        webglLiveRef.current = false;
        setWebglUnavailable(true);
      },
      () => {
        webglLiveRef.current = true;
        setWebglUnavailable(false);
      }
    );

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
      unbindLoss();
      return;
    }
    setWebglUnavailable(false);

    const lowPowerDevice = window.matchMedia('(max-width: 768px)').matches || (navigator.hardwareConcurrency || 4) <= 4;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, lowPowerDevice ? 1.35 : 1.75));
    renderer.shadowMap.enabled = !lowPowerDevice;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(stageTheme === 'void' ? 0x2a2448 : 0xc5dff0);
    scene.fog = new THREE.FogExp2(stageTheme === 'void' ? 0x2a2448 : 0xc5dff0, 0.014);
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(38, container.clientWidth / Math.max(1, container.clientHeight), 0.1, 160);
    const defaultCamPos = new THREE.Vector3(0, 13.4, 19.2);
    const currentCamPos = defaultCamPos.clone();
    const currentLookAt = new THREE.Vector3(0, 0.7, 0);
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

    const rectWidth = layoutMode === 'vertical' ? 22.4 : 24.6;
    const rectDepth = layoutMode === 'vertical' ? 21.2 : 16.8;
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
      layoutMode === 'vertical' ? rectWidth - 0.8 : 0.35,
      layoutMode === 'vertical' ? 0.35 : rectDepth - 0.8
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
      [-12.4, 0, -8.2],
      [-6.8, 0, -10.4],
      [0, 0, -11.2],
      [6.8, 0, -10.4],
      [12.4, 0, -8.2],
      [-13.2, 0, -1.2],
      [13.2, 0, -1.2],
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

    for (let i = 0; i < 6; i++) {
      const angle = Math.PI + (i / 5) * Math.PI;
      const dist = 20 + (i % 2) * 4;
      const mHeight = 6.5 + (i % 3) * 1.8;
      loadEnvironmentProp3D('rock', mHeight).then((mountain) => {
        if (isCancelled) return;
        mountain.scale.set(2.4, 1.55, 2.1);
        mountain.position.set(Math.cos(angle) * dist, 0, Math.sin(angle) * dist - 3);
        mountain.rotation.y = i * 0.6;
        envGroup.add(mountain);
      });
    }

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

      const stone = createSoftPedestal(0x5b6570);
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
      player: currentPlayerSlots.map(createPedestal),
      opp: currentOppSlots.map(createPedestal),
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
      const pSlots = state.layoutMode === 'vertical' ? PLAYER_SLOTS_VERTICAL : PLAYER_SLOTS_HORIZONTAL;
      const oSlots = state.layoutMode === 'vertical' ? OPP_SLOTS_VERTICAL : OPP_SLOTS_HORIZONTAL;
      const baseCamZ = state.layoutMode === 'vertical' ? 19.4 : 20.2;
      const baseCamY = state.layoutMode === 'vertical' ? 14.6 : 12.4;

      // Dynamic Camera Target Calculation (Cinematic Zoom on Attack/Ultimate vs Tactical vs Orbit)
      if (state.cameraMode === 'orbit') {
        targetCamPos.set(Math.sin(elapsed * 0.35) * 15.5, 9.2, Math.cos(elapsed * 0.35) * 15.5);
        targetLookAt.set(0, 0.8, 0);
      } else if (state.cameraMode === 'cinematic' && state.attackingUnit) {
        const atkSide = state.attackingUnit.side;
        const atkSlots = atkSide === 'player' ? pSlots : oSlots;
        const atkCoords = atkSlots[Math.min(2, Math.max(0, state.attackingUnit.index))];
        const activeVfxHasAoe = vfxQueueRef.current.some((v) => v.isAoe);

        if (activeVfxHasAoe) {
          targetCamPos.set(atkCoords[0] * 0.45, 6.2, 10.4);
          targetLookAt.set(atkCoords[0] * 0.3, 1.2, atkCoords[2] * 0.4);
        } else {
          targetCamPos.set(atkCoords[0] * 0.22, 9.4, 13.5);
          targetLookAt.set(atkCoords[0] * 0.15, 0.8, 0);
        }
      } else {
        targetCamPos.set(
          Math.sin(elapsed * 0.45) * 0.32,
          baseCamY + Math.cos(elapsed * 0.35) * 0.14,
          baseCamZ
        );
        targetLookAt.set(0, 0.4, 0);
      }

      currentCamPos.lerp(targetCamPos, dt * 5.5);
      currentLookAt.lerp(targetLookAt, dt * 6.5);

      let shakeX = 0;
      let shakeY = 0;
      if (cameraShakeRef.current > 0) {
        shakeX = (Math.random() - 0.5) * cameraShakeRef.current;
        shakeY = (Math.random() - 0.5) * cameraShakeRef.current;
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

        peds.forEach((ped, idx) => {
          const unit = teamArr[idx];
          const slotKey = `${side}_${idx}`;
          if (!unit) {
            ped.group.visible = false;
            return;
          }
          ped.group.visible = true;

          const isCurrent = state.activeUnit.side === side && state.activeUnit.index === idx && !unit.isFainted;
          const isTarget = side === 'opp' && state.selectedTargetIdx === idx && !unit.isFainted;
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
            const elemHex = (ELEMENT_3D_COLORS[unit.element] || ELEMENT_3D_COLORS.fire).main;
            ped.ringMat.color.setHex(elemHex);
            ped.beamMat.opacity = 0;
          }

          const entry = beastInstancesRef.current.get(slotKey);
          let headWorldY = ped.basePos.y + 2.65;
          let currentWorldX = ped.basePos.x;
          let currentWorldZ = ped.basePos.z;

          if (entry) {
            const inst = entry.inst;
            const isAtk = state.attackingUnit?.side === side && state.attackingUnit.index === idx;
            const isHrt = state.hurtUnit?.side === side && state.hurtUnit.index === idx;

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
                const tCoord = enemySlots[Math.min(2, Math.max(0, curVfx.toIdx))];
                targetX = THREE.MathUtils.lerp(ped.basePos.x, tCoord[0], 0.68);
                targetZ = THREE.MathUtils.lerp(ped.basePos.z, tCoord[2], 0.68);
              } else if (state.layoutMode === 'vertical') {
                targetZ = ped.basePos.z + (side === 'player' ? -1.4 : 1.4);
              } else {
                targetX = ped.basePos.x + (side === 'player' ? 1.85 : -1.85);
              }
            }
            inst.group.position.x = THREE.MathUtils.lerp(inst.group.position.x, targetX, dt * 13);
            inst.group.position.y = ped.basePos.y + 0.36;
            inst.group.position.z = THREE.MathUtils.lerp(inst.group.position.z, targetZ, dt * 13);
            inst.group.rotation.y =
              state.layoutMode === 'vertical'
                ? side === 'player'
                  ? Math.PI
                  : 0
                : side === 'player'
                ? -Math.PI / 2
                : Math.PI / 2;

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
            hudEl.style.left = `${pctX.toFixed(2)}%`;
            hudEl.style.top = `${pctY.toFixed(2)}%`;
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
            cameraShakeRef.current = vfx.isAoe ? 0.72 : 0.42;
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
      beastInstancesRef.current.forEach((entry) => entry.inst.dispose());
      beastInstancesRef.current.clear();
      for (const vfx of vfxQueueRef.current) {
        scene.remove(vfx.mesh);
        disposeObject3D(vfx.mesh);
      }
      vfxQueueRef.current = [];
      disposeScene(scene);
      disposeRenderer(renderer, true);
      sceneRef.current = null;
    };
  }, [stageTheme, layoutMode, webglGeneration]);

  // Synchronize 6 3D .glb Beast Models with playerTeam & oppTeam
  const teamSignature = [
    ...playerTeam.map((u, i) => `p_${i}_${u.speciesId}_${u.stage}_${u.level}_${u.isShiny}`),
    ...oppTeam.map((u, i) => `o_${i}_${u.speciesId}_${u.stage}_${u.level}_${u.isShiny}`),
  ].join('|');

  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;

    let isEffectCancelled = false;

    const syncSide = (side: 'player' | 'opp', units: CombatBeastUnit[], slots: [number, number, number][]) => {
      slots.forEach((coords, idx) => {
        const slotKey = `${side}_${idx}`;
        const unit = units[idx];
        const existing = beastInstancesRef.current.get(slotKey);

        if (!unit) {
          if (existing) {
            scene.remove(existing.inst.group);
            existing.inst.dispose();
            beastInstancesRef.current.delete(slotKey);
          }
          return;
        }

        const unitSignature = `${unit.speciesId}_${unit.element}_${unit.stage}_${unit.level}_${unit.rarity}_${unit.isShiny}_${layoutMode}`;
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
          targetHeight: idx === 0 ? 1.62 : 1.42,
        }).then((inst) => {
          if (isEffectCancelled || !sceneRef.current) {
            inst.dispose();
            return;
          }
          inst.group.position.set(coords[0], coords[1] + 0.36, coords[2]);
          inst.group.rotation.y =
            layoutMode === 'vertical'
              ? side === 'player'
                ? Math.PI
                : 0
              : side === 'player'
              ? -Math.PI / 2
              : Math.PI / 2;
          sceneRef.current.add(inst.group);
          beastInstancesRef.current.set(slotKey, { key: unitSignature, inst });
        });
      });
    };

    syncSide('player', playerTeam, currentPlayerSlots);
    syncSide('opp', oppTeam, currentOppSlots);

    return () => {
      isEffectCancelled = true;
    };
  }, [teamSignature, stageTheme, layoutMode]);

  // Spawn 5 Distinct 3D Skill Choreography Styles in Three.js Space when activeVfx triggers
  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene || !activeVfx) return;

    const fromSlots = activeVfx.fromSide === 'player' ? currentPlayerSlots : currentOppSlots;
    const toSlots = activeVfx.isHeal
      ? activeVfx.fromSide === 'player'
        ? currentPlayerSlots
        : currentOppSlots
      : activeVfx.fromSide === 'player'
      ? currentOppSlots
      : currentPlayerSlots;

    const startCoords = fromSlots[Math.min(2, Math.max(0, activeVfx.fromIdx))];
    const startPos = new THREE.Vector3(startCoords[0], 1.4, startCoords[2]);

    const targetPositions: THREE.Vector3[] = activeVfx.isAoe
      ? toSlots.map((c) => new THREE.Vector3(c[0], 1.2, c[2]))
      : [
          new THREE.Vector3(
            toSlots[Math.min(2, Math.max(0, activeVfx.toIdx))][0],
            1.2,
            toSlots[Math.min(2, Math.max(0, activeVfx.toIdx))][2]
          ),
        ];

    const elemColors = ELEMENT_3D_COLORS[activeVfx.type] || ELEMENT_3D_COLORS.fire;
    const vfxColor = activeVfx.isHeal ? 0x4ade80 : elemColors.main;
    const skillStyle =
      activeVfx.skillStyle ||
      (activeVfx.isHeal ? 'shield_pillar' : activeVfx.isAoe ? 'meteor_aoe' : 'beam_stream');

    const vfxGroup = new THREE.Group();
    const shockwaves: { mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial }[] = [];

    targetPositions.forEach(() => {
      let orbGroup: THREE.Group;

      if (skillStyle === 'melee_dash') {
        orbGroup = createMeleeMesh3D(activeVfx.type, vfxColor);
      } else if (skillStyle === 'meteor_aoe') {
        orbGroup = createAoeMesh3D(activeVfx.type, vfxColor);
      } else if (skillStyle === 'shield_pillar') {
        orbGroup = createShieldPillarMesh3D(activeVfx.type, vfxColor);
      } else if (skillStyle === 'control_prison') {
        orbGroup = createControlPrisonMesh3D(activeVfx.type, vfxColor);
      } else {
        orbGroup = createRangedProjectile3D(activeVfx.type, vfxColor);
      }

      orbGroup.position.copy(startPos);
      vfxGroup.add(orbGroup);
    });

    targetPositions.forEach((tPos) => {
      // Element-specific impact shockwave geometry (Hexagonal frost nova, Octagonal electric shock, etc.)
      const swGeo =
        activeVfx.type === 'ice'
          ? new THREE.RingGeometry(0.35, 0.85, 6)
          : activeVfx.type === 'lightning'
          ? new THREE.RingGeometry(0.38, 0.88, 8)
          : activeVfx.type === 'earth'
          ? new THREE.RingGeometry(0.42, 0.95, 10)
          : activeVfx.type === 'nature'
          ? new THREE.RingGeometry(0.4, 0.82, 5)
          : activeVfx.type === 'dark'
          ? new THREE.RingGeometry(0.45, 0.85, 24)
          : new THREE.RingGeometry(0.4, 0.78, 32);
      const swMat = new THREE.MeshBasicMaterial({
        color: vfxColor,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.9,
      });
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
      startTime: performance.now(),
      duration: activeVfx.isAoe ? 360 : 280,
      isAoe: !!activeVfx.isAoe,
      skillStyle,
      shockwaves,
      impacted: false,
    });
  }, [activeVfx]);

  // Render Floating Tactical HUD Card anchored over each 3D Beast via 3D->2D Screen Projection
  const renderUnitHudOverlay = (unit: CombatBeastUnit, idx: number, side: 'player' | 'opp', anchored = false) => {
    const slotKey = `${side}_${idx}`;
    const initPos = side === 'player' ? INITIAL_PLAYER_HUD[idx] : INITIAL_OPP_HUD[idx];
    if (!anchored && !initPos) return null;
    const isCurrentTurn = activeUnit.side === side && activeUnit.index === idx && !unit.isFainted;
    const isSelectedTarget = side === 'opp' && selectedTargetIdx === idx && !unit.isFainted;
    const isHoveredAoe = side === 'opp' && hoveredSkillType === 'aoe' && !unit.isFainted;
    const isHoveredBuff = side === 'player' && hoveredSkillType === 'buff' && !unit.isFainted;
    const hpPct = Math.max(0, Math.min(100, unit.maxHp > 0 ? (unit.currentHp / unit.maxHp) * 100 : 0));
    const shieldPct = Math.max(0, Math.min(100, unit.maxHp > 0 ? (unit.barrierHp / unit.maxHp) * 100 : 0));
    const atbPct = Math.max(0, Math.min(100, unit.atb ?? (isCurrentTurn ? 100 : 50)));

    return (
      <Box
        key={unit.instanceId}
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
            minWidth: anchored ? { xs: 88, sm: 132 } : { xs: 128, sm: 156 },
            maxWidth: anchored ? 148 : 168,
            px: 0.8,
            pt: 0.35,
            pb: 0.35,
            borderRadius: 1.5,
            bgcolor: 'rgba(9, 13, 22, 0.90)',
            backdropFilter: 'blur(6px)',
            border: `1.4px solid ${
              isCurrentTurn
                ? '#38bdf8'
                : isHoveredAoe
                ? '#e879f9'
                : isHoveredBuff
                ? '#4ade80'
                : isSelectedTarget
                ? '#f97316'
                : 'rgba(255,255,255,0.18)'
            }`,
            boxShadow: isCurrentTurn
              ? '0 0 12px rgba(56, 189, 248, 0.6)'
              : isSelectedTarget
              ? '0 0 10px rgba(249, 115, 22, 0.5)'
              : '0 3px 10px rgba(0,0,0,0.65)',
            transition: 'border-color 0.2s, box-shadow 0.2s',
          }}
        >
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 0.4, mb: 0.15 }}>
            <Typography variant="caption" sx={{ color: '#fde047', fontWeight: 900, fontSize: '0.56rem' }}>
              Lv.{unit.level}
            </Typography>
            <Typography
              variant="caption"
              sx={{
                color: ELEMENT_CONFIG[unit.element]?.color || '#f8fafc',
                fontWeight: 900,
                fontSize: '0.58rem',
                lineHeight: 1,
              }}
            >
              {ELEMENT_CONFIG[unit.element]?.icon} {ELEMENT_CONFIG[unit.element]?.label}
            </Typography>
            {(isCurrentTurn || isSelectedTarget || isHoveredAoe || isHoveredBuff) && (
              <Box
                sx={{
                  bgcolor: isCurrentTurn ? '#0284c7' : isSelectedTarget ? '#ea580c' : isHoveredAoe ? '#9333ea' : '#16a34a',
                  color: '#fff',
                  fontSize: '0.48rem',
                  fontWeight: 900,
                  px: 0.45,
                  py: 0.05,
                  borderRadius: 0.8,
                }}
              >
                {isCurrentTurn ? 'Lượt' : isSelectedTarget ? 'Đích' : isHoveredAoe ? 'AoE' : 'Buff'}
              </Box>
            )}
          </Box>
          <Typography
            variant="caption"
            fontWeight={900}
            title={unit.name}
            sx={{
              display: '-webkit-box',
              WebkitLineClamp: 2,
              WebkitBoxOrient: 'vertical',
              overflow: 'hidden',
              textAlign: 'center',
              color: '#f8fafc',
              fontSize: '0.68rem',
              lineHeight: 1.2,
              mb: 0.3,
              wordBreak: 'break-word',
            }}
          >
            {unit.name}
          </Typography>

          {/* HP Bar with High-Contrast Centered HP Number */}
          <Box
            sx={{
              position: 'relative',
              width: '100%',
              height: 10,
              bgcolor: 'rgba(255,255,255,0.12)',
              borderRadius: 0.8,
              overflow: 'hidden',
            }}
          >
            <Box
              sx={{
                width: `${hpPct}%`,
                height: '100%',
                background:
                  hpPct > 50
                    ? 'linear-gradient(90deg, #16a34a, #22c55e)'
                    : hpPct > 25
                    ? 'linear-gradient(90deg, #ca8a04, #eab308)'
                    : 'linear-gradient(90deg, #b91c1c, #ef4444)',
                transition: 'width 0.3s ease',
              }}
            />
            {shieldPct > 0 && (
              <Box
                sx={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  width: `${shieldPct}%`,
                  height: '100%',
                  bgcolor: 'rgba(56, 189, 248, 0.85)',
                }}
              />
            )}
            <Typography
              variant="caption"
              sx={{
                position: 'absolute',
                inset: 0,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '0.58rem',
                fontWeight: 900,
                color: '#ffffff',
                textShadow: '0 1px 2px rgba(0,0,0,0.95), 0 0 4px rgba(0,0,0,0.85)',
                lineHeight: 1,
                letterSpacing: '0.02em',
              }}
            >
              {unit.currentHp}{unit.barrierHp > 0 ? `+${unit.barrierHp}🛡️` : ''}
            </Typography>
          </Box>

          {/* Slim Speed ATB Gauge + 3 Energy Pips */}
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mt: 0.25 }}>
            <Box
              sx={{
                flex: 1,
                height: 2.5,
                bgcolor: 'rgba(255,255,255,0.1)',
                borderRadius: 0.5,
                overflow: 'hidden',
              }}
            >
              <Box
                sx={{
                  width: `${atbPct}%`,
                  height: '100%',
                  bgcolor: '#38bdf8',
                  boxShadow: '0 0 4px #38bdf8',
                  transition: 'width 0.25s ease',
                }}
              />
            </Box>

            <Box sx={{ display: 'flex', gap: 0.3, alignItems: 'center' }}>
              {[1, 2, 3].map((pip) => (
                <Box
                  key={pip}
                  sx={{
                    width: 4,
                    height: 4,
                    borderRadius: '50%',
                    bgcolor: unit.energy >= pip ? '#fde047' : 'rgba(255,255,255,0.18)',
                    boxShadow: unit.energy >= pip ? '0 0 4px #fde047' : 'none',
                  }}
                />
              ))}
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
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: '100%',
          height: '100%',
          display: webglUnavailable ? 'none' : 'block',
          zIndex: 1,
        }}
      />
      {webglUnavailable ? (
        <Box
          sx={{
            position: 'absolute',
            inset: 0,
            zIndex: 2,
            background: `radial-gradient(ellipse at center, ${themeCfg.floorHex}22 0%, #090d16 85%)`,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            alignItems: 'center',
            p: 2,
          }}
        >
          {/* Top banner notifying user */}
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
              border: '1px solid rgba(234, 179, 8, 0.5)',
              borderRadius: 3,
              px: 1.5,
              py: 0.5,
              boxShadow: '0 4px 12px rgba(0,0,0,0.6)',
            }}
          >
            <Typography variant="caption" sx={{ color: '#fef08a', fontWeight: 700, fontSize: '0.72rem' }}>
              ⚡ Đang chạy Chế độ 2D Siêu Nhẹ (Bảo vệ VRAM / Chống crash)
            </Typography>
            <Button
              size="small"
              variant="text"
              onClick={retryWebGL}
              sx={{ color: '#38bdf8', fontSize: '0.68rem', py: 0, minWidth: 'auto', fontWeight: 800 }}
            >
              🔄 Bật lại 3D
            </Button>
          </Box>

          {/* Opponent 3 Slots — same visual order as 3D: left / lead / right */}
          <Box sx={{ width: '100%', display: 'flex', justifyContent: 'space-around', alignItems: 'flex-start', mt: { xs: 5, sm: 7 }, px: 1, gap: 1 }}>
            {[2, 0, 1].map((idx) => {
              const unit = oppTeam[idx];
              if (!unit) return <Box key={`opp-empty-${idx}`} sx={{ flex: 1 }} />;
              return (
              <Box
                key={`opp-${unit.instanceId}`}
                onClick={() => !unit.isFainted && onSelectTarget(idx)}
                sx={{
                  flex: 1,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: 0.6,
                  cursor: !unit.isFainted ? 'pointer' : 'default',
                  opacity: unit.isFainted ? 0.35 : 1,
                  transform: selectedTargetIdx === idx ? 'scale(1.06)' : 'scale(1)',
                  transition: 'all 0.2s',
                }}
              >
                <MythicBeastVisual
                  speciesId={unit.speciesId}
                  element={unit.element}
                  stage={unit.stage}
                  level={unit.level}
                  rarity={unit.rarity}
                  isShiny={unit.isShiny}
                  size={88}
                  isHurt={hurtUnit?.side === 'opp' && hurtUnit?.index === idx}
                  isAttacking={attackingUnit?.side === 'opp' && attackingUnit?.index === idx}
                  isFainted={unit.isFainted}
                  isOpponent={true}
                  force2D
                />
                {renderUnitHudOverlay(unit, idx, 'opp', true)}
              </Box>
              );
            })}
          </Box>

          {/* Player 3 Slots */}
          <Box sx={{ width: '100%', display: 'flex', justifyContent: 'space-around', alignItems: 'flex-end', mb: { xs: 9, sm: 11 }, px: 1, gap: 1 }}>
            {[1, 0, 2].map((idx) => {
              const unit = playerTeam[idx];
              if (!unit) return <Box key={`player-empty-${idx}`} sx={{ flex: 1 }} />;
              return (
              <Box
                key={`player-${unit.instanceId}`}
                sx={{
                  flex: 1,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: 0.6,
                  opacity: unit.isFainted ? 0.35 : 1,
                  transform: activeUnit.side === 'player' && activeUnit.index === idx ? 'scale(1.06)' : 'scale(1)',
                  transition: 'all 0.2s',
                }}
              >
                <MythicBeastVisual
                  speciesId={unit.speciesId}
                  element={unit.element}
                  stage={unit.stage}
                  level={unit.level}
                  rarity={unit.rarity}
                  isShiny={unit.isShiny}
                  size={88}
                  isHurt={hurtUnit?.side === 'player' && hurtUnit?.index === idx}
                  isAttacking={attackingUnit?.side === 'player' && attackingUnit?.index === idx}
                  isFainted={unit.isFainted}
                  isOpponent={false}
                  force2D
                />
                {renderUnitHudOverlay(unit, idx, 'player', true)}
              </Box>
              );
            })}
          </Box>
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
            label={layoutMode === 'vertical' ? 'Dọc' : 'Ngang'}
            size="small"
            onClick={() => setLayoutMode((prev) => (prev === 'vertical' ? 'horizontal' : 'vertical'))}
            sx={{
              cursor: 'pointer',
              height: 22,
              bgcolor: 'rgba(15, 23, 42, 0.72)',
              color: '#bbf7d0',
              border: '1px solid rgba(255,255,255,0.16)',
              fontWeight: 800,
              fontSize: '0.62rem',
            }}
          />
          <Chip
            label={
              cameraMode === 'cinematic'
                ? 'Gần'
                : cameraMode === 'tactical'
                ? 'Xa'
                : 'Xoay'
            }
            size="small"
            onClick={() =>
              setCameraMode((prev) =>
                prev === 'cinematic' ? 'tactical' : prev === 'tactical' ? 'orbit' : 'cinematic'
              )
            }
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

        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: 0.6,
            bgcolor: 'rgba(15, 23, 42, 0.88)',
            px: 1.2,
            py: 0.4,
            borderRadius: 2,
            border: '1px solid rgba(255,255,255,0.14)',
            pointerEvents: 'auto',
            maxWidth: '58%',
            overflowX: 'auto',
          }}
        >
          {turnOrderQueue.map((item, qIdx) => (
            <Box
              key={`${item.side}_${item.index}_${qIdx}`}
              sx={{
                px: 0.8,
                py: 0.2,
                borderRadius: 1,
                bgcolor: item.isCurrent
                  ? '#38bdf8'
                  : item.side === 'player'
                  ? 'rgba(34, 197, 94, 0.2)'
                  : 'rgba(239, 68, 68, 0.2)',
                color: item.isCurrent ? '#000' : '#f8fafc',
                border: `1px solid ${item.side === 'player' ? '#22c55e' : '#ef4444'}`,
                fontSize: '0.64rem',
                fontWeight: 900,
                whiteSpace: 'nowrap',
              }}
            >
              {qIdx === 0 ? '▶ ' : ''}
              {item.name.split(' ')[0]} ({item.atb !== undefined ? `${Math.round(item.atb)}%` : item.spd})
            </Box>
          ))}
        </Box>
      </Box>

      {/* HUD OVERLAYS PROJECTED ABOVE 3D BEAST HEADS — 2D mode attaches cards on the sprites instead */}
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
