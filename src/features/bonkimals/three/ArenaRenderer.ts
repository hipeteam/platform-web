import * as THREE from 'three';
import { GUMMY_TILE_COLORS } from '../theme';
import { HC_CR_GRID_COLS, HC_CR_GRID_ROWS, type HCGameMode, type HCMapId } from '../types';
import { getMap, loadAllMaps } from '../maps';
import { gridCellToScene, gridCoordToScene, worldToScene, type LiveRenderFrame } from './dioramaTypes';
import { resolveMapThemePalette, createInteractiveHazardObject } from './arenaThemes';
import { ArenaBackdropAndProps } from './ArenaBackdropAndProps';
import { instantiateWeaponProp, type ClonedPropInstance } from './WeaponAttachmentLoader';
import type { VfxSystem } from './VfxSystem';

export const DEFAULT_COLOR_RUSH_GRID: string[][] = Array.from({ length: HC_CR_GRID_ROWS }, (_, r) =>
  Array.from({ length: HC_CR_GRID_COLS }, (_, c) => {
    const keys = ['red', 'blue', 'green', 'yellow', 'purple', 'orange'];
    return keys[(r * 3 + c * 5) % keys.length];
  }),
);

export function computeKnockoutScaleRatio(zone: { minX: number; maxX: number } | null | undefined): number {
  if (!zone) return 1.0;
  const spanX = zone.maxX - zone.minX;
  if (!Number.isFinite(spanX) || spanX >= 11.0) return 1.0;
  return Math.max(0.38, Math.min(1.0, spanX / 11.2));
}

export const KNOCKOUT_STAGE_RADIUS = 5.6;
export const KNOCKOUT_STAGE_THICKNESS = 0.65;
export const KNOCKOUT_STAGE_HEIGHT = -KNOCKOUT_STAGE_THICKNESS * 0.5;
export const KNOCKOUT_FLOOR_SURFACE_Y = 0.0;

export const COLOR_RUSH_TILE_Y = -0.08;
export const COLOR_RUSH_TILE_THICKNESS = 0.28;
export const COLOR_RUSH_FLOOR_SURFACE_Y = COLOR_RUSH_TILE_Y + COLOR_RUSH_TILE_THICKNESS * 0.5;

export const CANDY_RUSH_FLOOR_Y = -0.14;
export const CANDY_RUSH_FLOOR_THICKNESS = 0.25;
export const CANDY_RUSH_FLOOR_SURFACE_Y = CANDY_RUSH_FLOOR_Y + CANDY_RUSH_FLOOR_THICKNESS * 0.5;

export function getActiveFloorSurfaceY(mode: HCGameMode): number {
  switch (mode) {
    case 'plushie_knockout':
      return KNOCKOUT_FLOOR_SURFACE_Y;
    case 'color_rush':
      return COLOR_RUSH_FLOOR_SURFACE_Y;
    case 'gummy_candy_rush':
      return CANDY_RUSH_FLOOR_SURFACE_Y;
    default:
      return KNOCKOUT_FLOOR_SURFACE_Y;
  }
}

export function getFloorSurfaceYByMapId(mapId: HCMapId): number {
  const map = getMap(mapId);
  if (!map) return KNOCKOUT_FLOOR_SURFACE_Y;
  const mode = map.mode === 'party_cup' ? 'plushie_knockout' : map.mode;
  return getActiveFloorSurfaceY(mode as HCGameMode);
}

export function computeRisingWaterLevel(
  mapId: string,
  zone: { minX: number; maxX: number; waterLevel?: number } | null | undefined,
  timeSec: number,
  reducedMotion = false,
): number {
  const wave = reducedMotion ? 0 : Math.sin(timeSec * 2.1) * 0.045;
  if (typeof zone?.waterLevel === 'number' && Number.isFinite(zone.waterLevel)) {
    return Math.max(-1.8, Math.min(-0.12, zone.waterLevel)) + wave;
  }
  const ratio = computeKnockoutScaleRatio(zone);
  const surgeProgress = Math.max(0, Math.min(1, (1 - ratio) / 0.62));
  const baseDepth = mapId === 'floating_ducky_tub' ? -1.15 : -1.8;
  return baseDepth + surgeProgress * (-0.12 - baseDepth) + wave;
}

export class ArenaRenderer {
  private readonly scene: THREE.Scene;
  private readonly backdrop: ArenaBackdropAndProps;
  private readonly ownedGeos: THREE.BufferGeometry[] = [];
  private readonly ownedMats: THREE.Material[] = [];
  private readonly ownedTex: THREE.Texture[] = [];

