import * as THREE from 'three';
import type { BeastArchetype } from '../types/beast.types';

export type ProceduralRigPlan = 'quadruped' | 'bird';

interface BoneSpec {
  name: string;
  parent: string | null;
  x: number;
  y: number;
  z: number;
}

const AXIS_X = new THREE.Vector3(1, 0, 0);
const AXIS_Z = new THREE.Vector3(0, 0, 1);

const QUADRUPEDS = new Set<BeastArchetype>([
  'rabbit', 'fox', 'wolf', 'turtle', 'raptor', 'mammoth', 'dragon', 'rodent',
]);

export function rigPlanForArchetype(archetype: BeastArchetype): ProceduralRigPlan | null {
  if (archetype === 'phoenix') return 'bird';
  if (QUADRUPEDS.has(archetype)) return 'quadruped';
  return null;
}

function sceneHasSkin(root: THREE.Object3D): boolean {
  let skinned = false;
  root.traverse((child) => {
    if (child instanceof THREE.SkinnedMesh) skinned = true;
  });
  return skinned;
}

function collectMeshes(root: THREE.Object3D): THREE.Mesh[] {
  const meshes: THREE.Mesh[] = [];
  root.traverse((child) => {
    if (!(child instanceof THREE.Mesh)) return;
    const mesh = child;
    if (!mesh.geometry?.getAttribute('position')) return;
    meshes.push(mesh);
  });
  return meshes;
}

function quat(axis: THREE.Vector3, angle: number): THREE.Quaternion {
  return new THREE.Quaternion().setFromAxisAngle(axis, angle);
}

function trackQuat(bone: string, times: number[], frames: THREE.Quaternion[]): THREE.QuaternionKeyframeTrack {
  const values: number[] = [];
  frames.forEach((frame) => values.push(frame.x, frame.y, frame.z, frame.w));
  return new THREE.QuaternionKeyframeTrack(`${bone}.quaternion`, times, values);
}

function buildBones(specs: BoneSpec[]): THREE.Bone[] {
  const byName = new Map<string, THREE.Bone>();
  const specByName = new Map(specs.map((spec) => [spec.name, spec]));
  const bones = specs.map((spec) => {
    const bone = new THREE.Bone();
    bone.name = spec.name;
    byName.set(spec.name, bone);
    return bone;
  });
  specs.forEach((spec) => {
    const bone = byName.get(spec.name);
    if (!bone) return;
    if (!spec.parent) {
      bone.position.set(spec.x, spec.y, spec.z);
      return;
    }
    const parent = byName.get(spec.parent);
    const parentSpec = specByName.get(spec.parent);
    if (!parent || !parentSpec) return;
    parent.add(bone);
    bone.position.set(spec.x - parentSpec.x, spec.y - parentSpec.y, spec.z - parentSpec.z);
  });
  return bones;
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
  const raw = ab2 < 1e-8 ? 0 : ((px - ax) * abx + (py - ay) * aby + (pz - az) * abz) / ab2;
  const t = Math.max(0, Math.min(1, raw));
  const dx = px - (ax + abx * t);
  const dy = py - (ay + aby * t);
  const dz = pz - (az + abz * t);
  return Math.sqrt(dx * dx + dy * dy + dz * dz);
}

function buildSurfaceEdges(geometry: THREE.BufferGeometry): { to: number; length: number }[][] {
  const position = geometry.getAttribute('position');
  const edges: { to: number; length: number }[][] = Array.from({ length: position.count }, () => []);
  const seen = Array.from({ length: position.count }, () => new Set<number>());
  const link = (a: number, b: number) => {
    if (a === b || seen[a].has(b)) return;
    seen[a].add(b);
    seen[b].add(a);
    const dx = position.getX(a) - position.getX(b);
    const dy = position.getY(a) - position.getY(b);
    const dz = position.getZ(a) - position.getZ(b);
    const length = Math.max(Math.sqrt(dx * dx + dy * dy + dz * dz), 1e-4);
    edges[a].push({ to: b, length });
    edges[b].push({ to: a, length });
  };
  const corner = (a: number, b: number, c: number) => {
    link(a, b);
    link(b, c);
    link(c, a);
  };
  const index = geometry.getIndex();
  if (index) {
    for (let triangle = 0; triangle < index.count; triangle += 3) {
      corner(index.getX(triangle), index.getX(triangle + 1), index.getX(triangle + 2));
    }
  } else {
    for (let triangle = 0; triangle < position.count; triangle += 3) {
      corner(triangle, triangle + 1, triangle + 2);
    }
  }
  return edges;
}

