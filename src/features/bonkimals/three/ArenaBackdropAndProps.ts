import * as THREE from 'three';
import { worldToScene, type LiveRenderFrame, type LiveRenderGhost } from './dioramaTypes';
import {
  instantiateArenaBackdropProp,
  instantiateWeaponProp,
  type ArenaBackdropPropId,
  type ClonedPropInstance,
} from './WeaponAttachmentLoader';
import type { VfxSystem } from './VfxSystem';

interface GhostVisual {
  group: THREE.Group;
  reticle: THREE.Mesh;
}

const BACKDROP_PROPS: ReadonlyArray<{
  id: ArenaBackdropPropId;
  position: [number, number, number];
  rotationY: number;
  scale: number;
}> = [
  { id: 'prize-wheel', position: [-7.4, -0.35, -8.1], rotationY: 0.22, scale: 1.15 },
  { id: 'prizes', position: [7.4, -0.35, -8.1], rotationY: -0.22, scale: 1.05 },
];

export const SPECTATOR_BENCH_Y = -0.15;

export class ArenaBackdropAndProps {
  private readonly scene: THREE.Scene;
  private readonly worldGroup = new THREE.Group();
  private readonly ownedGeos: THREE.BufferGeometry[] = [];
  private readonly ownedMats: THREE.Material[] = [];
  private readonly backdropProps: ClonedPropInstance[] = [];
  private readonly cancelBackdropPropLoads: Array<() => void> = [];

  private readonly itemProps = new Map<string, { prop: ClonedPropInstance; kind: string; sx: number; sz: number }>();
  private readonly ghostVisuals = new Map<string, GhostVisual>();

  private deckMesh!: THREE.Mesh<THREE.BufferGeometry, THREE.MeshPhysicalMaterial>;
  private ghostWispGeo!: THREE.BufferGeometry;
  private ghostWispMat!: THREE.Material;
  private ghostReticleGeo!: THREE.BufferGeometry;
  private ghostReticleMat!: THREE.Material;
  private disposed = false;