  private readonly tileGroup = new THREE.Group();
  private readonly knockoutGroup = new THREE.Group();
  private readonly candyGroup = new THREE.Group();
  private readonly landmarkGroup = new THREE.Group();

  private koPlatform!: THREE.Mesh<THREE.BufferGeometry, THREE.MeshPhysicalMaterial>;
  private koRim!: THREE.Mesh<THREE.BufferGeometry, THREE.MeshPhysicalMaterial>;
  private koShadow!: THREE.Mesh<THREE.BufferGeometry, THREE.MeshPhysicalMaterial>;
  private koRing!: THREE.Mesh<THREE.BufferGeometry, THREE.MeshPhysicalMaterial>;
  private waterSurgeMesh!: THREE.Mesh<THREE.BufferGeometry, THREE.MeshPhysicalMaterial>;
  private giantCandyHolder = new THREE.Group();
  private giantCandyGlow!: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;
  private giantCandyProp: ClonedPropInstance | null = null;
  private candyBasketBars: Array<{ mesh: THREE.Mesh; baseScaleY: number }> = [];
  private candyBasketRings: THREE.Mesh[] = [];
  private lastTeamScores: [number, number] = [0, 0];

  private readonly tileMeshes: THREE.Mesh[][] = [];
  private readonly tileMats: Record<string, THREE.MeshPhysicalMaterial> = {};
  private readonly symbolMats: Record<string, THREE.SpriteMaterial> = {};
  private fallbackTileMat!: THREE.MeshPhysicalMaterial;

  private readonly liveHazards = new Map<string, THREE.Object3D>();
  private readonly landmarkGeos: THREE.BufferGeometry[] = [];
  private readonly landmarkMats: THREE.Material[] = [];
  private currentThemeKey = '';
  private currentLandmarkKey = '';

  constructor(scene: THREE.Scene, isDark: boolean) {
    this.scene = scene;
    loadAllMaps();
    this.backdrop = new ArenaBackdropAndProps(scene, isDark);
    this.scene.add(this.tileGroup, this.knockoutGroup, this.candyGroup, this.landmarkGroup);
    this.buildColorRushGrid();
    this.buildKnockoutArena();
    this.buildCandyRushArena();
  }

  private trackGeo<T extends THREE.BufferGeometry>(g: T): T { this.ownedGeos.push(g); return g; }
  private trackMat<T extends THREE.Material>(m: T): T { this.ownedMats.push(m); return m; }

  private buildColorRushGrid(): void {
    Object.entries(GUMMY_TILE_COLORS).forEach(([k, v]) => {
      this.tileMats[k] = this.trackMat(
        new THREE.MeshPhysicalMaterial({ color: v.surface, roughness: 0.38, metalness: 0.03, clearcoat: 0.32 }),
      );
      let tex: THREE.Texture | null = null;
      if (typeof document !== 'undefined') {
        const cvs = document.createElement('canvas');
        cvs.width = 64;
        cvs.height = 64;
        const c2d = cvs.getContext('2d');
        if (c2d) {
          c2d.fillStyle = 'rgba(255,255,255,0.94)';
          c2d.font = 'bold 44px sans-serif';
          c2d.textAlign = 'center';
          c2d.textBaseline = 'middle';
          c2d.fillText(v.icon, 32, 34);
        }
        const ctex = new THREE.CanvasTexture(cvs);
        ctex.needsUpdate = true;
        this.ownedTex.push(ctex);
        tex = ctex;
      }
      this.symbolMats[k] = this.trackMat(new THREE.SpriteMaterial({ map: tex, transparent: true, opacity: 0.88, depthWrite: false }));
    });
    this.fallbackTileMat = this.trackMat(new THREE.MeshPhysicalMaterial({ color: '#4DABF7', roughness: 0.4, clearcoat: 0.3 }));

    const tileGeo = this.trackGeo(new THREE.BoxGeometry(0.94, 0.28, 0.94));
    for (let r = 0; r < HC_CR_GRID_ROWS; r += 1) {
      const row: THREE.Mesh[] = [];
      for (let c = 0; c < HC_CR_GRID_COLS; c += 1) {
        const cKey = DEFAULT_COLOR_RUSH_GRID[r][c];
        const tile = new THREE.Mesh(tileGeo, this.tileMats[cKey] ?? this.fallbackTileMat);
        const pos = gridCellToScene(c, r);
        tile.position.set(pos.sx, -0.08, pos.sz);
        tile.castShadow = true;
        tile.receiveShadow = true;
        tile.userData = { colorKey: cKey };
        const sym = new THREE.Sprite(this.symbolMats[cKey] ?? this.symbolMats.blue);
        sym.scale.set(0.5, 0.5, 0.5);
        sym.position.set(0, 0.17, 0);
        tile.add(sym);
        tile.userData.symbol = sym;
        this.tileGroup.add(tile);
        row.push(tile);
      }
      this.tileMeshes.push(row);
    }
  }