interface SurfaceInfluence {
  bone: number;
  weight: number;
}

/** Bone heat measured along the mesh surface, then blended between the two nearest bones. */
export function surfaceHeatInfluences(geometry: THREE.BufferGeometry, specs: BoneSpec[]): SurfaceInfluence[][] {
  const position = geometry.getAttribute('position');
  const count = position.count;
  const fallback = Array.from({ length: count }, () => [{ bone: 0, weight: 1 }]);
  if (count === 0 || specs.length === 0) return fallback;
  const specOf = new Map(specs.map((spec) => [spec.name, spec]));
  const segments = specs.map((spec, bone) => {
    const parent = spec.parent ? specOf.get(spec.parent) : undefined;
    return {
      bone,
      ax: parent ? parent.x : spec.x,
      ay: parent ? parent.y : spec.y,
      az: parent ? parent.z : spec.z,
      bx: spec.x,
      by: spec.y,
      bz: spec.z,
    };
  });
  const usedSeed = new Set<number>();
  const nearestVertex = segments.map((segment) => {
    let chosen = 0;
    let chosenDistance = Number.POSITIVE_INFINITY;
    let spare = 0;
    let spareDistance = Number.POSITIVE_INFINITY;
    for (let vertex = 0; vertex < count; vertex += 1) {
      const distance = segmentDistance(
        position.getX(vertex), position.getY(vertex), position.getZ(vertex),
        segment.ax, segment.ay, segment.az, segment.bx, segment.by, segment.bz,
      );
      if (distance < spareDistance) {
        spare = vertex;
        spareDistance = distance;
      }
      if (!usedSeed.has(vertex) && distance < chosenDistance) {
        chosen = vertex;
        chosenDistance = distance;
      }
    }
    const vertex = Number.isFinite(chosenDistance) ? chosen : spare;
    usedSeed.add(vertex);
    return vertex;
  });

  const edges = buildSurfaceEdges(geometry);
  const bestDist = new Float32Array(count).fill(Number.POSITIVE_INFINITY);
  const secondDist = new Float32Array(count).fill(Number.POSITIVE_INFINITY);
  const bestBone = new Int16Array(count);
  const secondBone = new Int16Array(count).fill(-1);
  const heap: { vertex: number; distance: number; bone: number }[] = [];
  const push = (vertex: number, distance: number, bone: number) => {
    heap.push({ vertex, distance, bone });
    let index = heap.length - 1;
    while (index > 0) {
      const parent = (index - 1) >> 1;
      if (heap[parent].distance <= heap[index].distance) break;
      const swap = heap[parent];
      heap[parent] = heap[index];
      heap[index] = swap;
      index = parent;
    }
  };
  const pop = () => {
    const top = heap[0];
    const last = heap.pop();
    if (!top || !last || heap.length === 0) return top;
    heap[0] = last;
    let index = 0;
    for (;;) {
      const left = index * 2 + 1;
      const right = left + 1;
      let smallest = index;
      if (left < heap.length && heap[left].distance < heap[smallest].distance) smallest = left;
      if (right < heap.length && heap[right].distance < heap[smallest].distance) smallest = right;
      if (smallest === index) break;
      const swap = heap[smallest];
      heap[smallest] = heap[index];
      heap[index] = swap;
      index = smallest;
    }
    return top;
  };

  nearestVertex.forEach((vertex, bone) => {
    bestDist[vertex] = 0;
    bestBone[vertex] = bone;
    push(vertex, 0, bone);
  });

  while (heap.length > 0) {
    const node = pop();
    if (!node) break;
    const recorded = node.bone === bestBone[node.vertex] ? bestDist[node.vertex] : secondDist[node.vertex];
    if (node.distance > recorded + 1e-5) continue;
    edges[node.vertex].forEach((edge) => {
      const next = node.distance + edge.length;
      const neighbor = edge.to;
      if (next + 1e-5 < bestDist[neighbor]) {
        if (bestBone[neighbor] !== node.bone) {
          secondDist[neighbor] = bestDist[neighbor];
          secondBone[neighbor] = bestBone[neighbor];
        }
        bestDist[neighbor] = next;
        bestBone[neighbor] = node.bone;
        push(neighbor, next, node.bone);
        return;
      }
      if (node.bone !== bestBone[neighbor] && next + 1e-5 < secondDist[neighbor]) {
        secondDist[neighbor] = next;
        secondBone[neighbor] = node.bone;
        push(neighbor, next, node.bone);
      }
    });
  }

  return Array.from({ length: count }, (_, vertex) => {
    const first = bestBone[vertex];
    const second = secondBone[vertex];
    if (second < 0 || !Number.isFinite(secondDist[vertex])) return [{ bone: first, weight: 1 }];
    const firstWeight = 1 / (bestDist[vertex] + 0.001);
    const secondWeight = 1 / (secondDist[vertex] + 0.001);
    const total = firstWeight + secondWeight;
    return [
      { bone: first, weight: firstWeight / total },
      { bone: second, weight: secondWeight / total },
    ];
  });
}

