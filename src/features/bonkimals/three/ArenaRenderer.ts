import * as THREE from 'three';
import { GUMMY_TILE_COLORS } from '../theme';
import { HC_CR_GRID_COLS, HC_CR_GRID_ROWS, type HCGameMode, type HCMapId } from '../types';
import { getMap, loadAllMaps } from '../maps';
import { worldToScene, type LiveRenderFrame } from './dioramaTypes';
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
  const spanX = Math.max(3, zone.maxX - zone.minX);
  return Math.max(0.32, Math.min(1.15, spanX / 12));
}

export function computeRisingWaterLevel(
  mapId: string,
  zone: { minX: number; maxX: number; waterLevel?: number } | null | undefined,
  timeSec: number,
  reducedMotion = false,
): number {
  const wave = reducedMotion ? 0 : Math.sin(timeSec * 2.1) * 0.06;
  if (typeof zone?.waterLevel === 'number' && Number.isFinite(zone.waterLevel)) {
    return Math.max(-0.85, Math.min(0.35, zone.waterLevel)) + wave;
  }
  const ratio = computeKnockoutScaleRatio(zone);
  const surgeProgress = 1 - Math.min(1, ratio);
  const baseDepth = mapId === 'floating_ducky_tub' ? -0.35 : -0.75;
  return baseDepth + surgeProgress * 0.42 + wave;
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

  private koPlatform!: THREE.Mesh;
  private koRing!: THREE.Mesh;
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
        const pos = worldToScene(c + 0.5, r + 0.5);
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
    this.koPlatform = new THREE.Mesh(
      this.trackGeo(new THREE.CylinderGeometry(4.4, 4.7, 0.45, 48)),
      this.trackMat(new THREE.MeshPhysicalMaterial({ color: 0xf4a261, roughness: 0.55, clearcoat: 0.18 })),
    );
    this.koPlatform.position.set(0, -0.15, 0);
    this.koPlatform.receiveShadow = true;
    this.koPlatform.castShadow = true;

    this.koRing = new THREE.Mesh(
      this.trackGeo(new THREE.TorusGeometry(4.45, 0.18, 12, 48)),
      this.trackMat(new THREE.MeshPhysicalMaterial({ color: 0xff6b6b, roughness: 0.35, emissive: 0xff4757, emissiveIntensity: 0.22 })),
    );
    this.koRing.rotation.x = Math.PI / 2;
    this.koRing.position.set(0, 0.04, 0);

    this.waterSurgeMesh = new THREE.Mesh(
      this.trackGeo(new THREE.PlaneGeometry(24, 20)),
      this.trackMat(new THREE.MeshPhysicalMaterial({ color: 0x0ea5e9, roughness: 0.14, clearcoat: 0.85, transparent: true, opacity: 0.58 })),
    );
    this.waterSurgeMesh.rotation.x = -Math.PI / 2;
    this.waterSurgeMesh.position.set(0, -0.55, 0);
    this.waterSurgeMesh.visible = false;
    this.knockoutGroup.add(this.koPlatform, this.koRing, this.waterSurgeMesh);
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
    this.tileGroup.visible = true;
    this.knockoutGroup.visible = false;
    this.candyGroup.visible = false;
    this.applyMapPalette(mapId, isDark);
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
  ): void {
    const activeMode = frame?.mode ?? fallbackMode;
    const mapId = frame?.mapId ?? fallbackMapId;
    this.applyMapPalette(mapId, isDark);

    this.tileGroup.visible = activeMode === 'color_rush';
    this.knockoutGroup.visible = activeMode === 'plushie_knockout';
    this.candyGroup.visible = activeMode === 'gummy_candy_rush';

    if (activeMode === 'color_rush') {
      this.updateColorRushTiles(frame, dt, timeSec, reducedMotion);
    } else if (activeMode === 'plushie_knockout') {
      const ratio = computeKnockoutScaleRatio(frame?.knockoutZone);
      this.koPlatform.scale.set(ratio, 1, ratio);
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
    this.backdrop.setDeckColor(isDark ? 0x2f254a : pal.deckColor);
    const sky = isDark ? pal.skyDark : pal.skyLight;
    this.scene.background = new THREE.Color(sky);
    this.scene.fog = new THREE.Fog(sky, 22, 56);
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
        [[2, 2], [10, 2], [2, 6], [10, 6]].forEach(([x, y]) => {
          const s = createInteractiveHazardObject('steamer', this.landmarkGeos, this.landmarkMats);
          const p = worldToScene(x, y);
          s.position.set(p.sx, 0.12, p.sz);
          this.landmarkGroup.add(s);
        });
      } else if (mapSpec) {
        for (let r = 0; r < mapSpec.height; r += 1) {
          for (let c = 0; c < mapSpec.width; c += 1) {
            const tile = mapSpec.tiles[r]?.[c];
            if (tile?.type === 'conveyor' || tile?.type === 'hazard') {
              const h = createInteractiveHazardObject(tile.type === 'conveyor' ? 'conveyor_belt' : 'trapdoor', this.landmarkGeos, this.landmarkMats);
              const p = worldToScene(c + 0.5, r + 0.5);
              h.position.set(p.sx, 0.08, p.sz);
              h.scale.setScalar(0.45);
              this.landmarkGroup.add(h);
            }
          }
        }
      }
    }
    if (!reduced && mapId === 'toy_train_station') {
      this.landmarkGroup.children.forEach((child) => {
        if (child.userData.hazardType === 'toy_train') {
          const a = timeSec * 0.65;
          child.position.set(Math.cos(a) * 4.2, 0.35, Math.sin(a) * 2.6);
          child.rotation.y = -a;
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