  private buildKnockoutArena(): void {
    this.knockoutGroup.visible = false;

    // Circular Last Stand stage centered at (0, 0, 0) with top deck surface at EXACT Y = 0.0.
    const stageHeight = KNOCKOUT_STAGE_HEIGHT;
    const stageRadius = KNOCKOUT_STAGE_RADIUS;
    const stageThickness = KNOCKOUT_STAGE_THICKNESS;

    // Top deck (center at -0.325, thickness 0.65 => top surface at exact Y = 0.000).
    this.koPlatform = new THREE.Mesh(
      this.trackGeo(new THREE.CylinderGeometry(stageRadius, stageRadius, stageThickness, 64)),
      this.trackMat(new THREE.MeshPhysicalMaterial({ color: 0xf4a261, roughness: 0.55, clearcoat: 0.18 })),
    );
    this.koPlatform.position.set(0, stageHeight, 0);
    this.koPlatform.receiveShadow = true;
    this.koPlatform.castShadow = true;

    // Darker rim band wrapping the deck edge so the drop-off reads clearly.
    this.koRim = new THREE.Mesh(
      this.trackGeo(new THREE.CylinderGeometry(stageRadius + 0.16, stageRadius + 0.22, stageThickness + 0.08, 64)),
      this.trackMat(new THREE.MeshPhysicalMaterial({ color: 0x7a4e33, roughness: 0.72, clearcoat: 0.06 })),
    );
    this.koRim.position.set(0, stageHeight - 0.06, 0);
    this.koRim.receiveShadow = true;

    // Deep drop shadow beneath the floating circular platform.
    this.koShadow = new THREE.Mesh(
      this.trackGeo(new THREE.CylinderGeometry(stageRadius * 1.45, stageRadius * 1.45, 0.14, 64)),
      this.trackMat(new THREE.MeshPhysicalMaterial({ color: 0x16110e, roughness: 0.95, transparent: true, opacity: 0.45 })),
    );
    this.koShadow.position.set(0, -1.18, 0);
    this.koShadow.receiveShadow = false;

    // Crisp edge ring flush with Y = 0.0 (pulses during Sudden Death shrink).
    this.koRing = new THREE.Mesh(
      this.trackGeo(new THREE.TorusGeometry(stageRadius + 0.04, 0.11, 12, 64)),
      this.trackMat(new THREE.MeshPhysicalMaterial({ color: 0xff6b6b, roughness: 0.35, emissive: 0xff4757, emissiveIntensity: 0.28 })),
    );
    this.koRing.rotation.x = Math.PI / 2;
    this.koRing.position.set(0, 0.02, 0);

    // Void / rising water plane below the stage (default Y = -1.8, rises to -0.12 in Sudden Death).
    this.waterSurgeMesh = new THREE.Mesh(
      this.trackGeo(new THREE.PlaneGeometry(48, 48)),
      this.trackMat(new THREE.MeshPhysicalMaterial({ color: 0x0ea5e9, roughness: 0.18, clearcoat: 0.88, transparent: true, opacity: 0.76 })),
    );
    this.waterSurgeMesh.rotation.x = -Math.PI / 2;
    this.waterSurgeMesh.position.set(0, -1.8, 0);
    this.waterSurgeMesh.visible = true;

    this.knockoutGroup.add(this.koPlatform, this.koRim, this.koShadow, this.koRing, this.waterSurgeMesh);
  }

