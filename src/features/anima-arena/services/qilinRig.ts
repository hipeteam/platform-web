import * as THREE from 'three';

const AXIS_X = new THREE.Vector3(1, 0, 0);
const AXIS_Y = new THREE.Vector3(0, 1, 0);
const AXIS_Z = new THREE.Vector3(0, 0, 1);

function quat(axis: THREE.Vector3, angle: number): THREE.Quaternion {
  return new THREE.Quaternion().setFromAxisAngle(axis, angle);
}

function loopTimes(steps: number, duration: number): number[] {
  return Array.from({ length: steps }, (_, index) => (duration * index) / (steps - 1));
}

function trackQuat(name: string, times: number[], samples: THREE.Quaternion[]): THREE.QuaternionKeyframeTrack {
  const values: number[] = [];
  samples.forEach((s) => values.push(s.x, s.y, s.z, s.w));
  return new THREE.QuaternionKeyframeTrack(`${name}.quaternion`, times, values);
}

function segmentDistance(
  px: number, py: number, pz: number,
  ax: number, ay: number, az: number,
  bx: number, by: number, bz: number,
): number {
  const abx = bx - ax;
  const aby = by - ay;
  const abz = bz - az;
  const ab2 = abx * abx + aby * aby + abz * abz;
  const t = ab2 < 1e-8 ? 0 : Math.max(0, Math.min(1, ((px - ax) * abx + (py - ay) * aby + (pz - az) * abz) / ab2));
  const dx = px - (ax + abx * t);
  const dy = py - (ay + aby * t);
  const dz = pz - (az + abz * t);
  return Math.sqrt(dx * dx + dy * dy + dz * dz);
}

interface BoneSpec {
  name: string;
  parent: string | null;
  x: number;
  y: number;
  z: number;
}

export function isQilinSpecies(speciesId: string): boolean {
  return speciesId === 'cloud_ram' || speciesId === 'cloud_fawn' || speciesId === 'celestial_qilin_lord';
}

/**
 * Builds a dedicated anatomical quadruped rig specifically for Kỳ Lân (qilin.glb).
 * Resolves the original GLB exporter's severe mesh weighting and bone placement bugs
 * (e.g. right front leg joint placed backwards at z=-0.001 with 0 weights and 135 deg twist).
 */
