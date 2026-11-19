import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { NodeIO } from '@gltf-transform/core';
import { validateBytes } from 'gltf-validator';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const MODELS_DIR = path.resolve(__dirname, '../../public/assets/bonkimals/models');

const SDF_SPECIES = ['bo', 'miu', 'mochi', 'bep', 'com', 'bong', 'hatde', 'bu'];

/**
 * Canonical 12 Tier-1 gameplay bones matching bm_protocol::RIG_BONE_NAMES
 * and rigPoseMath.ts TIER1_BONE_NAMES.
 * World positions are calibrated to the HappyClub-SDF-Sculptor-v1 plushie anatomy
 * (x in [-0.58, 0.58], y in [0.01, 1.41..2.01], +Z forward).
 */
const BONE_DEFS = [
  { name: 'pelvis',      parent: null,          local: [0.0, 0.34, 0.0],    world: [0.0, 0.34, 0.0] },
  { name: 'spine',       parent: 'pelvis',      local: [0.0, 0.22, 0.0],    world: [0.0, 0.56, 0.0] },
  { name: 'chest',       parent: 'spine',       local: [0.0, 0.20, 0.0],    world: [0.0, 0.76, 0.0] },
  { name: 'head',        parent: 'chest',       local: [0.0, 0.22, 0.0],    world: [0.0, 0.98, 0.0] },
  { name: 'upper_arm_l', parent: 'chest',       local: [-0.36, -0.08, 0.0], world: [-0.36, 0.68, 0.0] },
  { name: 'forearm_l',   parent: 'upper_arm_l', local: [-0.14, -0.06, 0.0], world: [-0.50, 0.62, 0.0] },
  { name: 'upper_arm_r', parent: 'chest',       local: [0.36, -0.08, 0.0],  world: [0.36, 0.68, 0.0] },
  { name: 'forearm_r',   parent: 'upper_arm_r', local: [0.14, -0.06, 0.0],  world: [0.50, 0.62, 0.0] },
  { name: 'thigh_l',     parent: 'pelvis',      local: [-0.16, -0.14, 0.0], world: [-0.16, 0.20, 0.0] },
  { name: 'shin_l',      parent: 'thigh_l',     local: [0.0, -0.12, 0.0],   world: [-0.16, 0.08, 0.0] },
  { name: 'thigh_r',     parent: 'pelvis',      local: [0.16, -0.14, 0.0],  world: [0.16, 0.20, 0.0] },
  { name: 'shin_r',      parent: 'thigh_r',     local: [0.0, -0.12, 0.0],   world: [0.16, 0.08, 0.0] },
];

const SOCKET_DEFS = [
  { name: 'socket_head',   parent: 'head',      local: [0.0, 0.46, 0.0] },
  { name: 'socket_eyes',   parent: 'head',      local: [0.0, 0.08, 0.34] },
  { name: 'socket_neck',   parent: 'chest',     local: [0.0, 0.14, 0.22] },
  { name: 'socket_hand_l', parent: 'forearm_l', local: [-0.08, -0.02, 0.04] },
  { name: 'socket_hand_r', parent: 'forearm_r', local: [0.08, -0.02, 0.04] },
];

const HEAD_CHILD_NAMES = new Set([
  'LeftEye', 'RightEye', 'LeftPupil', 'RightPupil',
  'LeftCatch1', 'LeftCatch2', 'RightCatch1', 'RightCatch2',
  'Snout',
]);

/**
 * Compute smooth, anatomical 4-bone skinning weights for a vertex (x, y, z)
 * on the HappyClub-SDF-Sculptor-v1 plushie body mesh.
 */