  private buildCandyRushArena(): void {
    this.candyGroup.visible = false;
    const candyFloor = new THREE.Mesh(
      this.trackGeo(new THREE.BoxGeometry(12.2, 0.25, 8.2)),
      this.trackMat(new THREE.MeshPhysicalMaterial({ color: 0xffe8cc, roughness: 0.68 })),
    );
    candyFloor.position.set(0, -0.14, 0);
    candyFloor.receiveShadow = true;
    this.candyGroup.add(candyFloor);

    const basketGeo = this.trackGeo(new THREE.CylinderGeometry(0.98, 0.84, 0.24, 24, 1, true));
    const padGeo = this.trackGeo(new THREE.CylinderGeometry(0.95, 1.04, 0.14, 24));
    const ringGeo = this.trackGeo(new THREE.RingGeometry(1.06, 1.24, 32));
    ringGeo.rotateX(-Math.PI / 2);
    const barGeo = this.trackGeo(new THREE.CylinderGeometry(0.14, 0.14, 1.0, 12));

    [{ x: -4.8, z: 0, color: 0xff6b6b }, { x: 4.8, z: 0, color: 0x4dabf7 }].forEach((b) => {
      const mat = this.trackMat(new THREE.MeshPhysicalMaterial({ color: b.color, roughness: 0.42, clearcoat: 0.3 }));
      const rimMat = this.trackMat(new THREE.MeshBasicMaterial({ color: b.color, side: THREE.DoubleSide, transparent: true, opacity: 0.72 }));
      const barMat = this.trackMat(new THREE.MeshPhysicalMaterial({ color: b.color, emissive: b.color, emissiveIntensity: 0.28, roughness: 0.3 }));
      const pad = new THREE.Mesh(padGeo, mat);
      pad.position.set(b.x, 0.06, b.z);
      pad.receiveShadow = true;
      const wall = new THREE.Mesh(basketGeo, mat);
      wall.position.set(b.x, 0.22, b.z);
      const glow = new THREE.Mesh(ringGeo, rimMat);
      glow.position.set(b.x, 0.04, b.z);
      const bar = new THREE.Mesh(barGeo, barMat);
      bar.position.set(b.x, 0.72, -1.35);
      bar.scale.set(1, 0.25, 1);
      this.candyBasketBars.push({ mesh: bar, baseScaleY: 0.25 });
      this.candyBasketRings.push(glow);
      this.candyGroup.add(pad, wall, glow, bar);
    });

    this.giantCandyProp = instantiateWeaponProp('giant_candy', (upgraded) => {
      this.giantCandyProp?.dispose();
      this.giantCandyHolder.clear();
      this.giantCandyProp = upgraded;
      this.giantCandyHolder.add(upgraded.group);
    });
    this.giantCandyHolder.add(this.giantCandyProp.group);
    this.giantCandyGlow = new THREE.Mesh(
      this.trackGeo(new THREE.RingGeometry(0.46, 0.66, 24)),
      this.trackMat(new THREE.MeshBasicMaterial({ color: 0xff8fab, side: THREE.DoubleSide, transparent: true, opacity: 0.75 })),
    );
    this.giantCandyGlow.rotation.x = -Math.PI / 2;
    this.giantCandyGlow.position.set(0, 0.05, 0);
    this.candyGroup.add(this.giantCandyHolder, this.giantCandyGlow);
  }

  updateForLobbyOrTitle(isDark: boolean, mapId: HCMapId): void {
    const isColorRushMap = mapId === 'gummy_spring_box' || mapId === 'tet_candy_tray';
    this.tileGroup.visible = isColorRushMap;
    this.knockoutGroup.visible = !isColorRushMap;
    this.candyGroup.visible = false;
    this.applyMapPalette(mapId, isDark);
    if (!isColorRushMap) {
      const pal = resolveMapThemePalette(mapId);
      this.koPlatform.scale.set(1, 1, 1);
      this.koRim.scale.set(1, 1, 1);
      this.koShadow.scale.set(1, 1, 1);
      this.koRing.scale.set(1, 1, 1);
      this.waterSurgeMesh.visible = pal.waterVisible;
      this.knockoutGroup.rotation.z = 0;
    }
    this.backdrop.clearDynamic();
  }

