import React from 'react';
import * as THREE from 'three';
import { Box } from '@mui/material';
import { useTheme } from '@mui/material/styles';
import {
  createPlushie3DMesh,
  type Plushie3DRig,
  type PlushieMeshStyle,
} from './plushie3DBuilder';
import { preloadAllPlushieGlbs } from './plushieGlbLoader';
import { GUMMY_TILE_COLORS, PLUSHIES, type HCPlushieAccessory } from '../theme';
import {
  HC_CR_GRID_COLS,
  HC_CR_GRID_ROWS,
  type HCGameMode,
  type HCMapId,
} from '../types';
import type { PhysicsGameState, PhysicsPlayerState } from '../engine/partyPhysicsEngine';
import { PlushieAnimationController } from './animation/PlushieAnimationController';
import { useReducedMotion } from '../lib/useReducedMotion';

export type DioramaMode = 'title' | 'lobby' | 'match';

export interface LiveRenderPlayer {
  id: string;
  name: string;
  plushieId: string;
  color: string | null;
  accessory: HCPlushieAccessory;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  yaw: number;
  stamina: number;
  actionState: string;
  heldItem: string;
  isMe: boolean;
  /** Squash & stretch scale on Y (1 = neutral, <1 squashed, >1 stretched). */
  squashY?: number;
  /** Active Mash progress (0..required) while stunned or carried. */
  mashPresses?: number;
  mashRequired?: number;
  mashRemaining?: number;
  carriedPlayerId?: string | null;
  itemUsesLeft?: number;
  /** True once this player is knocked out and becomes a ghost spectator. */
  eliminated?: boolean;
  /** Ghost haunt cooldown (seconds) remaining. */
  hauntCooldown?: number;
  /** Bone quaternions from Rapier server [torso, head, left_arm, right_arm, left_foot, right_foot]. */
  rig_poses?: Array<[number, number, number, number]>;
}

export interface LiveRenderFrame {
  mode: HCGameMode;
  mapId: HCMapId;
  phase: string;
  safeColor: string | null;
  tileGrid: string[][] | null;
  giantCandy: { x: number; y: number; holderId: string | null } | null;
  knockoutZone: { minX: number; maxX: number; minY: number; maxY: number } | null;
  players: LiveRenderPlayer[];
  /** Active chaos card id (for banner overlay) and ground items. */
  chaosCard?: string | null;
  activeChaosCard?: { id: string; name: string; description: string; rarity: string } | null;
  groundItems?: Array<{
    id: string;
    kind: string;
    x: number;
    y: number;
    z: number;
    fuse: number;
  }>;
}

interface BonkimalsDiorama3DProps {
  mode: DioramaMode;
  meshStyle?: PlushieMeshStyle;
  plushieId?: string;
  customColor?: string | null;
  accessory?: HCPlushieAccessory;
  gameMode?: HCGameMode;
  mapId?: HCMapId;
  renderFrameRef?: React.MutableRefObject<LiveRenderFrame | null>;
}

const DEMO_BOTS = [
  { id: 'demo_bo', plushieId: 'bo', x: 3.5, y: 3.2, phase: 0 },
  { id: 'demo_miu', plushieId: 'miu', x: 8.2, y: 2.8, phase: 1.5 },
  { id: 'demo_mochi', plushieId: 'mochi', x: 4.5, y: 5.4, phase: 3.1 },
  { id: 'demo_xu', plushieId: 'bong', x: 7.6, y: 5.1, phase: 4.6 },
];

const DEFAULT_DEMO_GRID: string[][] = Array.from({ length: HC_CR_GRID_ROWS }, (_, r) =>
  Array.from({ length: HC_CR_GRID_COLS }, (_, c) => {
    const keys = ['red', 'blue', 'green', 'yellow', 'purple', 'orange'];
    return keys[(r * 3 + c * 5) % keys.length];
  }),
);

function worldToScene(wx: number, wy: number): { sx: number; sz: number } {
  return {
    sx: wx - HC_CR_GRID_COLS / 2,
    sz: wy - HC_CR_GRID_ROWS / 2,
  };
}

function createRoundedTileMaterial(hex: string): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: hex,
    roughness: 0.42,
    metalness: 0.04,
    clearcoat: 0.28,
    clearcoatRoughness: 0.3,
  });
}

