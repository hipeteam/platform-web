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
  fx_ear_l: { stiffness: 88, damping: 0.78, maxAngle: 0.48, sensitivityPitch: 0.052, sensitivityRoll: 0.048, sensitivitySquash: 0.30, phaseOffset: 0.0 },
  fx_ear_r: { stiffness: 88, damping: 0.78, maxAngle: 0.48, sensitivityPitch: 0.052, sensitivityRoll: 0.048, sensitivitySquash: 0.30, phaseOffset: 0.2 },
  fx_tail_1: { stiffness: 74, damping: 0.80, maxAngle: 0.54, sensitivityPitch: 0.042, sensitivityRoll: 0.065, sensitivitySquash: 0.18, phaseOffset: 0.4 },
  fx_tail_2: { stiffness: 60, damping: 0.79, maxAngle: 0.62, sensitivityPitch: 0.052, sensitivityRoll: 0.085, sensitivitySquash: 0.22, phaseOffset: 0.9 },
  fx_cheek_l: { stiffness: 125, damping: 0.76, maxAngle: 0.28, sensitivityPitch: 0.025, sensitivityRoll: 0.030, sensitivitySquash: 0.36, phaseOffset: 0.1 },
  fx_cheek_r: { stiffness: 125, damping: 0.76, maxAngle: 0.28, sensitivityPitch: 0.025, sensitivityRoll: 0.030, sensitivitySquash: 0.36, phaseOffset: 0.1 },
  fx_belly: { stiffness: 110, damping: 0.78, maxAngle: 0.30, sensitivityPitch: 0.035, sensitivityRoll: 0.025, sensitivitySquash: 0.40, phaseOffset: 0.0 },
  fx_species_crown: { stiffness: 100, damping: 0.79, maxAngle: 0.38, sensitivityPitch: 0.046, sensitivityRoll: 0.046, sensitivitySquash: 0.26, phaseOffset: 0.3 },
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
  return val < -maxVal ? -maxVal : val > maxVal ? maxVal : val;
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
    bones: Partial<Record<string, THREE.Object3D>>,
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

    const safeDt = Math.min(0.033, Math.max(0.001, dt));
    if (!this.initialized) {
      this.prevVx = vx;
      this.prevVz = vz;
      this.prevVy = vy;
      this.initialized = true;
    }

    const ax = clampMag((vx - this.prevVx) / safeDt, 28);
    const az = clampMag((vz - this.prevVz) / safeDt, 28);
    const ay = clampMag((vy - this.prevVy) / safeDt, 32);
    this.prevVx = vx;
    this.prevVz = vz;
    this.prevVy = vy;

    // Project world acceleration into character local forward (+Z) & lateral (+X)
    const sinY = Math.sin(yaw);
    const cosY = Math.cos(yaw);
    const localFwdAccel = ax * sinY + az * cosY;
    const localSideAccel = ax * cosY - az * sinY;

    const dtSq = safeDt * safeDt;

    for (const name of VERLET_SPRING_BONES) {
      const bone = bones[name];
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

  getBoneOffset(name: VerletSpringBoneName): { rx: number; ry: number; rz: number } {
    const st = this.states.get(name);
    return st ? { rx: st.rx, ry: st.ry, rz: st.rz } : { rx: 0, ry: 0, rz: 0 };
  }
}