  updateMatch(
    frame: LiveRenderFrame | null | undefined,
    fallbackMode: HCGameMode,
    fallbackMapId: HCMapId,
    isDark: boolean,
    dt: number,
    timeSec: number,
    reducedMotion: boolean,
    vfx: VfxSystem,
    arenaScale = 1.0,
  ): void {
    const safeArenaScale = Number.isFinite(arenaScale) ? Math.max(0.6, Math.min(1.6, arenaScale)) : 1.0;
    const activeMode = frame?.mode ?? fallbackMode;
    const mapId = frame?.mapId ?? fallbackMapId;
    this.applyMapPalette(mapId, isDark);

    this.tileGroup.visible = activeMode === 'color_rush';
    this.knockoutGroup.visible = activeMode === 'plushie_knockout';
    this.candyGroup.visible = activeMode === 'gummy_candy_rush';

    this.tileGroup.scale.set(safeArenaScale, 1, safeArenaScale);
    this.candyGroup.scale.set(safeArenaScale, 1, safeArenaScale);

    if (activeMode === 'color_rush') {
      this.updateColorRushTiles(frame, dt, timeSec, reducedMotion);
    } else if (activeMode === 'plushie_knockout') {
      const ratio = computeKnockoutScaleRatio(frame?.knockoutZone) * safeArenaScale;
      this.koPlatform.scale.set(ratio, 1, ratio);
      this.koRim.scale.set(ratio, 1, ratio);
      this.koShadow.scale.set(ratio * 1.15, 1, ratio * 1.15);
      this.koRing.scale.set(ratio, ratio, 1);
      const pal = resolveMapThemePalette(mapId);
      const waterLevel = frame?.knockoutZone?.waterLevel;
      this.waterSurgeMesh.visible = pal.waterVisible || ratio < 0.95 || (typeof waterLevel === 'number' && waterLevel > -1.4);
      this.waterSurgeMesh.position.y = computeRisingWaterLevel(mapId, frame?.knockoutZone, timeSec, reducedMotion);
      this.knockoutGroup.rotation.z = mapId === 'floating_ducky_tub' && !reducedMotion ? Math.sin(timeSec * 0.9) * 0.055 : 0;
    } else if (activeMode === 'gummy_candy_rush') {
      const scores = frame?.teamScores ?? this.lastTeamScores;
      this.lastTeamScores = scores;
      this.candyBasketBars.forEach((entry, idx) => {
        const sc = Math.max(0, Math.min(12, scores[idx] ?? 0));
        const targetScale = 0.25 + sc * 0.18;
        entry.mesh.scale.y += (targetScale - entry.mesh.scale.y) * Math.min(1, dt * 8);
        entry.mesh.position.y = 0.2 + entry.mesh.scale.y * 0.5;
      });
      this.candyBasketRings.forEach((ring, idx) => {
        const sc = scores[idx] ?? 0;
        const pulse = !reducedMotion && sc > 0 ? 1 + Math.sin(timeSec * 4 + idx) * 0.06 : 1;
        ring.scale.setScalar(pulse);
      });
      if (frame?.giantCandy) {
        const cPos = worldToScene(frame.giantCandy.x, frame.giantCandy.y);
        const visible = !frame.giantCandy.holderId;
        this.giantCandyHolder.visible = visible;
        this.giantCandyGlow.visible = visible || (frame.giantCandy.holderCount ?? 0) >= 2;
        if (visible) {
          this.giantCandyHolder.position.set(cPos.sx, 0.25 + Math.sin(timeSec * 4) * 0.06, cPos.sz);
          this.giantCandyHolder.rotation.y += dt * 1.4;
          this.giantCandyGlow.position.set(cPos.sx, 0.05, cPos.sz);
          this.giantCandyGlow.scale.setScalar(1 + Math.sin(timeSec * 5) * 0.12);
        } else if ((frame.giantCandy.holderCount ?? 0) >= 2) {
          this.giantCandyGlow.position.set(cPos.sx, 0.06, cPos.sz);
          this.giantCandyGlow.scale.setScalar(1.35 + Math.sin(timeSec * 7) * 0.14);
        }
      }
    }

    this.syncHazards(frame, mapId, dt, timeSec, reducedMotion);
    this.backdrop.syncItemsAndBombs(frame, dt, timeSec, vfx);
    this.backdrop.syncGhosts(frame?.ghosts ?? [], timeSec, reducedMotion);
  }