function shortestAngleDiff(current: number, target: number): number {
  let diff = ((target - current + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return diff;
}

export function BonkimalsDiorama3D({
  mode,
  meshStyle = '3d-glb',
  plushieId = 'bo',
  customColor = null,
  accessory = 'none',
  gameMode = 'color_rush',
  mapId = 'gummy_spring_box',
  renderFrameRef,
}: BonkimalsDiorama3DProps): React.JSX.Element {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const reduced = useReducedMotion();

  const containerRef = React.useRef<HTMLDivElement | null>(null);
  const canvasRef = React.useRef<HTMLCanvasElement | null>(null);
  const overlayRef = React.useRef<HTMLDivElement | null>(null);

  const modeRef = React.useRef(mode);
  modeRef.current = mode;
  const meshStyleRef = React.useRef<PlushieMeshStyle>(meshStyle);
  meshStyleRef.current = meshStyle;
  const gameModeRef = React.useRef(gameMode);
  gameModeRef.current = gameMode;
  const mapIdRef = React.useRef(mapId);
  mapIdRef.current = mapId;
  const lobbySelectionRef = React.useRef({ plushieId, customColor, accessory });
  lobbySelectionRef.current = { plushieId, customColor, accessory };

  // Interactive 360° orbit state for lobby showcase (user drags directly on character)
  const lobbyYawRef = React.useRef(0.32);
  const lobbyAngularVelRef = React.useRef(0);
  const draggingRef = React.useRef<{ active: boolean; lastX: number }>({ active: false, lastX: 0 });

  React.useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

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

    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

    const scene = new THREE.Scene();

    const updateSceneSky = () => {
      if (isDark) {
        scene.background = new THREE.Color('#231942');
        scene.fog = new THREE.Fog('#231942', 20, 52);
      } else {
        scene.background = new THREE.Color('#fce1d4');
        scene.fog = new THREE.Fog('#fce1d4', 22, 56);
      }
    };
    updateSceneSky();

    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 120);

    // Cozy Studio + Sunset Sky Lighting (inspired by Birdie Bash twilight court)
    const hemiLight = new THREE.HemisphereLight(
      isDark ? 0xffe8cc : 0xfff8eb,
      isDark ? 0x3b2d54 : 0x94a3b8,
      isDark ? 1.35 : 1.45,
    );
    scene.add(hemiLight);

    const dirLight = new THREE.DirectionalLight(0xfff5e4, 1.3);
    dirLight.position.set(6, 14, 9);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.width = 1024;
    dirLight.shadow.mapSize.height = 1024;
    dirLight.shadow.camera.near = 1;
    dirLight.shadow.camera.far = 40;
    dirLight.shadow.camera.left = -10;
    dirLight.shadow.camera.right = 10;
    dirLight.shadow.camera.top = 10;
    dirLight.shadow.camera.bottom = -10;
    dirLight.shadow.bias = -0.0008;
    scene.add(dirLight);

    const rimLight = new THREE.DirectionalLight(0x7dd3fc, 0.45);
    rimLight.position.set(-8, 6, -8);
    scene.add(rimLight);

    // Ambient surrounding deck & rooftop skyline (so arena sits inside a lively world)
    const worldGroup = new THREE.Group();
    scene.add(worldGroup);

    const deckGeo = new THREE.BoxGeometry(17.5, 0.6, 13.5);
    const deckMat = new THREE.MeshPhysicalMaterial({
      color: isDark ? 0x2f254a : 0xe8d5c4,
      roughness: 0.85,
      metalness: 0.02,
    });
    const deck = new THREE.Mesh(deckGeo, deckMat);
    deck.position.set(0, -0.52, 0);
    deck.receiveShadow = true;
    worldGroup.add(deck);

    // Distant twilight buildings for rooftop depth
    const bldgGeo = new THREE.BoxGeometry(2.6, 5.5, 2.2);
    const bldgMat = new THREE.MeshStandardMaterial({
      color: isDark ? 0x1a1333 : 0xdcc7be,
      roughness: 0.9,
    });
    [-9.5, -5.8, -1.8, 2.2, 6.2, 9.8].forEach((bx, i) => {
      const bldg = new THREE.Mesh(bldgGeo, bldgMat);
      bldg.scale.set(0.9 + (i % 2) * 0.25, 0.75 + (i % 3) * 0.3, 1);
      bldg.position.set(bx, 1.5, -13.5 - (i % 2) * 2.5);
      worldGroup.add(bldg);
    });

    // Decorative corner posts + warm fairy string lights with cable around court
    const postGeo = new THREE.CylinderGeometry(0.11, 0.13, 2.2, 12);
    const postMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.5 });
    const bulbGeo = new THREE.SphereGeometry(0.065, 10, 10);
    const bulbColors = [0xffd43b, 0xff8fab, 0x7dd3fc, 0x8ce99a];
    const bulbMats = bulbColors.map(
      (c) => new THREE.MeshBasicMaterial({ color: c }),
    );
    const corners: Array<[number, number]> = [
      [-8.1, -6.1],
      [8.1, -6.1],
      [8.1, 6.1],
      [-8.1, 6.1],
    ];
    corners.forEach(([px, pz]) => {
      const post = new THREE.Mesh(postGeo, postMat);
      post.position.set(px, 0.6, pz);
      post.castShadow = true;
      worldGroup.add(post);
    });
    // Back fence string lights + connecting wire
    const wirePoints: THREE.Vector3[] = [];
    for (let i = 0; i <= 16; i += 1) {
      const t = i / 16;
      const bx = -8.1 + t * 16.2;
      const sag = Math.sin(t * Math.PI) * 0.32;
      const by = 1.72 - sag;
      wirePoints.push(new THREE.Vector3(bx, by, -6.1));
      if (i > 0 && i < 16) {
        const bulb = new THREE.Mesh(bulbGeo, bulbMats[i % bulbMats.length]);
        bulb.position.set(bx, by - 0.04, -6.1);
        worldGroup.add(bulb);
      }
    }
    const wireGeo = new THREE.BufferGeometry().setFromPoints(wirePoints);
    const wireMat = new THREE.LineBasicMaterial({ color: 0x475569 });
    worldGroup.add(new THREE.Line(wireGeo, wireMat));

    // 12x8 Gummy Tile Grid Group (for Color Rush / Title)
    const tileGroup = new THREE.Group();
    scene.add(tileGroup);

    // Color-blind-safe geometric symbols (per-color sprite, gentle embossed look).
    const symbolTextures: Record<string, THREE.CanvasTexture> = {};
    const symbolMaterials: Record<string, THREE.SpriteMaterial> = {};
    Object.entries(GUMMY_TILE_COLORS).forEach(([k, v]) => {
      const cvs = document.createElement('canvas');
      cvs.width = 64;
      cvs.height = 64;
      const c2d = cvs.getContext('2d');
      if (c2d) {
        c2d.clearRect(0, 0, 64, 64);
        c2d.fillStyle = 'rgba(255,255,255,0.92)';
        c2d.font = 'bold 44px sans-serif';
        c2d.textAlign = 'center';
        c2d.textBaseline = 'middle';
        c2d.fillText(v.icon, 32, 34);
      }
      const tex = new THREE.CanvasTexture(cvs);
      tex.needsUpdate = true;
      symbolTextures[k] = tex;
      symbolMaterials[k] = new THREE.SpriteMaterial({ map: tex, transparent: true, opacity: 0.85, depthWrite: false });
    });

    const tileGeo = new THREE.BoxGeometry(0.95, 0.28, 0.95);
    const tileMaterials: Record<string, THREE.MeshPhysicalMaterial> = {};
    Object.entries(GUMMY_TILE_COLORS).forEach(([k, v]) => {
      tileMaterials[k] = createRoundedTileMaterial(v.surface);
    });
    const fallbackTileMat = createRoundedTileMaterial('#4DABF7');

    const tileMeshes: THREE.Mesh[][] = [];
    for (let r = 0; r < HC_CR_GRID_ROWS; r += 1) {
      const rowMeshes: THREE.Mesh[] = [];
      for (let c = 0; c < HC_CR_GRID_COLS; c += 1) {
        const colorKey = DEFAULT_DEMO_GRID[r][c];
        const tile = new THREE.Mesh(tileGeo, tileMaterials[colorKey] ?? fallbackTileMat);
        const pos = worldToScene(c + 0.5, r + 0.5);
        tile.position.set(pos.sx, -0.08, pos.sz);
        tile.castShadow = true;
        tile.receiveShadow = true;
        tile.userData = { targetY: -0.08, colorKey };
        // Color-blind-safe geometric symbol sprite lying on the tile surface.
        const symbol = new THREE.Sprite(symbolMaterials[colorKey] ?? symbolMaterials.blue);
        symbol.scale.set(0.5, 0.5, 0.5);
        symbol.position.set(0, 0.17, 0);
        tile.add(symbol);
        tile.userData.symbol = symbol;
        tileGroup.add(tile);
        rowMeshes.push(tile);
      }
      tileMeshes.push(rowMeshes);
    }

    // Circular Knockout Stage (for plushie_knockout)
    const knockoutGroup = new THREE.Group();
    knockoutGroup.visible = false;
    scene.add(knockoutGroup);

    const koPlatformGeo = new THREE.CylinderGeometry(4.4, 4.7, 0.45, 48);
    const koPlatformMat = new THREE.MeshPhysicalMaterial({
      color: 0xf4a261,
      roughness: 0.6,
      clearcoat: 0.15,
    });
    const koPlatform = new THREE.Mesh(koPlatformGeo, koPlatformMat);
    koPlatform.position.set(0, -0.15, 0);
    koPlatform.receiveShadow = true;
    koPlatform.castShadow = true;
    knockoutGroup.add(koPlatform);

    const koRingGeo = new THREE.TorusGeometry(4.45, 0.18, 12, 48);
    const koRingMat = new THREE.MeshPhysicalMaterial({ color: 0xff6b6b, roughness: 0.4 });
    const koRing = new THREE.Mesh(koRingGeo, koRingMat);
    koRing.rotation.x = Math.PI / 2;
    koRing.position.set(0, 0.04, 0);
    knockoutGroup.add(koRing);

    // Candy Rush Arena Props (4 corner bases + giant candy)
    const candyGroup = new THREE.Group();
    candyGroup.visible = false;
    scene.add(candyGroup);

    const candyFloorGeo = new THREE.BoxGeometry(12.2, 0.25, 8.2);
    const candyFloorMat = new THREE.MeshPhysicalMaterial({ color: 0xffe8cc, roughness: 0.7 });
    const candyFloor = new THREE.Mesh(candyFloorGeo, candyFloorMat);
    candyFloor.position.set(0, -0.14, 0);
    candyFloor.receiveShadow = true;
    candyGroup.add(candyFloor);

    const giantCandyMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.42, 24, 18),
      new THREE.MeshPhysicalMaterial({ color: 0xff6b8b, roughness: 0.2, clearcoat: 0.8 }),
    );
    giantCandyMesh.castShadow = true;
    giantCandyMesh.position.set(0, 0.42, 0);
    candyGroup.add(giantCandyMesh);

    const baseGeo = new THREE.CylinderGeometry(0.95, 1.05, 0.16, 24);
    const baseOffsets: Array<{ x: number; z: number; color: number }> = [
      { x: -4.8, z: -2.8, color: 0xff6b6b },
      { x: 4.8, z: -2.8, color: 0x4dabf7 },
      { x: -4.8, z: 2.8, color: 0x51cf66 },
      { x: 4.8, z: 2.8, color: 0xffd43b },
    ];
    baseOffsets.forEach((b) => {
      const m = new THREE.Mesh(baseGeo, new THREE.MeshPhysicalMaterial({ color: b.color, roughness: 0.45 }));
      m.position.set(b.x, 0.06, b.z);
      m.receiveShadow = true;
      candyGroup.add(m);
    });

    // Per-map hazard/landmark group (spring bumpers, steam pillars, train, syrup puddles…)
    const hazardGroup = new THREE.Group();
    scene.add(hazardGroup);
    const hazardKeyRef = { current: '' };
    const clearHazards = () => {
      while (hazardGroup.children.length > 0) {
        const child = hazardGroup.children.pop();
        if (child instanceof THREE.Mesh) {
          child.geometry.dispose();
          const mat = child.material;
          if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
          else mat.dispose();
        }
      }
    };
    const addHazardMesh = (
      geo: THREE.BufferGeometry,
      mat: THREE.Material,
      x: number,
      y: number,
      z: number,
      yWorld = 0.15,
    ) => {
      const mesh = new THREE.Mesh(geo, mat);
      const pos = worldToScene(x, y);
      mesh.position.set(pos.sx, yWorld, pos.sz);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      hazardGroup.add(mesh);
      return mesh;
    };

    // Lobby showcase character rig + soft contact shadow
    let lobbyRig: Plushie3DRig | null = null;
    let lobbyRigKey = '';
    const lobbyShadowGeo = new THREE.CircleGeometry(0.55, 24);
    const lobbyShadowMat = new THREE.MeshBasicMaterial({
      color: 0x0f172a,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
    });
    const lobbyShadow = new THREE.Mesh(lobbyShadowGeo, lobbyShadowMat);
    lobbyShadow.rotation.x = -Math.PI / 2;
    lobbyShadow.position.set(0, 0.065, 0.55);
    lobbyShadow.visible = false;
    scene.add(lobbyShadow);

    preloadAllPlushieGlbs();

    // Match/Title dynamic plushie rigs keyed by player id
    interface SmoothActor {
      rig: Plushie3DRig;
      controller: PlushieAnimationController;
      rigKey: string;
      shadow: THREE.Mesh;
      x: number;
      y: number;
      z: number;
      yaw: number;
      prevYaw: number;
      labelEl: HTMLDivElement | null;
    }
    const actors = new Map<string, SmoothActor>();
    const shadowGeo = new THREE.CircleGeometry(0.42, 20);
    const shadowMat = new THREE.MeshBasicMaterial({
      color: 0x0f172a,
      transparent: true,
      opacity: 0.26,
      depthWrite: false,
    });

    const createActor = (
      id: string,
      pId: string,
      pColor: string | null,
      pAcc: HCPlushieAccessory,
      name: string,
      isMe: boolean,
      showLabel: boolean,
      style: PlushieMeshStyle,
    ): SmoothActor => {
      const def = PLUSHIES.find((p) => p.id === pId) ?? PLUSHIES[0];
      const rig = createPlushie3DMesh(def, pColor, style);
      rig.setAccessory(pAcc);
      rig.group.scale.setScalar(0.55);
      rig.group.traverse((o) => {
        if (o instanceof THREE.Mesh) o.castShadow = true;
      });
      scene.add(rig.group);

      const shadow = new THREE.Mesh(shadowGeo, shadowMat);
      shadow.rotation.x = -Math.PI / 2;
      shadow.position.y = 0.07;
      scene.add(shadow);

      let labelEl: HTMLDivElement | null = null;
      if (showLabel && overlayRef.current) {
        labelEl = document.createElement('div');
        labelEl.style.position = 'absolute';
        labelEl.style.left = '0';
        labelEl.style.top = '0';
        labelEl.style.pointerEvents = 'none';
        labelEl.style.padding = '2px 8px';
        labelEl.style.borderRadius = '999px';
        labelEl.style.fontSize = '11px';
        labelEl.style.fontWeight = '800';
        labelEl.style.whiteSpace = 'nowrap';
        labelEl.style.color = isMe ? '#0b1220' : '#f8fafc';
        labelEl.style.background = isMe ? '#ffd43b' : 'rgba(15, 23, 42, 0.78)';
        labelEl.style.border = isMe ? '1.5px solid #ffffff' : '1px solid rgba(255,255,255,0.18)';
        labelEl.style.transform = 'translate3d(-9999px, -9999px, 0)';
        labelEl.textContent = name;
        overlayRef.current.appendChild(labelEl);
      }

      const actor: SmoothActor = {
        rig,
        controller: new PlushieAnimationController(rig),
        rigKey: `${pId}:${pColor ?? 'default'}:${pAcc}:${style}`,
        shadow,
        x: 6,
        y: 4,
        z: 0,
        yaw: 0,
        prevYaw: 0,
        labelEl,
      };
      actor.controller.setReducedMotion(reduced);
      actor.controller.setAccessory(pAcc);
      actors.set(id, actor);
      return actor;
    };

    const removeActor = (id: string) => {
      const a = actors.get(id);
      if (!a) return;
      scene.remove(a.rig.group);
      scene.remove(a.shadow);
      a.rig.dispose();
      if (a.labelEl && a.labelEl.parentNode) {
        a.labelEl.parentNode.removeChild(a.labelEl);
      }
      actors.delete(id);
    };

    // Resize handling
    const updateSize = () => {
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(container);

    // Animation loop (60fps)
    let rafId = 0;
    let lastTime = performance.now();
    const projVec = new THREE.Vector3();

    // Ground item meshes (banana / bomb / water balloon / toy hammer)
    const itemMeshes = new Map<string, THREE.Mesh>();
    const itemGeo = new THREE.SphereGeometry(0.22, 14, 10);
    const itemColors: Record<string, number> = {
      banana: 0xffd43b,
      bomb: 0x495057,
      water_balloon: 0x4dabf7,
      toy_hammer: 0xff922b,
    };
    const itemMatCache = new Map<string, THREE.MeshPhysicalMaterial>();
    const getItemMat = (kind: string) => {
      let m = itemMatCache.get(kind);
      if (!m) {
        m = new THREE.MeshPhysicalMaterial({ color: itemColors[kind] ?? 0xffffff, roughness: 0.4, clearcoat: 0.4 });
        itemMatCache.set(kind, m);
      }
      return m;
    };

    const animate = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      const t = now / 1000;
      const activeMode = modeRef.current;
      const activeMeshStyle = meshStyleRef.current;

      // Update camera framing per mode + viewport aspect
      const aspect = camera.aspect || 1;
      const zoomScale = aspect < 0.85 ? 1.45 : aspect < 1.15 ? 1.18 : 1.0;

      if (activeMode === 'lobby') {
        // Character stands front-and-center right on the 3D court with generous headroom for tall ears/props
        camera.position.set(0, 1.28 * zoomScale, 4.95 * zoomScale);
        camera.lookAt(0, 0.78, 0);

        // Hide match actors, show lobby rig
        if (actors.size > 0) {
          Array.from(actors.keys()).forEach(removeActor);
        }
        tileGroup.visible = true;
        knockoutGroup.visible = false;
        candyGroup.visible = false;
        lobbyShadow.visible = true;

        const sel = lobbySelectionRef.current;
        const desiredKey = `${sel.plushieId}:${sel.customColor ?? 'default'}:${activeMeshStyle}`;
        if (!lobbyRig || lobbyRigKey !== desiredKey) {
          if (lobbyRig) {
            scene.remove(lobbyRig.group);
            lobbyRig.dispose();
          }
          const def = PLUSHIES.find((p) => p.id === sel.plushieId) ?? PLUSHIES[0];
          lobbyRig = createPlushie3DMesh(def, sel.customColor, activeMeshStyle);
          lobbyRig.group.scale.setScalar(0.80);
          lobbyRig.group.position.set(0, 0.06, 0.55);
          lobbyRig.group.traverse((o) => {
            if (o instanceof THREE.Mesh) o.castShadow = true;
          });
          scene.add(lobbyRig.group);
          lobbyRigKey = desiredKey;
        }
        lobbyRig.setAccessory(sel.accessory);

        // Manual user drag inertia (no autoSpin)
        if (!draggingRef.current.active && Math.abs(lobbyAngularVelRef.current) > 0.001) {
          lobbyYawRef.current += lobbyAngularVelRef.current * dt;
          lobbyAngularVelRef.current *= Math.pow(0.04, dt);
        }

        lobbyRig.group.rotation.y = lobbyYawRef.current;
        lobbyRig.update(t, {
          expression: 'idle',
          speed: 0,
          yawRad: lobbyYawRef.current,
          angularVel: lobbyAngularVelRef.current,
        });
      } else if (activeMode === 'title') {
        lobbyShadow.visible = false;
        // Live 3D Diorama Title Screen (4 plushies running & bouncing on court)
        if (lobbyRig) {
          scene.remove(lobbyRig.group);
          lobbyRig.dispose();
          lobbyRig = null;
          lobbyRigKey = '';
        }

        const camOrbit = reduced ? 0 : Math.sin(t * 0.22) * 1.1;
        camera.position.set(camOrbit, 8.8 * zoomScale, 10.6 * zoomScale);
        camera.lookAt(0, 0, 0.4);

        tileGroup.visible = true;
        knockoutGroup.visible = false;
        candyGroup.visible = false;

        const seenIds = new Set<string>();
        DEMO_BOTS.forEach((bot, idx) => {
          seenIds.add(bot.id);
          const botKey = `${bot.plushieId}:default:none:${activeMeshStyle}`;
          let actor = actors.get(bot.id);
          if (!actor || actor.rigKey !== botKey) {
            if (actor) removeActor(bot.id);
            actor = createActor(bot.id, bot.plushieId, null, 'none', '', false, false, activeMeshStyle);
          }
          const angle = t * (0.85 + idx * 0.12) + bot.phase;
          const targetX = 6 + Math.cos(angle) * (2.6 + (idx % 2) * 1.1);
          const targetY = 4 + Math.sin(angle * 1.3) * 1.9;
          const dx = targetX - actor.x;
          const dy = targetY - actor.y;
          actor.x += dx * Math.min(1, dt * 10);
          actor.y += dy * Math.min(1, dt * 10);
          const speed = Math.hypot(dx, dy) / Math.max(dt, 0.016);
          const targetYaw = Math.atan2(dx, dy);
          actor.yaw += shortestAngleDiff(actor.yaw, targetYaw) * Math.min(1, dt * 12);

          const pos = worldToScene(actor.x, actor.y);
          actor.rig.group.position.set(pos.sx, 0.06, pos.sz);
          actor.rig.group.rotation.y = actor.yaw;
          actor.shadow.position.set(pos.sx, 0.065, pos.sz);

          actor.rig.update(t, {
            expression: 'idle',
            speed: reduced ? 0 : Math.min(1.8, speed * 0.25),
            yawRad: actor.yaw,
            angularVel: 0,
          });
        });
        Array.from(actors.keys()).forEach((id) => {
          if (!seenIds.has(id)) removeActor(id);
        });
      } else {
        lobbyShadow.visible = false;
        // Match mode — 60fps interpolated simulation rendering
        if (lobbyRig) {
          scene.remove(lobbyRig.group);
          lobbyRig.dispose();
          lobbyRig = null;
          lobbyRigKey = '';
        }

        const frame = renderFrameRef?.current;
        const activeGMode = frame?.mode ?? gameModeRef.current;

        tileGroup.visible = activeGMode === 'color_rush';
        knockoutGroup.visible = activeGMode === 'plushie_knockout';
        candyGroup.visible = activeGMode === 'gummy_candy_rush';

        // Update Color Rush tiles & resolve drop animation
        if (activeGMode === 'color_rush') {
          const grid = frame?.tileGrid ?? DEFAULT_DEMO_GRID;
          const isResolve = frame?.phase === 'RESOLVE';
          const safe = frame?.safeColor;
          for (let r = 0; r < HC_CR_GRID_ROWS; r += 1) {
            for (let c = 0; c < HC_CR_GRID_COLS; c += 1) {
              const mesh = tileMeshes[r]?.[c];
              if (!mesh) continue;
              const cKey = grid[r]?.[c] ?? 'blue';
              if (mesh.userData.colorKey !== cKey) {
                mesh.userData.colorKey = cKey;
                mesh.material = tileMaterials[cKey] ?? fallbackTileMat;
                const sym = mesh.userData.symbol as THREE.Sprite | undefined;
                if (sym) {
                  sym.material = symbolMaterials[cKey] ?? symbolMaterials.blue;
                }
              }
              const targetY = isResolve && safe && cKey !== safe ? -2.4 : -0.08;
              mesh.position.y += (targetY - mesh.position.y) * Math.min(1, dt * 12);
            }
          }
        } else if (activeGMode === 'plushie_knockout' && frame?.knockoutZone) {
          const spanX = Math.max(3, frame.knockoutZone.maxX - frame.knockoutZone.minX);
          const scaleRatio = spanX / 12;
          koPlatform.scale.set(scaleRatio, 1, scaleRatio);
          koRing.scale.set(scaleRatio, scaleRatio, 1);
          if (frame.mapId === 'floating_ducky_tub') {
            knockoutGroup.rotation.z = Math.sin(t * 0.9) * 0.06;
          } else {
            knockoutGroup.rotation.z = 0;
          }
        } else if (activeGMode === 'gummy_candy_rush' && frame?.giantCandy) {
          const cPos = worldToScene(frame.giantCandy.x, frame.giantCandy.y);
          giantCandyMesh.position.set(cPos.sx, 0.44 + Math.sin(t * 4) * 0.06, cPos.sz);
          giantCandyMesh.visible = !frame.giantCandy.holderId;
        }

        // Render map-specific hazards/landmarks once per map change.
        const mapId = frame?.mapId ?? mapIdRef.current;
        if (hazardKeyRef.current !== mapId) {
          hazardKeyRef.current = mapId;
          clearHazards();
          if (mapId === 'gummy_spring_box') {
            [[3, 2], [8, 5]].forEach(([hx, hy]) => {
              const springMat = new THREE.MeshPhysicalMaterial({ color: 0x51cf66, roughness: 0.3, clearcoat: 0.5 });
              addHazardMesh(new THREE.CylinderGeometry(0.35, 0.35, 0.18, 16), springMat, hx, hy, 0, 0.15);
            });
          } else if (mapId === 'steaming_dimsum_table') {
            [[2, 2], [10, 2], [2, 6], [10, 6]].forEach(([hx, hy]) => {
              const steamMat = new THREE.MeshPhysicalMaterial({ color: 0xfff4e6, roughness: 0.9, transparent: true, opacity: 0.55 });
              addHazardMesh(new THREE.ConeGeometry(0.4, 1.4, 12), steamMat, hx, hy, 0, 0.7);
            });
          } else if (mapId === 'boba_milk_tea_factory') {
            [[4, 3], [8, 5]].forEach(([hx, hy]) => {
              const syrupMat = new THREE.MeshPhysicalMaterial({ color: 0x6b3f1d, roughness: 0.2, clearcoat: 0.8 });
              addHazardMesh(new THREE.CircleGeometry(1.0, 24), syrupMat, hx, hy, 0, 0.05);
            });
          } else if (mapId === 'toy_train_station') {
            const trainMat = new THREE.MeshPhysicalMaterial({ color: 0xff6b6b, roughness: 0.4, clearcoat: 0.3 });
            addHazardMesh(new THREE.BoxGeometry(1.6, 0.6, 0.9), trainMat, 6, 4, 0, 0.35);
          }
        }

        // Render ground items (banana / bomb / water balloon / toy hammer).
        const groundItems = frame?.groundItems ?? [];
        const aliveItemIds = new Set<string>();
        for (const it of groundItems) {
          aliveItemIds.add(it.id);
          let mesh = itemMeshes.get(it.id);
          if (!mesh) {
            mesh = new THREE.Mesh(itemGeo, getItemMat(it.kind));
            mesh.castShadow = true;
            scene.add(mesh);
            itemMeshes.set(it.id, mesh);
          }
          const pos = worldToScene(it.x, it.y);
          mesh.position.set(pos.sx, 0.22 + Math.max(0, it.z), pos.sz);
          mesh.rotation.y += dt * 2;
          // Fuse blink for bombs / water balloons.
          const blinking = it.fuse > 0 && Math.sin(t * 18) > 0;
          mesh.scale.setScalar(blinking ? 1.25 : 1);
        }
        itemMeshes.forEach((mesh, id) => {
          if (!aliveItemIds.has(id)) {
            scene.remove(mesh);
            itemMeshes.delete(id);
          }
        });

        // Exponential 60fps interpolation for all players
        const players = frame?.players ?? [];
        const seen = new Set<string>();
        let focusX = 0;
        let focusZ = 0;
        let focusCount = 0;

        for (const p of players) {
          seen.add(p.id);
          const key = `${p.plushieId}:${p.color ?? 'default'}:${p.accessory}:${activeMeshStyle}`;
          let actor = actors.get(p.id);
          if (!actor || actor.rigKey !== key) {
            if (actor) removeActor(p.id);
            actor = createActor(p.id, p.plushieId, p.color, p.accessory, p.name, p.isMe, true, activeMeshStyle);
            actor.x = p.x;
            actor.y = p.y;
            actor.z = p.z;
          }

          const alpha = 1 - Math.exp(-18 * dt);
          actor.x += (p.x - actor.x) * alpha;
          actor.y += (p.y - actor.y) * alpha;
          actor.z += (p.z - actor.z) * alpha;

          const speed = Math.hypot(p.vx, p.vy);
          const targetYaw = speed > 0.15 ? Math.atan2(p.vx, p.vy) : p.yaw;
          actor.prevYaw = actor.yaw;
          actor.yaw += shortestAngleDiff(actor.yaw, targetYaw) * Math.min(1, dt * 16);

          const pos = worldToScene(actor.x, actor.y);
          const heightOffset = Math.max(-3, actor.z * 0.65);
          actor.rig.group.position.set(pos.sx, 0.06 + heightOffset, pos.sz);
          actor.rig.group.rotation.y = actor.yaw;

          // Squash & stretch: nén khi tiếp đất/chịu lực, giãn khi bật nhảy / vừa thoát mash.
          const squash = p.squashY ?? 1;
          const squashTarget = Math.max(0.7, Math.min(1.3, squash));
          const squashAlpha = 1 - Math.exp(-14 * dt);
          const curScaleY = actor.rig.group.scale.y / 0.55;
          const nextScaleY = curScaleY + (squashTarget - curScaleY) * squashAlpha;
          const baseScale = 0.55;
          actor.rig.group.scale.set(baseScale / Math.sqrt(Math.max(0.6, nextScaleY)), baseScale * nextScaleY, baseScale / Math.sqrt(Math.max(0.6, nextScaleY)));

          const shadowScale = Math.max(0.35, 1 - Math.max(0, actor.z) * 0.25);
          actor.shadow.position.set(pos.sx, 0.065, pos.sz);
          actor.shadow.scale.setScalar(shadowScale);
          actor.shadow.visible = actor.z > -0.5;

          const expr = p.actionState === 'stunned'
            ? 'stunned'
            : p.actionState === 'dash' || p.actionState === 'slap'
              ? 'dash'
              : 'idle';

          // Drive the shared animation controller (priority/crossfade) then the procedural rig.
          actor.controller.update(dt, {
            expression: expr,
            speed: Math.min(2.2, speed * 0.6),
            yawRad: actor.yaw,
            angularVel: (actor.yaw - actor.prevYaw) / dt,
          });
          actor.rig.update(t, {
            expression: expr,
            speed: reduced ? 0 : Math.min(2.2, speed * 0.6),
            yawRad: actor.yaw,
            angularVel: (actor.yaw - actor.prevYaw) / dt,
          });

          if (p.isMe) {
            focusX = pos.sx * 0.25;
            focusZ = pos.sz * 0.25;
            focusCount = 1;
          }

          // Project 3D position to screen coordinates for zero-React-rerender HTML label
          if (actor.labelEl) {
            projVec.set(pos.sx, 1.38 + heightOffset, pos.sz);
            projVec.project(camera);
            const hw = container.clientWidth / 2;
            const hh = container.clientHeight / 2;
            const sx = projVec.x * hw + hw;
            const sy = -projVec.y * hh + hh;
            actor.labelEl.style.transform = `translate3d(${Math.round(sx)}px, ${Math.round(sy)}px, 0) translate(-50%, -100%)`;
          }
        }

        Array.from(actors.keys()).forEach((id) => {
          if (!seen.has(id)) removeActor(id);
        });

        const targetCamX = focusCount > 0 ? focusX : 0;
        const targetCamZ = (focusCount > 0 ? focusZ : 0) + 9.8 * zoomScale;
        camera.position.x += (targetCamX - camera.position.x) * Math.min(1, dt * 6);
        camera.position.y += (9.6 * zoomScale - camera.position.y) * Math.min(1, dt * 6);
        camera.position.z += (targetCamZ - camera.position.z) * Math.min(1, dt * 6);
        camera.lookAt(targetCamX * 0.4, 0, focusZ * 0.35);
      }

      renderer.render(scene, camera);
      rafId = requestAnimationFrame(animate);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      if (lobbyRig) {
        lobbyRig.dispose();
      }
      Array.from(actors.keys()).forEach(removeActor);
      itemMeshes.forEach((mesh) => scene.remove(mesh));
      itemMeshes.clear();
      itemGeo.dispose();
      itemMatCache.forEach((m) => m.dispose());
      clearHazards();
      tileGeo.dispose();
      Object.values(tileMaterials).forEach((m) => m.dispose());
      Object.values(symbolMaterials).forEach((m) => m.dispose());
      Object.values(symbolTextures).forEach((t) => t.dispose());
      fallbackTileMat.dispose();
      deckGeo.dispose();
      deckMat.dispose();
      postGeo.dispose();
      postMat.dispose();
      bulbGeo.dispose();
      bulbMats.forEach((m) => m.dispose());
      koPlatformGeo.dispose();
      koPlatformMat.dispose();
      koRingGeo.dispose();
      koRingMat.dispose();
      candyFloorGeo.dispose();
      candyFloorMat.dispose();
      baseGeo.dispose();
      shadowGeo.dispose();
      shadowMat.dispose();
      lobbyShadowGeo.dispose();
      lobbyShadowMat.dispose();
      bldgGeo.dispose();
      bldgMat.dispose();
      wireGeo.dispose();
      wireMat.dispose();
      renderer.dispose();
    };
  }, [isDark, reduced, renderFrameRef]);

  // Direct manipulation 360° drag in Lobby mode
  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (mode !== 'lobby') return;
    draggingRef.current = { active: true, lastX: e.clientX };
    lobbyAngularVelRef.current = 0;
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (mode !== 'lobby' || !draggingRef.current.active) return;
    const dx = e.clientX - draggingRef.current.lastX;
    draggingRef.current.lastX = e.clientX;
    const deltaRad = dx * 0.012;
    lobbyYawRef.current += deltaRad;
    lobbyAngularVelRef.current = deltaRad * 45;
  };

  const onPointerUp = () => {
    draggingRef.current.active = false;
  };

  return (
    <Box
      ref={containerRef}
      data-testid={`bonkimals-diorama-${mode}`}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      sx={{
        position: 'relative',
        width: '100%',
        height: '100%',
        overflow: 'hidden',
        cursor: mode === 'lobby' ? 'grab' : 'default',
        '&:active': { cursor: mode === 'lobby' ? 'grabbing' : 'default' },
        touchAction: mode === 'lobby' ? 'none' : 'auto',
      }}
    >
      <canvas
        ref={canvasRef}
        style={{ width: '100%', height: '100%', display: 'block' }}
      />
      <Box
        ref={overlayRef}
        sx={{
          position: 'absolute',
          inset: 0,
          pointerEvents: 'none',
          overflow: 'hidden',
        }}
      />
    </Box>
  );
}

