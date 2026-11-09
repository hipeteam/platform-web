import type { BeastAnimState } from './threeModelCache';

/** Whole-body motion for a mesh that has no skeleton. Vertices never move. */
export type StaticBodyPlan = 'plant' | 'flyer' | 'swimmer' | 'heavy' | 'tall' | 'low' | 'quad';

export interface RigidPose {
  y: number;
  z: number;
  rotX: number;
  rotY: number;
  rotZ: number;
}

const REST: RigidPose = { y: 0, z: 0, rotX: 0, rotY: 0, rotZ: 0 };

function hasToken(speciesId: string, token: string): boolean {
  return speciesId.split('_').includes(token);
}

export function staticBodyPlan(speciesId: string): StaticBodyPlan {
  if (hasToken(speciesId, 'sprout') || hasToken(speciesId, 'bloom')) return 'plant';
  if (hasToken(speciesId, 'wisp')) return 'flyer';
  if (['bird', 'eagle', 'falcon', 'finch', 'osprey', 'owl', 'parrot'].some((token) => hasToken(speciesId, token))) return 'flyer';
  if (speciesId === 'phoenix_solar' || hasToken(speciesId, 'crane') || speciesId.includes('lion')) return 'tall';
  if (
    hasToken(speciesId, 'manta')
    || hasToken(speciesId, 'ray')
  ) return 'swimmer';
  if (
    hasToken(speciesId, 'moth')
    || hasToken(speciesId, 'bat')
  ) return 'flyer';
  if (
    hasToken(speciesId, 'turtle')
    || hasToken(speciesId, 'tortoise')
    || hasToken(speciesId, 'toad')
      ) return 'heavy';
  if (
    hasToken(speciesId, 'crocodile')
    || speciesId === 'marsh_leviathan'
    || hasToken(speciesId, 'hydra')
    || hasToken(speciesId, 'serpent')
    || hasToken(speciesId, 'wyrm')
    || hasToken(speciesId, 'eel')
    || hasToken(speciesId, 'slug')
  ) return 'low';
  return 'quad';
}

/** Staggers idle so a row of the same body does not rock in unison. */
export function staticMotionPhase(speciesId: string): number {
  let hash = 0;
  for (let i = 0; i < speciesId.length; i += 1) hash = (hash + speciesId.charCodeAt(i) * (i + 1)) % 97;
  return (hash / 97) * Math.PI * 2;
}

function breathe(plan: StaticBodyPlan, elapsed: number, gain: number): RigidPose {
  let pose: RigidPose;
  const t = elapsed;
  if (plan === 'plant') {
    pose = {
      y: 0.018 + Math.sin(t * 2.2) * 0.008,
      z: 0,
      rotX: Math.sin(t * 1.3) * 0.045,
      rotY: 0,
      rotZ: Math.sin(t * 0.9) * 0.075,
    };
  } else if (plan === 'flyer') {
    pose = {
      // Use a readable hover/flap-like whole-body motion for unrigged flyers.
      // Keep it on the model root so single-mesh birds do not need fake skinning.
      y: 0.07 + Math.sin(t * 2.4) * 0.075,
      z: 0,
      rotX: Math.sin(t * 1.1) * 0.05,
      rotY: 0,
      rotZ: Math.sin(t * 1.6) * 0.065,
    };
  } else if (plan === 'heavy') {
    pose = {
      y: 0.014 + Math.sin(t * 1.8) * 0.006,
      z: 0,
      rotX: Math.sin(t * 1.6) * 0.05,
      rotY: 0,
      rotZ: Math.sin(t * 0.8) * 0.025,
    };
  } else if (plan === 'swimmer') {
    pose = {
      y: 0.018 + Math.sin(t * 1.5) * 0.012,
      z: 0,
      rotX: Math.sin(t * 1.1) * 0.018,
      rotY: Math.sin(t * 1.3) * 0.035,
      rotZ: Math.sin(t * 0.9) * 0.012,
    };
  } else if (plan === 'tall') {
    pose = {
      y: 0.012 + Math.sin(t * 1.6) * 0.006,
      z: 0,
      rotX: Math.sin(t * 1.4) * 0.055,
      rotY: 0,
      rotZ: Math.sin(t * 0.85) * 0.045,
    };
  } else if (plan === 'low') {
    pose = {
      y: 0.012 + Math.sin(t * 2.0) * 0.006,
      z: 0,
      rotX: Math.sin(t * 1.7) * 0.045,
      rotY: Math.sin(t * 1.1) * 0.075,
      rotZ: Math.sin(t * 2.2) * 0.035,
    };
  } else {
    pose = {
      y: 0.018 + Math.sin(t * 2.2) * 0.007,
      z: 0,
      rotX: Math.sin(t * 2.1) * 0.075,
      rotY: 0,
      rotZ: Math.sin(t * 1.15) * 0.055,
    };
  }
  return {
    y: pose.y * gain,
    z: 0,
    rotX: pose.rotX * gain,
    rotY: pose.rotY * gain,
    rotZ: pose.rotZ * gain,
  };
}

function strike(plan: StaticBodyPlan, stateTime: number): RigidPose {
  const amount = Math.sin(Math.min(1, stateTime * 3.2) * Math.PI);
  const lunge = {
    quad: { z: 0.62, y: 0.16, rotX: 0.42, rotY: 0 },
    heavy: { z: 0.36, y: 0.06, rotX: 0.22, rotY: 0 },
    swimmer: { z: 0.2, y: 0.04, rotX: 0.04, rotY: 0.08 },
    plant: { z: 0.22, y: 0.04, rotX: 0.16, rotY: 0 },
    tall: { z: 0.28, y: 0.05, rotX: 0.18, rotY: 0 },
    flyer: { z: 0.3, y: 0.18, rotX: 0.12, rotY: 0 },
    low: { z: 0.4, y: 0.05, rotX: 0.1, rotY: 0.1 },
  }[plan];
  return {
    y: amount * lunge.y,
    z: amount * lunge.z,
    rotX: amount * lunge.rotX,
    rotY: amount * lunge.rotY,
    rotZ: 0,
  };
}

function flinch(plan: StaticBodyPlan, stateTime: number): RigidPose {
  const gain = plan === 'tall' || plan === 'plant' || plan === 'flyer' ? 0.5 : 1;
  return {
    y: Math.sin(stateTime * 25) * 0.08 * gain,
    z: 0,
    rotX: 0,
    rotY: 0,
    rotZ: Math.sin(stateTime * 30) * 0.12 * gain,
  };
}

function faint(plan: StaticBodyPlan): RigidPose {
  const short = plan !== 'quad' && plan !== 'heavy' && plan !== 'swimmer';
  return {
    y: short ? -0.08 : -0.2,
    z: 0,
    rotX: 0,
    rotY: 0,
    rotZ: short ? 0.35 : Math.PI * 0.45,
  };
}

export function staticBodyPose(
  plan: StaticBodyPlan,
  state: BeastAnimState,
  elapsed: number,
  stateTime: number,
  reduceMotion: boolean,
  phase = 0,
): RigidPose {
  if (reduceMotion && (state === 'idle' || state === 'walk')) return REST;
  if (state === 'idle') return breathe(plan, elapsed + phase, 1);
  if (state === 'walk') return breathe(plan, elapsed + phase, 1.35);
  if (state === 'attack') return strike(plan, stateTime);
  if (state === 'hurt') return flinch(plan, stateTime);
  return faint(plan);
}
