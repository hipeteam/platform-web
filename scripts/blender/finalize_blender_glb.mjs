#!/usr/bin/env node
/**
 * Post-processes a Blender-exported character GLB (`*_blender_lod0.glb`):
 * 1. Reorders Skin joints & remaps JOINTS_0 to exact `GAMEPLAY_28_BONES` (0..27).
 * 2. Attaches shared plush stitch-normal & roughness PBR textures (sharp).
 * 3. Attaches all 49 canonical + 9 legacy alias animations from `poseAnimations.mjs`.
 * 4. Adds the 6 canonical `socket_*` attachment nodes.
 * 5. Produces quantized/Meshopt-compressed LOD0 (`<= 600 KB`) and simplified LOD1 (`<= 1,500 tris`).
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { NodeIO } from '@gltf-transform/core';
import {
  ALL_EXTENSIONS,
  EXTMeshoptCompression,
  KHRMeshQuantization,
} from '@gltf-transform/extensions';
import { cloneDocument, dedup, quantize, reorder, resample, simplify, weld } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';
import {
  CANONICAL_CHIBI_23_BONES,
  CANONICAL_CLIP_SPECS,
  FPS,
  GAMEPLAY_28_BONES,
  LEGACY_ALIAS_MAP,
  MORPH_TARGET_NAMES,
  TIER1_BONES,
  buildSocketNodeDefinitions,
  encodePoseTableBinary12,
  sampleClipAt30Fps,
} from './lib/poseAnimations.mjs';
import {
  SPECIES_SPECS,
  generatePlushRoughnessPng,
  generatePlushStitchNormalPng,
} from './lib/plushieTextures.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const WEB_ROOT = path.resolve(__dirname, '../..');
const API_ANIM_DIR = path.resolve(WEB_ROOT, '../platform-api/games/bonkimals/maps/anim');
const WEB_ANIM_DIR = path.join(WEB_ROOT, 'public/assets/bonkimals/anim');

function reorderSkinToCanonical(doc, skin, mesh) {
  const oldJoints = skin.listJoints();
  const byName = new Map(oldJoints.map((j, idx) => [j.getName(), { node: j, oldIdx: idx }]));
  const isChibi23 = byName.has('spine') && !byName.has('spine_01');
  const boneOrder = isChibi23 ? CANONICAL_CHIBI_23_BONES : GAMEPLAY_28_BONES;
  const oldToNew = new Map();
  const newJoints = [];

  for (let newIdx = 0; newIdx < boneOrder.length; newIdx += 1) {
    const name = boneOrder[newIdx];
    const entry = byName.get(name);
    if (!entry) {
      throw new Error(`Missing canonical bone '${name}' in Blender skin`);
    }
    oldToNew.set(entry.oldIdx, newIdx);
    newJoints.push(entry.node);
  }

  for (const j of oldJoints) skin.removeJoint(j);
  for (const j of newJoints) skin.addJoint(j);

  for (const prim of mesh.listPrimitives()) {
    const jointsAttr = prim.getAttribute('JOINTS_0');
    if (!jointsAttr) continue;
    const arr = jointsAttr.getArray();
    for (let i = 0; i < arr.length; i += 1) {
      arr[i] = oldToNew.get(arr[i]) ?? 0;
    }
    jointsAttr.setArray(arr);
  }

  const ibm = skin.getInverseBindMatrices();
  if (ibm) {
    const src = ibm.getArray();
    const dst = new Float32Array(boneOrder.length * 16);
    for (let newIdx = 0; newIdx < boneOrder.length; newIdx += 1) {
      const entry = byName.get(boneOrder[newIdx]);
      const srcOff = entry.oldIdx * 16;
      dst.set(src.subarray(srcOff, srcOff + 16), newIdx * 16);
    }
    ibm.setArray(dst);
  }

  return { joints: newJoints, isChibi23 };
}

function attachCanonicalSockets(doc, jointsByName, speciesCfg) {
  const sockets = buildSocketNodeDefinitions(speciesCfg);
  for (const s of sockets) {
    const parent = jointsByName.get(s.parent);
    if (!parent) continue;
    if (parent.listChildren().some((c) => c.getName() === s.name)) continue;
    const sockNode = doc.createNode(s.name).setTranslation([0, 0, 0]);
    parent.addChild(sockNode);
  }
}

function quatMul(a, b) {
  const [ax, ay, az, aw] = a;
  const [bx, by, bz, bw] = b;
  return [
    aw * bx + ax * bw + ay * bz - az * by,
    aw * by - ax * bz + ay * bw + az * bx,
    aw * bz + ax * by - ay * bx + az * bw,
    aw * bw - ax * bx - ay * by - az * bz,
  ];
}

function quatConj(q) {
  return [-q[0], -q[1], -q[2], q[3]];
}

function quatNormalize(q) {
  const len = Math.hypot(q[0], q[1], q[2], q[3]) || 1;
  return [q[0] / len, q[1] / len, q[2] / len, q[3] / len];
}

function getNodeWorldRestQuat(node) {
  const chain = [];
  let cur = node;
  while (cur) {
    chain.push(cur.getRotation());
    cur = cur.getParentNode();
  }
  let acc = [0, 0, 0, 1];
  for (let i = chain.length - 1; i >= 0; i -= 1) {
    acc = quatMul(acc, chain[i]);
  }
  return quatNormalize(acc);
}

function attachCanonicalAnimations(doc, buf, jointsByName, meshNode, speciesId, isChibi23) {
  for (const existing of doc.getRoot().listAnimations()) {
    existing.dispose();
  }

  const pelvisNode = jointsByName.get('pelvis');
  const pelvisRestTrans = pelvisNode ? pelvisNode.getTranslation() : [0, 0.34, 0];
  const pelvisRestY = pelvisRestTrans[1];

  // Precompute local rest rotation & world rest rotation for every animated joint
  // so world-space delta keyframes from `poseAnimations.mjs` compose cleanly onto
  // Blender-exported armatures without overwriting bone bind orientations!
  const restLocalByName = new Map();
  const restWorldByName = new Map();
  for (const [bName, node] of jointsByName.entries()) {
    restLocalByName.set(bName, quatNormalize(node.getRotation()));
    restWorldByName.set(bName, getNodeWorldRestQuat(node));
  }

  const addClip = (animName, sourceClipName, frames, loop) => {
    const sampled = sampleClipAt30Fps(sourceClipName, frames, loop, speciesId, pelvisRestY);
    const anim = doc.createAnimation(animName);
    const timeAcc = doc.createAccessor().setType('SCALAR').setArray(sampled.times).setBuffer(buf);

    if (pelvisNode) {
      const composedPelvis = new Float32Array(sampled.pelvisTranslations.length);
      for (let i = 0; i < sampled.pelvisTranslations.length; i += 3) {
        const dx = sampled.pelvisTranslations[i];
        const dy = sampled.pelvisTranslations[i + 1] - pelvisRestY;
        const dz = sampled.pelvisTranslations[i + 2];
        composedPelvis[i] = pelvisRestTrans[0] + dx;
        composedPelvis[i + 1] = pelvisRestTrans[1] + dy;
        composedPelvis[i + 2] = pelvisRestTrans[2] + dz;
      }
      const pTransAcc = doc.createAccessor().setType('VEC3').setArray(composedPelvis).setBuffer(buf);
      const pTransSampler = doc.createAnimationSampler().setInput(timeAcc).setOutput(pTransAcc).setInterpolation('LINEAR');
      anim.addSampler(pTransSampler);
      anim.addChannel(
        doc.createAnimationChannel().setSampler(pTransSampler).setTargetNode(pelvisNode).setTargetPath('translation'),
      );
    }

    const animBoneNames = isChibi23
      ? [...TIER1_BONES, 'fx_ear_l', 'fx_ear_r', 'fx_tail_1', 'fx_tail_2', 'fx_belly']
      : GAMEPLAY_28_BONES;
    const sourceMap = isChibi23 ? sampled.boneQuats : sampled.boneQuats28;

    for (const bName of animBoneNames) {
      const node = jointsByName.get(bName);
      const qArr = sourceMap[bName];
      if (!node || !qArr) continue;
      const qRestLocal = restLocalByName.get(bName) ?? [0, 0, 0, 1];
      const qRestWorld = restWorldByName.get(bName) ?? [0, 0, 0, 1];
      const qRestWorldInv = quatConj(qRestWorld);
      const composed = new Float32Array(qArr.length);
      for (let i = 0; i < qArr.length; i += 4) {
        const qDelta = [qArr[i], qArr[i + 1], qArr[i + 2], qArr[i + 3]];
        // q_anim_local = q_rest_local * (q_rest_world^-1 * q_delta * q_rest_world)
        const qLocalDelta = quatMul(quatMul(qRestWorldInv, qDelta), qRestWorld);
        const qFinal = quatNormalize(quatMul(qRestLocal, qLocalDelta));
        composed[i] = qFinal[0];
        composed[i + 1] = qFinal[1];
        composed[i + 2] = qFinal[2];
        composed[i + 3] = qFinal[3];
      }
      const rotAcc = doc.createAccessor().setType('VEC4').setArray(composed).setBuffer(buf);
      const rotSampler = doc.createAnimationSampler().setInput(timeAcc).setOutput(rotAcc).setInterpolation('LINEAR');
      anim.addSampler(rotSampler);
      anim.addChannel(
        doc.createAnimationChannel().setSampler(rotSampler).setTargetNode(node).setTargetPath('rotation'),
      );
    }

    if (meshNode) {
      const wAcc = doc.createAccessor().setType('SCALAR').setArray(sampled.morphWeights).setBuffer(buf);
      const wSampler = doc.createAnimationSampler().setInput(timeAcc).setOutput(wAcc).setInterpolation('LINEAR');
      anim.addSampler(wSampler);
      anim.addChannel(
        doc.createAnimationChannel().setSampler(wSampler).setTargetNode(meshNode).setTargetPath('weights'),
      );
    }
  };

  for (const spec of CANONICAL_CLIP_SPECS) {
    addClip(spec.name, spec.name, spec.frames, spec.loop);
  }
  const aliasMap = LEGACY_ALIAS_MAP(speciesId);
  for (const [aliasName, targetName] of Object.entries(aliasMap)) {
    const targetSpec = CANONICAL_CLIP_SPECS.find((c) => c.name === targetName);
    if (targetSpec) {
      addClip(aliasName, targetName, targetSpec.frames, targetSpec.loop);
    }
  }
}

function exportPoseTables12() {
  fs.mkdirSync(WEB_ANIM_DIR, { recursive: true });
  fs.mkdirSync(API_ANIM_DIR, { recursive: true });

  const manifest = {
    version: 2,
    fps: FPS,
    boneCount: TIER1_BONES.length,
    bones: TIER1_BONES,
    clips: [],
  };

  for (const spec of CANONICAL_CLIP_SPECS) {
    const sampled = sampleClipAt30Fps(spec.name, spec.frames, spec.loop, 'bo', 0.34);
    const binBuf = encodePoseTableBinary12(spec.frames, sampled.binQuats12);
    fs.writeFileSync(path.join(WEB_ANIM_DIR, `${spec.name}.bin`), binBuf);
    fs.writeFileSync(path.join(API_ANIM_DIR, `${spec.name}.bin`), binBuf);
    manifest.clips.push({
      name: spec.name,
      file: `${spec.name}.bin`,
      frames: spec.frames,
      fps: FPS,
      durationSec: Number((spec.frames / FPS).toFixed(4)),
      loop: spec.loop,
      bytes: binBuf.length,
    });
  }

  const manifestJson = JSON.stringify(manifest, null, 2) + '\n';
  fs.writeFileSync(path.join(WEB_ANIM_DIR, 'manifest.json'), manifestJson, 'utf8');
  fs.writeFileSync(path.join(API_ANIM_DIR, 'manifest.json'), manifestJson, 'utf8');
  console.log(`Exported ${manifest.clips.length} native 12-bone anim/*.bin pose tables to web & api.`);
}

async function main() {
  const args = process.argv.slice(2);
  let speciesId = 'bo';
  let customInputPath = '';
  let exportAnim = false;
  for (let i = 0; i < args.length; i += 1) {
    if (args[i] === '--input' && args[i + 1]) {
      customInputPath = path.resolve(args[i + 1]);
      i += 1;
    } else if (args[i] === '--export-anim') {
      exportAnim = true;
    } else if (!args[i].startsWith('--')) {
      speciesId = args[i];
    }
  }

  const speciesCfg = SPECIES_SPECS[speciesId];
  if (!speciesCfg) {
    throw new Error(`Unknown speciesId: ${speciesId}`);
  }

  await MeshoptEncoder.ready;
  await MeshoptSimplifier.ready;

  const io = new NodeIO()
    .registerExtensions(ALL_EXTENSIONS)
    .registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptEncoder });

  const defaultChibiPath = path.join(WEB_ROOT, 'scripts/blender/sources', `${speciesId}_chibi_lod0.glb`);
  const defaultLegacyPath = path.join(WEB_ROOT, 'scripts/blender/sources', `${speciesId}_blender_lod0.glb`);
  const rawLod0Path = customInputPath || (fs.existsSync(defaultChibiPath) ? defaultChibiPath : defaultLegacyPath);
  const outLod0Path = path.join(WEB_ROOT, 'public/assets/bonkimals/models', `${speciesId}.glb`);
  const outLod1Path = path.join(WEB_ROOT, 'public/assets/bonkimals/models', `${speciesId}_lod1.glb`);

  const doc = await io.read(rawLod0Path);
  const root = doc.getRoot();
  const buf = root.listBuffers()[0] ?? doc.createBuffer('main');
  const skin = root.listSkins()[0];
  const mesh = root.listMeshes()[0];
  const meshNode = root.listNodes().find((n) => n.getMesh() === mesh);

  mesh.setExtras({ ...(mesh.getExtras() ?? {}), targetNames: [...MORPH_TARGET_NAMES] });

  // Compress any large embedded albedo textures via sharp resize(256) + JPEG(72) so GLB stays <= 600 KB
  for (const tex of root.listTextures()) {
    const imgBuf = tex.getImage();
    if (imgBuf && imgBuf.byteLength > 20000) {
      const optimized = await sharp(Buffer.from(imgBuf))
        .resize(256, 256, { fit: 'fill' })
        .jpeg({ quality: 72, mozjpeg: true })
        .toBuffer();
      tex.setImage(optimized).setMimeType('image/jpeg');
    }
  }

  // Attach shared plush fabric normal & roughness maps to plush materials
  const normalPng = await generatePlushStitchNormalPng(96);
  const roughPng = await generatePlushRoughnessPng(96);
  const normalTex = doc.createTexture('plush_normal').setMimeType('image/png').setImage(normalPng);
  const roughTex = doc.createTexture('plush_rough').setMimeType('image/png').setImage(roughPng);
  for (const mat of root.listMaterials()) {
    const name = (mat.getName() ?? '').toLowerCase();
    if (!name.includes('eye') && !name.includes('nose')) {
      mat.setNormalTexture(normalTex).setNormalScale(0.42);
      mat.setMetallicRoughnessTexture(roughTex);
    }
  }

  const { joints, isChibi23 } = reorderSkinToCanonical(doc, skin, mesh);
  const jointsByName = new Map(joints.map((j) => [j.getName(), j]));
  if (!isChibi23) {
    attachCanonicalSockets(doc, jointsByName, speciesCfg);
  }
  attachCanonicalAnimations(doc, buf, jointsByName, meshNode, speciesId, isChibi23);

  const transformDoc = async (targetDoc) => {
    await targetDoc.transform(
      resample({ tolerance: 0.0005 }),
      dedup({ propertyTypes: ['Accessor'] }),
      reorder({ encoder: MeshoptEncoder, target: 'size' }),
      quantize({
        pattern: /^(NORMAL|TANGENT|TEXCOORD|JOINTS|WEIGHTS|COLOR)(_\d+)?$/,
        quantizeNormal: 8,
        quantizeTexcoord: 12,
        quantizeWeight: 8,
        cleanup: true,
      }),
    );
    targetDoc.createExtension(KHRMeshQuantization).setRequired(true);
    targetDoc
      .createExtension(EXTMeshoptCompression)
      .setRequired(true)
      .setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.FILTER });
  };

  // Clone before Meshopt compression for LOD1 simplification
  const docLod1 = cloneDocument(doc);
  await docLod1.transform(
    weld({ tolerance: 0.002 }),
    simplify({ simplifier: MeshoptSimplifier, ratio: 0.25, error: 0.05, lockBorder: false }),
  );

  await transformDoc(doc);
  await transformDoc(docLod1);

  await io.write(outLod0Path, doc);
  await io.write(outLod1Path, docLod1);

  const s0 = (fs.statSync(outLod0Path).size / 1024).toFixed(1);
  const s1 = (fs.statSync(outLod1Path).size / 1024).toFixed(1);
  console.log(`FINALIZED ${speciesId} (${isChibi23 ? 'chibi-23' : 'legacy-28'}): LOD0=${s0} KB, LOD1=${s1} KB`);

  if (exportAnim) {
    exportPoseTables12();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