function computeSkinWeights(x, y, z) {
  const scores = new Float32Array(BONE_DEFS.length);
  const absX = Math.abs(x);

  // Distance-based Gaussian weights with anatomical region gating so arms/legs
  // don't pull the torso and head doesn't pull the shoulders.
  for (let i = 0; i < BONE_DEFS.length; i += 1) {
    const [bx, by, bz] = BONE_DEFS[i].world;
    const dx = x - bx;
    const dy = y - by;
    const dz = (z - bz) * 0.55; // softer falloff front-to-back (snout/tail)
    const distSq = dx * dx + dy * dy + dz * dz;

    let sigma = 0.22;
    let boost = 1.0;

    if (i === 3) {
      // head: dominates above y = 0.88
      sigma = 0.28;
      if (y > 0.88) boost = 3.5;
      if (y < 0.72) boost = 0.05;
    } else if (i === 4 || i === 5) {
      // left arm (x < 0)
      sigma = 0.15;
      if (x > -0.22 || y > 0.88 || y < 0.32) boost = 0.001;
      else if (x < -0.34) boost = 3.2;
    } else if (i === 6 || i === 7) {
      // right arm (x > 0)
      sigma = 0.15;
      if (x < 0.22 || y > 0.88 || y < 0.32) boost = 0.001;
      else if (x > 0.34) boost = 3.2;
    } else if (i === 8 || i === 9) {
      // left leg (x <= 0, y < 0.34)
      sigma = 0.15;
      if (x > 0.04 || y > 0.38) boost = 0.001;
      else if (y < 0.28 && x < -0.04) boost = 3.0;
    } else if (i === 10 || i === 11) {
      // right leg (x >= 0, y < 0.34)
      sigma = 0.15;
      if (x < -0.04 || y > 0.38) boost = 0.001;
      else if (y < 0.28 && x > 0.04) boost = 3.0;
    } else {
      // pelvis (0), spine (1), chest (2)
      sigma = 0.24;
      if (absX > 0.42 && y > 0.42 && y < 0.84) boost = 0.15;
    }

    scores[i] = boost * Math.exp(-distSq / (2 * sigma * sigma));
  }

  // Pick top 4 weights
  const topIdx = [0, 0, 0, 0];
  const topW = [0, 0, 0, 0];
  for (let i = 0; i < scores.length; i += 1) {
    const s = scores[i];
    for (let k = 0; k < 4; k += 1) {
      if (s > topW[k]) {
        for (let m = 3; m > k; m -= 1) {
          topW[m] = topW[m - 1];
          topIdx[m] = topIdx[m - 1];
        }
        topW[k] = s;
        topIdx[k] = i;
        break;
      }
    }
  }

  const sum = topW[0] + topW[1] + topW[2] + topW[3];
  if (sum <= 1e-8) {
    return { joints: [0, 0, 0, 0], weights: [1, 0, 0, 0] };
  }
  return {
    joints: topIdx,
    weights: [topW[0] / sum, topW[1] / sum, topW[2] / sum, topW[3] / sum],
  };
}