function paintWeights(geometry: THREE.BufferGeometry, specs: BoneSpec[]): void {
  const influences = surfaceHeatInfluences(geometry, specs);
  const indices = new Uint16Array(influences.length * 4);
  const weights = new Float32Array(influences.length * 4);
  influences.forEach((slots, vertex) => {
    slots.slice(0, 4).forEach((slot, index) => {
      indices[vertex * 4 + index] = slot.bone;
      weights[vertex * 4 + index] = slot.weight;
    });
  });
  geometry.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(indices, 4));
  geometry.setAttribute('skinWeight', new THREE.Float32BufferAttribute(weights, 4));
}

function quadrupedSpecs(box: THREE.Box3): BoneSpec[] {
  const size = new THREE.Vector3();
  box.getSize(size);
  const forwardIsX = size.x > size.z * 1.15;
  const length = Math.max(forwardIsX ? size.x : size.z, 0.001);
  const width = Math.max(forwardIsX ? size.z : size.x, 0.001);
  const height = Math.max(size.y, 0.001);
  const center = new THREE.Vector3();
  box.getCenter(center);
  const along = (forward: number, side: number, y: number): [number, number, number] => (
    forwardIsX
      ? [center.x + forward, y, center.z + side]
      : [center.x + side, y, center.z + forward]
  );
  const hipY = box.min.y + height * 0.46;
  const kneeY = box.min.y + height * 0.24;
  const footY = box.min.y + height * 0.04;
  const hips = along(0, 0, hipY);
  const chest = along(length * 0.16, 0, hipY + height * 0.1);
  const neck = along(length * 0.3, 0, hipY + height * 0.18);
  const head = along(length * 0.4, 0, hipY + height * 0.22);
  const spine = along(length * 0.04, 0, hipY + height * 0.08);
  const tail = along(-length * 0.32, 0, hipY + height * 0.02);
  const leg = (forward: number, side: number, y: number) => along(forward, side, y);
  const side = width * 0.28;
  const front = length * 0.22;
  const back = -length * 0.24;
  const spec = (name: string, parent: string | null, at: [number, number, number]): BoneSpec => ({
    name, parent, x: at[0], y: at[1], z: at[2],
  });
  const limb = (name: string, parent: string, forward: number, sideOffset: number): BoneSpec[] => ([
    spec(`${name}_Upper`, parent, leg(forward, sideOffset, hipY)),
    spec(`${name}_Lower`, `${name}_Upper`, leg(forward, sideOffset, kneeY)),
    spec(`${name}_Foot`, `${name}_Lower`, leg(forward, sideOffset, footY)),
  ]);
  return [
    spec('Hips', null, hips),
    spec('Spine', 'Hips', spine),
    spec('Chest', 'Spine', chest),
    spec('Neck', 'Chest', neck),
    spec('Head', 'Neck', head),
    spec('Tail', 'Hips', tail),
    ...limb('FL', 'Chest', front, -side),
    ...limb('FR', 'Chest', front, side),
    ...limb('BL', 'Hips', back, -side),
    ...limb('BR', 'Hips', back, side),
  ];
}