/** Helper to map PhysicsGameState -> LiveRenderFrame for 60fps Three.js / 2.5D Canvas. */
export function mapPhysicsStateToLiveFrame(
  state: PhysicsGameState,
  myId: string | null,
): LiveRenderFrame {
  const players: LiveRenderPlayer[] = [];
  state.players.forEach((p: PhysicsPlayerState) => {
    players.push({
      id: p.id,
      name: p.name,
      plushieId: p.plushieId,
      color: p.color,
      accessory: p.accessory,
      x: p.x,
      y: p.y,
      z: p.z,
      vx: p.vx,
      vy: p.vy,
      yaw: p.yaw,
      stamina: p.stamina,
      actionState: p.actionState,
      heldItem: p.heldItem,
      isMe: p.id === myId,
      squashY: p.squashY,
      mashPresses: p.mashPresses,
      mashRequired: p.mashRequired,
      mashRemaining: p.mashRemaining,
      carriedPlayerId: p.carriedPlayerId,
      itemUsesLeft: p.itemUsesLeft,
      eliminated: p.eliminated,
      hauntCooldown: p.hauntCooldown,
    });
  });

  const chaosCard = state.chaosCard;
  const activeChaos = state.activeChaosCard;
  return {
    mode: state.mode === 'party_cup' ? 'color_rush' : state.mode,
    mapId: state.mapId,
    phase: state.phase,
    safeColor: state.safeColor,
    tileGrid: state.tileGrid,
    giantCandy: state.giantCandy,
    knockoutZone: state.knockoutZone,
    players,
    chaosCard,
    activeChaosCard: activeChaos
      ? { id: activeChaos.id, name: activeChaos.name, description: activeChaos.description, rarity: activeChaos.rarity }
      : null,
    groundItems: state.groundItems.map((it) => ({
      id: it.id,
      kind: it.kind,
      x: it.x,
      y: it.y,
      z: it.z,
      fuse: it.fuse,
    })),
  };
}
