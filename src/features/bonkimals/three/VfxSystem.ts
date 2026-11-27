import * as THREE from 'three';

interface MovingParticle<M extends THREE.Material> {
  mesh: THREE.Mesh<THREE.BufferGeometry, M> | THREE.Sprite;
  vx: number;
  vy: number;
  vz: number;
  spinX: number;
  spinY: number;
  life: number;
  maxLife: number;
  active: boolean;
}

interface TaserBolt {
  line: THREE.Line<THREE.BufferGeometry, THREE.LineBasicMaterial>;
  positions: Float32Array;
  origin: THREE.Vector3;
  life: number;
  maxLife: number;
  active: boolean;
}

const CONFETTI_COLORS = [0xff6b6b, 0x4dabf7, 0x51cf66, 0xffd43b, 0xb197fc, 0xff8fab];

function createPool<M extends THREE.Material>(
  scene: THREE.Scene,
  count: number,
  geo: THREE.BufferGeometry,
  makeMat: (index: number) => M,
): MovingParticle<M>[] {
  const out: MovingParticle<M>[] = [];
  for (let i = 0; i < count; i += 1) {
    const mesh = new THREE.Mesh(geo, makeMat(i));
    mesh.visible = false;
    scene.add(mesh);
    out.push({ mesh, vx: 0, vy: 0, vz: 0, spinX: 0, spinY: 0, life: 0, maxLife: 0.4, active: false });
  }
  return out;
}

export class VfxSystem {
  private readonly scene: THREE.Scene;
  private readonly fluffGeo = new THREE.SphereGeometry(0.11, 8, 6);
  private readonly dustGeo = new THREE.SphereGeometry(0.08, 7, 5);
  private readonly ringGeo = new THREE.RingGeometry(0.18, 0.34, 24);
  private readonly iceGeo = new THREE.OctahedronGeometry(0.085, 0);
  private readonly starGeo = new THREE.OctahedronGeometry(0.06, 0);
  private readonly bonkStarGeo = new THREE.OctahedronGeometry(0.09, 0);
  private readonly trailGeo = new THREE.PlaneGeometry(0.32, 0.14);
  private readonly confettiGeo = new THREE.PlaneGeometry(0.13, 0.065);
  private readonly starMat = new THREE.MeshBasicMaterial({ color: 0xffd43b, side: THREE.DoubleSide });

  private readonly fluffPool: MovingParticle<THREE.MeshBasicMaterial>[];
  private readonly dustPool: MovingParticle<THREE.MeshBasicMaterial>[];
  private readonly ringPool: MovingParticle<THREE.MeshBasicMaterial>[];
  private readonly icePool: MovingParticle<THREE.MeshPhysicalMaterial>[];
  private readonly bonkStarPool: MovingParticle<THREE.MeshBasicMaterial>[];
  private readonly bonkTextPool: MovingParticle<THREE.SpriteMaterial>[];
  private readonly trailPool: MovingParticle<THREE.MeshBasicMaterial>[];
  private readonly confettiPool: MovingParticle<THREE.MeshBasicMaterial>[];
  private readonly taserPool: TaserBolt[] = [];
  private readonly dizzyClusters = new Map<string, THREE.Group>();

  private trauma = 0;
  private hitStopTimer = 0;
  private slowMoTimer = 0;
  private slowMoScale = 1.0;
  private onHitStop: ((durationSec: number) => void) | null = null;
  private reducedMotion = false;
  private bonkTex: THREE.CanvasTexture | null = null;