function birdSpecs(box: THREE.Box3): BoneSpec[] {
  const size = new THREE.Vector3();
  box.getSize(size);
  const height = Math.max(size.y, 0.001);
  const length = Math.max(size.z, size.x, 0.001);
  const width = Math.max(Math.min(size.x, size.z), height * 0.4, 0.001);
  const center = new THREE.Vector3();
  box.getCenter(center);
  const hipY = box.min.y + height * 0.42;
  const spec = (name: string, parent: string | null, x: number, y: number, z: number): BoneSpec => ({ name, parent, x, y, z });
  return [
    spec('Hips', null, center.x, hipY, center.z),
    spec('Spine', 'Hips', center.x, hipY + height * 0.1, center.z + length * 0.05),
    spec('Neck', 'Spine', center.x, hipY + height * 0.2, center.z + length * 0.2),
    spec('Head', 'Neck', center.x, hipY + height * 0.28, center.z + length * 0.32),
    spec('Tail', 'Hips', center.x, hipY + height * 0.08, center.z - length * 0.28),
    spec('WingL', 'Spine', center.x - width * 0.2, hipY + height * 0.16, center.z),
    spec('WingL_Tip', 'WingL', center.x - width * 0.46, hipY + height * 0.18, center.z),
    spec('WingR', 'Spine', center.x + width * 0.2, hipY + height * 0.16, center.z),
    spec('WingR_Tip', 'WingR', center.x + width * 0.46, hipY + height * 0.18, center.z),
    spec('LegL', 'Hips', center.x - width * 0.12, box.min.y + height * 0.08, center.z),
    spec('LegR', 'Hips', center.x + width * 0.12, box.min.y + height * 0.08, center.z),
  ];
}

function loopTimes(steps: number, duration: number): number[] {
  return Array.from({ length: steps }, (_, index) => (duration * index) / (steps - 1));
}

