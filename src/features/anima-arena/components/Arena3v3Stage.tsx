import React, { useEffect, useRef, useState } from 'react';
import { Box, Typography, Chip } from '@mui/material';
import * as THREE from 'three';
import type { BeastElement, BeastRole, CreatureGroup, BeastRarity, SpiritRuneType } from '../types/beast.types';
import { ROLE_CONFIG, GROUP_CONFIG } from '../services/beastCatalog';
import {
  createBeast3DInstance,
  loadEnvironmentProp3D,
  ELEMENT_3D_COLORS,
  type Beast3DInstance,
} from '../services/threeModelCache';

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
  statusIcons: string[];
  equippedRune?: SpiritRuneType;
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
}

const STADIUM_3D_CONFIG = {
  volcano: {
    bgHex: 0x160505,
    fogHex: 0x2a0808,
    floorHex: 0x3b1212,
    rimHex: 0xef4444,
    liquidHex: 0xf97316,
    ambientHex: 0xffedd5,
    ringCss: '#ef4444',
    label: '🌋 LÔI ĐÀI 3D: HỎA SƠN CỐC',
  },
  forest: {
    bgHex: 0x041a10,
    fogHex: 0x062e1b,
    floorHex: 0x133824,
    rimHex: 0x22c55e,
    liquidHex: 0x10b981,
    ambientHex: 0xdcfce7,
    ringCss: '#22c55e',
    label: '🌲 LÔI ĐÀI 3D: RỪNG CỔ THỤ',
  },
  ocean: {
    bgHex: 0x041428,
    fogHex: 0x082848,
    floorHex: 0x0f3558,
    rimHex: 0x38bdf8,
    liquidHex: 0x0284c7,
    ambientHex: 0xe0f2fe,
    ringCss: '#38bdf8',
    label: '🌊 LÔI ĐÀI 3D: ĐẦM LẦY SÓNG NGẦM',
  },
  void: {
    bgHex: 0x0c051d,
    fogHex: 0x190936,
    floorHex: 0x241046,
    rimHex: 0xa855f7,
    liquidHex: 0x7e22ce,
    ambientHex: 0xf3e8ff,
    ringCss: '#a855f7',
    label: '🌌 LÔI ĐÀI 3D: HƯ KHÔNG TẬN CÙNG',
  },
};

// 3D World Coordinates for Horizontal (Side-by-Side) vs Vertical Rectangular (Tactical Front-Back) Stadium
const PLAYER_SLOTS_HORIZONTAL: [number, number, number][] = [
  [-3.4, 0, 0.5],   // Index 0: Frontline Tank
  [-6.5, 0, -2.5],  // Index 1: Backline Top
  [-6.5, 0, 2.9],   // Index 2: Backline Bottom
];

const OPP_SLOTS_HORIZONTAL: [number, number, number][] = [
  [3.4, 0, 0.5],    // Index 0: Frontline Tank
  [6.5, 0, -2.5],   // Index 1: Backline Top
  [6.5, 0, 2.9],    // Index 2: Backline Bottom
];

// Vertical Rectangular Tactical Layout (Player in Bottom Foreground facing North, Opponent in Top Background facing South)
const PLAYER_SLOTS_VERTICAL: [number, number, number][] = [
  [0.0, 0, 2.4],    // Index 0: Vanguard Center
  [-3.9, 0, 4.3],   // Index 1: Flank Left
  [3.9, 0, 4.3],    // Index 2: Flank Right
];

const OPP_SLOTS_VERTICAL: [number, number, number][] = [
  [0.0, 0, -2.2],   // Index 0: Enemy Vanguard Center
  [-3.9, 0, -4.2],  // Index 1: Enemy Flank Left
  [3.9, 0, -4.2],   // Index 2: Enemy Flank Right
];

// Fallback initial screen percentages before first 3D projection frame
const INITIAL_PLAYER_HUD = [
  { left: '50%', top: '66%' },
  { left: '26%', top: '76%' },
  { left: '74%', top: '76%' },
];