  private applyMapPalette(mapId: HCMapId, isDark: boolean): void {
    const key = `${mapId}:${isDark ? 'd' : 'l'}`;
    if (this.currentThemeKey === key) return;
    this.currentThemeKey = key;
    const pal = resolveMapThemePalette(mapId);
    // Always keep bright warm arena floor & skybox colors instead of dark void navy
    this.backdrop.setDeckColor(pal.deckColor);
    const skyColor = new THREE.Color(pal.skyLight);
    if (isDark) {
      skyColor.lerp(new THREE.Color('#f5d9cf'), 0.2);
    }
    this.scene.background = skyColor;
    this.scene.fog = new THREE.Fog(skyColor, 24, 60);
    this.koPlatform.material.color.setHex(pal.floorColor);
    // Iconic per-map physical surface response for the 4 Last Stand arenas
    if (mapId === 'cotton_peaks') {
      this.koPlatform.material.roughness = 0.14;
      this.koPlatform.material.clearcoat = 0.92;
      this.koPlatform.material.clearcoatRoughness = 0.08;
    } else if (mapId === 'floating_ducky_tub') {
      this.koPlatform.material.roughness = 0.34;
      this.koPlatform.material.clearcoat = 0.45;
      this.koPlatform.material.clearcoatRoughness = 0.22;
    } else if (mapId === 'steaming_dimsum_table') {
      this.koPlatform.material.roughness = 0.62;
      this.koPlatform.material.clearcoat = 0.12;
    } else {
      this.koPlatform.material.roughness = 0.52;
      this.koPlatform.material.clearcoat = 0.2;
    }
    const rimColor = new THREE.Color(pal.floorColor);
    rimColor.multiplyScalar(mapId === 'cotton_peaks' ? 0.82 : 0.58);
    this.koRim.material.color.copy(rimColor);
    this.koShadow.material.color.setHex(0x16110e);
    this.koRing.material.color.setHex(pal.rimColor);
    this.koRing.material.emissive.setHex(mapId === 'cotton_peaks' ? 0x38bdf8 : pal.rimColor);
    this.koRing.material.emissiveIntensity = mapId === 'cotton_peaks' ? 0.35 : 0.24;
    this.waterSurgeMesh.material.color.setHex(pal.waterColor);
  }

  private updateColorRushTiles(frame: LiveRenderFrame | null | undefined, dt: number, timeSec: number, reduced: boolean): void {
    const grid = frame?.tileGrid ?? DEFAULT_COLOR_RUSH_GRID;
    const isResolve = frame?.phase === 'RESOLVE' || frame?.phase === 'round_end';
    const iconColorMap: Record<string, string> = {
      heart: 'red',
      diamond: 'blue',
      leaf: 'green',
      star: 'yellow',
      moon: 'purple',
      cloud: 'orange',
    };
    const safe = frame?.safeColor ?? (frame?.safeIcon ? iconColorMap[frame.safeIcon] : null) ?? null;
    for (let r = 0; r < HC_CR_GRID_ROWS; r += 1) {
      for (let c = 0; c < HC_CR_GRID_COLS; c += 1) {
        const mesh = this.tileMeshes[r]?.[c];
        if (!mesh) continue;
        const cKey = grid[r]?.[c] ?? 'blue';
        if (mesh.userData.colorKey !== cKey) {
          mesh.userData.colorKey = cKey;
          mesh.material = this.tileMats[cKey] ?? this.fallbackTileMat;
          const sym = mesh.userData.symbol as THREE.Sprite | undefined;
          if (sym) sym.material = this.symbolMats[cKey] ?? this.symbolMats.blue;
        }
        const isSafe = Boolean(safe && cKey === safe);
        const targetY = isResolve && safe && !isSafe ? -2.4 : -0.08;
        const pulse = isSafe && !isResolve && !reduced ? Math.sin(timeSec * 6) * 0.025 : 0;
        mesh.position.y += (targetY + pulse - mesh.position.y) * Math.min(1, dt * 12);
      }
    }
  }

  private syncHazards(frame: LiveRenderFrame | null | undefined, mapId: HCMapId, dt: number, timeSec: number, reduced: boolean): void {
    const live = frame?.hazards ?? [];
    if (live.length > 0) {
      this.clearStaticLandmarks();
      const alive = new Set<string>();
      let tiltQuat: THREE.Quaternion | null = null;
      for (const h of live) {
        alive.add(h.id);
        let obj = this.liveHazards.get(h.id);
        if (!obj) {
          obj = createInteractiveHazardObject(h.hazardType, this.landmarkGeos, this.landmarkMats);
          this.liveHazards.set(h.id, obj);
          this.scene.add(obj);
        }
        const hPos = worldToScene(h.position[0], h.position[2]);
        obj.position.set(hPos.sx, h.position[1] * 0.65, hPos.sz);
        obj.quaternion.set(h.rotation[0], h.rotation[1], h.rotation[2], h.rotation[3]);
        obj.scale.set(h.scale[0] || 1, h.scale[1] || 1, h.scale[2] || 1);
        obj.visible = h.active;
        const blades = obj.getObjectByName('fan_blades');
        if (blades && h.active && !reduced) blades.rotation.x += dt * 16;
        if (h.hazardType === 'tilt_platform' && h.active) tiltQuat = new THREE.Quaternion(...h.rotation);
      }
      this.liveHazards.forEach((obj, id) => { if (!alive.has(id)) { this.scene.remove(obj); this.liveHazards.delete(id); } });
      if (tiltQuat) { this.knockoutGroup.quaternion.copy(tiltQuat); this.tileGroup.quaternion.copy(tiltQuat); }
      else { this.knockoutGroup.quaternion.identity(); this.tileGroup.quaternion.identity(); }
      return;
    }
    this.liveHazards.forEach((obj) => this.scene.remove(obj));
    this.liveHazards.clear();
    this.knockoutGroup.quaternion.identity();
    this.tileGroup.quaternion.identity();
    this.syncOfflineMapLandmarks(mapId, timeSec, reduced);
  }