  constructor(scene: THREE.Scene) {
    this.scene = scene;
    this.ringGeo.rotateX(-Math.PI / 2);

    this.fluffPool = createPool(scene, 32, this.fluffGeo, () =>
      new THREE.MeshBasicMaterial({ color: 0xfff8f0, transparent: true, opacity: 0.72, depthWrite: false }),
    );
    this.dustPool = createPool(scene, 24, this.dustGeo, () =>
      new THREE.MeshBasicMaterial({ color: 0xe2e8f0, transparent: true, opacity: 0.55, depthWrite: false }),
    );
    this.ringPool = createPool(scene, 14, this.ringGeo, () =>
      new THREE.MeshBasicMaterial({ color: 0xffd43b, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false }),
    );
    this.icePool = createPool(scene, 20, this.iceGeo, () =>
      new THREE.MeshPhysicalMaterial({ color: 0x74c0fc, emissive: 0x38bdf8, emissiveIntensity: 0.45, roughness: 0.15, transparent: true, opacity: 0.82 }),
    );
    this.bonkStarPool = createPool(scene, 24, this.bonkStarGeo, (i) =>
      new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0xffd43b : 0xff922b, transparent: true, opacity: 0.95, depthWrite: false }),
    );

    // Comic "BONK!" text sprites that pop up on heavy impacts.
    this.bonkTex = null;
    if (typeof document !== 'undefined') {
      const bonkCanvas = document.createElement('canvas');
      bonkCanvas.width = 256;
      bonkCanvas.height = 128;
      const bonkCtx = bonkCanvas.getContext('2d');
      if (bonkCtx) {
        bonkCtx.clearRect(0, 0, 256, 128);
        bonkCtx.font = '900 68px Inter, system-ui, sans-serif';
        bonkCtx.textAlign = 'center';
        bonkCtx.textBaseline = 'middle';
        bonkCtx.lineJoin = 'round';
        bonkCtx.strokeStyle = '#0f172a';
        bonkCtx.lineWidth = 12;
        bonkCtx.strokeText('BONK!', 128, 64);
        bonkCtx.fillStyle = '#ffd43b';
        bonkCtx.fillText('BONK!', 128, 64);
      }
      const bonkTex = new THREE.CanvasTexture(bonkCanvas);
      bonkTex.needsUpdate = true;
      this.bonkTex = bonkTex;
    }
    this.bonkTextPool = [];
    for (let i = 0; i < 12; i += 1) {
      const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.bonkTex, transparent: true, opacity: 0, depthWrite: false }));
      sprite.visible = false;
      this.scene.add(sprite);
      this.bonkTextPool.push({ mesh: sprite, vx: 0, vy: 0, vz: 0, spinX: 0, spinY: 0, life: 0, maxLife: 0.9, active: false });
    }
    this.trailPool = createPool(scene, 18, this.trailGeo, () =>
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.72, side: THREE.DoubleSide, depthWrite: false }),
    );
    this.confettiPool = createPool(scene, 48, this.confettiGeo, (i) =>
      new THREE.MeshBasicMaterial({ color: CONFETTI_COLORS[i % CONFETTI_COLORS.length], side: THREE.DoubleSide, transparent: true, opacity: 0.95 }),
    );

    for (let i = 0; i < 8; i += 1) {
      const positions = new Float32Array(18);
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      const mat = new THREE.LineBasicMaterial({ color: i % 2 === 0 ? 0x22d3ee : 0xfde047, transparent: true, opacity: 0.9 });
      const line = new THREE.Line(geo, mat);
      line.visible = false;
      this.scene.add(line);
      this.taserPool.push({ line, positions, origin: new THREE.Vector3(), life: 0, maxLife: 0.26, active: false });
    }
  }

  setReducedMotion(enabled: boolean): void {
    this.reducedMotion = enabled;
    if (enabled) {
      this.trauma = 0;
      this.hitStopTimer = 0;
      this.slowMoTimer = 0;
      this.slowMoScale = 1.0;
    }
  }

  clearAllParticles(): void {
    const pools = [
      this.fluffPool,
      this.dustPool,
      this.ringPool,
      this.icePool,
      this.bonkStarPool,
      this.bonkTextPool,
      this.trailPool,
      this.confettiPool,
    ];
    for (const pool of pools) {
      for (const p of pool) {
        p.active = false;
        p.life = 0;
        p.mesh.visible = false;
      }
    }
    for (const bolt of this.taserPool) {
      bolt.active = false;
      bolt.life = 0;
      bolt.line.visible = false;
    }
    this.pruneDizzyStars(new Set());
  }

  setHitStopCallback(cb: ((durationSec: number) => void) | null): void { this.onHitStop = cb; }

  triggerHitStop(durationSec = 0.036): void {
    if (this.reducedMotion) return;
    this.hitStopTimer = Math.max(this.hitStopTimer, durationSec);
    this.onHitStop?.(durationSec);
  }

  triggerFinalKoSlowMo(durationSec = 0.75, scale = 0.25): void {
    if (this.reducedMotion) return;
    this.slowMoTimer = Math.max(this.slowMoTimer, durationSec);
    this.slowMoScale = Math.max(0.1, Math.min(1.0, scale));
  }

  resetSlowMo(): void {
    this.slowMoTimer = 0;
    this.slowMoScale = 1.0;
  }

  addTrauma(amount: number): void {
    if (!this.reducedMotion) this.trauma = Math.min(1.0, Math.max(0, this.trauma + amount));
  }

  getTrauma(): number { return this.trauma; }

  consumeHitStop(dt: number): number {
    if (this.hitStopTimer > 0) {
      this.hitStopTimer = Math.max(0, this.hitStopTimer - dt);
      return 0.14;
    }
    if (this.slowMoTimer > 0) {
      this.slowMoTimer = Math.max(0, this.slowMoTimer - dt);
      if (this.slowMoTimer <= 0) {
        const activeScale = this.slowMoScale;
        this.slowMoScale = 1.0;
        return activeScale;
      }
      return this.slowMoScale;
    }
    return 1.0;
  }

  getShakeOffset(out: THREE.Vector3): THREE.Vector3 {
    if (this.reducedMotion || this.trauma <= 0.001) return out.set(0, 0, 0);
    const mag = this.trauma * this.trauma * 0.42;
    return out.set((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag * 0.72, (Math.random() - 0.5) * mag * 0.4);
  }

  spawnSlideDust(sx: number, sz: number, count = 3, sy = 0.08): void {
    if (this.reducedMotion) return;
    let n = 0;
    for (const d of this.dustPool) {
      if (d.active) continue;
      d.active = true;
      d.life = 0;
      d.maxLife = 0.28 + Math.random() * 0.14;
      d.vx = (Math.random() - 0.5) * 0.8;
      d.vy = 0.18 + Math.random() * 0.3;
      d.vz = (Math.random() - 0.5) * 0.8;
      d.mesh.position.set(sx + (Math.random() - 0.5) * 0.2, sy, sz + (Math.random() - 0.5) * 0.2);
      d.mesh.scale.set(1.1, 0.65, 1.1);
      d.mesh.material.opacity = 0.55;
      d.mesh.visible = true;
      if (++n >= count) break;
    }
  }

  spawnFluffBurst(sx: number, sy: number, sz: number, count = 5, tintHex = 0xfff8f0): void {
    if (this.reducedMotion) return;
    let n = 0;
    for (const p of this.fluffPool) {
      if (p.active) continue;
      p.active = true;
      p.life = 0;
      p.maxLife = 0.34 + Math.random() * 0.18;
      p.vx = (Math.random() - 0.5) * 1.4;
      p.vy = 0.7 + Math.random() * 0.9;
      p.vz = (Math.random() - 0.5) * 1.4;
      p.mesh.position.set(sx + (Math.random() - 0.5) * 0.25, sy + 0.08, sz + (Math.random() - 0.5) * 0.25);
      p.mesh.scale.setScalar(0.85 + Math.random() * 0.35);
      p.mesh.material.color.setHex(tintHex);
      p.mesh.material.opacity = 0.75;
      p.mesh.visible = true;
      if (++n >= count) break;
    }
  }

  spawnImpactRing(sx: number, sz: number, colorHex = 0xffd43b, sy = 0.08): void {
    if (this.reducedMotion) return;
    for (const r of this.ringPool) {
      if (r.active) continue;
      r.active = true;
      r.life = 0;
      r.maxLife = 0.34;
      r.mesh.position.set(sx, sy, sz);
      r.mesh.scale.setScalar(1);
      r.mesh.material.color.setHex(colorHex);
      r.mesh.material.opacity = 0.88;
      r.mesh.visible = true;
      break;
    }
  }

  /** Radial bonk star burst on punches, headbutts, dropkicks, and KO impacts. */
  spawnBonkStars(sx: number, sy: number, sz: number, count = 6): void {
    if (this.reducedMotion) return;
    let n = 0;
    for (const s of this.bonkStarPool) {
      if (s.active) continue;
      const angle = (n / Math.max(1, count)) * Math.PI * 2 + Math.random() * 0.4;
      const radialSpeed = 1.6 + Math.random() * 1.1;
      s.active = true;
      s.life = 0;
      s.maxLife = 0.38 + Math.random() * 0.14;
      s.vx = Math.cos(angle) * radialSpeed;
      s.vy = 1.4 + Math.random() * 1.1;
      s.vz = Math.sin(angle) * radialSpeed;
      s.spinX = 8 + Math.random() * 6;
      s.spinY = 10 + Math.random() * 6;
      s.mesh.position.set(sx, sy + 0.55, sz);
      s.mesh.scale.setScalar(0.9 + Math.random() * 0.35);
      s.mesh.material.opacity = 0.95;
      s.mesh.visible = true;
      if (++n >= count) break;
    }
  }

  /** Comic "BONK!" text that pops up on heavy impacts / KO blows. */
  spawnBonkText(sx: number, sy: number, sz: number): void {
    if (this.reducedMotion) return;
    for (const b of this.bonkTextPool) {
      if (b.active) continue;
      b.active = true;
      b.life = 0;
      b.maxLife = 0.9;
      b.vx = (Math.random() - 0.5) * 0.4;
      b.vy = 1.6 + Math.random() * 0.8;
      b.vz = (Math.random() - 0.5) * 0.4;
      b.spinX = 0;
      b.spinY = 0;
      b.mesh.position.set(sx, sy + 1.0, sz);
      b.mesh.scale.setScalar(0.4);
      b.mesh.material.opacity = 0;
      b.mesh.visible = true;
      break;
    }
  }

  /** Air-streak motion trail behind dropkicks and high-speed dashes. */
  spawnDropkickTrail(sx: number, sy: number, sz: number, yaw = 0, colorHex = 0xffd43b, count = 2): void {
    if (this.reducedMotion) return;
    let n = 0;
    for (const tr of this.trailPool) {
      if (tr.active) continue;
      tr.active = true;
      tr.life = 0;
      tr.maxLife = 0.22;
      tr.vx = -Math.sin(yaw) * 0.6;
      tr.vy = 0.12;
      tr.vz = -Math.cos(yaw) * 0.6;
      tr.mesh.position.set(
        sx - Math.sin(yaw) * (0.25 + n * 0.18),
        Math.max(0.18, sy + 0.38),
        sz - Math.cos(yaw) * (0.25 + n * 0.18),
      );
      tr.mesh.rotation.set(-Math.PI / 2, yaw, 0);
      tr.mesh.scale.set(1.0 + n * 0.25, 1.0, 1.0);
      tr.mesh.material.color.setHex(colorHex);
      tr.mesh.material.opacity = 0.72;
      tr.mesh.visible = true;
      if (++n >= count) break;
    }
  }

  spawnIceBurst(sx: number, sy: number, sz: number, count = 6): void {
    if (this.reducedMotion) return;
    let n = 0;
    for (const c of this.icePool) {
      if (c.active) continue;
      c.active = true;
      c.life = 0;
      c.maxLife = 0.48 + Math.random() * 0.22;
      c.vx = (Math.random() - 0.5) * 2.2;
      c.vy = 1.2 + Math.random() * 1.4;
      c.vz = (Math.random() - 0.5) * 2.2;
      c.mesh.position.set(sx, sy + 0.35, sz);
      c.mesh.scale.setScalar(0.8 + Math.random() * 0.5);
      c.mesh.material.opacity = 0.85;
      c.mesh.visible = true;
      if (++n >= count) break;
    }
  }

  spawnTaserArc(sx: number, sy: number, sz: number, count = 2): void {
    if (this.reducedMotion) return;
    let n = 0;
    for (const b of this.taserPool) {
      if (b.active) continue;
      b.active = true;
      b.life = 0;
      b.origin.set(sx, sy + 0.4, sz);
      this.randomizeBolt(b);
      b.line.visible = true;
      if (++n >= count) break;
    }
  }

  spawnConfettiBurst(cx = 0, cy = 2.6, cz = 0, count = 36): void {
    if (this.reducedMotion) return;
    let n = 0;
    for (const c of this.confettiPool) {
      if (c.active) continue;
      c.active = true;
      c.life = 0;
      c.maxLife = 1.5 + Math.random() * 0.7;
      c.vx = (Math.random() - 0.5) * 4.5;
      c.vy = 1.8 + Math.random() * 2.8;
      c.vz = (Math.random() - 0.5) * 4.5;
      c.spinX = (Math.random() - 0.5) * 10;
      c.spinY = (Math.random() - 0.5) * 10;
      c.mesh.position.set(cx + (Math.random() - 0.5) * 1.5, cy, cz + (Math.random() - 0.5) * 1.5);
      c.mesh.material.opacity = 0.95;
      c.mesh.visible = true;
      if (++n >= count) break;
    }
  }

  syncDizzyStars(playerId: string, sx: number, sy: number, sz: number, active: boolean, timeSec: number): void {
    let cluster = this.dizzyClusters.get(playerId);
    if (!active) {
      if (cluster) cluster.visible = false;
      return;
    }
    if (!cluster) {
      cluster = new THREE.Group();
      for (let i = 0; i < 4; i += 1) cluster.add(new THREE.Mesh(this.starGeo, this.starMat));
      this.scene.add(cluster);
      this.dizzyClusters.set(playerId, cluster);
    }
    cluster.visible = true;
    cluster.position.set(sx, sy + 1.15, sz);
    cluster.children.forEach((child, i) => {
      const a = timeSec * 4.2 + (i / 4) * Math.PI * 2;
      child.position.set(Math.cos(a) * 0.34, Math.sin(a * 2) * 0.04, Math.sin(a) * 0.34);
      child.rotation.y = a * 2;
    });
  }

  pruneDizzyStars(activePlayerIds: Set<string>): void {
    this.dizzyClusters.forEach((cluster, id) => {
      if (!activePlayerIds.has(id)) {
        this.scene.remove(cluster);
        this.dizzyClusters.delete(id);
      }
    });
  }

  update(dt: number): void {
    this.trauma = Math.max(0, this.trauma - dt * 1.75);
    this.stepPool(this.fluffPool, dt, (p, k) => {
      p.mesh.position.set(p.mesh.position.x + p.vx * dt, p.mesh.position.y + p.vy * dt, p.mesh.position.z + p.vz * dt);
      p.mesh.scale.setScalar(1 + k * 0.9);
      p.mesh.material.opacity = 0.72 * (1 - k);
    });
    this.stepPool(this.dustPool, dt, (d, k) => {
      d.mesh.position.set(d.mesh.position.x + d.vx * dt, d.mesh.position.y + d.vy * dt, d.mesh.position.z + d.vz * dt);
      d.mesh.scale.setScalar(1 + k * 1.5);
      d.mesh.material.opacity = 0.55 * (1 - k);
    });
    this.stepPool(this.ringPool, dt, (r, k) => {
      r.mesh.scale.setScalar(1 + k * 2.8);
      r.mesh.material.opacity = 0.86 * (1 - k);
    });
    this.stepPool(this.icePool, dt, (c, k) => {
      c.vy -= 5.8 * dt;
      c.mesh.position.set(c.mesh.position.x + c.vx * dt, Math.max(0.06, c.mesh.position.y + c.vy * dt), c.mesh.position.z + c.vz * dt);
      c.mesh.rotation.x += 5 * dt;
      c.mesh.rotation.y += 6 * dt;
      c.mesh.material.opacity = 0.82 * (1 - k);
    });
    this.stepPool(this.bonkStarPool, dt, (s, k) => {
      s.vy -= 4.8 * dt;
      s.mesh.position.set(s.mesh.position.x + s.vx * dt, Math.max(0.08, s.mesh.position.y + s.vy * dt), s.mesh.position.z + s.vz * dt);
      s.mesh.rotation.x += s.spinX * dt;
      s.mesh.rotation.y += s.spinY * dt;
      s.mesh.scale.setScalar(Math.max(0.2, 1.15 - k * 0.85));
      s.mesh.material.opacity = 0.95 * (1 - k);
    });
    this.stepPool(this.bonkTextPool, dt, (b, k) => {
      b.mesh.position.set(b.mesh.position.x + b.vx * dt, b.mesh.position.y + b.vy * dt, b.mesh.position.z + b.vz * dt);
      const pop = k < 0.35 ? k / 0.35 : 1 - (k - 0.35) / 0.65;
      b.mesh.scale.setScalar(0.4 + pop * 1.6);
      b.mesh.material.opacity = k < 0.2 ? k * 5 : k > 0.75 ? (1 - k) * 4 : 1;
    });
    this.stepPool(this.trailPool, dt, (tr, k) => {
      tr.mesh.position.set(tr.mesh.position.x + tr.vx * dt, tr.mesh.position.y + tr.vy * dt, tr.mesh.position.z + tr.vz * dt);
      tr.mesh.scale.set(1 + k * 0.9, 1 - k * 0.45, 1);
      tr.mesh.material.opacity = 0.72 * (1 - k);
    });
    this.stepPool(this.confettiPool, dt, (c, k) => {
      c.vy -= 3.8 * dt;
      c.mesh.position.set(c.mesh.position.x + c.vx * dt + Math.sin(c.life * 8) * 0.4 * dt, c.mesh.position.y + c.vy * dt, c.mesh.position.z + c.vz * dt);
      c.mesh.rotation.x += c.spinX * dt;
      c.mesh.rotation.y += c.spinY * dt;
      c.mesh.material.opacity = k > 0.75 ? (1 - k) * 4 : 0.95;
    });
    for (const b of this.taserPool) {
      if (!b.active) continue;
      b.life += dt;
      if (b.life >= b.maxLife) { b.active = false; b.line.visible = false; continue; }
      this.randomizeBolt(b);
      b.line.material.opacity = 1 - b.life / b.maxLife;
    }
  }

  dispose(): void {
    const disposePool = <M extends THREE.Material>(pool: MovingParticle<M>[]) => {
      pool.forEach((p) => { this.scene.remove(p.mesh); p.mesh.material.dispose(); });
    };
    disposePool(this.fluffPool);
    disposePool(this.dustPool);
    disposePool(this.ringPool);
    disposePool(this.icePool);
    disposePool(this.bonkStarPool);
    disposePool(this.trailPool);
    disposePool(this.confettiPool);
    this.bonkTextPool.forEach((b) => { this.scene.remove(b.mesh); b.mesh.material.dispose(); });
    if (this.bonkTex) { this.bonkTex.dispose(); this.bonkTex = null; }
    this.taserPool.forEach((b) => { this.scene.remove(b.line); b.line.geometry.dispose(); b.line.material.dispose(); });
    this.dizzyClusters.forEach((g) => this.scene.remove(g));
    this.dizzyClusters.clear();
    this.fluffGeo.dispose();
    this.dustGeo.dispose();
    this.ringGeo.dispose();
    this.iceGeo.dispose();
    this.starGeo.dispose();
    this.bonkStarGeo.dispose();
    this.trailGeo.dispose();
    this.confettiGeo.dispose();
    this.starMat.dispose();
  }

  private stepPool<M extends THREE.Material>(
    pool: MovingParticle<M>[],
    dt: number,
    onStep: (p: MovingParticle<M>, normLife: number) => void,
  ): void {
    for (const p of pool) {
      if (!p.active) continue;
      p.life += dt;
      if (p.life >= p.maxLife) { p.active = false; p.mesh.visible = false; continue; }
      onStep(p, p.life / p.maxLife);
    }
  }

  private randomizeBolt(b: TaserBolt): void {
    for (let i = 0; i < 6; i += 1) {
      const t = i / 5;
      b.positions[i * 3] = b.origin.x + (Math.random() - 0.5) * 0.55 * (1 - t * 0.2);
      b.positions[i * 3 + 1] = b.origin.y + (Math.random() - 0.5) * 0.45;
      b.positions[i * 3 + 2] = b.origin.z + (Math.random() - 0.5) * 0.55;
    }
    (b.line.geometry.getAttribute('position') as THREE.BufferAttribute).needsUpdate = true;
  }
}
