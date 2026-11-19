import * as THREE from 'three';

export const VERLET_SPRING_BONES = [
  'fx_ear_l',
  'fx_ear_r',
  'fx_tail_1',
  'fx_tail_2',
  'fx_cheek_l',
  'fx_cheek_r',
  'fx_belly',
  'fx_species_crown',
] as const;

export type VerletSpringBoneName = (typeof VERLET_SPRING_BONES)[number];

/** Fallback bone/node aliases supporting Tier-1, sculpted rigs, and 9189916 GLB props. */
export const VERLET_BONE_ALIASES: Record<VerletSpringBoneName, readonly string[]> = {
  fx_ear_l: ['fx_ear_l', 'ear_left', 'leftEar', 'LeftEar'],
  fx_ear_r: ['fx_ear_r', 'ear_right', 'rightEar', 'RightEar'],
  fx_tail_1: ['fx_tail_1', 'tail', 'Tail'],
  fx_tail_2: ['fx_tail_2', 'tail_tip'],
  fx_cheek_l: ['fx_cheek_l', 'cheek_left', 'leftBlush'],
  fx_cheek_r: ['fx_cheek_r', 'cheek_right', 'rightBlush'],
  fx_belly: ['fx_belly', 'belly'],
  fx_species_crown: ['fx_species_crown', 'Leaf', 'SpeciesProp'],
};

interface SpringBoneConfig {
  stiffness: number;
  damping: number;
  maxAngle: number;
  sensitivityPitch: number;
  sensitivityRoll: number;
  sensitivitySquash: number;
  phaseOffset: number;
}

const SPRING_CONFIGS: Record<VerletSpringBoneName, SpringBoneConfig> = {
  fx_ear_l: { stiffness: 88, damping: 0.78, maxAngle: 0.46, sensitivityPitch: 0.052, sensitivityRoll: 0.048, sensitivitySquash: 0.30, phaseOffset: 0.0 },
  fx_ear_r: { stiffness: 88, damping: 0.78, maxAngle: 0.46, sensitivityPitch: 0.052, sensitivityRoll: 0.048, sensitivitySquash: 0.30, phaseOffset: 0.2 },
  fx_tail_1: { stiffness: 74, damping: 0.80, maxAngle: 0.52, sensitivityPitch: 0.042, sensitivityRoll: 0.065, sensitivitySquash: 0.18, phaseOffset: 0.4 },
  fx_tail_2: { stiffness: 60, damping: 0.79, maxAngle: 0.60, sensitivityPitch: 0.052, sensitivityRoll: 0.085, sensitivitySquash: 0.22, phaseOffset: 0.9 },
  fx_cheek_l: { stiffness: 125, damping: 0.76, maxAngle: 0.26, sensitivityPitch: 0.025, sensitivityRoll: 0.030, sensitivitySquash: 0.36, phaseOffset: 0.1 },
  fx_cheek_r: { stiffness: 125, damping: 0.76, maxAngle: 0.26, sensitivityPitch: 0.025, sensitivityRoll: 0.030, sensitivitySquash: 0.36, phaseOffset: 0.1 },
  fx_belly: { stiffness: 110, damping: 0.78, maxAngle: 0.28, sensitivityPitch: 0.035, sensitivityRoll: 0.025, sensitivitySquash: 0.40, phaseOffset: 0.0 },
  fx_species_crown: { stiffness: 100, damping: 0.79, maxAngle: 0.36, sensitivityPitch: 0.046, sensitivityRoll: 0.046, sensitivitySquash: 0.26, phaseOffset: 0.3 },
};

interface VerletBoneState {
  rx: number;
  ry: number;
  rz: number;
  prevRx: number;
  prevRy: number;
  prevRz: number;
}

const tmpEuler = new THREE.Euler(0, 0, 0, 'XYZ');
const tmpQuat = new THREE.Quaternion();

function clampMag(val: number, maxVal: number): number {
  if (!Number.isFinite(val)) return 0;
  return val < -maxVal ? -maxVal : val > maxVal ? maxVal : val;
}

function resolveSpringBone(
  bones: Partial<Record<string, THREE.Object3D | null | undefined>>,
  canonicalName: VerletSpringBoneName,
): THREE.Object3D | undefined {
  const aliases = VERLET_BONE_ALIASES[canonicalName];
  for (const key of aliases) {
    const obj = bones[key];
    if (obj) return obj;
  }
  return undefined;
}