const INITIAL_OPP_HUD = [
  { left: '50%', top: '34%' },
  { left: '26%', top: '22%' },
  { left: '74%', top: '22%' },
];

interface PedestalRig {
  group: THREE.Group;
  ringMat: THREE.MeshBasicMaterial;
  beamMesh: THREE.Mesh;
  beamMat: THREE.MeshBasicMaterial;
  basePos: THREE.Vector3;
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
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [cameraMode, setCameraMode] = useState<'cinematic' | 'tactical' | 'orbit'>('cinematic');
  const [layoutMode, setLayoutMode] = useState<'vertical' | 'horizontal'>('vertical');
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

  // Build & Run the Full 3D WebGL Colosseum Scene
  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: true,
        powerPreference: 'high-performance',
      });
    } catch {
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(themeCfg.bgHex);
    scene.fog = new THREE.FogExp2(themeCfg.fogHex, 0.024);
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(38, container.clientWidth / Math.max(1, container.clientHeight), 0.1, 160);
    const defaultCamPos = new THREE.Vector3(0, 9.6, 16.0);
    const currentCamPos = defaultCamPos.clone();
    const currentLookAt = new THREE.Vector3(0, 0.7, 0);
    camera.position.copy(currentCamPos);
    camera.lookAt(currentLookAt);

    // 1. 3D Volumetric Lighting & Shadows
    const hemiLight = new THREE.HemisphereLight(themeCfg.ambientHex, themeCfg.floorHex, 1.45);
    scene.add(hemiLight);

    const dirLight = new THREE.DirectionalLight(0xffffff, 2.25);
    dirLight.position.set(8, 16, 10);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.width = 1024;
    dirLight.shadow.mapSize.height = 1024;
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

    // 2. Friendly Natural Rectangular Meadow / Valley Floor & Energy Stream
    const seaGeo = new THREE.PlaneGeometry(120, 120);
    const seaMat = new THREE.MeshStandardMaterial({
      color: themeCfg.liquidHex,
      emissive: themeCfg.liquidHex,
      emissiveIntensity: stageTheme === 'volcano' ? 0.55 : 0.22,
      roughness: 0.3,
      metalness: 0.5,
    });
    const seaMesh = new THREE.Mesh(seaGeo, seaMat);
    seaMesh.rotation.x = -Math.PI / 2;
    seaMesh.position.y = -0.85;
    scene.add(seaMesh);

    // Friendly Rectangular Tactical Valley Platform (Chữ nhật bo viền thân thiện)
    const rectWidth = layoutMode === 'vertical' ? 14.8 : 19.5;
    const rectDepth = layoutMode === 'vertical' ? 14.2 : 12.6;
    const stadiumGeo = new THREE.BoxGeometry(rectWidth, 0.9, rectDepth);
    const stadiumMat = new THREE.MeshStandardMaterial({
      color: themeCfg.floorHex,
      roughness: 0.68,
      metalness: 0.15,
    });
    const stadiumMesh = new THREE.Mesh(stadiumGeo, stadiumMat);
    stadiumMesh.position.y = -0.45;
    stadiumMesh.receiveShadow = true;
    scene.add(stadiumMesh);

    // Natural Border Curb Stones & Wooden/Crystal Rails around the Rectangular Arena
    const borderMat = new THREE.MeshStandardMaterial({
      color: themeCfg.rimHex,
      emissive: themeCfg.rimHex,
      emissiveIntensity: 0.28,
      roughness: 0.45,
      metalness: 0.4,
    });
    const topRail = new THREE.Mesh(new THREE.BoxGeometry(rectWidth + 0.4, 0.32, 0.35), borderMat);
    topRail.position.set(0, 0.12, -rectDepth / 2);
    scene.add(topRail);

    const bottomRail = new THREE.Mesh(new THREE.BoxGeometry(rectWidth + 0.4, 0.24, 0.32), borderMat);
    bottomRail.position.set(0, 0.08, rectDepth / 2);
    scene.add(bottomRail);

    const leftRail = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.3, rectDepth + 0.4), borderMat);
    leftRail.position.set(-rectWidth / 2, 0.1, 0);
    scene.add(leftRail);

    const rightRail = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.3, rectDepth + 0.4), borderMat);
    rightRail.position.set(rectWidth / 2, 0.1, 0);
    scene.add(rightRail);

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
      [-9.2, 0, -5.8],
      [-5.2, 0, -7.8],
      [0, 0, -8.5],
      [5.2, 0, -7.8],
      [9.2, 0, -5.8],
      [-10.2, 0, -1.5],
      [10.2, 0, -1.5],
    ];

    perimeterSpots.forEach(([px, py, pz], idx) => {
      const propKey =
        stageTheme === 'forest'
          ? idx % 2 === 0
            ? 'tree'
            : idx % 3 === 0
            ? 'totem'
            : 'plant'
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

      const targetH = propKey === 'tree' ? 4.2 : propKey === 'pillar' ? 3.8 : propKey === 'totem' ? 3.4 : 2.2;
      loadEnvironmentProp3D(propKey, targetH, themeCfg.rimHex).then((propObj) => {
        if (isCancelled) return;
        propObj.position.set(px, py, pz);
        propObj.rotation.y = idx * 1.1;
        envGroup.add(propObj);

        if (propKey === 'pillar' || propKey === 'totem') {
          const orbGeo = new THREE.SphereGeometry(0.28, 12, 12);
          const orbMat = new THREE.MeshBasicMaterial({ color: themeCfg.rimHex });
          const orb = new THREE.Mesh(orbGeo, orbMat);
          orb.position.set(px, py + targetH + 0.25, pz);
          envGroup.add(orb);
        }
      });
    });

    // Distant 3D Mountains / Floating Void Rings in Background
    for (let i = 0; i < 7; i++) {
      const angle = Math.PI + (i / 6) * Math.PI;
      const dist = 22 + (i % 2) * 5;
      const mHeight = 9 + (i % 3) * 4;
      const mGeo =
        stageTheme === 'void'
          ? new THREE.OctahedronGeometry(mHeight * 0.35, 0)
          : new THREE.ConeGeometry(mHeight * 0.55, mHeight, 6);
      const mMat = new THREE.MeshStandardMaterial({
        color: themeCfg.floorHex,
        emissive: themeCfg.rimHex,
        emissiveIntensity: 0.08,
        roughness: 0.8,
      });
      const mountain = new THREE.Mesh(mGeo, mMat);
      mountain.position.set(Math.cos(angle) * dist, stageTheme === 'void' ? 4 + (i % 3) : mHeight * 0.4 - 1, Math.sin(angle) * dist - 4);
      envGroup.add(mountain);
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

      const pedGeo = new THREE.CylinderGeometry(1.15, 1.35, 0.36, 24);
      const pedMat = new THREE.MeshStandardMaterial({
        color: 0x1e293b,
        roughness: 0.5,
        metalness: 0.4,
      });
      const pedMesh = new THREE.Mesh(pedGeo, pedMat);
      pedMesh.position.y = 0.18;
      pedMesh.receiveShadow = true;
      pedMesh.castShadow = true;
      group.add(pedMesh);

      const ringGeo = new THREE.TorusGeometry(1.22, 0.06, 8, 32);
      const ringMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
      const ringMesh = new THREE.Mesh(ringGeo, ringMat);
      ringMesh.rotation.x = Math.PI / 2;
      ringMesh.position.y = 0.37;
      group.add(ringMesh);

      const beamGeo = new THREE.CylinderGeometry(1.1, 1.2, 4.5, 24, 1, true);
      const beamMat = new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const beamMesh = new THREE.Mesh(beamGeo, beamMat);
      beamMesh.position.y = 2.4;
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
      const dt = Math.min(0.1, (now - prevTime) / 1000);
      const elapsed = now / 1000;
      prevTime = now;

      const state = combatStateRef.current;
      const pSlots = state.layoutMode === 'vertical' ? PLAYER_SLOTS_VERTICAL : PLAYER_SLOTS_HORIZONTAL;
      const oSlots = state.layoutMode === 'vertical' ? OPP_SLOTS_VERTICAL : OPP_SLOTS_HORIZONTAL;
      const baseCamZ = state.layoutMode === 'vertical' ? 14.8 : 16.0;
      const baseCamY = state.layoutMode === 'vertical' ? 10.6 : 9.6;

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
          targetCamPos.set(atkCoords[0] * 0.45, 5.8, 10.4);
          targetLookAt.set(atkCoords[0] * 0.3, 1.3, atkCoords[2] * 0.4);
        } else {
          targetCamPos.set(atkCoords[0] * 0.22, 8.6, 13.5);
          targetLookAt.set(atkCoords[0] * 0.15, 0.9, 0);
        }
      } else {
        targetCamPos.set(
          Math.sin(elapsed * 0.45) * 0.32,
          baseCamY + Math.cos(elapsed * 0.35) * 0.14,
          baseCamZ
        );
        targetLookAt.set(0, 0.5, 0);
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
            ped.beamMat.opacity = 0.22 + Math.sin(elapsed * 5) * 0.06;
          } else if (isHoverAoe) {
            ped.ringMat.color.setHex(0xe879f9);
            ped.beamMat.color.setHex(0xe879f9);
            ped.beamMat.opacity = 0.25;
          } else if (isHoverBuff) {
            ped.ringMat.color.setHex(0x4ade80);
            ped.beamMat.color.setHex(0x4ade80);
            ped.beamMat.opacity = 0.22;
          } else if (isTarget) {
            ped.ringMat.color.setHex(0xf97316);
            ped.beamMat.color.setHex(0xf97316);
            ped.beamMat.opacity = 0.16;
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
                ? Math.PI * 0.45
                : -Math.PI * 0.45;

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
            vfxQueueRef.current.splice(i, 1);
          }
        }
      }

      renderer.render(scene, camera);
      rafId = requestAnimationFrame(animate);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      isCancelled = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', updateSize);
      beastInstancesRef.current.forEach((entry) => entry.inst.dispose());
      beastInstancesRef.current.clear();
      renderer.dispose();
      sceneRef.current = null;
    };
  }, [stageTheme, layoutMode]);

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
          targetHeight: idx === 0 ? 2.35 : 2.0,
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
              ? Math.PI * 0.45
              : -Math.PI * 0.45;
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
      const orbGroup = new THREE.Group();

      if (skillStyle === 'melee_dash') {
        // Glowing 3D Crescent Blade Slash Wave
        const crescentGeo = new THREE.TorusGeometry(0.95, 0.12, 8, 24, Math.PI * 1.15);
        const crescentMat = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide });
        const crescentMesh = new THREE.Mesh(crescentGeo, crescentMat);
        orbGroup.add(crescentMesh);

        const outerBladeGeo = new THREE.TorusGeometry(1.12, 0.08, 8, 24, Math.PI * 1.25);
        const outerBladeMat = new THREE.MeshBasicMaterial({ color: vfxColor, transparent: true, opacity: 0.85 });
        orbGroup.add(new THREE.Mesh(outerBladeGeo, outerBladeMat));
      } else if (skillStyle === 'meteor_aoe') {
        // Giant Craggy Elemental Meteor with Flame Tail
        const meteorGeo = new THREE.DodecahedronGeometry(0.78, 1);
        const meteorMat = new THREE.MeshStandardMaterial({
          color: vfxColor,
          emissive: vfxColor,
          emissiveIntensity: 1.2,
          roughness: 0.3,
        });
        orbGroup.add(new THREE.Mesh(meteorGeo, meteorMat));

        const tailGeo = new THREE.ConeGeometry(0.55, 2.2, 8);
        const tailMat = new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.75 });
        const tailMesh = new THREE.Mesh(tailGeo, tailMat);
        tailMesh.position.y = 1.1;
        orbGroup.add(tailMesh);
      } else if (skillStyle === 'shield_pillar') {
        // Vertical Sanctuary Light Pillar + Hexagonal Shield Dome
        const pillarGeo = new THREE.CylinderGeometry(1.15, 1.15, 3.8, 16, 1, true);
        const pillarMat = new THREE.MeshBasicMaterial({
          color: vfxColor,
          transparent: true,
          opacity: 0.45,
          side: THREE.DoubleSide,
        });
        orbGroup.add(new THREE.Mesh(pillarGeo, pillarMat));

        const domeGeo = new THREE.IcosahedronGeometry(1.25, 1);
        const domeMat = new THREE.MeshBasicMaterial({
          color: 0xffffff,
          wireframe: true,
          transparent: true,
          opacity: 0.75,
        });
        orbGroup.add(new THREE.Mesh(domeGeo, domeMat));
      } else if (skillStyle === 'control_prison') {
        // 3D Crystal Prison Cage
        const prisonGeo = new THREE.OctahedronGeometry(1.15, 0);
        const prisonMat = new THREE.MeshBasicMaterial({
          color: vfxColor,
          wireframe: true,
          transparent: true,
          opacity: 0.9,
        });
        orbGroup.add(new THREE.Mesh(prisonGeo, prisonMat));
      } else {
        // Multi-Ring Energy Laser Spear (beam_stream)
        const spearGeo = new THREE.ConeGeometry(0.32, 1.65, 8);
        spearGeo.rotateX(Math.PI / 2);
        const spearMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
        orbGroup.add(new THREE.Mesh(spearGeo, spearMat));

        const ringGeo = new THREE.TorusGeometry(0.52, 0.06, 8, 20);
        const ringMat = new THREE.MeshBasicMaterial({ color: vfxColor });
        orbGroup.add(new THREE.Mesh(ringGeo, ringMat));
      }

      orbGroup.position.copy(startPos);
      vfxGroup.add(orbGroup);
    });

    targetPositions.forEach((tPos) => {
      const swGeo = new THREE.RingGeometry(0.4, 0.78, 32);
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
  const renderUnitHudOverlay = (unit: CombatBeastUnit, idx: number, side: 'player' | 'opp') => {
    const slotKey = `${side}_${idx}`;
    const initPos = side === 'player' ? INITIAL_PLAYER_HUD[idx] : INITIAL_OPP_HUD[idx];
    const isCurrentTurn = activeUnit.side === side && activeUnit.index === idx && !unit.isFainted;
    const isSelectedTarget = side === 'opp' && selectedTargetIdx === idx && !unit.isFainted;
    const isHoveredAoe = side === 'opp' && hoveredSkillType === 'aoe' && !unit.isFainted;
    const isHoveredBuff = side === 'player' && hoveredSkillType === 'buff' && !unit.isFainted;
    const hpPct = Math.max(0, Math.min(100, (unit.currentHp / unit.maxHp) * 100));
    const shieldPct = Math.max(0, Math.min(100, (unit.barrierHp / unit.maxHp) * 100));
    const atbPct = Math.max(0, Math.min(100, unit.atb ?? (isCurrentTurn ? 100 : 50)));

    return (
      <Box
        key={unit.instanceId}
        ref={(el: HTMLDivElement | null) => {
          if (el) hudDomRefs.current.set(slotKey, el);
          else hudDomRefs.current.delete(slotKey);
        }}
        onClick={() => {
          if (side === 'opp' && !unit.isFainted) {
            onSelectTarget(idx);
          }
        }}
        sx={{
          position: 'absolute',
          left: initPos.left,
          top: initPos.top,
          transform: 'translate(-50%, -100%)',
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
            minWidth: { xs: 106, sm: 132 },
            px: 1,
            py: 0.45,
            borderRadius: 2,
            bgcolor: 'rgba(9, 13, 22, 0.88)',
            backdropFilter: 'blur(6px)',
            border: `1.5px solid ${
              isCurrentTurn
                ? '#38bdf8'
                : isHoveredAoe
                ? '#e879f9'
                : isHoveredBuff
                ? '#4ade80'
                : isSelectedTarget
                ? '#f97316'
                : 'rgba(255,255,255,0.16)'
            }`,
            boxShadow: isCurrentTurn
              ? '0 0 16px rgba(56, 189, 248, 0.55)'
              : isHoveredAoe
              ? '0 0 18px rgba(232, 121, 249, 0.65)'
              : isHoveredBuff
              ? '0 0 16px rgba(74, 222, 128, 0.55)'
              : isSelectedTarget
              ? '0 0 14px rgba(249, 115, 22, 0.5)'
              : '0 4px 12px rgba(0,0,0,0.65)',
          }}
        >
          {isCurrentTurn && (
            <Typography
              variant="caption"
              sx={{
                display: 'block',
                textAlign: 'center',
                color: '#38bdf8',
                fontWeight: 900,
                fontSize: '0.58rem',
                letterSpacing: '0.04em',
              }}
            >
              ⚡ ĐANG HÀNH ĐỘNG
            </Typography>
          )}
          {isHoveredAoe && (
            <Typography
              variant="caption"
              sx={{
                display: 'block',
                textAlign: 'center',
                color: '#e879f9',
                fontWeight: 900,
                fontSize: '0.58rem',
              }}
            >
              💥 TOÀN THỂ AOE
            </Typography>
          )}
          {isHoveredBuff && (
            <Typography
              variant="caption"
              sx={{
                display: 'block',
                textAlign: 'center',
                color: '#4ade80',
                fontWeight: 900,
                fontSize: '0.58rem',
              }}
            >
              🛡️ BUFF ĐỒNG ĐỘI
            </Typography>
          )}
          {!isHoveredAoe && isSelectedTarget && (
            <Typography
              variant="caption"
              sx={{
                display: 'block',
                textAlign: 'center',
                color: '#f97316',
                fontWeight: 900,
                fontSize: '0.58rem',
              }}
            >
              🎯 MỤC TIÊU KHÓA
            </Typography>
          )}

          {/* Unit Name & Level */}
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 0.5 }}>
            <Typography
              variant="caption"
              fontWeight={800}
              sx={{
                color: '#f8fafc',
                fontSize: '0.67rem',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                maxWidth: 92,
              }}
            >
              {unit.group ? GROUP_CONFIG[unit.group]?.icon : ''}{ROLE_CONFIG[unit.role]?.icon || ''} {unit.name}
            </Typography>
            <Typography variant="caption" sx={{ color: '#fde047', fontWeight: 900, fontSize: '0.63rem' }}>
              Lv.{unit.level}
            </Typography>
          </Box>

          {/* HP + Shield Bar */}
          <Box
            sx={{
              width: '100%',
              height: 6,
              bgcolor: 'rgba(255,255,255,0.12)',
              borderRadius: 1,
              overflow: 'hidden',
              position: 'relative',
              mt: 0.25,
            }}
          >
            <Box
              sx={{
                width: `${hpPct}%`,
                height: '100%',
                bgcolor: hpPct > 50 ? '#22c55e' : hpPct > 25 ? '#eab308' : '#ef4444',
                transition: 'width 0.35s ease',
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
          </Box>

          {/* SPD Action Bar (ATB Gauge) */}
          <Box
            sx={{
              width: '100%',
              height: 3,
              bgcolor: 'rgba(255,255,255,0.08)',
              borderRadius: 1,
              overflow: 'hidden',
              my: 0.25,
            }}
          >
            <Box
              sx={{
                width: `${atbPct}%`,
                height: '100%',
                bgcolor: '#38bdf8',
                transition: 'width 0.25s ease',
              }}
            />
          </Box>

          {/* HP Numbers, Status Icons & Energy Pips */}
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Typography variant="caption" sx={{ color: '#cbd5e1', fontSize: '0.58rem', fontWeight: 700 }}>
              {unit.currentHp}
              {unit.barrierHp > 0 ? `+${unit.barrierHp}🛡️` : ''}
            </Typography>

            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.3 }}>
              {unit.statusIcons.map((ic, i) => (
                <span key={i} style={{ fontSize: '0.64rem' }}>
                  {ic}
                </span>
              ))}
              {[1, 2, 3].map((pip) => (
                <Box
                  key={pip}
                  sx={{
                    width: 5,
                    height: 5,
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
        height: { xs: 440, sm: 520 },
        borderRadius: 3,
        overflow: 'hidden',
        bgcolor: '#090d16',
        border: `1.5px solid ${themeCfg.ringCss}66`,
        boxShadow: '0 18px 45px rgba(0,0,0,0.85)',
        userSelect: 'none',
      }}
    >
      {/* FULL-STAGE THREE.JS 3D WEBGL COLOSSEUM CANVAS */}
      <canvas
        ref={canvasRef}
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: '100%',
          height: '100%',
          display: 'block',
          zIndex: 1,
        }}
      />

      {/* TOP BAR OVERLAY: Stage Title + Camera Mode Switcher + SPD/ATB Turn Order Timeline */}
      <Box
        sx={{
          position: 'relative',
          zIndex: 20,
          px: 2,
          py: 1,
          background: 'linear-gradient(180deg, rgba(9, 14, 23, 0.9) 0%, rgba(9, 14, 23, 0) 100%)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 1,
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
          <Chip
            label={themeCfg.label}
            size="small"
            sx={{
              bgcolor: 'rgba(15, 23, 42, 0.92)',
              color: '#f8fafc',
              border: `1px solid ${themeCfg.ringCss}`,
              fontWeight: 900,
              fontSize: '0.68rem',
            }}
          />
          <Chip
            label={layoutMode === 'vertical' ? '📐 Sàn Dọc Chữ Nhật' : '↔️ Sàn Ngang Cổ Điển'}
            size="small"
            onClick={() => setLayoutMode((prev) => (prev === 'vertical' ? 'horizontal' : 'vertical'))}
            sx={{
              cursor: 'pointer',
              bgcolor: 'rgba(34, 197, 94, 0.18)',
              color: '#4ade80',
              border: '1px solid rgba(34, 197, 94, 0.45)',
              fontWeight: 900,
              fontSize: '0.66rem',
              '&:hover': { bgcolor: 'rgba(34, 197, 94, 0.3)' },
            }}
          />
          <Chip
            label={
              cameraMode === 'cinematic'
                ? '🎥 Góc máy: Điện Ảnh'
                : cameraMode === 'tactical'
                ? '🎥 Góc máy: Toàn Cảnh'
                : '🎥 Góc máy: Xoay 360°'
            }
            size="small"
            onClick={() =>
              setCameraMode((prev) =>
                prev === 'cinematic' ? 'tactical' : prev === 'tactical' ? 'orbit' : 'cinematic'
              )
            }
            sx={{
              cursor: 'pointer',
              bgcolor: 'rgba(56, 189, 248, 0.16)',
              color: '#38bdf8',
              border: '1px solid rgba(56, 189, 248, 0.4)',
              fontWeight: 800,
              fontSize: '0.66rem',
              '&:hover': { bgcolor: 'rgba(56, 189, 248, 0.28)' },
            }}
          />
          <Typography variant="caption" fontWeight={800} sx={{ color: '#e2e8f0', textShadow: '0 1px 4px #000' }}>
            {stageTitle} • Hiệp {turnNumber}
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
          }}
        >
          <Typography variant="caption" sx={{ color: '#94a3b8', fontWeight: 800, fontSize: '0.65rem', mr: 0.5 }}>
            THANH TỐC ĐỘ (ATB):
          </Typography>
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

      {/* HUD OVERLAYS PROJECTED ABOVE 3D BEAST HEADS */}
      {playerTeam.map((unit, idx) => renderUnitHudOverlay(unit, idx, 'player'))}
      {oppTeam.map((unit, idx) => renderUnitHudOverlay(unit, idx, 'opp'))}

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
