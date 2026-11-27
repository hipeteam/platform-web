/**
 * Canonical 28-Bone Hierarchy, 30fps Procedural Pose Keyframer, Morph Weight Tracks,
 * and Server Pose-Table (.bin) Exporter for Bonkimals Wave 5.
 *
 * Coordinate System: +Y up, +Z forward, -X character left, +X character right.
 * Quaternion Order: [x, y, z, w] (matches glTF 2.0 and nalgebra/Rapier3D [i, j, k, w]).
 */

export const FPS = 30;

/** Tier-1 Server-Authoritative Gameplay Bones (indices 0..=11, exact order). */
export const TIER1_BONES = [
  'pelvis',
  'spine',
  'chest',
  'head',
  'upper_arm_l',
  'forearm_l',
  'upper_arm_r',
  'forearm_r',
  'thigh_l',
  'shin_l',
  'thigh_r',
  'shin_r',
];

/** Tier-2 Client Cosmetic Spring Bones & Attachment Sockets (indices 12..=27). */
export const TIER2_BONES = [
  'fx_ear_l',
  'fx_ear_r',
  'fx_tail_1',
  'fx_tail_2',
  'fx_cheek_l',
  'fx_cheek_r',
  'fx_belly',
  'socket_head',
  'socket_eyes',
  'socket_neck',
  'socket_back',
  'socket_hand_l',
  'socket_hand_r',
  'fx_foot_l',
  'fx_foot_r',
  'fx_species_crown',
];

export const ALL_BONES = [...TIER1_BONES, ...TIER2_BONES];

/** Exact 7 facial & deformation morph target names. */
export const MORPH_TARGET_NAMES = [
  'blink',
  'eyes_x',
  'eyes_happy',
  'mouth_open',
  'mouth_ouch',
  'squash',
  'stretch',
];

/**
 * Builds the canonical 28-bone skeleton rest positions (world coordinates in meters, feet at y=0)
 * matching `GAMEPLAY_28_BONES` and `bm_protocol::RIG_BONE_NAMES` (indices 0..=27).
 */
export const CANONICAL_28_PARENT_INDEX = [
  -1, // 0: pelvis
  0,  // 1: spine_01
  1,  // 2: spine_02
  2,  // 3: spine_03
  3,  // 4: neck
  4,  // 5: head
  3,  // 6: clavicle_l
  6,  // 7: upper_arm_l
  7,  // 8: forearm_l
  8,  // 9: hand_l
  3,  // 10: clavicle_r
  10, // 11: upper_arm_r
  11, // 12: forearm_r
  12, // 13: hand_r
  0,  // 14: thigh_l
  14, // 15: shin_l
  15, // 16: foot_l
  16, // 17: toe_l
  0,  // 18: thigh_r
  18, // 19: shin_r
  19, // 20: foot_r
  20, // 21: toe_r
  0,  // 22: tail_01
  22, // 23: tail_02
  5,  // 24: ear_l
  5,  // 25: ear_r
  9,  // 26: reserved_26
  13, // 27: reserved_27
];

export function buildCanonical28BoneDefinitions(speciesCfg) {
  const earBase = speciesCfg.earBase ?? [0.22, 1.32, -0.01];
  const tailBase = speciesCfg.tailBase ?? [0.0, 0.33, -0.30];
  const tailTip = speciesCfg.tailTip ?? [0.0, 0.44, -0.48];

  return [
    { name: 'pelvis',      parent: null,          world: [0.0, 0.34, 0.0] },
    { name: 'spine_01',    parent: 'pelvis',      world: [0.0, 0.45, 0.0] },
    { name: 'spine_02',    parent: 'spine_01',    world: [0.0, 0.56, 0.0] },
    { name: 'spine_03',    parent: 'spine_02',    world: [0.0, 0.66, 0.0] },
    { name: 'neck',        parent: 'spine_03',    world: [0.0, 0.74, 0.0] },
    { name: 'head',        parent: 'neck',        world: [0.0, 0.80, 0.0] },
    { name: 'clavicle_l',  parent: 'spine_03',    world: [-0.14, 0.65, 0.01] },
    { name: 'upper_arm_l', parent: 'clavicle_l',  world: [-0.26, 0.63, 0.01] },
    { name: 'forearm_l',   parent: 'upper_arm_l', world: [-0.41, 0.50, 0.05] },
    { name: 'hand_l',      parent: 'forearm_l',   world: [-0.47, 0.35, 0.13] },
    { name: 'clavicle_r',  parent: 'spine_03',    world: [0.14, 0.65, 0.01] },
    { name: 'upper_arm_r', parent: 'clavicle_r',  world: [0.26, 0.63, 0.01] },
    { name: 'forearm_r',   parent: 'upper_arm_r', world: [0.41, 0.50, 0.05] },
    { name: 'hand_r',      parent: 'forearm_r',   world: [0.47, 0.35, 0.13] },
    { name: 'thigh_l',     parent: 'pelvis',      world: [-0.17, 0.31, 0.02] },
    { name: 'shin_l',      parent: 'thigh_l',     world: [-0.17, 0.16, 0.03] },
    { name: 'foot_l',      parent: 'shin_l',      world: [-0.17, 0.05, 0.06] },
    { name: 'toe_l',       parent: 'foot_l',      world: [-0.17, 0.02, 0.14] },
    { name: 'thigh_r',     parent: 'pelvis',      world: [0.17, 0.31, 0.02] },
    { name: 'shin_r',      parent: 'thigh_r',     world: [0.17, 0.16, 0.03] },
    { name: 'foot_r',      parent: 'shin_r',      world: [0.17, 0.05, 0.06] },
    { name: 'toe_r',       parent: 'foot_r',      world: [0.17, 0.02, 0.14] },
    { name: 'tail_01',     parent: 'pelvis',      world: [tailBase[0], tailBase[1], tailBase[2]] },
    { name: 'tail_02',     parent: 'tail_01',     world: [tailTip[0], tailTip[1], tailTip[2]] },
    { name: 'ear_l',       parent: 'head',        world: [-earBase[0], earBase[1], earBase[2]] },
    { name: 'ear_r',       parent: 'head',        world: [earBase[0], earBase[1], earBase[2]] },
    { name: 'reserved_26', parent: 'hand_l',      world: [-0.49, 0.33, 0.16] },
    { name: 'reserved_27', parent: 'hand_r',      world: [0.49, 0.33, 0.16] },
  ];
}

/**
 * Non-joint attachment socket nodes parented cleanly under the canonical 28-bone skeleton
 * so accessories (crown, bowtie, sunglasses, headphones, sprout) and weapons snap cleanly.
 */
export function buildSocketNodeDefinitions(speciesCfg) {
  const crownY = speciesCfg.crownHeight ?? 1.46;
  const eyeY = speciesCfg.eyeSocketCenter?.[1] ?? 1.05;
  const eyeZ = (speciesCfg.eyeSocketCenter?.[2] ?? 0.40) + 0.03;
  const crownOffset = speciesCfg.id === 'hatde' ? crownY + 0.14 : crownY + 0.02;

  return [
    { name: 'socket_head',   parent: 'head',     world: [0.0, crownOffset, 0.01] },
    { name: 'socket_eyes',   parent: 'head',     world: [0.0, eyeY, eyeZ] },
    { name: 'socket_neck',   parent: 'spine_03', world: [0.0, 0.71, 0.34] },
    { name: 'socket_back',   parent: 'spine_03', world: [0.0, 0.58, -0.34] },
    { name: 'socket_hand_l', parent: 'hand_l',   world: [-0.47, 0.35, 0.13] },
    { name: 'socket_hand_r', parent: 'hand_r',   world: [0.47, 0.35, 0.13] },
  ];
}

/**
 * Builds the legacy 28-bone skeleton rest positions (world coordinates in meters, feet at y=0)
 * customized cleanly per species for eye/crown/ear/tail socket placement.
 */
export function buildBoneDefinitions(speciesCfg) {
  const crownY = speciesCfg.crownHeight ?? 1.46;
  const eyeY = speciesCfg.eyeSocketCenter?.[1] ?? 1.05;
  const eyeZ = (speciesCfg.eyeSocketCenter?.[2] ?? 0.40) + 0.03;
  const earBase = speciesCfg.earBase ?? [0.22, 1.32, -0.01];
  const tailBase = speciesCfg.tailBase ?? [0.0, 0.33, -0.30];
  const tailTip = speciesCfg.tailTip ?? [0.0, 0.44, -0.48];
  const crownOffset = speciesCfg.id === 'hatde' ? crownY + 0.14 : crownY + 0.02;

  return [
    // Tier 1 (0..=11)
    { name: 'pelvis', parent: null, world: [0.0, 0.34, 0.0] },
    { name: 'spine', parent: 'pelvis', world: [0.0, 0.49, 0.0] },
    { name: 'chest', parent: 'spine', world: [0.0, 0.65, 0.0] },
    { name: 'head', parent: 'chest', world: [0.0, 0.80, 0.0] },
    { name: 'upper_arm_l', parent: 'chest', world: [-0.26, 0.63, 0.01] },
    { name: 'forearm_l', parent: 'upper_arm_l', world: [-0.41, 0.50, 0.05] },
    { name: 'upper_arm_r', parent: 'chest', world: [0.26, 0.63, 0.01] },
    { name: 'forearm_r', parent: 'upper_arm_r', world: [0.41, 0.50, 0.05] },
    { name: 'thigh_l', parent: 'pelvis', world: [-0.17, 0.31, 0.02] },
    { name: 'shin_l', parent: 'thigh_l', world: [-0.17, 0.16, 0.03] },
    { name: 'thigh_r', parent: 'pelvis', world: [0.17, 0.31, 0.02] },
    { name: 'shin_r', parent: 'thigh_r', world: [0.17, 0.16, 0.03] },

    // Tier 2 (12..=27)
    { name: 'fx_ear_l', parent: 'head', world: [-earBase[0], earBase[1], earBase[2]] },
    { name: 'fx_ear_r', parent: 'head', world: [earBase[0], earBase[1], earBase[2]] },
    { name: 'fx_tail_1', parent: 'pelvis', world: [tailBase[0], tailBase[1], tailBase[2]] },
    { name: 'fx_tail_2', parent: 'fx_tail_1', world: [tailTip[0], tailTip[1], tailTip[2]] },
    { name: 'fx_cheek_l', parent: 'head', world: [-0.25, 0.94, 0.18] },
    { name: 'fx_cheek_r', parent: 'head', world: [0.25, 0.94, 0.18] },
    { name: 'fx_belly', parent: 'spine', world: [0.0, 0.44, 0.24] },
    { name: 'socket_head', parent: 'head', world: [0.0, crownOffset, 0.01] },
    { name: 'socket_eyes', parent: 'head', world: [0.0, eyeY, eyeZ] },
    { name: 'socket_neck', parent: 'chest', world: [0.0, 0.71, 0.34] },
    { name: 'socket_back', parent: 'chest', world: [0.0, 0.58, -0.34] },
    { name: 'socket_hand_l', parent: 'forearm_l', world: [-0.47, 0.35, 0.13] },
    { name: 'socket_hand_r', parent: 'forearm_r', world: [0.47, 0.35, 0.13] },
    { name: 'fx_foot_l', parent: 'shin_l', world: [-0.17, 0.05, 0.06] },
    { name: 'fx_foot_r', parent: 'shin_r', world: [0.17, 0.05, 0.06] },
    { name: 'fx_species_crown', parent: 'head', world: [0.0, crownY + 0.04, 0.01] },
  ];
}