async function rigSdfGlb(speciesId) {
  const filePath = path.join(MODELS_DIR, `${speciesId}.glb`);
  const io = new NodeIO();
  const doc = await io.read(filePath);
  const root = doc.getRoot();
  const scene = root.listScenes()[0];
  const buffer = root.listBuffers()[0] ?? doc.createBuffer();

  // Skip if already rigged
  if (root.listSkins().length > 0) {
    console.log(`[skip] ${speciesId}.glb already has a skin`);
    return;
  }

  // Create bone hierarchy
  const boneNodes = new Map();
  for (const def of BONE_DEFS) {
    const node = doc.createNode(def.name).setTranslation(def.local);
    boneNodes.set(def.name, node);
    if (def.parent) {
      boneNodes.get(def.parent).addChild(node);
    } else {
      scene.addChild(node);
    }
  }

  // Create socket nodes
  for (const sdef of SOCKET_DEFS) {
    const snode = doc.createNode(sdef.name).setTranslation(sdef.local);
    boneNodes.get(sdef.parent).addChild(snode);
  }

  // Build Inverse Bind Matrices (column-major 4x4)
  const ibmData = new Float32Array(BONE_DEFS.length * 16);
  for (let i = 0; i < BONE_DEFS.length; i += 1) {
    const [wx, wy, wz] = BONE_DEFS[i].world;
    const o = i * 16;
    ibmData[o + 0] = 1;
    ibmData[o + 5] = 1;
    ibmData[o + 10] = 1;
    ibmData[o + 12] = -wx;
    ibmData[o + 13] = -wy;
    ibmData[o + 14] = -wz;
    ibmData[o + 15] = 1;
  }
  const ibmAccessor = doc.createAccessor('inverseBindMatrices')
    .setType('MAT4')
    .setArray(ibmData)
    .setBuffer(buffer);

  const skin = doc.createSkin(`${speciesId}_skin`)
    .setInverseBindMatrices(ibmAccessor)
    .setSkeleton(boneNodes.get('pelvis'));
  for (const def of BONE_DEFS) {
    skin.addJoint(boneNodes.get(def.name));
  }

  const headBone = boneNodes.get('head');
  const headWorld = BONE_DEFS.find((b) => b.name === 'head').world;

  // Skin Body mesh & parent Eyes/Snout under head bone
  for (const node of [...scene.listChildren()]) {
    const name = node.getName();
    if (boneNodes.has(name)) continue;

    if (HEAD_CHILD_NAMES.has(name)) {
      const t = node.getTranslation();
      scene.removeChild(node);
      node.setTranslation([t[0] - headWorld[0], t[1] - headWorld[1], t[2] - headWorld[2]]);
      headBone.addChild(node);
      continue;
    }

    const mesh = node.getMesh();
    if (!mesh) continue;

    for (const prim of mesh.listPrimitives()) {
      const posAcc = prim.getAttribute('POSITION');
      if (!posAcc) continue;
      const count = posAcc.getCount();
      const jointsArr = new Uint16Array(count * 4);
      const weightsArr = new Float32Array(count * 4);
      const v = [0, 0, 0];

      for (let i = 0; i < count; i += 1) {
        posAcc.getElement(i, v);
        const { joints, weights } = computeSkinWeights(v[0], v[1], v[2]);
        jointsArr[i * 4 + 0] = joints[0];
        jointsArr[i * 4 + 1] = joints[1];
        jointsArr[i * 4 + 2] = joints[2];
        jointsArr[i * 4 + 3] = joints[3];
        weightsArr[i * 4 + 0] = weights[0];
        weightsArr[i * 4 + 1] = weights[1];
        weightsArr[i * 4 + 2] = weights[2];
        weightsArr[i * 4 + 3] = weights[3];
      }

      const jointsAcc = doc.createAccessor(`${name}_JOINTS_0`)
        .setType('VEC4')
        .setArray(jointsArr)
        .setBuffer(buffer);
      const weightsAcc = doc.createAccessor(`${name}_WEIGHTS_0`)
        .setType('VEC4')
        .setArray(weightsArr)
        .setBuffer(buffer);

      prim.setAttribute('JOINTS_0', jointsAcc);
      prim.setAttribute('WEIGHTS_0', weightsAcc);
    }

    node.setSkin(skin);
  }

  root.getAsset().generator = 'HappyClub-SDF-Sculptor-v1 + Bonkimals-12Bone-AutoRig';
  const glbBytes = await io.writeBinary(doc);

  const report = await validateBytes(glbBytes);
  const errors = report.issues.numErrors;
  if (errors > 0) {
    console.error(`[FAIL] ${speciesId}.glb has ${errors} gltf-validator errors:`, report.issues.messages.slice(0, 5));
    process.exitCode = 1;
    return;
  }

  fs.writeFileSync(filePath, glbBytes);
  console.log(`[OK] ${speciesId}.glb rigged (12 bones + 5 sockets, ${(glbBytes.byteLength / 1024).toFixed(1)} KB, 0 validator errors)`);
}

async function main() {
  for (const id of SDF_SPECIES) {
    await rigSdfGlb(id);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