export function attachQilinRig(root: THREE.Object3D): THREE.AnimationClip[] {
  const meshes: THREE.Mesh[] = [];
  root.traverse((child) => {
    if (child instanceof THREE.Mesh && child.geometry?.getAttribute('position')) {
      meshes.push(child);
    }
  });
  if (meshes.length === 0) return [];

  const primary = meshes.reduce((best, mesh) => (
    mesh.geometry.getAttribute('position').count > best.geometry.getAttribute('position').count ? mesh : best
  ));

  const geometry = primary.geometry.clone();
  geometry.computeBoundingBox();
  const box = geometry.boundingBox;
  if (!box) return [];

  const size = new THREE.Vector3();
  box.getSize(size);
  const height = Math.max(size.y, 0.001);
  const length = Math.max(size.z, 0.001);
  const width = Math.max(size.x, 0.001);
  const center = new THREE.Vector3();
  box.getCenter(center);

  // Proportions tailored to the Kỳ Lân mesh structure
  const hipY = box.min.y + height * 0.46;
  const kneeY = box.min.y + height * 0.22;
  const footY = box.min.y + height * 0.03;
  const sideX = width * 0.26;
  const frontZ = center.z + length * 0.22;
  const backZ = center.z - length * 0.22;

  const specs: BoneSpec[] = [
    { name: 'Hips', parent: null, x: center.x, y: hipY, z: center.z - length * 0.05 },
    { name: 'Spine', parent: 'Hips', x: center.x, y: hipY + height * 0.08, z: center.z + length * 0.08 },
    { name: 'Chest', parent: 'Spine', x: center.x, y: hipY + height * 0.12, z: center.z + length * 0.20 },
    { name: 'Neck', parent: 'Chest', x: center.x, y: hipY + height * 0.22, z: center.z + length * 0.28 },
    { name: 'Head', parent: 'Neck', x: center.x, y: hipY + height * 0.30, z: center.z + length * 0.36 },
    { name: 'Tail', parent: 'Hips', x: center.x, y: hipY + height * 0.04, z: center.z - length * 0.32 },

    // Front Left (left is -X)
    { name: 'FL_Upper', parent: 'Chest', x: center.x - sideX, y: hipY, z: frontZ },
    { name: 'FL_Lower', parent: 'FL_Upper', x: center.x - sideX, y: kneeY, z: frontZ },
    { name: 'FL_Foot', parent: 'FL_Lower', x: center.x - sideX, y: footY, z: frontZ },

    // Front Right (right is +X)
    { name: 'FR_Upper', parent: 'Chest', x: center.x + sideX, y: hipY, z: frontZ },
    { name: 'FR_Lower', parent: 'FR_Upper', x: center.x + sideX, y: kneeY, z: frontZ },
    { name: 'FR_Foot', parent: 'FR_Lower', x: center.x + sideX, y: footY, z: frontZ },

    // Back Left
    { name: 'BL_Upper', parent: 'Hips', x: center.x - sideX, y: hipY, z: backZ },
    { name: 'BL_Lower', parent: 'BL_Upper', x: center.x - sideX, y: kneeY, z: backZ },
    { name: 'BL_Foot', parent: 'BL_Lower', x: center.x - sideX, y: footY, z: backZ },

    // Back Right
    { name: 'BR_Upper', parent: 'Hips', x: center.x + sideX, y: hipY, z: backZ },
    { name: 'BR_Lower', parent: 'BR_Upper', x: center.x + sideX, y: kneeY, z: backZ },
    { name: 'BR_Foot', parent: 'BR_Lower', x: center.x + sideX, y: footY, z: backZ },
  ];

  const specByName = new Map(specs.map((s) => [s.name, s]));
  const bones = specs.map((s) => {
    const b = new THREE.Bone();
    b.name = s.name;
    return b;
  });
  const boneByName = new Map(bones.map((b) => [b.name, b]));
  specs.forEach((s) => {
    const b = boneByName.get(s.name);
    if (!b) return;
    if (!s.parent) {
      b.position.set(s.x, s.y, s.z);
      return;
    }
    const parentBone = boneByName.get(s.parent);
    const parentSpec = specByName.get(s.parent);
    if (!parentBone || !parentSpec) return;
    parentBone.add(b);
    b.position.set(s.x - parentSpec.x, s.y - parentSpec.y, s.z - parentSpec.z);
  });

  const segments = specs.map((s, idx) => {
    const parent = s.parent ? specByName.get(s.parent) : null;
    return {
      bone: idx,
      ax: parent ? parent.x : s.x,
      ay: parent ? parent.y : s.y,
      az: parent ? parent.z : s.z,
      bx: s.x,
      by: s.y,
      bz: s.z,
    };
  });

  // Smooth volumetric weighting: computes Euclidean segment distance for all vertices.
  // This smoothly binds all 5,800+ disconnected polygon shells (mane cards, scales, horns, claws).
  const position = geometry.getAttribute('position');
  const count = position.count;
  const indices = new Uint16Array(count * 4);
  const weights = new Float32Array(count * 4);

  for (let i = 0; i < count; i += 1) {
    const px = position.getX(i);
    const py = position.getY(i);
    const pz = position.getZ(i);

    const dists = segments.map((seg) => ({
      bone: seg.bone,
      d: segmentDistance(px, py, pz, seg.ax, seg.ay, seg.az, seg.bx, seg.by, seg.bz),
    })).sort((a, b) => a.d - b.d);

    const top = dists.slice(0, 3);
    const inv = top.map((item) => 1 / (Math.pow(item.d, 2) + 1e-6));
    const total = inv.reduce((sum, v) => sum + v, 0);

    for (let slot = 0; slot < 3; slot += 1) {
      indices[i * 4 + slot] = top[slot].bone;
      weights[i * 4 + slot] = inv[slot] / total;
    }
    indices[i * 4 + 3] = 0;
    weights[i * 4 + 3] = 0;
  }

  geometry.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(indices, 4));
  geometry.setAttribute('skinWeight', new THREE.Float32BufferAttribute(weights, 4));

  const skinned = new THREE.SkinnedMesh(geometry, primary.material);
  skinned.name = primary.name;
  skinned.position.set(0, 0, 0);
  skinned.quaternion.identity();
  skinned.scale.set(1, 1, 1);
  skinned.castShadow = primary.castShadow;
  skinned.receiveShadow = primary.receiveShadow;

  // Clear broken glb Armature hierarchy (which has scale 0.01) and place clean skinned mesh under root
  root.clear();
  root.add(skinned);

  const hips = bones[0];
  skinned.add(hips);
  skinned.updateMatrixWorld(true);
  skinned.bind(new THREE.Skeleton(bones));

  // Build clean, natural Kỳ Lân animations
  const idleTimes = loopTimes(5, 2.0);
  const idleTracks: THREE.KeyframeTrack[] = [];
  const hipsIdleValues: number[] = [];
  idleTimes.forEach((time) => {
    hipsIdleValues.push(specs[0].x, specs[0].y + height * 0.008 * Math.sin(time * Math.PI * 2), specs[0].z);
  });
  idleTracks.push(new THREE.VectorKeyframeTrack('Hips.position', idleTimes, hipsIdleValues));

  const spineIdle: THREE.Quaternion[] = [];
  const chestIdle: THREE.Quaternion[] = [];
  const headIdle: THREE.Quaternion[] = [];
  const tailIdle: THREE.Quaternion[] = [];
  idleTimes.forEach((time) => {
    const s = Math.sin(time * Math.PI * 2);
    spineIdle.push(quat(AXIS_X, 0.03 * s));
    chestIdle.push(quat(AXIS_X, 0.02 * s));
    headIdle.push(quat(AXIS_X, -0.04 * s));
    tailIdle.push(quat(AXIS_Y, 0.14 * Math.sin(time * Math.PI * 2)));
  });
  idleTracks.push(
    trackQuat('Spine', idleTimes, spineIdle),
    trackQuat('Chest', idleTimes, chestIdle),
    trackQuat('Head', idleTimes, headIdle),
    trackQuat('Tail', idleTimes, tailIdle),
  );

  const idleClip = new THREE.AnimationClip('Idle', 2.0, idleTracks);

  const walkTimes = loopTimes(5, 1.0);
  const walkTracks: THREE.KeyframeTrack[] = [];
  const legs = [
    ['FL', 0],
    ['BR', 0],
    ['FR', 0.5],
    ['BL', 0.5],
  ] as const;

  legs.forEach(([leg, phase]) => {
    const upper: THREE.Quaternion[] = [];
    const lower: THREE.Quaternion[] = [];
    walkTimes.forEach((time) => {
      const swing = 0.42 * Math.sin((time + phase) * Math.PI * 2);
      upper.push(quat(AXIS_X, swing));
      lower.push(quat(AXIS_X, Math.max(0, -swing) * 0.85));
    });
    walkTracks.push(
      trackQuat(`${leg}_Upper`, walkTimes, upper),
      trackQuat(`${leg}_Lower`, walkTimes, lower),
    );
  });

  const hipsWalkValues: number[] = [];
  walkTimes.forEach((time) => {
    hipsWalkValues.push(specs[0].x, specs[0].y + height * 0.012 * Math.sin(time * Math.PI * 4), specs[0].z);
  });
  walkTracks.push(new THREE.VectorKeyframeTrack('Hips.position', walkTimes, hipsWalkValues));

  const spineWalk: THREE.Quaternion[] = [];
  const tailWalk: THREE.Quaternion[] = [];
  walkTimes.forEach((time) => {
    const s = Math.sin(time * Math.PI * 2);
    spineWalk.push(quat(AXIS_Y, 0.03 * s));
    tailWalk.push(quat(AXIS_Y, -0.16 * s));
  });
  walkTracks.push(
    trackQuat('Spine', walkTimes, spineWalk),
    trackQuat('Tail', walkTimes, tailWalk),
  );

  const walkClip = new THREE.AnimationClip('Walk', 1.0, walkTracks);

  const attackTimes = [0, 0.22, 0.6];
  const attackClip = new THREE.AnimationClip('Attack', 0.6, [
    trackQuat('Chest', attackTimes, [quat(AXIS_X, 0), quat(AXIS_X, 0.55), quat(AXIS_X, 0)]),
    trackQuat('Head', attackTimes, [quat(AXIS_X, 0), quat(AXIS_X, 0.4), quat(AXIS_X, 0)]),
    trackQuat('FL_Upper', attackTimes, [quat(AXIS_X, 0), quat(AXIS_X, -0.65), quat(AXIS_X, 0)]),
    trackQuat('FR_Upper', attackTimes, [quat(AXIS_X, 0), quat(AXIS_X, -0.65), quat(AXIS_X, 0)]),
  ]);

  const hitTimes = [0, 0.1, 0.35];
  const hitClip = new THREE.AnimationClip('Hit', 0.35, [
    trackQuat('Spine', hitTimes, [quat(AXIS_X, 0), quat(AXIS_X, -0.3), quat(AXIS_X, 0)]),
    trackQuat('Head', hitTimes, [quat(AXIS_X, 0), quat(AXIS_X, -0.2), quat(AXIS_X, 0)]),
  ]);

  const deathTimes = [0, 1.0];
  const deathClip = new THREE.AnimationClip('Death', 1.0, [
    trackQuat('Hips', deathTimes, [quat(AXIS_Z, 0), quat(AXIS_Z, 1.1)]),
    new THREE.VectorKeyframeTrack('Hips.position', deathTimes, [
      specs[0].x, specs[0].y, specs[0].z,
      specs[0].x, specs[0].y - height * 0.26, specs[0].z,
    ]),
  ]);

  return [idleClip, walkClip, attackClip, hitClip, deathClip];
}