const DEG = Math.PI / 180;

/** Intrinsic XYZ Euler (degrees) -> normalized quaternion [x, y, z, w]. */
export function eulerDegToQuat(rxDeg = 0, ryDeg = 0, rzDeg = 0) {
  const hx = (rxDeg * DEG) * 0.5;
  const hy = (ryDeg * DEG) * 0.5;
  const hz = (rzDeg * DEG) * 0.5;

  const cx = Math.cos(hx);
  const sx = Math.sin(hx);
  const cy = Math.cos(hy);
  const sy = Math.sin(hy);
  const cz = Math.cos(hz);
  const sz = Math.sin(hz);

  // XYZ order: q = qx * qy * qz
  const x = sx * cy * cz + cx * sy * sz;
  const y = cx * sy * cz - sx * cy * sz;
  const z = cx * cy * sz + sx * sy * cz;
  const w = cx * cy * cz - sx * sy * sz;

  const len = Math.hypot(x, y, z, w) || 1;
  return [x / len, y / len, z / len, w / len];
}

function clamp01(v) {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function smooth(t) {
  const c = clamp01(t);
  return c * c * (3 - 2 * c);
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

/** Cosine bell peak in [t0, t1] -> 0..1..0 */
function pulse(u, t0, t1) {
  if (u <= t0 || u >= t1) return 0;
  const p = (u - t0) / (t1 - t0);
  return 0.5 - 0.5 * Math.cos(p * Math.PI * 2);
}

/** Asymmetric attack/release pulse: rises smoothly t0->peak, settles peak->t1 */
function strike(u, t0, peak, t1) {
  if (u <= t0 || u >= t1) return 0;
  if (u <= peak) return smooth((u - t0) / Math.max(1e-4, peak - t0));
  return 1 - smooth((u - peak) / Math.max(1e-4, t1 - peak));
}

function emptyPose() {
  const rot = {};
  for (const name of ALL_BONES) {
    rot[name] = [0, 0, 0];
  }
  return {
    rot,
    pelvisDy: 0,
    morph: [0, 0, 0, 0, 0, 0, 0], // [blink, eyes_x, eyes_happy, mouth_open, mouth_ouch, squash, stretch]
  };
}

function addRot(pose, bone, rx, ry, rz) {
  const cur = pose.rot[bone];
  cur[0] += rx;
  cur[1] += ry;
  cur[2] += rz;
}

/**
 * Evaluates a canonical clip at normalized phase u in [0, 1] and returns
 * Euler rotations (deg) for all 28 bones, vertical pelvis bounce dy (no horizontal root motion),
 * and 7 morph target weights.
 */
function evalClipFrame(clipName, u, sid = 'bo') {
  const p = emptyPose();
  const TAU = Math.PI * 2;
  const s1 = Math.sin(u * TAU);
  const c1 = Math.cos(u * TAU);
  const s2 = Math.sin(u * TAU * 2);
  const c2 = Math.cos(u * TAU * 2);

  switch (clipName) {
    // ── LOCOMOTION (8) ───────────────────────────────────────────────────────
    case 'idle': {
      const breath = 0.5 - 0.5 * c1;
      const sway = s1;
      p.pelvisDy = -0.010 * breath;
      addRot(p, 'pelvis', 1.5 * breath, 1.5 * sway, 0);
      addRot(p, 'spine', 2.0 * breath, 0, 1.2 * sway);
      addRot(p, 'chest', -1.5 * breath, 0, -1.2 * sway);
      addRot(p, 'head', -3.0 * breath, 3.0 * sway, (sid === 'miu' ? 4 : 2) * sway);
      const wingSpread = sid === 'bep' ? 14 : 6;
      addRot(p, 'upper_arm_l', 4 * breath, 0, -wingSpread - 3 * breath);
      addRot(p, 'forearm_l', -12 - 4 * breath, 0, 4);
      addRot(p, 'upper_arm_r', 4 * breath, 0, wingSpread + 3 * breath);
      addRot(p, 'forearm_r', -12 - 4 * breath, 0, -4);
      addRot(p, 'fx_ear_l', -5 * breath, 0, -4 * sway);
      addRot(p, 'fx_ear_r', -5 * breath, 0, 4 * sway);
      addRot(p, 'fx_tail_1', 6 * breath, 14 * sway, 0);
      addRot(p, 'fx_tail_2', 8 * breath, 16 * Math.sin(u * TAU - 0.7), 0);
      addRot(p, 'fx_belly', 3 * breath, 0, 0);
      addRot(p, 'fx_species_crown', -3 * breath, 0, 2 * sway);
      p.morph[0] = pulse(u, 0.72, 0.86); // natural blink
      break;
    }
    case 'idle_bored': {
      const lookL = pulse(u, 0.08, 0.45);
      const lookR = pulse(u, 0.48, 0.85);
      const yawn = pulse(u, 0.52, 0.82);
      p.pelvisDy = -0.018 * yawn;
      addRot(p, 'spine', -4 * yawn, 10 * (lookR - lookL), 0);
      addRot(p, 'chest', -6 * yawn, 12 * (lookR - lookL), 0);
      addRot(p, 'head', -12 * yawn + 4 * s2, 24 * (lookR - lookL), 8 * (lookL - lookR));
      addRot(p, 'upper_arm_l', -30 * yawn, 0, -10 - 20 * yawn);
      addRot(p, 'forearm_l', -25 * yawn, 0, 0);
      addRot(p, 'upper_arm_r', -30 * yawn, 0, 10 + 20 * yawn);
      addRot(p, 'forearm_r', -25 * yawn, 0, 0);
      addRot(p, 'fx_ear_l', 14 * yawn, 0, -10);
      addRot(p, 'fx_ear_r', 14 * yawn, 0, 10);
      addRot(p, 'fx_tail_1', 0, 18 * s1, 0);
      p.morph[0] = pulse(u, 0.56, 0.78); // sleepy blink during yawn
      p.morph[3] = 0.8 * yawn; // mouth_open yawn
      break;
    }
    case 'walk': {
      const waddle = sid === 'bep' || sid === 'bu' ? 7 : 4.5;
      p.pelvisDy = Math.abs(s1) * 0.025;
      addRot(p, 'pelvis', 3, 6 * s1, waddle * s1);
      addRot(p, 'spine', 4, -4 * s1, -2 * s1);
      addRot(p, 'chest', 3, -5 * s1, 0);
      addRot(p, 'head', -5, 3 * s1, -3 * s1);
      addRot(p, 'upper_arm_l', 28 * s1, 0, -8);
      addRot(p, 'forearm_l', -18 - 10 * Math.max(0, -s1), 0, 0);
      addRot(p, 'upper_arm_r', -28 * s1, 0, 8);
      addRot(p, 'forearm_r', -18 - 10 * Math.max(0, s1), 0, 0);
      addRot(p, 'thigh_l', -34 * s1, 0, 0);
      addRot(p, 'shin_l', 24 * Math.max(0, s1), 0, 0);
      addRot(p, 'thigh_r', 34 * s1, 0, 0);
      addRot(p, 'shin_r', 24 * Math.max(0, -s1), 0, 0);
      addRot(p, 'fx_ear_l', 10 * Math.abs(c1), 0, -6 * s1);
      addRot(p, 'fx_ear_r', 10 * Math.abs(c1), 0, 6 * s1);
      addRot(p, 'fx_tail_1', 6, 20 * s1, 0);
      addRot(p, 'fx_tail_2', 8, 22 * Math.sin(u * TAU - 0.6), 0);
      addRot(p, 'fx_foot_l', 12 * s1, 0, 0);
      addRot(p, 'fx_foot_r', -12 * s1, 0, 0);
      break;
    }
    case 'run': {
      p.pelvisDy = Math.abs(s1) * 0.048 - 0.015;
      addRot(p, 'pelvis', 10, 8 * s1, 6 * s1);
      addRot(p, 'spine', 10, -6 * s1, -3 * s1);
      addRot(p, 'chest', 8, -8 * s1, 0);
      addRot(p, 'head', -18, 4 * s1, -4 * s1);
      addRot(p, 'upper_arm_l', 50 * s1, 0, -14);
      addRot(p, 'forearm_l', -42 - 14 * Math.max(0, -s1), 0, 0);
      addRot(p, 'upper_arm_r', -50 * s1, 0, 14);
      addRot(p, 'forearm_r', -42 - 14 * Math.max(0, s1), 0, 0);
      addRot(p, 'thigh_l', -50 * s1, 0, 0);
      addRot(p, 'shin_l', 45 * Math.max(0, s1) + 10, 0, 0);
      addRot(p, 'thigh_r', 50 * s1, 0, 0);
      addRot(p, 'shin_r', 45 * Math.max(0, -s1) + 10, 0, 0);
      addRot(p, 'fx_ear_l', 22 + 8 * c2, 0, -10);
      addRot(p, 'fx_ear_r', 22 + 8 * c2, 0, 10);
      addRot(p, 'fx_tail_1', 14, 24 * s1, 0);
      addRot(p, 'fx_tail_2', 12, 24 * Math.sin(u * TAU - 0.8), 0);
      p.morph[5] = 0.15 * Math.max(0, -Math.abs(s1) + 0.5);
      p.morph[6] = 0.15 * Math.abs(s1);
      break;
    }
    case 'sprint': {
      p.pelvisDy = Math.abs(s1) * 0.06 - 0.025;
      addRot(p, 'pelvis', 18, 10 * s1, 8 * s1);
      addRot(p, 'spine', 14, -8 * s1, -4 * s1);
      addRot(p, 'chest', 12, -10 * s1, 0);
      addRot(p, 'head', -30, 5 * s1, -5 * s1);
      addRot(p, 'upper_arm_l', 62 * s1 + 12, 0, -22);
      addRot(p, 'forearm_l', -52, 0, 0);
      addRot(p, 'upper_arm_r', -62 * s1 + 12, 0, 22);
      addRot(p, 'forearm_r', -52, 0, 0);
      addRot(p, 'thigh_l', -62 * s1, 0, 0);
      addRot(p, 'shin_l', 62 * Math.max(0, s1) + 12, 0, 0);
      addRot(p, 'thigh_r', 62 * s1, 0, 0);
      addRot(p, 'shin_r', 62 * Math.max(0, -s1) + 12, 0, 0);
      addRot(p, 'fx_ear_l', 34 + 8 * c2, 0, -14);
      addRot(p, 'fx_ear_r', 34 + 8 * c2, 0, 14);
      addRot(p, 'fx_tail_1', 22, 28 * s1, 0);
      addRot(p, 'fx_tail_2', 18, 28 * Math.sin(u * TAU - 0.8), 0);
      p.morph[3] = 0.25; // determined open mouth
      p.morph[6] = 0.2 * Math.abs(s1);
      break;
    }
    case 'jump_start': {
      const crouch = strike(u, 0.0, 0.35, 0.65);
      const launch = smooth(clamp01((u - 0.45) / 0.55));
      p.pelvisDy = -0.075 * crouch + 0.08 * launch;
      addRot(p, 'pelvis', 14 * crouch - 10 * launch, 0, 0);
      addRot(p, 'spine', 10 * crouch - 8 * launch, 0, 0);
      addRot(p, 'chest', 8 * crouch - 8 * launch, 0, 0);
      addRot(p, 'head', -16 * crouch - 6 * launch, 0, 0);
      addRot(p, 'upper_arm_l', 25 * crouch - 55 * launch, 0, -25 * crouch - 35 * launch);
      addRot(p, 'forearm_l', -45 * crouch - 25 * launch, 0, 0);
      addRot(p, 'upper_arm_r', 25 * crouch - 55 * launch, 0, 25 * crouch + 35 * launch);
      addRot(p, 'forearm_r', -45 * crouch - 25 * launch, 0, 0);
      addRot(p, 'thigh_l', -50 * crouch + 15 * launch, 0, 0);
      addRot(p, 'shin_l', 70 * crouch, 0, 0);
      addRot(p, 'thigh_r', -50 * crouch + 15 * launch, 0, 0);
      addRot(p, 'shin_r', 70 * crouch, 0, 0);
      addRot(p, 'fx_ear_l', 20 * crouch - 22 * launch, 0, -10);
      addRot(p, 'fx_ear_r', 20 * crouch - 22 * launch, 0, 10);
      p.morph[5] = 0.7 * crouch;
      p.morph[6] = 0.65 * launch;
      break;
    }
    case 'jump_air': {
      const floatWave = s1;
      p.pelvisDy = 0.04 + 0.02 * floatWave;
      addRot(p, 'pelvis', -8 + 4 * floatWave, 0, 0);
      addRot(p, 'chest', -8, 0, 0);
      addRot(p, 'head', -8, 0, 3 * floatWave);
      addRot(p, 'upper_arm_l', -35, 0, -68 - 10 * floatWave);
      addRot(p, 'forearm_l', -25, 0, 0);
      addRot(p, 'upper_arm_r', -35, 0, 68 + 10 * floatWave);
      addRot(p, 'forearm_r', -25, 0, 0);
      addRot(p, 'thigh_l', -36 + 10 * floatWave, 0, -8);
      addRot(p, 'shin_l', 54, 0, 0);
      addRot(p, 'thigh_r', -36 - 10 * floatWave, 0, 8);
      addRot(p, 'shin_r', 54, 0, 0);
      addRot(p, 'fx_ear_l', -22 + 8 * floatWave, 0, -14);
      addRot(p, 'fx_ear_r', -22 + 8 * floatWave, 0, 14);
      addRot(p, 'fx_tail_1', -18, 12 * floatWave, 0);
      p.morph[6] = 0.35;
      break;
    }
    case 'land': {
      const impact = strike(u, 0.0, 0.30, 1.0);
      p.pelvisDy = -0.095 * impact;
      addRot(p, 'pelvis', 18 * impact, 0, 0);
      addRot(p, 'spine', 12 * impact, 0, 0);
      addRot(p, 'chest', 10 * impact, 0, 0);
      addRot(p, 'head', -20 * impact, 0, 0);
      addRot(p, 'upper_arm_l', 15 * impact, 0, -45 * impact - 6);
      addRot(p, 'forearm_l', -25 * impact, 0, 0);
      addRot(p, 'upper_arm_r', 15 * impact, 0, 45 * impact + 6);
      addRot(p, 'forearm_r', -25 * impact, 0, 0);
      addRot(p, 'thigh_l', -52 * impact, 0, -6 * impact);
      addRot(p, 'shin_l', 78 * impact, 0, 0);
      addRot(p, 'thigh_r', -52 * impact, 0, 6 * impact);
      addRot(p, 'shin_r', 78 * impact, 0, 0);
      addRot(p, 'fx_ear_l', 28 * impact, 0, -14 * impact);
      addRot(p, 'fx_ear_r', 28 * impact, 0, 14 * impact);
      addRot(p, 'fx_belly', 16 * impact, 0, 0);
      p.morph[0] = 0.5 * impact;
      p.morph[5] = 0.85 * impact;
      break;
    }

    // ── COMBAT & GRAB (12) ───────────────────────────────────────────────────
    case 'punch_l': {
      const wind = strike(u, 0.0, 0.25, 0.45);
      const hit = strike(u, 0.25, 0.52, 1.0);
      addRot(p, 'pelvis', 6 * hit, -18 * wind + 28 * hit, 0);
      addRot(p, 'spine', 4 * hit, -12 * wind + 18 * hit, 0);
      addRot(p, 'chest', 10 * hit, -14 * wind + 24 * hit, 0);
      addRot(p, 'head', -6 * hit, 16 * wind - 26 * hit, 0);
      addRot(p, 'upper_arm_l', 20 * wind - 95 * hit, 0, -28 * wind - 18 * hit);
      addRot(p, 'forearm_l', -75 * wind - 10 * hit, 0, 0);
      addRot(p, 'upper_arm_r', 24 * hit, 0, 18);
      addRot(p, 'forearm_r', -35, 0, 0);
      addRot(p, 'thigh_l', -18 * hit, 0, 0);
      addRot(p, 'thigh_r', 18 * hit, 0, 0);
      p.morph[3] = 0.45 * hit;
      break;
    }
    case 'punch_r': {
      const wind = strike(u, 0.0, 0.25, 0.45);
      const hit = strike(u, 0.25, 0.52, 1.0);
      addRot(p, 'pelvis', 6 * hit, 18 * wind - 28 * hit, 0);
      addRot(p, 'spine', 4 * hit, 12 * wind - 18 * hit, 0);
      addRot(p, 'chest', 10 * hit, 14 * wind - 24 * hit, 0);
      addRot(p, 'head', -6 * hit, -16 * wind + 26 * hit, 0);
      addRot(p, 'upper_arm_r', 20 * wind - 95 * hit, 0, 28 * wind + 18 * hit);
      addRot(p, 'forearm_r', -75 * wind - 10 * hit, 0, 0);
      addRot(p, 'upper_arm_l', 24 * hit, 0, -18);
      addRot(p, 'forearm_l', -35, 0, 0);
      addRot(p, 'thigh_r', -18 * hit, 0, 0);
      addRot(p, 'thigh_l', 18 * hit, 0, 0);
      p.morph[3] = 0.45 * hit;
      break;
    }
    case 'charge_punch': {
      const coil = strike(u, 0.0, 0.55, 0.65);
      const release = strike(u, 0.55, 0.72, 1.0);
      p.pelvisDy = -0.055 * coil;
      addRot(p, 'pelvis', -8 * coil + 16 * release, 28 * coil - 42 * release, 0);
      addRot(p, 'spine', -6 * coil + 14 * release, 20 * coil - 30 * release, 0);
      addRot(p, 'chest', -10 * coil + 18 * release, 24 * coil - 34 * release, 0);
      addRot(p, 'head', 8 * coil - 12 * release, -28 * coil + 40 * release, 0);
      addRot(p, 'upper_arm_r', 35 * coil - 110 * release, 0, 55 * coil + 20 * release);
      addRot(p, 'forearm_r', -95 * coil - 5 * release, 0, 0);
      addRot(p, 'upper_arm_l', -45 * coil + 40 * release, 0, -25);
      addRot(p, 'thigh_l', -28 * coil - 20 * release, 0, 0);
      addRot(p, 'shin_l', 35 * coil, 0, 0);
      addRot(p, 'thigh_r', 20 * coil + 28 * release, 0, 0);
      addRot(p, 'shin_r', 35 * coil, 0, 0);
      p.morph[5] = 0.4 * coil;
      p.morph[3] = 0.85 * release;
      break;
    }
    case 'headbutt': {
      const pull = strike(u, 0.0, 0.35, 0.55);
      const smash = strike(u, 0.40, 0.62, 1.0);
      p.pelvisDy = -0.03 * pull;
      addRot(p, 'pelvis', -14 * pull + 24 * smash, 0, 0);
      addRot(p, 'spine', -12 * pull + 22 * smash, 0, 0);
      addRot(p, 'chest', -16 * pull + 28 * smash, 0, 0);
      addRot(p, 'head', -22 * pull + 46 * smash, 0, 0);
      addRot(p, 'upper_arm_l', 30 * smash, 0, -28 * smash - 8);
      addRot(p, 'upper_arm_r', 30 * smash, 0, 28 * smash + 8);
      addRot(p, 'fx_ear_l', -20 * pull + 38 * smash, 0, -10);
      addRot(p, 'fx_ear_r', -20 * pull + 38 * smash, 0, 10);
      p.morph[4] = 0.7 * smash;
      break;
    }
    case 'kick': {
      const lift = strike(u, 0.0, 0.45, 1.0);
      const snap = strike(u, 0.25, 0.48, 0.82);
      p.pelvisDy = 0.02 * lift;
      addRot(p, 'pelvis', -18 * lift, -24 * lift, -14 * lift);
      addRot(p, 'spine', -10 * lift, 12 * lift, 8 * lift);
      addRot(p, 'chest', -8 * lift, 10 * lift, 8 * lift);
      addRot(p, 'head', 14 * lift, 10 * lift, 6 * lift);
      addRot(p, 'upper_arm_l', -25 * lift, 0, -45 * lift);
      addRot(p, 'upper_arm_r', 20 * lift, 0, 35 * lift);
      addRot(p, 'thigh_r', -88 * lift, 0, 14 * lift);
      addRot(p, 'shin_r', 65 * lift - 60 * snap, 0, 0);
      addRot(p, 'fx_foot_r', 38 * snap, 0, 0);
      addRot(p, 'thigh_l', 10 * lift, 0, 0);
      p.morph[3] = 0.4 * snap;
      break;
    }
    case 'dropkick': {
      const launch = strike(u, 0.0, 0.42, 0.88);
      p.pelvisDy = 0.16 * launch;
      addRot(p, 'pelvis', -68 * launch, 0, 8 * launch);
      addRot(p, 'spine', -14 * launch, 0, 0);
      addRot(p, 'chest', -10 * launch, 0, 0);
      addRot(p, 'head', 42 * launch, 0, 0);
      addRot(p, 'upper_arm_l', 35 * launch, 0, -55 * launch);
      addRot(p, 'upper_arm_r', 35 * launch, 0, 55 * launch);
      addRot(p, 'thigh_l', -35 * launch, 0, -8 * launch);
      addRot(p, 'shin_l', 10 * launch, 0, 0);
      addRot(p, 'fx_foot_l', 42 * launch, 0, 0);
      addRot(p, 'thigh_r', -35 * launch, 0, 8 * launch);
      addRot(p, 'shin_r', 10 * launch, 0, 0);
      addRot(p, 'fx_foot_r', 42 * launch, 0, 0);
      addRot(p, 'fx_ear_l', 32 * launch, 0, -15);
      addRot(p, 'fx_ear_r', 32 * launch, 0, 15);
      p.morph[4] = 0.65 * launch;
      p.morph[6] = 0.45 * launch;
      break;
    }
    case 'grab_reach_l': {
      const reach = 0.85 + 0.15 * s1;
      addRot(p, 'pelvis', 6, -12, 0);
      addRot(p, 'spine', 8, -10, 0);
      addRot(p, 'chest', 10, -14, 0);
      addRot(p, 'head', -10, 22, 0);
      addRot(p, 'upper_arm_l', -82 * reach, 14, -12);
      addRot(p, 'forearm_l', -24, 0, 0);
      addRot(p, 'upper_arm_r', 14, 0, 12);
      addRot(p, 'forearm_r', -22, 0, 0);
      break;
    }
    case 'grab_reach_r': {
      const reach = 0.85 + 0.15 * s1;
      addRot(p, 'pelvis', 6, 12, 0);
      addRot(p, 'spine', 8, 10, 0);
      addRot(p, 'chest', 10, 14, 0);
      addRot(p, 'head', -10, -22, 0);
      addRot(p, 'upper_arm_r', -82 * reach, -14, 12);
      addRot(p, 'forearm_r', -24, 0, 0);
      addRot(p, 'upper_arm_l', 14, 0, -12);
      addRot(p, 'forearm_l', -22, 0, 0);
      break;
    }
    case 'carry_overhead': {
      p.pelvisDy = Math.abs(s1) * 0.02 - 0.02;
      addRot(p, 'pelvis', -6, 0, 5 * s1);
      addRot(p, 'spine', -6, 0, -3 * s1);
      addRot(p, 'chest', -8, 0, 0);
      addRot(p, 'head', 10, 0, -3 * s1);
      addRot(p, 'upper_arm_l', -145, 0, -22);
      addRot(p, 'forearm_l', -28, 0, 0);
      addRot(p, 'upper_arm_r', -145, 0, 22);
      addRot(p, 'forearm_r', -28, 0, 0);
      addRot(p, 'thigh_l', -26 * s1, 0, -5);
      addRot(p, 'thigh_r', 26 * s1, 0, 5);
      p.morph[5] = 0.25;
      p.morph[4] = 0.35; // effort expression
      break;
    }
    case 'throw': {
      const heave = smooth(clamp01(u / 0.35));
      const snap = strike(u, 0.30, 0.55, 1.0);
      addRot(p, 'pelvis', -14 * (1 - snap) + 22 * snap, 0, 0);
      addRot(p, 'spine', -10 * (1 - snap) + 18 * snap, 0, 0);
      addRot(p, 'chest', -12 * (1 - snap) + 20 * snap, 0, 0);
      addRot(p, 'head', 8 * (1 - snap) - 18 * snap, 0, 0);
      const armPitch = lerp(-150 * heave, -45, snap);
      addRot(p, 'upper_arm_l', armPitch, 0, -16);
      addRot(p, 'forearm_l', -25 * (1 - snap), 0, 0);
      addRot(p, 'upper_arm_r', armPitch, 0, 16);
      addRot(p, 'forearm_r', -25 * (1 - snap), 0, 0);
      p.morph[3] = 0.6 * snap;
      break;
    }
    case 'hang': {
      const sway = s1;
      addRot(p, 'pelvis', 10, 4 * sway, 5 * sway);
      addRot(p, 'spine', 8, 0, -3 * sway);
      addRot(p, 'chest', 6, 0, 0);
      addRot(p, 'head', -22, 10 * sway, 0);
      addRot(p, 'upper_arm_l', -152, 0, -18);
      addRot(p, 'forearm_l', -18, 0, 0);
      addRot(p, 'upper_arm_r', -152, 0, 18);
      addRot(p, 'forearm_r', -18, 0, 0);
      addRot(p, 'thigh_l', 12 + 16 * sway, 0, 0);
      addRot(p, 'shin_l', 28 + 14 * Math.max(0, sway), 0, 0);
      addRot(p, 'thigh_r', 12 - 16 * sway, 0, 0);
      addRot(p, 'shin_r', 28 + 14 * Math.max(0, -sway), 0, 0);
      p.morph[4] = 0.55;
      break;
    }
    case 'climb': {
      const t = smooth(u);
      p.pelvisDy = 0.14 * t;
      addRot(p, 'pelvis', 34 * (1 - t), 0, 0);
      addRot(p, 'spine', 16 * (1 - t), 0, 0);
      addRot(p, 'chest', 16 * (1 - t), 0, 0);
      addRot(p, 'head', -24 * (1 - t), 0, 0);
      addRot(p, 'upper_arm_l', lerp(-145, 25, t), 0, -18);
      addRot(p, 'forearm_l', lerp(-25, -45, Math.sin(t * Math.PI)), 0, 0);
      addRot(p, 'upper_arm_r', lerp(-145, 25, t), 0, 18);
      addRot(p, 'forearm_r', lerp(-25, -45, Math.sin(t * Math.PI)), 0, 0);
      addRot(p, 'thigh_l', -58 * Math.sin(t * Math.PI), 0, 0);
      addRot(p, 'shin_l', 72 * Math.sin(t * Math.PI), 0, 0);
      addRot(p, 'thigh_r', -42 * Math.sin(t * Math.PI), 0, 0);
      addRot(p, 'shin_r', 58 * Math.sin(t * Math.PI), 0, 0);
      p.morph[4] = 0.45 * (1 - t);
      break;
    }

    // ── HIT / KO / RECOVERY (6) ──────────────────────────────────────────────
    case 'stunned_loop': {
      p.pelvisDy = -0.025 + 0.012 * s2;
      addRot(p, 'pelvis', 8 + 4 * c1, 10 * s1, 12 * s1);
      addRot(p, 'spine', 6, -8 * s1, 8 * c1);
      addRot(p, 'chest', 6, -8 * s1, 8 * s1);
      addRot(p, 'head', 14 + 8 * s2, 16 * c1, -18 * s1);
      addRot(p, 'upper_arm_l', 12, 0, -28 - 12 * s1);
      addRot(p, 'forearm_l', -18, 0, 0);
      addRot(p, 'upper_arm_r', 12, 0, 28 - 12 * s1);
      addRot(p, 'forearm_r', -18, 0, 0);
      addRot(p, 'thigh_l', -10, 0, -8 * s1);
      addRot(p, 'shin_l', 18, 0, 0);
      addRot(p, 'thigh_r', -10, 0, 8 * s1);
      addRot(p, 'shin_r', 18, 0, 0);
      addRot(p, 'fx_ear_l', 24 + 10 * s2, 0, -18);
      addRot(p, 'fx_ear_r', 24 - 10 * s2, 0, 18);
      p.morph[1] = 0.85; // eyes_x
      p.morph[4] = 0.70; // mouth_ouch
      break;
    }
    case 'ko_sleep': {
      const breathe = 0.5 - 0.5 * c1;
      p.pelvisDy = -0.14;
      addRot(p, 'pelvis', 78, 0, 8);
      addRot(p, 'spine', 8 + 3 * breathe, 0, 0);
      addRot(p, 'chest', 10 + 4 * breathe, 0, 0);
      addRot(p, 'head', 16, 12, -14);
      addRot(p, 'upper_arm_l', -18, 0, -52);
      addRot(p, 'forearm_l', -12, 0, 0);
      addRot(p, 'upper_arm_r', -12, 0, 56);
      addRot(p, 'forearm_r', -14, 0, 0);
      addRot(p, 'thigh_l', 8, 0, -14);
      addRot(p, 'shin_l', 16, 0, 0);
      addRot(p, 'thigh_r', 12, 0, 18);
      addRot(p, 'shin_r', 12, 0, 0);
      p.morph[1] = 1.0; // full X_X dizzy eyes!
      p.morph[4] = 0.5 + 0.35 * breathe; // mouth_ouch snoring
      break;
    }
    case 'get_up_front': {
      const t = smooth(u);
      p.pelvisDy = lerp(-0.14, 0.0, t);
      addRot(p, 'pelvis', lerp(82, 0, t), 0, 0);
      addRot(p, 'spine', lerp(12, 0, t), 0, 0);
      addRot(p, 'chest', lerp(-18, 0, t), 0, 0);
      addRot(p, 'head', lerp(-35, 0, t), 0, 0);
      addRot(p, 'upper_arm_l', lerp(-85, 0, t), 0, lerp(-35, -6, t));
      addRot(p, 'forearm_l', lerp(-40, -12, t), 0, 0);
      addRot(p, 'upper_arm_r', lerp(-85, 0, t), 0, lerp(35, 6, t));
      addRot(p, 'forearm_r', lerp(-40, -12, t), 0, 0);
      addRot(p, 'thigh_l', -45 * Math.sin(t * Math.PI), 0, 0);
      addRot(p, 'shin_l', 60 * Math.sin(t * Math.PI), 0, 0);
      addRot(p, 'thigh_r', -45 * Math.sin(t * Math.PI), 0, 0);
      addRot(p, 'shin_r', 60 * Math.sin(t * Math.PI), 0, 0);
      p.morph[5] = 0.3 * Math.sin(t * Math.PI);
      break;
    }
    case 'get_up_back': {
      const t = smooth(u);
      p.pelvisDy = lerp(-0.14, 0.0, t);
      addRot(p, 'pelvis', lerp(-82, 0, t), 0, 0);
      addRot(p, 'spine', lerp(24 * Math.sin(t * Math.PI), 0, t), 0, 0);
      addRot(p, 'chest', lerp(28 * Math.sin(t * Math.PI), 0, t), 0, 0);
      addRot(p, 'head', lerp(35, 0, t), 0, 0);
      addRot(p, 'upper_arm_l', lerp(-60, 0, t), 0, lerp(-28, -6, t));
      addRot(p, 'upper_arm_r', lerp(-60, 0, t), 0, lerp(28, 6, t));
      addRot(p, 'thigh_l', -55 * Math.sin(t * Math.PI), 0, 0);
      addRot(p, 'shin_l', 70 * Math.sin(t * Math.PI), 0, 0);
      addRot(p, 'thigh_r', -55 * Math.sin(t * Math.PI), 0, 0);
      addRot(p, 'shin_r', 70 * Math.sin(t * Math.PI), 0, 0);
      break;
    }
    case 'wake_up_other': {
      const shake = Math.sin(u * TAU * 3);
      p.pelvisDy = -0.04;
      addRot(p, 'pelvis', 24, 6 * shake, 0);
      addRot(p, 'spine', 16, 8 * shake, 0);
      addRot(p, 'chest', 18, 10 * shake, 0);
      addRot(p, 'head', -20, -10 * shake, 8 * shake);
      addRot(p, 'upper_arm_l', -78 + 18 * shake, 16, -10);
      addRot(p, 'forearm_l', -30, 0, 0);
      addRot(p, 'upper_arm_r', -78 - 18 * shake, -16, 10);
      addRot(p, 'forearm_r', -30, 0, 0);
      addRot(p, 'thigh_l', -24, 0, 0);
      addRot(p, 'shin_l', 35, 0, 0);
      addRot(p, 'thigh_r', -24, 0, 0);
      addRot(p, 'shin_r', 35, 0, 0);
      p.morph[3] = 0.6;
      break;
    }
    case 'ghost_float': {
      p.pelvisDy = 0.14 + 0.055 * s1;
      addRot(p, 'pelvis', 12 + 5 * c1, 0, 6 * s1);
      addRot(p, 'spine', 6, 0, -4 * s1);
      addRot(p, 'chest', 8, 0, -4 * s1);
      addRot(p, 'head', -12, 8 * s1, -6 * s1);
      addRot(p, 'upper_arm_l', -65 + 10 * c1, 0, -24);
      addRot(p, 'forearm_l', 25, 0, 0);
      addRot(p, 'upper_arm_r', -65 - 10 * c1, 0, 24);
      addRot(p, 'forearm_r', 25, 0, 0);
      addRot(p, 'thigh_l', 22 + 8 * s1, 0, -5);
      addRot(p, 'thigh_r', 22 - 8 * s1, 0, 5);
      addRot(p, 'fx_ear_l', -18 + 10 * s1, 0, -14);
      addRot(p, 'fx_ear_r', -18 + 10 * s1, 0, 14);
      p.morph[3] = 0.7; // spooky 'O' ghost mouth
      break;
    }

    // ── VICTORY & EMOTES (3 + 6) ─────────────────────────────────────────────
    case 'celebrate_1': {
      const hop = Math.abs(s1);
      p.pelvisDy = 0.11 * hop - 0.015 * (1 - hop);
      addRot(p, 'pelvis', -8 * hop, 0, 5 * c1);
      addRot(p, 'spine', -6 * hop, 0, -4 * c1);
      addRot(p, 'chest', -8 * hop, 0, 0);
      addRot(p, 'head', -10 * hop, 10 * s1, 6 * c1);
      addRot(p, 'upper_arm_l', -20, 0, -110 - 25 * hop);
      addRot(p, 'forearm_l', -15, 0, 0);
      addRot(p, 'upper_arm_r', -20, 0, 110 + 25 * hop);
      addRot(p, 'forearm_r', -15, 0, 0);
      addRot(p, 'thigh_l', 18 * hop, 0, -8);
      addRot(p, 'shin_l', 28 * hop, 0, 0);
      addRot(p, 'thigh_r', 18 * hop, 0, 8);
      addRot(p, 'shin_r', 28 * hop, 0, 0);
      addRot(p, 'fx_ear_l', -18 * hop, 0, -12);
      addRot(p, 'fx_ear_r', -18 * hop, 0, 12);
      p.morph[2] = 1.0; // eyes_happy
      p.morph[3] = 0.75; // mouth_open smile
      p.morph[6] = 0.35 * hop;
      break;
    }
    case 'celebrate_2': {
      p.pelvisDy = Math.abs(s2) * 0.035;
      addRot(p, 'pelvis', 0, 18 * s1, 14 * s1);
      addRot(p, 'spine', 0, -12 * s1, -10 * s1);
      addRot(p, 'chest', -6, -14 * s1, -8 * s1);
      addRot(p, 'head', 4, 14 * s1, 10 * s1);
      addRot(p, 'upper_arm_l', -45 * Math.max(0, s1), 0, -70 - 45 * s1);
      addRot(p, 'forearm_l', -35 * Math.max(0, s1), 0, 0);
      addRot(p, 'upper_arm_r', -45 * Math.max(0, -s1), 0, 70 - 45 * s1);
      addRot(p, 'forearm_r', -35 * Math.max(0, -s1), 0, 0);
      addRot(p, 'thigh_l', -20 * Math.max(0, s1), 0, -8);
      addRot(p, 'shin_l', 25 * Math.max(0, s1), 0, 0);
      addRot(p, 'thigh_r', -20 * Math.max(0, -s1), 0, 8);
      addRot(p, 'shin_r', 25 * Math.max(0, -s1), 0, 0);
      addRot(p, 'fx_tail_1', 0, 28 * s2, 0);
      p.morph[2] = 1.0;
      p.morph[3] = 0.5;
      break;
    }
    case 'celebrate_3': {
      const salute = strike(u, 0.08, 0.45, 0.92);
      p.pelvisDy = 0.02 * salute;
      addRot(p, 'pelvis', -6 * salute, -10 * salute, 0);
      addRot(p, 'chest', -10 * salute, 0, 0);
      addRot(p, 'head', -8 * salute, 8 * salute, -6 * salute);
      addRot(p, 'upper_arm_r', -55 * salute, 0, 95 * salute + 8);
      addRot(p, 'forearm_r', -95 * salute, 0, 0);
      addRot(p, 'upper_arm_l', 10, 0, -14);
      p.morph[2] = 1.0;
      p.morph[3] = 0.45 * salute;
      break;
    }
    case 'emote_1': {
      // Friendly big paw wave
      const raise = strike(u, 0.0, 0.25, 0.95);
      const wave = Math.sin(u * TAU * 3);
      addRot(p, 'pelvis', 0, 6 * raise, -5 * raise);
      addRot(p, 'chest', -4 * raise, 8 * raise, -4 * raise);
      addRot(p, 'head', -6 * raise, -10 * raise, 10 * raise);
      addRot(p, 'upper_arm_r', -24 * raise, 0, 128 * raise + 16 * wave * raise);
      addRot(p, 'forearm_r', -20 * raise, 0, 22 * wave * raise);
      addRot(p, 'upper_arm_l', 6, 0, -10);
      p.morph[2] = raise;
      p.morph[3] = 0.55 * raise;
      break;
    }
    case 'emote_2': {
      // Happy bouncy clap
      const clap = 0.5 - 0.5 * Math.cos(u * TAU * 2);
      p.pelvisDy = 0.03 * clap;
      addRot(p, 'chest', 6 * clap, 0, 4 * s1);
      addRot(p, 'head', -4, 0, -6 * s1);
      addRot(p, 'upper_arm_l', -65, 22 * clap, -24 + 20 * clap);
      addRot(p, 'forearm_l', -50 - 20 * clap, 0, 0);
      addRot(p, 'upper_arm_r', -65, -22 * clap, 24 - 20 * clap);
      addRot(p, 'forearm_r', -50 - 20 * clap, 0, 0);
      p.morph[2] = 1.0;
      p.morph[3] = 0.4;
      break;
    }
    case 'emote_3': {
      // Cheeky taunt hip wiggle
      const wiggle = Math.sin(u * TAU * 2);
      p.pelvisDy = -0.02;
      addRot(p, 'pelvis', -8, 16 * wiggle, 16 * wiggle);
      addRot(p, 'spine', 8, -12 * wiggle, -10 * wiggle);
      addRot(p, 'chest', 10, -14 * wiggle, -10 * wiggle);
      addRot(p, 'head', -14, 16 * wiggle, 12 * wiggle);
      addRot(p, 'upper_arm_l', 15, 0, -35);
      addRot(p, 'forearm_l', -70, 0, 0);
      addRot(p, 'upper_arm_r', 15, 0, 35);
      addRot(p, 'forearm_r', -70, 0, 0);
      addRot(p, 'fx_tail_1', 12, 32 * wiggle, 0);
      p.morph[2] = 0.6;
      break;
    }
    case 'emote_4': {
      // Sleepy rub eyes & big stretch
      const k = strike(u, 0.05, 0.5, 0.95);
      p.pelvisDy = -0.03 * k;
      addRot(p, 'chest', 8 * k, 0, 0);
      addRot(p, 'head', 14 * k, 0, 10 * s1 * k);
      addRot(p, 'upper_arm_l', -90 * k, 20 * k, -14);
      addRot(p, 'forearm_l', -85 * k, 0, 0);
      addRot(p, 'upper_arm_r', -90 * k, -20 * k, 14);
      addRot(p, 'forearm_r', -85 * k, 0, 0);
      p.morph[0] = 0.9 * k;
      p.morph[3] = 0.65 * k;
      break;
    }
    case 'emote_5': {
      // Hype 360 spin hop!
      const spin = smooth(u);
      const jump = Math.sin(u * Math.PI);
      p.pelvisDy = 0.18 * jump;
      addRot(p, 'pelvis', -8 * jump, 360 * spin, 0);
      addRot(p, 'upper_arm_l', -25 * jump, 0, -90 * jump - 10);
      addRot(p, 'upper_arm_r', -25 * jump, 0, 90 * jump + 10);
      addRot(p, 'thigh_l', -25 * jump, 0, 0);
      addRot(p, 'shin_l', 45 * jump, 0, 0);
      addRot(p, 'thigh_r', -25 * jump, 0, 0);
      addRot(p, 'shin_r', 45 * jump, 0, 0);
      p.morph[2] = 1.0;
      p.morph[6] = 0.4 * jump;
      break;
    }
    case 'emote_6': {
      // Heart / GG Bow
      const bow = strike(u, 0.05, 0.45, 0.95);
      p.pelvisDy = -0.025 * bow;
      addRot(p, 'pelvis', 24 * bow, 0, 0);
      addRot(p, 'spine', 18 * bow, 0, 0);
      addRot(p, 'chest', 18 * bow, 0, 0);
      addRot(p, 'head', 12 * bow, 0, 0);
      addRot(p, 'upper_arm_l', -115 * bow, 0, -45 * bow);
      addRot(p, 'forearm_l', -70 * bow, 0, 0);
      addRot(p, 'upper_arm_r', -115 * bow, 0, 45 * bow);
      addRot(p, 'forearm_r', -70 * bow, 0, 0);
      p.morph[2] = bow;
      break;
    }

    // ── SPECIES SIGNATURE SKILLS ──────────────────────────────────────────────
    case 'skill_bo': {
      // Bo Corgi Belly-Bounce Shockwave Slam
      const wind = strike(u, 0.0, 0.30, 0.48);
      const slam = strike(u, 0.35, 0.58, 1.0);
      p.pelvisDy = 0.14 * wind - 0.09 * slam;
      addRot(p, 'pelvis', -18 * wind + 28 * slam, 0, 0);
      addRot(p, 'spine', -12 * wind + 20 * slam, 0, 0);
      addRot(p, 'chest', -10 * wind + 16 * slam, 0, 0);
      addRot(p, 'head', -14 * slam, 0, 0);
      addRot(p, 'upper_arm_l', -45 * wind + 20 * slam, 0, -55 * slam - 15);
      addRot(p, 'upper_arm_r', -45 * wind + 20 * slam, 0, 55 * slam + 15);
      addRot(p, 'fx_belly', 25 * slam, 0, 0);
      p.morph[5] = 0.85 * slam;
      p.morph[6] = 0.55 * wind;
      p.morph[3] = 0.6 * slam;
      break;
    }
    case 'skill_miu': {
      // Miu Cat Aero-Pounce Dash
      const crouch = strike(u, 0.0, 0.25, 0.42);
      const pounce = strike(u, 0.30, 0.58, 1.0);
      p.pelvisDy = -0.07 * crouch + 0.12 * pounce;
      addRot(p, 'pelvis', 24 * crouch + 32 * pounce, 0, 0);
      addRot(p, 'spine', 14 * crouch + 14 * pounce, 0, 0);
      addRot(p, 'head', -22 * crouch - 32 * pounce, 0, 0);
      addRot(p, 'upper_arm_l', -95 * pounce, 0, -24);
      addRot(p, 'upper_arm_r', -95 * pounce, 0, 24);
      addRot(p, 'thigh_l', -45 * crouch + 35 * pounce, 0, 0);
      addRot(p, 'thigh_r', -45 * crouch + 35 * pounce, 0, 0);
      addRot(p, 'fx_tail_1', -20 * pounce, 0, 0);
      p.morph[6] = 0.5 * pounce;
      break;
    }
    case 'skill_mochi': {
      // Mochi High Spring Bunny Hop
      const coil = strike(u, 0.0, 0.24, 0.40);
      const soar = strike(u, 0.28, 0.55, 0.96);
      p.pelvisDy = -0.09 * coil + 0.24 * soar;
      addRot(p, 'pelvis', 18 * coil - 14 * soar, 0, 0);
      addRot(p, 'head', -12 * soar, 0, 0);
      addRot(p, 'upper_arm_l', -45 * soar, 0, -85 * soar - 8);
      addRot(p, 'upper_arm_r', -45 * soar, 0, 85 * soar + 8);
      addRot(p, 'thigh_l', -58 * coil + 24 * soar, 0, 0);
      addRot(p, 'shin_l', 82 * coil, 0, 0);
      addRot(p, 'thigh_r', -58 * coil + 24 * soar, 0, 0);
      addRot(p, 'shin_r', 82 * coil, 0, 0);
      addRot(p, 'fx_ear_l', 25 * coil - 35 * soar, 0, -16);
      addRot(p, 'fx_ear_r', 25 * coil - 35 * soar, 0, 16);
      p.morph[5] = 0.75 * coil;
      p.morph[6] = 0.85 * soar;
      p.morph[2] = soar;
      break;
    }
    case 'skill_bep': {
      // Bep Sonic Quack Chest-Puff Shout
      const inhale = strike(u, 0.0, 0.30, 0.48);
      const quack = strike(u, 0.35, 0.62, 1.0);
      p.pelvisDy = -0.04 * inhale + 0.04 * quack;
      addRot(p, 'pelvis', 10 * inhale - 16 * quack, 0, 0);
      addRot(p, 'chest', 14 * inhale - 24 * quack, 0, 0);
      addRot(p, 'head', 14 * inhale - 30 * quack, 0, 0);
      addRot(p, 'upper_arm_l', -15, 0, -80 * quack - 18);
      addRot(p, 'upper_arm_r', -15, 0, 80 * quack + 18);
      p.morph[3] = 1.0 * quack; // wide open duck bill!
      p.morph[5] = 0.35 * quack;
      break;
    }
    case 'skill_com': {
      // Com Frog Cheek-Puff Magnet Gulp
      const puff = strike(u, 0.0, 0.45, 0.95);
      p.pelvisDy = -0.045 * puff;
      addRot(p, 'pelvis', 14 * puff, 0, 0);
      addRot(p, 'chest', 12 * puff, 0, 0);
      addRot(p, 'head', -18 * puff, 0, 0);
      addRot(p, 'upper_arm_l', -55 * puff, 20 * puff, -25);
      addRot(p, 'upper_arm_r', -55 * puff, -20 * puff, 25);
      addRot(p, 'fx_cheek_l', 0, -25 * puff, -18 * puff);
      addRot(p, 'fx_cheek_r', 0, 25 * puff, 18 * puff);
      p.morph[3] = 0.95 * puff;
      p.morph[5] = 0.45 * puff;
      break;
    }
    case 'skill_bong': {
      // Bong Red Panda Bear-Hug Pull
      const open = strike(u, 0.0, 0.35, 0.55);
      const hug = strike(u, 0.42, 0.72, 1.0);
      addRot(p, 'pelvis', -8 * open + 14 * hug, 0, 0);
      addRot(p, 'chest', -12 * open + 18 * hug, 0, 0);
      addRot(p, 'upper_arm_l', -75, -38 * open + 52 * hug, -40 * open);
      addRot(p, 'forearm_l', -45 * hug, 0, 0);
      addRot(p, 'upper_arm_r', -75, 38 * open - 52 * hug, 40 * open);
      addRot(p, 'forearm_r', -45 * hug, 0, 0);
      addRot(p, 'fx_tail_1', 12, 26 * s1, 0);
      p.morph[2] = 0.7 * hug;
      break;
    }
    case 'skill_hatde': {
      // Hatde Zen Capybara Head-Nod Yuzu Drop
      const nod = strike(u, 0.0, 0.45, 0.92);
      p.pelvisDy = -0.03 * nod;
      addRot(p, 'spine', 10 * nod, 0, 0);
      addRot(p, 'chest', 12 * nod, 0, 0);
      addRot(p, 'head', 26 * nod, 0, 0);
      addRot(p, 'fx_species_crown', 28 * nod, 20 * s1, 0);
      addRot(p, 'upper_arm_l', -18 * nod, 0, -25 * nod - 6);
      addRot(p, 'upper_arm_r', -18 * nod, 0, 25 * nod + 6);
      p.morph[0] = 0.85 * nod; // serene blink
      break;
    }
    case 'skill_bu': {
      // Bu Dino Tail-Whip & Ground Stomp
      const wind = strike(u, 0.0, 0.30, 0.48);
      const stomp = strike(u, 0.36, 0.65, 1.0);
      p.pelvisDy = 0.08 * wind - 0.095 * stomp;
      addRot(p, 'pelvis', -10 * wind + 20 * stomp, -30 * wind + 45 * stomp, 0);
      addRot(p, 'spine', 14 * stomp, 20 * stomp, 0);
      addRot(p, 'chest', 16 * stomp, 22 * stomp, 0);
      addRot(p, 'head', -16 * stomp, -28 * stomp, 0);
      addRot(p, 'thigh_r', -55 * wind + 20 * stomp, 0, 0);
      addRot(p, 'shin_r', 45 * wind, 0, 0);
      addRot(p, 'upper_arm_l', -30, 0, -48 * stomp - 10);
      addRot(p, 'upper_arm_r', -30, 0, 48 * stomp + 10);
      addRot(p, 'fx_tail_1', 15 * stomp, -36 * wind + 54 * stomp, 0);
      addRot(p, 'fx_tail_2', 12 * stomp, -28 * wind + 42 * stomp, 0);
      p.morph[3] = 0.85 * stomp;
      p.morph[5] = 0.75 * stomp;
      break;
    }
    case 'skill_bang': {
      const glide = strike(u, 0.08, 0.46, 0.94);
      p.pelvisDy = -0.035 * (1 - glide) + 0.06 * glide;
      addRot(p, 'pelvis', 18 - 24 * glide, 0, 0);
      addRot(p, 'spine', 10 - 12 * glide, 0, 0);
      addRot(p, 'chest', 10 - 14 * glide, 0, 0);
      addRot(p, 'head', -12 - 12 * glide, 0, 0);
      addRot(p, 'upper_arm_l', -18 - 24 * glide, 0, -44 - 10 * s1);
      addRot(p, 'upper_arm_r', -18 - 24 * glide, 0, 44 + 10 * s1);
      addRot(p, 'thigh_l', -28 + 20 * glide, 0, 0);
      addRot(p, 'thigh_r', -28 + 20 * glide, 0, 0);
      p.morph[5] = 0.45 * (1 - glide);
      p.morph[6] = 0.30 * glide;
      break;
    }
    case 'skill_suong': {
      const gather = strike(u, 0.0, 0.35, 0.50);
      const burst = strike(u, 0.40, 0.64, 1.0);
      p.pelvisDy = -0.045 * gather + 0.035 * burst;
      addRot(p, 'pelvis', 8 * gather - 12 * burst, 0, 0);
      addRot(p, 'chest', -12 * gather + 18 * burst, 0, 0);
      addRot(p, 'head', 10 * gather - 18 * burst, 0, 0);
      addRot(p, 'upper_arm_l', -40 * gather - 58 * burst, 0, -18 - 48 * burst);
      addRot(p, 'upper_arm_r', -40 * gather - 58 * burst, 0, 18 + 48 * burst);
      addRot(p, 'fx_ear_l', 10 * burst, 0, -18 * burst);
      addRot(p, 'fx_ear_r', 10 * burst, 0, 18 * burst);
      addRot(p, 'fx_tail_1', 18 * burst, 22 * s1, 0);
      addRot(p, 'fx_tail_2', 24 * burst, 28 * s1, 0);
      p.morph[3] = 0.55 * burst;
      p.morph[6] = 0.25 * burst;
      break;
    }
    case 'skill_gai': {
      const curl = strike(u, 0.0, 0.32, 0.48);
      const flare = strike(u, 0.38, 0.62, 1.0);
      p.pelvisDy = -0.06 * curl + 0.025 * flare;
      addRot(p, 'pelvis', 20 * curl - 10 * flare, 0, 0);
      addRot(p, 'spine', 16 * curl - 14 * flare, 0, 0);
      addRot(p, 'chest', 12 * curl - 20 * flare, 0, 0);
      addRot(p, 'head', 12 * curl - 14 * flare, 0, 0);
      addRot(p, 'upper_arm_l', -18 * curl - 68 * flare, 0, -18 - 26 * flare);
      addRot(p, 'upper_arm_r', -18 * curl - 68 * flare, 0, 18 + 26 * flare);
      addRot(p, 'fx_cheek_l', 0, -10 * flare, -12 * flare);
      addRot(p, 'fx_cheek_r', 0, 10 * flare, 12 * flare);
      p.morph[5] = 0.48 * curl;
      p.morph[3] = 0.35 * flare;
      break;
    }
    case 'skill_bot': {
      const inhale = strike(u, 0.0, 0.34, 0.52);
      const pop = strike(u, 0.42, 0.66, 1.0);
      p.pelvisDy = -0.055 * inhale + 0.07 * pop;
      addRot(p, 'pelvis', 8 * inhale - 10 * pop, 0, 0);
      addRot(p, 'spine', -8 * inhale + 12 * pop, 0, 0);
      addRot(p, 'chest', -14 * inhale + 20 * pop, 0, 0);
      addRot(p, 'head', -8 * inhale - 10 * pop, 0, 0);
      addRot(p, 'upper_arm_l', -22 * inhale - 55 * pop, 0, -72 * pop);
      addRot(p, 'upper_arm_r', -22 * inhale - 55 * pop, 0, 72 * pop);
      p.morph[3] = 0.8 * pop;
      p.morph[5] = 0.35 * pop;
      p.morph[6] = 0.28 * pop;
      break;
    }
    case 'skill_li': {
      const coil = strike(u, 0.0, 0.25, 0.42);
      const dash = strike(u, 0.32, 0.58, 1.0);
      p.pelvisDy = -0.055 * coil + 0.08 * dash;
      addRot(p, 'pelvis', 18 * coil + 20 * dash, 0, 0);
      addRot(p, 'spine', 12 * coil + 12 * dash, 0, 0);
      addRot(p, 'chest', 8 * coil + 10 * dash, 0, 0);
      addRot(p, 'head', -16 * dash, 0, 0);
      addRot(p, 'upper_arm_l', -72 * dash, 0, -16);
      addRot(p, 'upper_arm_r', -72 * dash, 0, 16);
      addRot(p, 'thigh_l', -34 * coil + 28 * dash, 0, 0);
      addRot(p, 'thigh_r', -34 * coil + 28 * dash, 0, 0);
      addRot(p, 'fx_tail_1', -22 * dash, 16 * s1, 0);
      addRot(p, 'fx_tail_2', -32 * dash, 22 * s1, 0);
      p.morph[6] = 0.42 * dash;
      break;
    }
    case 'skill_mai': {
      const tuck = strike(u, 0.0, 0.32, 0.48);
      const bash = strike(u, 0.38, 0.62, 1.0);
      p.pelvisDy = -0.075 * tuck - 0.06 * bash;
      addRot(p, 'pelvis', 24 * tuck - 18 * bash, 0, 0);
      addRot(p, 'spine', 16 * tuck - 12 * bash, 0, 0);
      addRot(p, 'chest', 18 * tuck - 20 * bash, 0, 0);
      addRot(p, 'head', 20 * tuck - 22 * bash, 0, 0);
      addRot(p, 'upper_arm_l', -22 * tuck - 34 * bash, 0, -24 - 18 * bash);
      addRot(p, 'upper_arm_r', -22 * tuck - 34 * bash, 0, 24 + 18 * bash);
      addRot(p, 'thigh_l', -32 * tuck + 14 * bash, 0, 0);
      addRot(p, 'thigh_r', -32 * tuck + 14 * bash, 0, 0);
      p.morph[5] = 0.72 * tuck + 0.35 * bash;
      p.morph[4] = 0.3 * bash;
      break;
    }
    default:
      break;
  }

  return p;
}

/**
 * Canonical clip specs (49 clips after species expansion + 9 legacy aliases).
 */
export const CANONICAL_CLIP_SPECS = [
  // Locomotion (8)
  { name: 'idle', frames: 60, loop: true },
  { name: 'idle_bored', frames: 90, loop: true },
  { name: 'walk', frames: 24, loop: true },
  { name: 'run', frames: 18, loop: true },
  { name: 'sprint', frames: 14, loop: true },
  { name: 'jump_start', frames: 10, loop: false },
  { name: 'jump_air', frames: 20, loop: true },
  { name: 'land', frames: 12, loop: false },
  // Combat & Grab (12)
  { name: 'punch_l', frames: 15, loop: false },
  { name: 'punch_r', frames: 15, loop: false },
  { name: 'charge_punch', frames: 30, loop: false },
  { name: 'headbutt', frames: 18, loop: false },
  { name: 'kick', frames: 18, loop: false },
  { name: 'dropkick', frames: 24, loop: false },
  { name: 'grab_reach_l', frames: 16, loop: true },
  { name: 'grab_reach_r', frames: 16, loop: true },
  { name: 'carry_overhead', frames: 24, loop: true },
  { name: 'throw', frames: 16, loop: false },
  { name: 'hang', frames: 24, loop: true },
  { name: 'climb', frames: 22, loop: false },
  // Hit / KO / Recovery (6)
  { name: 'stunned_loop', frames: 24, loop: true },
  { name: 'ko_sleep', frames: 30, loop: true },
  { name: 'get_up_front', frames: 24, loop: false },
  { name: 'get_up_back', frames: 24, loop: false },
  { name: 'wake_up_other', frames: 20, loop: false },
  { name: 'ghost_float', frames: 36, loop: true },
  // Victory / Celebrate (3)
  { name: 'celebrate_1', frames: 36, loop: true },
  { name: 'celebrate_2', frames: 36, loop: true },
  { name: 'celebrate_3', frames: 36, loop: true },
  // Emotes (6)
  { name: 'emote_1', frames: 30, loop: false },
  { name: 'emote_2', frames: 30, loop: true },
  { name: 'emote_3', frames: 30, loop: true },
  { name: 'emote_4', frames: 36, loop: false },
  { name: 'emote_5', frames: 30, loop: false },
  { name: 'emote_6', frames: 30, loop: false },
  // Species Skills (14)
  { name: 'skill_bo', frames: 24, loop: false },
  { name: 'skill_miu', frames: 20, loop: false },
  { name: 'skill_mochi', frames: 24, loop: false },
  { name: 'skill_bep', frames: 24, loop: false },
  { name: 'skill_com', frames: 22, loop: false },
  { name: 'skill_bong', frames: 24, loop: false },
  { name: 'skill_hatde', frames: 30, loop: false },
  { name: 'skill_bu', frames: 26, loop: false },
  { name: 'skill_bang', frames: 24, loop: false },
  { name: 'skill_suong', frames: 26, loop: false },
  { name: 'skill_gai', frames: 24, loop: false },
  { name: 'skill_bot', frames: 24, loop: false },
  { name: 'skill_li', frames: 24, loop: false },
  { name: 'skill_mai', frames: 24, loop: false },
];

/** Legacy clip aliases for backwards compatibility with existing PlushieAnimationController. */
export const LEGACY_ALIAS_MAP = (speciesId) => ({
  jump: 'jump_air',
  slap: 'punch_r',
  grab: 'grab_reach_r',
  stunned: 'stunned_loop',
  celebrate: 'celebrate_1',
  ledge_hang: 'hang',
  ledge_climb: 'climb',
  ghost: 'ghost_float',
  skill: `skill_${speciesId}`,
});

export const TIER1_PARENT_INDEX = [-1, 0, 1, 2, 2, 4, 2, 6, 0, 8, 0, 10];

export const CHIBI_TIER2_11_BONES = [
  'fx_ear_l',
  'fx_ear_r',
  'fx_tail_1',
  'fx_tail_2',
  'fx_belly',
  'socket_head',
  'socket_eyes',
  'socket_neck',
  'socket_back',
  'socket_hand_l',
  'socket_hand_r',
];

export const CANONICAL_CHIBI_23_BONES = [...TIER1_BONES, ...CHIBI_TIER2_11_BONES];

export const CANONICAL_CHIBI_23_PARENT_INDEX = [
  -1, // 0: pelvis
  0,  // 1: spine
  1,  // 2: chest
  2,  // 3: head
  2,  // 4: upper_arm_l
  4,  // 5: forearm_l
  2,  // 6: upper_arm_r
  6,  // 7: forearm_r
  0,  // 8: thigh_l
  8,  // 9: shin_l
  0,  // 10: thigh_r
  10, // 11: shin_r
  3,  // 12: fx_ear_l -> head
  3,  // 13: fx_ear_r -> head
  0,  // 14: fx_tail_1 -> pelvis
  14, // 15: fx_tail_2 -> fx_tail_1
  1,  // 16: fx_belly -> spine
  3,  // 17: socket_head -> head
  3,  // 18: socket_eyes -> head
  2,  // 19: socket_neck -> chest
  2,  // 20: socket_back -> chest
  5,  // 21: socket_hand_l -> forearm_l
  7,  // 22: socket_hand_r -> forearm_r
];

/** Canonical 28-bone server-authoritative gameplay skeleton order (bm-sim indices 0..=27). */
export const GAMEPLAY_28_BONES = [
  'pelvis',
  'spine_01',
  'spine_02',
  'spine_03',
  'neck',
  'head',
  'clavicle_l',
  'upper_arm_l',
  'forearm_l',
  'hand_l',
  'clavicle_r',
  'upper_arm_r',
  'forearm_r',
  'hand_r',
  'thigh_l',
  'shin_l',
  'foot_l',
  'toe_l',
  'thigh_r',
  'shin_r',
  'foot_r',
  'toe_r',
  'tail_01',
  'tail_02',
  'ear_l',
  'ear_r',
  'reserved_26',
  'reserved_27',
];

function scaleRot(rot, s) {
  return [rot[0] * s, rot[1] * s, rot[2] * s];
}

function addRots(a, b) {
  return [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
}

function deriveGameplay28Rots(rot) {
  const pelvis = rot.pelvis ?? [0, 0, 0];
  const spine = rot.spine ?? [0, 0, 0];
  const chest = rot.chest ?? [0, 0, 0];
  const head = rot.head ?? [0, 0, 0];
  const upperArmL = rot.upper_arm_l ?? [0, 0, 0];
  const forearmL = rot.forearm_l ?? [0, 0, 0];
  const upperArmR = rot.upper_arm_r ?? [0, 0, 0];
  const forearmR = rot.forearm_r ?? [0, 0, 0];
  const thighL = rot.thigh_l ?? [0, 0, 0];
  const shinL = rot.shin_l ?? [0, 0, 0];
  const thighR = rot.thigh_r ?? [0, 0, 0];
  const shinR = rot.shin_r ?? [0, 0, 0];
  const fxFootL = rot.fx_foot_l ?? [0, 0, 0];
  const fxFootR = rot.fx_foot_r ?? [0, 0, 0];
  const fxTail1 = rot.fx_tail_1 ?? [0, 0, 0];
  const fxTail2 = rot.fx_tail_2 ?? [0, 0, 0];
  const fxEarL = rot.fx_ear_l ?? [0, 0, 0];
  const fxEarR = rot.fx_ear_r ?? [0, 0, 0];

  const footL = addRots(fxFootL, scaleRot(shinL, -0.35));
  const footR = addRots(fxFootR, scaleRot(shinR, -0.35));

  return [
    pelvis,                                                  // 0: pelvis
    scaleRot(spine, 0.5),                                    // 1: spine_01
    addRots(scaleRot(spine, 0.5), scaleRot(chest, 0.4)),     // 2: spine_02
    scaleRot(chest, 0.6),                                    // 3: spine_03
    scaleRot(head, 0.35),                                    // 4: neck
    scaleRot(head, 0.65),                                    // 5: head
    scaleRot(upperArmL, 0.25),                               // 6: clavicle_l
    upperArmL,                                               // 7: upper_arm_l
    forearmL,                                                // 8: forearm_l
    scaleRot(forearmL, 0.5),                                 // 9: hand_l
    scaleRot(upperArmR, 0.25),                               // 10: clavicle_r
    upperArmR,                                               // 11: upper_arm_r
    forearmR,                                                // 12: forearm_r
    scaleRot(forearmR, 0.5),                                 // 13: hand_r
    thighL,                                                  // 14: thigh_l
    shinL,                                                   // 15: shin_l
    footL,                                                   // 16: foot_l
    scaleRot(footL, 0.3),                                    // 17: toe_l
    thighR,                                                  // 18: thigh_r
    shinR,                                                   // 19: shin_r
    footR,                                                   // 20: foot_r
    scaleRot(footR, 0.3),                                    // 21: toe_r
    fxTail1,                                                 // 22: tail_01
    fxTail2,                                                 // 23: tail_02
    fxEarL,                                                  // 24: ear_l
    fxEarR,                                                  // 25: ear_r
    [0, 0, 0],                                               // 26: reserved_26
    [0, 0, 0],                                               // 27: reserved_27
  ];
}

/**
 * Samples a clip at 30fps returning glTF animation arrays (all 28 bones + morph targets)
 * AND the canonical 28-bone gameplay local quaternions for the binary pose table.
 */
export function sampleClipAt30Fps(clipName, frames, loop, speciesId = 'bo', pelvisRestY = 0.34) {
  const sampleCount = loop ? frames + 1 : frames;
  const times = new Float32Array(sampleCount);
  const boneQuats = {};
  for (const b of ALL_BONES) {
    boneQuats[b] = new Float32Array(sampleCount * 4);
  }
  const boneQuats28 = {};
  for (const b of GAMEPLAY_28_BONES) {
    boneQuats28[b] = new Float32Array(sampleCount * 4);
  }
  const pelvisTranslations = new Float32Array(sampleCount * 3);
  const morphWeights = new Float32Array(sampleCount * MORPH_TARGET_NAMES.length);

  // Exact `frames` entries for canonical 28-bone & native 12-bone server binary tables
  const binQuats = new Float32Array(frames * GAMEPLAY_28_BONES.length * 4);
  const binQuats12 = new Float32Array(frames * TIER1_BONES.length * 4);

  for (let f = 0; f < sampleCount; f += 1) {
    const u = loop ? (f % frames) / frames : f / Math.max(1, frames - 1);
    times[f] = f / FPS;
    const pose = evalClipFrame(clipName, u, speciesId);

    pelvisTranslations[f * 3] = 0.0; // NO horizontal X root motion
    pelvisTranslations[f * 3 + 1] = pelvisRestY + pose.pelvisDy;
    pelvisTranslations[f * 3 + 2] = 0.0; // NO horizontal Z root motion

    for (let m = 0; m < MORPH_TARGET_NAMES.length; m += 1) {
      morphWeights[f * MORPH_TARGET_NAMES.length + m] = pose.morph[m];
    }

    for (let bIdx = 0; bIdx < ALL_BONES.length; bIdx += 1) {
      const bName = ALL_BONES[bIdx];
      const [rx, ry, rz] = pose.rot[bName];
      const q = eulerDegToQuat(rx, ry, rz);

      // Ensure quaternion continuity along track (avoid antipodal slerp flips)
      if (f > 0) {
        const prevOff = (f - 1) * 4;
        const arr = boneQuats[bName];
        const dot = arr[prevOff] * q[0] + arr[prevOff + 1] * q[1] + arr[prevOff + 2] * q[2] + arr[prevOff + 3] * q[3];
        if (dot < 0) {
          q[0] = -q[0];
          q[1] = -q[1];
          q[2] = -q[2];
          q[3] = -q[3];
        }
      }

      boneQuats[bName][f * 4] = q[0];
      boneQuats[bName][f * 4 + 1] = q[1];
      boneQuats[bName][f * 4 + 2] = q[2];
      boneQuats[bName][f * 4 + 3] = q[3];
      if (bIdx < TIER1_BONES.length && f < frames) {
        const bin12Off = (f * TIER1_BONES.length + bIdx) * 4;
        binQuats12[bin12Off] = q[0];
        binQuats12[bin12Off + 1] = q[1];
        binQuats12[bin12Off + 2] = q[2];
        binQuats12[bin12Off + 3] = q[3];
      }
    }

    const gp28 = deriveGameplay28Rots(pose.rot);
    for (let gIdx = 0; gIdx < GAMEPLAY_28_BONES.length; gIdx += 1) {
      const gName = GAMEPLAY_28_BONES[gIdx];
      const [rx, ry, rz] = gp28[gIdx];
      const q = eulerDegToQuat(rx, ry, rz);
      if (f > 0) {
        const prevOff = (f - 1) * 4;
        const arr = boneQuats28[gName];
        const dot = arr[prevOff] * q[0] + arr[prevOff + 1] * q[1] + arr[prevOff + 2] * q[2] + arr[prevOff + 3] * q[3];
        if (dot < 0) {
          q[0] = -q[0];
          q[1] = -q[1];
          q[2] = -q[2];
          q[3] = -q[3];
        }
      }
      boneQuats28[gName][f * 4] = q[0];
      boneQuats28[gName][f * 4 + 1] = q[1];
      boneQuats28[gName][f * 4 + 2] = q[2];
      boneQuats28[gName][f * 4 + 3] = q[3];

      if (f < frames) {
        const binOff = (f * GAMEPLAY_28_BONES.length + gIdx) * 4;
        binQuats[binOff] = q[0];
        binQuats[binOff + 1] = q[1];
        binQuats[binOff + 2] = q[2];
        binQuats[binOff + 3] = q[3];
      }
    }
  }

  return {
    times,
    boneQuats,
    boneQuats28,
    pelvisTranslations,
    morphWeights,
    binQuats,
    binQuats12,
  };
}

/**
 * Encodes a native 12-bone Tier-1 binary pose table buffer:
 * [u32 frame_count, u32 fps=30, u32 bone_count=12] + [f32; 4] * (frame_count * 12) little-endian.
 */
export function encodePoseTableBinary12(frames, binQuats12) {
  const headerBytes = 12;
  const payloadBytes = frames * TIER1_BONES.length * 4 * 4;
  const buf = Buffer.allocUnsafe(headerBytes + payloadBytes);
  buf.writeUInt32LE(frames, 0);
  buf.writeUInt32LE(FPS, 4);
  buf.writeUInt32LE(TIER1_BONES.length, 8);
  for (let i = 0; i < binQuats12.length; i += 1) {
    buf.writeFloatLE(binQuats12[i], headerBytes + i * 4);
  }
  return buf;
}

/**
 * Encodes a binary pose table buffer:
 * [u32 frame_count, u32 fps=30, u32 bone_count=28] + [f32; 4] * (frame_count * 28) little-endian.
 */
export function encodePoseTableBinary(frames, binQuats) {
  const headerBytes = 12;
  const payloadBytes = frames * GAMEPLAY_28_BONES.length * 4 * 4;
  const buf = Buffer.allocUnsafe(headerBytes + payloadBytes);
  buf.writeUInt32LE(frames, 0);
  buf.writeUInt32LE(FPS, 4);
  buf.writeUInt32LE(GAMEPLAY_28_BONES.length, 8);
  for (let i = 0; i < binQuats.length; i += 1) {
    buf.writeFloatLE(binQuats[i], headerBytes + i * 4);
  }
  return buf;
}