function quadrupedClips(height: number, hips: BoneSpec): THREE.AnimationClip[] {
  const walkTimes = loopTimes(5, 1);
  const walkTracks: THREE.KeyframeTrack[] = [];
  ([['FL', 0], ['BR', 0], ['FR', 0.5], ['BL', 0.5]] as const).forEach(([leg, phase]) => {
    const upper: THREE.Quaternion[] = [];
    const lower: THREE.Quaternion[] = [];
    walkTimes.forEach((time) => {
      const swing = 0.55 * Math.sin((time + phase) * Math.PI * 2);
      upper.push(quat(AXIS_X, swing));
      lower.push(quat(AXIS_X, Math.max(0, -swing) * 1.15));
    });
    walkTracks.push(trackQuat(`${leg}_Upper`, walkTimes, upper), trackQuat(`${leg}_Lower`, walkTimes, lower));
  });
  const hipValues: number[] = [];
  walkTimes.forEach((time) => {
    hipValues.push(hips.x, hips.y + height * 0.015 * Math.sin(time * Math.PI * 4), hips.z);
  });
  walkTracks.push(new THREE.VectorKeyframeTrack('Hips.position', walkTimes, hipValues));

  const idleTimes = loopTimes(5, 1.8);
  const idleTracks: THREE.KeyframeTrack[] = [];
  const hipsIdleValues: number[] = [];
  idleTimes.forEach((time) => {
    hipsIdleValues.push(hips.x, hips.y + height * 0.012 * Math.sin(time * Math.PI * 2), hips.z);
  });
  idleTracks.push(new THREE.VectorKeyframeTrack('Hips.position', idleTimes, hipsIdleValues));

  const spineIdle: THREE.Quaternion[] = [];
  const chestIdle: THREE.Quaternion[] = [];
  const headIdle: THREE.Quaternion[] = [];
  const tailIdle: THREE.Quaternion[] = [];
  idleTimes.forEach((time) => {
    const s = Math.sin(time * Math.PI * 2);
    spineIdle.push(quat(AXIS_X, 0.05 * s));
    chestIdle.push(quat(AXIS_X, 0.04 * s));
    headIdle.push(quat(AXIS_X, -0.06 * s));
    tailIdle.push(quat(AXIS_Z, 0.12 * Math.sin(time * Math.PI * 2)));
  });
  idleTracks.push(
    trackQuat('Spine', idleTimes, spineIdle),
    trackQuat('Chest', idleTimes, chestIdle),
    trackQuat('Head', idleTimes, headIdle),
    trackQuat('Tail', idleTimes, tailIdle),
  );

  const idle = new THREE.AnimationClip('Idle', 1.8, idleTracks);
  const attackTimes = [0, 0.18, 0.5];
  const attack = new THREE.AnimationClip('Attack', 0.5, [
    trackQuat('Chest', attackTimes, [quat(AXIS_X, 0), quat(AXIS_X, 0.65), quat(AXIS_X, 0)]),
    trackQuat('Head', attackTimes, [quat(AXIS_X, 0), quat(AXIS_X, 0.35), quat(AXIS_X, 0)]),
    trackQuat('FL_Upper', attackTimes, [quat(AXIS_X, 0), quat(AXIS_X, -0.8), quat(AXIS_X, 0)]),
    trackQuat('FR_Upper', attackTimes, [quat(AXIS_X, 0), quat(AXIS_X, -0.8), quat(AXIS_X, 0)]),
  ]);
  const hitTimes = [0, 0.08, 0.35];
  const hit = new THREE.AnimationClip('Hit', 0.35, [
    trackQuat('Spine', hitTimes, [quat(AXIS_X, 0), quat(AXIS_X, -0.4), quat(AXIS_X, 0)]),
  ]);
  const death = new THREE.AnimationClip('Death', 0.9, [
    trackQuat('Hips', [0, 0.9], [quat(AXIS_Z, 0), quat(AXIS_Z, 1.15)]),
    new THREE.VectorKeyframeTrack('Hips.position', [0, 0.9], [
      hips.x, hips.y, hips.z,
      hips.x, hips.y - height * 0.28, hips.z,
    ]),
  ]);
  return [
    idle,
    new THREE.AnimationClip('Walk', 1, walkTracks),
    attack,
    hit,
    death,
  ];
}