function canonicalizeSpringName(name: string): VerletSpringBoneName | null {
  for (const canonical of VERLET_SPRING_BONES) {
    if (VERLET_BONE_ALIASES[canonical].includes(name)) return canonical;
  }
  return null;
}

export class VerletSpringSolver {
  private readonly states = new Map<VerletSpringBoneName, VerletBoneState>();
  private prevVx = 0;
  private prevVz = 0;
  private prevVy = 0;
  private initialized = false;

  constructor() {
    for (const name of VERLET_SPRING_BONES) {
      this.states.set(name, { rx: 0, ry: 0, rz: 0, prevRx: 0, prevRy: 0, prevRz: 0 });
    }
  }

  reset(): void {
    this.initialized = false;
    this.prevVx = 0;
    this.prevVz = 0;
    this.prevVy = 0;
    this.states.forEach((s) => {
      s.rx = 0;
      s.ry = 0;
      s.rz = 0;
      s.prevRx = 0;
      s.prevRy = 0;
      s.prevRz = 0;
    });
  }

  stepAndApply(
    bones: Partial<Record<string, THREE.Object3D | null | undefined>>,
    dt: number,
    vx: number,
    vz: number,
    vy: number,
    yaw: number,
    reducedMotion: boolean,
  ): void {
    if (reducedMotion) {
      this.reset();
      return;
    }

    const safeDt = Math.min(0.033, Math.max(0.001, Number.isFinite(dt) ? dt : 1 / 60));
    const svx = Number.isFinite(vx) ? vx : 0;
    const svz = Number.isFinite(vz) ? vz : 0;
    const svy = Number.isFinite(vy) ? vy : 0;
    const syaw = Number.isFinite(yaw) ? yaw : 0;

    if (!this.initialized) {
      this.prevVx = svx;
      this.prevVz = svz;
      this.prevVy = svy;
      this.initialized = true;
    }

    const ax = clampMag((svx - this.prevVx) / safeDt, 28);
    const az = clampMag((svz - this.prevVz) / safeDt, 28);
    const ay = clampMag((svy - this.prevVy) / safeDt, 32);
    this.prevVx = svx;
    this.prevVz = svz;
    this.prevVy = svy;

    // Project world acceleration into character local forward (+Z) & lateral (+X)
    const sinY = Math.sin(syaw);
    const cosY = Math.cos(syaw);
    const localFwdAccel = ax * sinY + az * cosY;
    const localSideAccel = ax * cosY - az * sinY;

    const dtSq = safeDt * safeDt;

    for (const name of VERLET_SPRING_BONES) {
      const bone = resolveSpringBone(bones, name);
      const st = this.states.get(name);
      if (!bone || !st) continue;

      const cfg = SPRING_CONFIGS[name];
      const forceX = -localFwdAccel * cfg.sensitivityPitch - ay * cfg.sensitivitySquash * 0.04;
      const forceZ = localSideAccel * cfg.sensitivityRoll;
      const forceY = (name === 'fx_tail_1' || name === 'fx_tail_2') ? localSideAccel * cfg.sensitivityRoll * 0.8 : 0;

      const accX = -cfg.stiffness * st.rx + forceX;
      const accY = -cfg.stiffness * st.ry + forceY;
      const accZ = -cfg.stiffness * st.rz + forceZ;

      const velX = (st.rx - st.prevRx) * cfg.damping;
      const velY = (st.ry - st.prevRy) * cfg.damping;
      const velZ = (st.rz - st.prevRz) * cfg.damping;

      st.prevRx = st.rx;
      st.prevRy = st.ry;
      st.prevRz = st.rz;

      st.rx = clampMag(st.rx + velX + accX * dtSq, cfg.maxAngle);
      st.ry = clampMag(st.ry + velY + accY * dtSq, cfg.maxAngle);
      st.rz = clampMag(st.rz + velZ + accZ * dtSq, cfg.maxAngle);

      tmpEuler.set(st.rx, st.ry, st.rz, 'XYZ');
      tmpQuat.setFromEuler(tmpEuler);
      bone.quaternion.multiply(tmpQuat);
    }
  }

  getBoneOffset(name: VerletSpringBoneName | string): { rx: number; ry: number; rz: number } {
    const canonical = canonicalizeSpringName(name);
    const st = canonical ? this.states.get(canonical) : undefined;
    return st ? { rx: st.rx, ry: st.ry, rz: st.rz } : { rx: 0, ry: 0, rz: 0 };
  }
}