  private syncOfflineMapLandmarks(mapId: HCMapId, timeSec: number, reduced: boolean): void {
    if (this.currentLandmarkKey !== mapId) {
      this.clearStaticLandmarks();
      this.currentLandmarkKey = mapId;
      const mapSpec = getMap(mapId);
      if (mapId === 'toy_train_station') {
        this.landmarkGroup.add(createInteractiveHazardObject('toy_train', this.landmarkGeos, this.landmarkMats));
      } else if (mapId === 'steaming_dimsum_table') {
        // Warm bamboo weave accent rings + 4 steam vents inside the 5.6m circular stage
        const weaveRingGeo = new THREE.RingGeometry(2.6, 2.74, 48);
        weaveRingGeo.rotateX(-Math.PI / 2);
        const weaveMat = new THREE.MeshStandardMaterial({ color: 0xb08968, roughness: 0.72, side: THREE.DoubleSide });
        this.landmarkGeos.push(weaveRingGeo);
        this.landmarkMats.push(weaveMat);
        const weaveRing = new THREE.Mesh(weaveRingGeo, weaveMat);
        weaveRing.position.set(0, 0.008, 0);
        this.landmarkGroup.add(weaveRing);
        [[-2.8, -2.2], [2.8, -2.2], [-2.8, 2.2], [2.8, 2.2]].forEach(([sx, sz]) => {
          const s = createInteractiveHazardObject('steamer', this.landmarkGeos, this.landmarkMats);
          s.position.set(sx, 0.02, sz);
          this.landmarkGroup.add(s);
        });
      } else if (mapId === 'bouncy_arena') {
        // Cozy plushie wrestling ring: 4 soft corner bumper posts + center star pad
        const postGeo = new THREE.CylinderGeometry(0.32, 0.38, 0.95, 16);
        const capGeo = new THREE.SphereGeometry(0.35, 14, 10);
        const postMat = new THREE.MeshPhysicalMaterial({ color: 0xf97316, roughness: 0.45, clearcoat: 0.25 });
        const capMat = new THREE.MeshPhysicalMaterial({ color: 0xffd43b, roughness: 0.4, clearcoat: 0.35 });
        this.landmarkGeos.push(postGeo, capGeo);
        this.landmarkMats.push(postMat, capMat);
        const r = 4.65;
        [Math.PI * 0.25, Math.PI * 0.75, Math.PI * 1.25, Math.PI * 1.75].forEach((ang) => {
          const g = new THREE.Group();
          g.userData = { hazardType: 'bounce_pad' };
          const post = new THREE.Mesh(postGeo, postMat);
          post.position.y = 0.475;
          post.castShadow = true;
          const cap = new THREE.Mesh(capGeo, capMat);
          cap.position.y = 0.96;
          g.add(post, cap);
          g.position.set(Math.cos(ang) * r, 0, Math.sin(ang) * r);
          this.landmarkGroup.add(g);
        });
      } else if (mapId === 'floating_ducky_tub') {
        // Gentle bathtub ring accent + yellow ducky marker buoys
        const ringGeo = new THREE.RingGeometry(3.8, 4.05, 48);
        ringGeo.rotateX(-Math.PI / 2);
        const ringMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide, transparent: true, opacity: 0.4 });
        this.landmarkGeos.push(ringGeo);
        this.landmarkMats.push(ringMat);
        const ring = new THREE.Mesh(ringGeo, ringMat);
        ring.position.set(0, 0.008, 0);
        this.landmarkGroup.add(ring);
      } else if (mapId === 'velvet_valley') {
        [[6.0, 1.6], [6.0, 6.4]].forEach(([x, y]) => {
          const belt = createInteractiveHazardObject('conveyor_belt', this.landmarkGeos, this.landmarkMats);
          const p = gridCoordToScene(x, y);
          belt.position.set(p.sx, 0.07, p.sz);
          belt.scale.set(2.2, 0.6, 0.7);
          this.landmarkGroup.add(belt);
        });
      } else if (mapId === 'cotton_peaks') {
        [[1.4, 4.0], [10.6, 4.0]].forEach(([x, y], idx) => {
          const fan = createInteractiveHazardObject('wind_fan', this.landmarkGeos, this.landmarkMats);
          const p = gridCoordToScene(x, y);
          fan.position.set(p.sx, 0.35, p.sz);
          fan.rotation.y = idx === 0 ? 0 : Math.PI;
          fan.scale.setScalar(0.8);
          this.landmarkGroup.add(fan);
        });
        const padGeo = new THREE.CylinderGeometry(0.5, 0.56, 0.14, 16);
        const padMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.85 });
        this.landmarkGeos.push(padGeo);
        this.landmarkMats.push(padMat);
        [[3.2, 4.0], [8.8, 4.0]].forEach(([x, y]) => {
          const pad = new THREE.Mesh(padGeo, padMat);
          pad.userData = { hazardType: 'bounce_pad' };
          const p = gridCoordToScene(x, y);
          pad.position.set(p.sx, 0.09, p.sz);
          this.landmarkGroup.add(pad);
        });
      } else if (mapId === 'marshmallow_maze') {
        const blockGeo = new THREE.BoxGeometry(0.95, 0.65, 0.95);
        const blockMat = new THREE.MeshStandardMaterial({ color: 0xffe3ec, roughness: 0.82 });
        this.landmarkGeos.push(blockGeo);
        this.landmarkMats.push(blockMat);
        [[4.5, 2.6], [7.5, 2.6], [4.5, 5.4], [7.5, 5.4]].forEach(([x, y]) => {
          const block = new THREE.Mesh(blockGeo, blockMat);
          block.userData = { hazardType: 'bounce_pad' };
          const p = gridCoordToScene(x, y);
          block.position.set(p.sx, 0.34, p.sz);
          block.castShadow = true;
          this.landmarkGroup.add(block);
        });
        const belt = createInteractiveHazardObject('conveyor_belt', this.landmarkGeos, this.landmarkMats);
        const center = gridCoordToScene(6.0, 4.0);
        belt.position.set(center.sx, 0.07, center.sz);
        belt.scale.set(0.9, 0.6, 0.65);
        this.landmarkGroup.add(belt);
      } else if (mapSpec) {
        for (let r = 0; r < mapSpec.height; r += 1) {
          for (let c = 0; c < mapSpec.width; c += 1) {
            const tile = mapSpec.tiles[r]?.[c];
            if (tile?.type === 'conveyor' || tile?.type === 'hazard') {
              const h = createInteractiveHazardObject(tile.type === 'conveyor' ? 'conveyor_belt' : 'trapdoor', this.landmarkGeos, this.landmarkMats);
              const p = gridCellToScene(c, r);
              h.position.set(p.sx, 0.08, p.sz);
              h.scale.setScalar(0.45);
              this.landmarkGroup.add(h);
            }
          }
        }
      }
    }
    if (!reduced) {
      this.landmarkGroup.children.forEach((child, idx) => {
        if (child.userData.hazardType === 'toy_train') {
          const a = timeSec * 0.65;
          child.position.set(Math.cos(a) * 4.2, 0.35, Math.sin(a) * 2.6);
          child.rotation.y = -a;
        } else if (child.userData.hazardType === 'bounce_pad') {
          const pulse = 1 + Math.sin(timeSec * 4.2 + idx) * 0.05;
          child.scale.set(pulse, 1, pulse);
        } else {
          const blades = child.getObjectByName('fan_blades');
          if (blades) blades.rotation.x += 0.25;
        }
      });
    }
  }

  private clearStaticLandmarks(): void {
    this.currentLandmarkKey = '';
    this.landmarkGroup.clear();
    this.landmarkGeos.forEach((g) => g.dispose());
    this.landmarkMats.forEach((m) => m.dispose());
    this.landmarkGeos.length = 0;
    this.landmarkMats.length = 0;
  }

  dispose(): void {
    this.backdrop.dispose();
    this.clearStaticLandmarks();
    this.liveHazards.forEach((o) => this.scene.remove(o));
    this.liveHazards.clear();
    this.giantCandyProp?.dispose();
    this.giantCandyProp = null;
    this.ownedGeos.forEach((g) => g.dispose());
    this.ownedMats.forEach((m) => m.dispose());
    this.ownedTex.forEach((t) => t.dispose());
    this.scene.remove(this.tileGroup, this.knockoutGroup, this.candyGroup, this.landmarkGroup);
  }
}