function birdClips(): THREE.AnimationClip[] {
  const idleTimes = loopTimes(5, 1.2);
  const flap = (amount: number, times: number[]) => ({
    left: times.map((time) => quat(AXIS_Z, amount * Math.sin(time * Math.PI * 2))),
    right: times.map((time) => quat(AXIS_Z, -amount * Math.sin(time * Math.PI * 2))),
  });
  const idleFlap = flap(0.38, idleTimes);
  const walkTimes = loopTimes(5, 0.7);
  const walkFlap = flap(0.7, walkTimes);
  const attackTimes = [0, 0.16, 0.45];
  return [
    new THREE.AnimationClip('Idle', 1.2, [
      trackQuat('WingL', idleTimes, idleFlap.left),
      trackQuat('WingR', idleTimes, idleFlap.right),
      trackQuat('WingL_Tip', idleTimes, idleFlap.left),
      trackQuat('WingR_Tip', idleTimes, idleFlap.right),
    ]),
    new THREE.AnimationClip('Walk', 0.7, [
      trackQuat('WingL', walkTimes, walkFlap.left),
      trackQuat('WingR', walkTimes, walkFlap.right),
      trackQuat('WingL_Tip', walkTimes, walkFlap.left),
      trackQuat('WingR_Tip', walkTimes, walkFlap.right),
    ]),
    new THREE.AnimationClip('Attack', 0.45, [
      trackQuat('Neck', attackTimes, [quat(AXIS_X, 0), quat(AXIS_X, 0.7), quat(AXIS_X, 0)]),
      trackQuat('Head', attackTimes, [quat(AXIS_X, 0), quat(AXIS_X, 0.45), quat(AXIS_X, 0)]),
    ]),
    new THREE.AnimationClip('Hit', 0.35, [
      trackQuat('Spine', [0, 0.08, 0.35], [quat(AXIS_X, 0), quat(AXIS_X, -0.35), quat(AXIS_X, 0)]),
    ]),
    new THREE.AnimationClip('Death', 0.9, [
      trackQuat('Hips', [0, 0.9], [quat(AXIS_Z, 0), quat(AXIS_Z, 1.1)]),
    ]),
  ];
}

function replaceWithSkinned(mesh: THREE.Mesh, bones: THREE.Bone[], specs: BoneSpec[]): THREE.SkinnedMesh {
  const geometry = mesh.geometry.clone();
  paintWeights(geometry, specs);
  const skinned = new THREE.SkinnedMesh(geometry, mesh.material);
  skinned.name = mesh.name;
  skinned.position.copy(mesh.position);
  skinned.quaternion.copy(mesh.quaternion);
  skinned.scale.copy(mesh.scale);
  skinned.castShadow = mesh.castShadow;
  skinned.receiveShadow = mesh.receiveShadow;
  const parent = mesh.parent;
  if (!parent) return skinned;
  while (mesh.children.length > 0) skinned.attach(mesh.children[0]);
  parent.add(skinned);
  parent.remove(mesh);
  const hips = bones[0];
  skinned.add(hips);
  skinned.updateMatrixWorld(true);
  skinned.bind(new THREE.Skeleton(bones));
  return skinned;
}

/**
 * Gives an unskinned creature a local skeleton and Idle / Walk / Attack / Hit / Death clips.
 * Skin weights follow the mesh surface, so a nearby bone on the other side of a gap does not steal the vertex.
 * Authored GLB rigs are left untouched.
 */
export function attachProceduralBeastRig(
  root: THREE.Object3D,
  archetype: BeastArchetype,
  allowReskin = false,
): THREE.AnimationClip[] {
  const plan = rigPlanForArchetype(archetype);
  if (!plan || (!allowReskin && sceneHasSkin(root))) return [];
  const meshes = collectMeshes(root);
  if (meshes.length === 0) return [];
  const primary = meshes.reduce((best, mesh) => (
    mesh.geometry.getAttribute('position').count > best.geometry.getAttribute('position').count ? mesh : best
  ));
  const geometry = primary.geometry;
  geometry.computeBoundingBox();
  const box = geometry.boundingBox;
  if (!box) return [];

  const specs = plan === 'bird' ? birdSpecs(box) : quadrupedSpecs(box);
  const bones = buildBones(specs);
  const skinned = replaceWithSkinned(primary, bones, specs);
  const hips = skinned.getObjectByName('Hips');
  if (hips) {
    meshes.filter((mesh) => mesh !== primary).forEach((mesh) => hips.attach(mesh));
  }
  const height = Math.max(box.getSize(new THREE.Vector3()).y, 0.001);
  const hipSpec = specs[0];
  return plan === 'bird' ? birdClips() : quadrupedClips(height, hipSpec);
}