  constructor(scene: THREE.Scene, isDark: boolean) {
    this.scene = scene;
    this.scene.add(this.worldGroup);
    this.ghostWispGeo = this.trackGeo(new THREE.SphereGeometry(0.28, 16, 14));
    this.ghostWispMat = this.trackMat(
      new THREE.MeshPhysicalMaterial({ color: 0x7dd3fc, emissive: 0x38bdf8, emissiveIntensity: 0.45, transparent: true, opacity: 0.45 }),
    );
    this.ghostReticleGeo = this.trackGeo(new THREE.RingGeometry(0.32, 0.44, 24));
    this.ghostReticleGeo.rotateX(-Math.PI / 2);
    this.ghostReticleMat = this.trackMat(
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide, transparent: true, opacity: 0.72 }),
    );
    this.buildBackdrop(isDark);
    this.buildCheerSpectators();
    this.loadBackdropProps();
  }

  private buildCheerSpectators(): void {
    // Grounded pastel bleacher benches so spectators sit visibly around the arena instead of floating at y=1.8
    const benchMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0xe2d4c8, roughness: 0.85 }));
    const backBench = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(13.6, 0.52, 1.35)), benchMat);
    backBench.position.set(0, -0.42, -8.25);
    backBench.receiveShadow = true;
    const leftBench = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(1.2, 0.52, 8.0)), benchMat);
    leftBench.position.set(-8.85, -0.42, -1.2);
    leftBench.receiveShadow = true;
    const rightBench = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(1.2, 0.52, 8.0)), benchMat);
    rightBench.position.set(8.85, -0.42, -1.2);
    rightBench.receiveShadow = true;
    this.worldGroup.add(backBench, leftBench, rightBench);

    const palette = [0xffb3c6, 0xa8e6cf, 0xffd3b6, 0xd4a5ff, 0xbae6fd, 0xfef08a];
    const bodyGeo = this.trackGeo(new THREE.CapsuleGeometry(0.24, 0.34, 6, 12));
    const earGeo = this.trackGeo(new THREE.SphereGeometry(0.09, 8, 8));
    const eyeGeo = this.trackGeo(new THREE.SphereGeometry(0.036, 8, 8));
    const eyeMat = this.trackMat(new THREE.MeshBasicMaterial({ color: 0x1e293b }));
    const mats = palette.map((c) => this.trackMat(new THREE.MeshStandardMaterial({ color: c, roughness: 0.85 })));

    const spots: Array<[number, number, number]> = [
      [-5.6, SPECTATOR_BENCH_Y, -7.25], [-4.4, SPECTATOR_BENCH_Y, -7.45], [-3.1, SPECTATOR_BENCH_Y, -7.55], [-1.8, SPECTATOR_BENCH_Y, -7.6],
      [ 1.8, SPECTATOR_BENCH_Y, -7.6], [ 3.1, SPECTATOR_BENCH_Y, -7.55], [ 4.4, SPECTATOR_BENCH_Y, -7.45], [ 5.6, SPECTATOR_BENCH_Y, -7.25],
      [-8.45, SPECTATOR_BENCH_Y, -4.4], [-8.55, SPECTATOR_BENCH_Y, -2.2], [-8.55, SPECTATOR_BENCH_Y, -0.1], [-8.45, SPECTATOR_BENCH_Y,  2.0],
      [ 8.45, SPECTATOR_BENCH_Y, -4.4], [ 8.55, SPECTATOR_BENCH_Y, -2.2], [ 8.55, SPECTATOR_BENCH_Y, -0.1], [ 8.45, SPECTATOR_BENCH_Y,  2.0],
    ];
    spots.forEach(([x, y, z], idx) => {
      const g = new THREE.Group();
      const mat = mats[idx % mats.length];
      const body = new THREE.Mesh(bodyGeo, mat);
      body.position.y = 0.38;
      const earL = new THREE.Mesh(earGeo, mat);
      earL.position.set(-0.14, 0.68, 0);
      const earR = new THREE.Mesh(earGeo, mat);
      earR.position.set(0.14, 0.68, 0);
      const eyeL = new THREE.Mesh(eyeGeo, eyeMat);
      eyeL.position.set(-0.08, 0.48, 0.22);
      const eyeR = new THREE.Mesh(eyeGeo, eyeMat);
      eyeR.position.set(0.08, 0.48, 0.22);
      g.add(body, earL, earR, eyeL, eyeR);
      g.position.set(x, y, z);
      g.lookAt(0, 0.4, 0);
      this.worldGroup.add(g);
    });
  }

  private trackGeo<T extends THREE.BufferGeometry>(g: T): T {
    this.ownedGeos.push(g);
    return g;
  }

  private trackMat<T extends THREE.Material>(m: T): T {
    this.ownedMats.push(m);
    return m;
  }

  setDeckColor(hex: number): void {
    this.deckMesh.material.color.setHex(hex);
  }

  private buildBackdrop(isDark: boolean): void {
    const deckGeo = this.trackGeo(new THREE.BoxGeometry(17.5, 0.6, 13.5));
    const deckMat = this.trackMat(
      new THREE.MeshPhysicalMaterial({ color: isDark ? 0xe0cbbd : 0xe8d5c4, roughness: 0.84, metalness: 0.02 }),
    );
    this.deckMesh = new THREE.Mesh(deckGeo, deckMat);
    this.deckMesh.position.set(0, -2.15, 0);
    this.deckMesh.receiveShadow = true;
    this.worldGroup.add(this.deckMesh);

    const bldgGeo = this.trackGeo(new THREE.BoxGeometry(2.6, 4.2, 2.2));
    const bldgMat = this.trackMat(new THREE.MeshStandardMaterial({ color: isDark ? 0xd4bfb5 : 0xdcc7be, roughness: 0.9 }));
    [-9.5, -5.8, -1.8, 2.2, 6.2, 9.8].forEach((bx, i) => {
      const bldg = new THREE.Mesh(bldgGeo, bldgMat);
      bldg.scale.set(0.9 + (i % 2) * 0.25, 0.72 + (i % 3) * 0.24, 1);
      bldg.position.set(bx, 0.75, -13.5 - (i % 2) * 2.5);
      this.worldGroup.add(bldg);
    });

    const postGeo = this.trackGeo(new THREE.CylinderGeometry(0.11, 0.13, 2.2, 12));
    const postMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.5 }));
    const bulbGeo = this.trackGeo(new THREE.SphereGeometry(0.065, 10, 10));
    const bulbMats = [0xffd43b, 0xff8fab, 0x7dd3fc, 0x8ce99a].map((c) =>
      this.trackMat(new THREE.MeshBasicMaterial({ color: c })),
    );

    [[-8.1, -6.1], [8.1, -6.1], [8.1, 6.1], [-8.1, 6.1]].forEach(([px, pz]) => {
      const post = new THREE.Mesh(postGeo, postMat);
      post.position.set(px, 0.6, pz);
      post.castShadow = true;
      this.worldGroup.add(post);
    });

    const wirePts: THREE.Vector3[] = [];
    for (let i = 0; i <= 16; i += 1) {
      const t = i / 16;
      const bx = -8.1 + t * 16.2;
      const by = 1.72 - Math.sin(t * Math.PI) * 0.32;
      wirePts.push(new THREE.Vector3(bx, by, -6.1));
      if (i > 0 && i < 16) {
        const bulb = new THREE.Mesh(bulbGeo, bulbMats[i % bulbMats.length]);
        bulb.position.set(bx, by - 0.04, -6.1);
        this.worldGroup.add(bulb);
      }
    }
    const wireGeo = this.trackGeo(new THREE.BufferGeometry().setFromPoints(wirePts));
    const wireMat = this.trackMat(new THREE.LineBasicMaterial({ color: 0x475569 }));
    this.worldGroup.add(new THREE.Line(wireGeo, wireMat));
  }

  private loadBackdropProps(): void {
    BACKDROP_PROPS.forEach((spec) => {
      const cancel = instantiateArenaBackdropProp(
        spec.id,
        (prop) => {
          if (this.disposed) {
            prop.dispose();
            return;
          }
          prop.group.position.set(...spec.position);
          prop.group.rotation.y = spec.rotationY;
          prop.group.scale.setScalar(spec.scale);
          this.worldGroup.add(prop.group);
          this.backdropProps.push(prop);
        },
        (error) => {
          console.error(`Failed to load Bonkimals backdrop prop "${spec.id}"`, error);
        },
      );
      this.cancelBackdropPropLoads.push(cancel);
    });
  }

  syncItemsAndBombs(frame: LiveRenderFrame | null | undefined, dt: number, timeSec: number, vfx: VfxSystem): void {
    const combined = [
      ...(frame?.groundItems ?? []),
      ...(frame?.bombs ?? []).map((b) => ({ id: `bomb_${b.id}`, kind: 'bomb', x: b.x, y: b.y, z: b.z, fuse: b.fuse })),
    ];
    const alive = new Set<string>();
    for (const it of combined) {
      alive.add(it.id);
      const pos = worldToScene(it.x, it.y);
      let entry = this.itemProps.get(it.id);
      if (!entry || entry.kind !== it.kind) {
        if (entry) { this.scene.remove(entry.prop.group); entry.prop.dispose(); }
        const prop = instantiateWeaponProp(it.kind, (upgraded) => {
          const cur = this.itemProps.get(it.id);
          if (!cur || cur.kind !== it.kind) { upgraded.dispose(); return; }
          this.scene.remove(cur.prop.group);
          cur.prop.dispose();
          cur.prop = upgraded;
          this.scene.add(upgraded.group);
        });
        this.scene.add(prop.group);
        entry = { prop, kind: it.kind, sx: pos.sx, sz: pos.sz };
        this.itemProps.set(it.id, entry);
      }
      entry.sx = pos.sx;
      entry.sz = pos.sz;
      entry.prop.group.position.set(pos.sx, 0.14 + Math.max(0, it.z), pos.sz);
      entry.prop.group.rotation.y += dt * 1.8;
      entry.prop.group.scale.setScalar(it.fuse > 0 && Math.sin(timeSec * 18) > 0 ? 1.24 : 1.0);
    }

    this.itemProps.forEach((entry, id) => {
      if (!alive.has(id)) {
        if (entry.kind === 'bomb') {
          vfx.spawnImpactRing(entry.sx, entry.sz, 0xff6b6b);
          vfx.spawnFluffBurst(entry.sx, 0.12, entry.sz, 6, 0xff922b);
          vfx.addTrauma(0.45);
        } else if (entry.kind === 'water_balloon') {
          vfx.spawnImpactRing(entry.sx, entry.sz, 0x4dabf7);
          vfx.spawnFluffBurst(entry.sx, 0.12, entry.sz, 4, 0x74c0fc);
        }
        this.scene.remove(entry.prop.group);
        entry.prop.dispose();
        this.itemProps.delete(id);
      }
    });
  }

  syncGhosts(ghosts: LiveRenderGhost[], timeSec: number, reducedMotion: boolean): void {
    const alive = new Set<string>();
    for (const g of ghosts) {
      alive.add(g.id);
      let vis = this.ghostVisuals.get(g.id);
      if (!vis) {
        const group = new THREE.Group();
        group.add(new THREE.Mesh(this.ghostWispGeo, this.ghostWispMat));
        const reticle = new THREE.Mesh(this.ghostReticleGeo, this.ghostReticleMat);
        this.scene.add(group, reticle);
        vis = { group, reticle };
        this.ghostVisuals.set(g.id, vis);
      }
      const pos = worldToScene(g.position[0], g.position[2]);
      const bob = reducedMotion ? 0 : Math.sin(timeSec * 3.2) * 0.12;
      vis.group.position.set(pos.sx, Math.max(0.8, g.position[1] * 0.65) + bob, pos.sz);
      vis.reticle.position.set(g.targetX ?? pos.sx, 0.06, g.targetZ ?? pos.sz);
      vis.reticle.scale.setScalar(g.hauntCooldown <= 0 ? 1 + Math.sin(timeSec * 5) * 0.1 : 0.75);
    }
    this.ghostVisuals.forEach((vis, id) => {
      if (!alive.has(id)) {
        this.scene.remove(vis.group, vis.reticle);
        this.ghostVisuals.delete(id);
      }
    });
  }

  clearDynamic(): void {
    this.itemProps.forEach((e) => { this.scene.remove(e.prop.group); e.prop.dispose(); });
    this.itemProps.clear();
    this.ghostVisuals.forEach((v) => this.scene.remove(v.group, v.reticle));
    this.ghostVisuals.clear();
  }

  dispose(): void {
    this.disposed = true;
    this.cancelBackdropPropLoads.forEach((cancel) => cancel());
    this.cancelBackdropPropLoads.length = 0;
    this.backdropProps.forEach((prop) => prop.dispose());
    this.backdropProps.length = 0;
    this.clearDynamic();
    this.ownedGeos.forEach((g) => g.dispose());
    this.ownedMats.forEach((m) => m.dispose());
    this.scene.remove(this.worldGroup);
  }
}
