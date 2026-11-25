#!/usr/bin/env node
/**
 * Deterministic Headless Wave-5 3D Asset & Pose-Table Builder for Bonkimals.
 *
 * Outputs (strictly inside owned paths):
 * - public/assets/bonkimals/models/{species}.glb        (LOD0: 3,500-5,500 tris)
 * - public/assets/bonkimals/models/{species}_lod1.glb   (LOD1: <= 1,500 tris)
 * - public/assets/bonkimals/weapons/*.glb                                          (12 weapons + 2 props)
 * - public/assets/bonkimals/accessories/*.glb                                      (5 socket accessories)
 * - public/assets/bonkimals/anim/*.bin + manifest.json                             (49 30fps 28-bone pose tables)
 * - ../platform-api/games/bonkimals/maps/anim/*.bin + manifest.json                (exact mirror for bm-sim)
 * - public/assets/bonkimals/references/*.png                                       (visual bible PNG turnarounds)
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { Document, NodeIO } from '@gltf-transform/core';
import {
  ALL_EXTENSIONS,
  EXTMeshoptCompression,
  KHRMaterialsClearcoat,
  KHRMaterialsSheen,
  KHRMeshQuantization,
} from '@gltf-transform/extensions';
import { dedup, prune, quantize, reorder, resample } from '@gltf-transform/functions';
import { MeshoptEncoder } from 'meshoptimizer';

import {
  SPECIES_SPECS,
  generatePlushRoughnessPng,
  generatePlushStitchNormalPng,
  generateSpeciesAlbedoPng,
} from './lib/plushieTextures.mjs';
import { buildSpeciesPlushieMeshes } from './lib/plushieMeshGen.mjs';
import {
  CANONICAL_CLIP_SPECS,
  FPS,
  GAMEPLAY_28_BONES,
  LEGACY_ALIAS_MAP,
  MORPH_TARGET_NAMES,
  encodePoseTableBinary,
  sampleClipAt30Fps,
} from './lib/poseAnimations.mjs';
import { buildAllAccessories, buildAllWeapons } from './lib/weaponsAndAccessories.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const WEB_ROOT = path.resolve(__dirname, '../..');
const ASSETS_DIR = path.join(WEB_ROOT, 'public', 'assets', 'bonkimals');
const MODELS_DIR = path.join(ASSETS_DIR, 'models');
const WEAPONS_DIR = path.join(ASSETS_DIR, 'weapons');
const ACCESSORIES_DIR = path.join(ASSETS_DIR, 'accessories');
const ANIM_WEB_DIR = path.join(ASSETS_DIR, 'anim');
const REF_DIR = path.join(ASSETS_DIR, 'references');
const API_ANIM_DIR = path.resolve(WEB_ROOT, '../platform-api/games/bonkimals/maps/anim');

function srgbToLinear(c) {
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

function hexToLinearRgba(hex, alpha = 1.0) {
  const clean = hex.replace('#', '');
  const r = srgbToLinear(parseInt(clean.slice(0, 2), 16) / 255);
  const g = srgbToLinear(parseInt(clean.slice(2, 4), 16) / 255);
  const b = srgbToLinear(parseInt(clean.slice(4, 6), 16) / 255);
  return [r, g, b, alpha];
}

function computeTangents(positions, normals, uvs, indices) {
  const vCount = positions.length / 3;
  const tan1 = new Float32Array(vCount * 3);
  const tan2 = new Float32Array(vCount * 3);

  for (let i = 0; i < indices.length; i += 3) {
    const i1 = indices[i], i2 = indices[i + 1], i3 = indices[i + 2];
    const x1 = positions[i2 * 3] - positions[i1 * 3];
    const y1 = positions[i2 * 3 + 1] - positions[i1 * 3 + 1];
    const z1 = positions[i2 * 3 + 2] - positions[i1 * 3 + 2];
    const x2 = positions[i3 * 3] - positions[i1 * 3];
    const y2 = positions[i3 * 3 + 1] - positions[i1 * 3 + 1];
    const z2 = positions[i3 * 3 + 2] - positions[i1 * 3 + 2];

    const s1 = uvs[i2 * 2] - uvs[i1 * 2];
    const t1 = uvs[i2 * 2 + 1] - uvs[i1 * 2 + 1];
    const s2 = uvs[i3 * 2] - uvs[i1 * 2];
    const t2 = uvs[i3 * 2 + 1] - uvs[i1 * 2 + 1];

    const det = s1 * t2 - s2 * t1;
    if (Math.abs(det) < 1e-10) continue;
    const r = 1.0 / det;
    const sx = (t2 * x1 - t1 * x2) * r;
    const sy = (t2 * y1 - t1 * y2) * r;
    const sz = (t2 * z1 - t1 * z2) * r;
    const tx = (s1 * x2 - s2 * x1) * r;
    const ty = (s1 * y2 - s2 * y1) * r;
    const tz = (s1 * z2 - s2 * z1) * r;

    for (const vi of [i1, i2, i3]) {
      tan1[vi * 3] += sx; tan1[vi * 3 + 1] += sy; tan1[vi * 3 + 2] += sz;
      tan2[vi * 3] += tx; tan2[vi * 3 + 1] += ty; tan2[vi * 3 + 2] += tz;
    }
  }

  const out = new Float32Array(vCount * 4);
  for (let v = 0; v < vCount; v += 1) {
    const nx = normals[v * 3], ny = normals[v * 3 + 1], nz = normals[v * 3 + 2];
    const tx = tan1[v * 3], ty = tan1[v * 3 + 1], tz = tan1[v * 3 + 2];
    const dot = nx * tx + ny * ty + nz * tz;
    let ox = tx - nx * dot;
    let oy = ty - ny * dot;
    let oz = tz - nz * dot;
    const len = Math.hypot(ox, oy, oz);
    if (len < 1e-6) {
      // Orthogonal fallback tangent
      const ref = Math.abs(ny) < 0.9 ? [0, 1, 0] : [1, 0, 0];
      ox = ny * ref[2] - nz * ref[1];
      oy = nz * ref[0] - nx * ref[2];
      oz = nx * ref[1] - ny * ref[0];
      const fLen = Math.hypot(ox, oy, oz) || 1;
      ox /= fLen; oy /= fLen; oz /= fLen;
    } else {
      ox /= len; oy /= len; oz /= len;
    }
    const cx = ny * tz - nz * ty;
    const cy = nz * tx - nx * tz;
    const cz = nx * ty - ny * tx;
    const handed = (cx * tan2[v * 3] + cy * tan2[v * 3 + 1] + cz * tan2[v * 3 + 2]) < 0 ? -1 : 1;
    out[v * 4] = ox;
    out[v * 4 + 1] = oy;
    out[v * 4 + 2] = oz;
    out[v * 4 + 3] = handed;
  }
  return out;
}

function buildInverseBindMatrices(bones) {
  const ibm = new Float32Array(bones.length * 16);
  for (let i = 0; i < bones.length; i += 1) {
    const [wx, wy, wz] = bones[i].world;
    const o = i * 16;
    ibm[o + 0] = 1; ibm[o + 5] = 1; ibm[o + 10] = 1; ibm[o + 15] = 1;
    ibm[o + 12] = -wx;
    ibm[o + 13] = -wy;
    ibm[o + 14] = -wz;
  }
  return ibm;
}

/**
 * Builds and optimizes a rigged character GLB (LOD0 or LOD1) using @gltf-transform/core.
 */
async function buildCharacterGlb(speciesId, lod, sharedNormalPng, sharedRoughPng, io) {
  const meshSpec = buildSpeciesPlushieMeshes(speciesId, lod);
  const albedoPng = await generateSpeciesAlbedoPng(speciesId, lod === 1 ? 256 : 512);

  const doc = new Document();
  const buf = doc.createBuffer('main');

  // Textures
  const albedoTex = doc.createTexture(`${speciesId}_albedo`).setMimeType('image/png').setImage(albedoPng);
  const normalTex = doc.createTexture('plush_stitch_normal').setMimeType('image/png').setImage(sharedNormalPng);
  const roughTex = doc.createTexture('plush_roughness').setMimeType('image/png').setImage(sharedRoughPng);

  const sheenExt = doc.createExtension(KHRMaterialsSheen);
  const clearcoatExt = doc.createExtension(KHRMaterialsClearcoat);

  // Materials
  const furMat = doc.createMaterial('MattePlushFur')
    .setBaseColorFactor([1, 1, 1, 1])
    .setBaseColorTexture(albedoTex)
    .setNormalTexture(normalTex)
    .setNormalScale(0.75)
    .setMetallicRoughnessTexture(roughTex)
    .setMetallicFactor(0.0)
    .setRoughnessFactor(1.0)
    .setExtension(
      'KHR_materials_sheen',
      sheenExt.createSheen().setSheenColorFactor([1.0, 0.95, 0.88]).setSheenRoughnessFactor(0.42),
    );

  const eyeMat = doc.createMaterial('EyeButtonGloss')
    .setBaseColorFactor([0.07, 0.04, 0.03, 1.0])
    .setMetallicFactor(0.05)
    .setRoughnessFactor(0.08)
    .setExtension(
      'KHR_materials_clearcoat',
      clearcoatExt.createClearcoat().setClearcoatFactor(1.0).setClearcoatRoughnessFactor(0.06),
    );

  const catchMat = doc.createMaterial('EyeCatchlightGloss')
    .setBaseColorFactor([1.0, 1.0, 1.0, 1.0])
    .setEmissiveFactor([0.35, 0.35, 0.35])
    .setMetallicFactor(0.0)
    .setRoughnessFactor(0.04);

  const snoutMat = doc.createMaterial('SnoutAndMouth')
    .setBaseColorFactor([1, 1, 1, 1])
    .setBaseColorTexture(albedoTex)
    .setMetallicRoughnessTexture(roughTex)
    .setMetallicFactor(0.0)
    .setRoughnessFactor(0.32);

  const materials = { fur: furMat, eye: eyeMat, catch: catchMat, snout: snoutMat };

  // Mesh & Primitives with 7 Morph Targets
  const gltfMesh = doc.createMesh(`PlushieMesh_${speciesId}${lod === 1 ? '_lod1' : ''}`);
  gltfMesh.setWeights([0, 0, 0, 0, 0, 0, 0]);
  gltfMesh.setExtras({ targetNames: [...MORPH_TARGET_NAMES] });

  for (const primSpec of meshSpec.primitives) {
    const d = primSpec.data;
    const posAcc = doc.createAccessor().setType('VEC3').setArray(d.positions).setBuffer(buf);
    const normAcc = doc.createAccessor().setType('VEC3').setArray(d.normals).setBuffer(buf);
    const uvAcc = doc.createAccessor().setType('VEC2').setArray(d.uvs).setBuffer(buf);
    const jntAcc = doc.createAccessor().setType('VEC4').setArray(d.joints).setBuffer(buf);
    const wgtAcc = doc.createAccessor().setType('VEC4').setArray(d.weights).setBuffer(buf);
    const idxAcc = doc.createAccessor().setType('SCALAR').setArray(d.indices).setBuffer(buf);

    const prim = doc.createPrimitive()
      .setAttribute('POSITION', posAcc)
      .setAttribute('NORMAL', normAcc)
      .setAttribute('TEXCOORD_0', uvAcc)
      .setAttribute('JOINTS_0', jntAcc)
      .setAttribute('WEIGHTS_0', wgtAcc)
      .setIndices(idxAcc)
      .setMaterial(materials[primSpec.materialKey]);

    if (primSpec.materialKey === 'fur') {
      const tangents = computeTangents(d.positions, d.normals, d.uvs, d.indices);
      const tanAcc = doc.createAccessor().setType('VEC4').setArray(tangents).setBuffer(buf);
      prim.setAttribute('TANGENT', tanAcc);
    }

    for (let t = 0; t < MORPH_TARGET_NAMES.length; t += 1) {
      const tPosAcc = doc.createAccessor().setType('VEC3').setArray(d.targets[t]).setBuffer(buf);
      const target = doc.createPrimitiveTarget(MORPH_TARGET_NAMES[t]).setAttribute('POSITION', tPosAcc);
      prim.addTarget(target);
    }

    gltfMesh.addPrimitive(prim);
  }

  // Canonical 28-Bone Hierarchy (GAMEPLAY_28_BONES, indices 0..=27)
  const boneMap = new Map();
  const boneByName = new Map(meshSpec.bones.map((b) => [b.name, b]));
  for (const b of meshSpec.bones) {
    const node = doc.createNode(b.name);
    if (b.parent) {
      const p = boneByName.get(b.parent);
      node.setTranslation([
        b.world[0] - p.world[0],
        b.world[1] - p.world[1],
        b.world[2] - p.world[2],
      ]);
    } else {
      node.setTranslation([...b.world]);
    }
    boneMap.set(b.name, node);
  }
  for (const b of meshSpec.bones) {
    if (b.parent) {
      boneMap.get(b.parent).addChild(boneMap.get(b.name));
    }
  }
  // Attach non-joint cosmetic attachment sockets (socket_head, socket_eyes, socket_neck, socket_back, socket_hand_l/r)
  for (const sock of meshSpec.sockets ?? []) {
    const p = boneByName.get(sock.parent);
    if (!p) continue;
    const sockNode = doc.createNode(sock.name).setTranslation([
      sock.world[0] - p.world[0],
      sock.world[1] - p.world[1],
      sock.world[2] - p.world[2],
    ]);
    boneMap.get(sock.parent).addChild(sockNode);
  }

  const pelvisNode = boneMap.get('pelvis');
  const ibmAcc = doc.createAccessor().setType('MAT4').setArray(buildInverseBindMatrices(meshSpec.bones)).setBuffer(buf);
  const skin = doc.createSkin(`Rig_${speciesId}`)
    .setSkeleton(pelvisNode)
    .setInverseBindMatrices(ibmAcc);
  for (const bName of GAMEPLAY_28_BONES) {
    skin.addJoint(boneMap.get(bName));
  }

  // Root Mesh Node (sibling of pelvis at Scene root -> zero NODE_SKINNED_MESH_NON_ROOT warnings!)
  const meshNode = doc.createNode(`Plushie_${speciesId}`).setMesh(gltfMesh).setSkin(skin);
  const scene = doc.createScene('Scene').addChild(pelvisNode).addChild(meshNode);
  doc.getRoot().setDefaultScene(scene);

  // Embed 49 canonical clips + 9 legacy compatibility aliases (58 total!)
  const pelvisRestY = boneByName.get('pelvis').world[1];
  const addClipToDoc = (animName, sourceClipName, frames, loop) => {
    const sampled = sampleClipAt30Fps(sourceClipName, frames, loop, speciesId, pelvisRestY);
    const anim = doc.createAnimation(animName);
    const timeAcc = doc.createAccessor().setType('SCALAR').setArray(sampled.times).setBuffer(buf);

    // Pelvis vertical bounce (translation only, zero horizontal root motion)
    const pTransAcc = doc.createAccessor().setType('VEC3').setArray(sampled.pelvisTranslations).setBuffer(buf);
    const pTransSampler = doc.createAnimationSampler().setInput(timeAcc).setOutput(pTransAcc).setInterpolation('LINEAR');
    anim.addSampler(pTransSampler);
    anim.addChannel(
      doc.createAnimationChannel().setSampler(pTransSampler).setTargetNode(pelvisNode).setTargetPath('translation'),
    );

    // All 28 canonical bone rotations (1:1 parity with bm-sim .bin pose tables)
    for (const bName of GAMEPLAY_28_BONES) {
      const qArr = sampled.boneQuats28[bName];
      const rotAcc = doc.createAccessor().setType('VEC4').setArray(qArr).setBuffer(buf);
      const rotSampler = doc.createAnimationSampler().setInput(timeAcc).setOutput(rotAcc).setInterpolation('LINEAR');
      anim.addSampler(rotSampler);
      anim.addChannel(
        doc.createAnimationChannel().setSampler(rotSampler).setTargetNode(boneMap.get(bName)).setTargetPath('rotation'),
      );
    }

    // 7 Morph target weights
    const wAcc = doc.createAccessor().setType('SCALAR').setArray(sampled.morphWeights).setBuffer(buf);
    const wSampler = doc.createAnimationSampler().setInput(timeAcc).setOutput(wAcc).setInterpolation('LINEAR');
    anim.addSampler(wSampler);
    anim.addChannel(
      doc.createAnimationChannel().setSampler(wSampler).setTargetNode(meshNode).setTargetPath('weights'),
    );
  };

  for (const spec of CANONICAL_CLIP_SPECS) {
    addClipToDoc(spec.name, spec.name, spec.frames, spec.loop);
  }
  const aliasMap = LEGACY_ALIAS_MAP(speciesId);
  for (const [aliasName, targetName] of Object.entries(aliasMap)) {
    const targetSpec = CANONICAL_CLIP_SPECS.find((c) => c.name === targetName);
    if (targetSpec) {
      addClipToDoc(aliasName, targetName, targetSpec.frames, targetSpec.loop);
    }
  }

  // Compress with resample + dedup + reorder + attribute quantization (preserving exact world-meter POSITION & y=0 soles!) + EXTMeshoptCompression
  await doc.transform(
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
  doc.createExtension(KHRMeshQuantization).setRequired(true);
  doc
    .createExtension(EXTMeshoptCompression)
    .setRequired(true)
    .setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.FILTER });

  const glbBytes = await io.writeBinary(doc);
  return {
    glbBytes,
    tris: meshSpec.totalTris,
    verts: meshSpec.totalVerts,
    clipCount: doc.getRoot().listAnimations().length,
  };
}

/**
 * Builds an optimized static prop/weapon/accessory GLB.
 */
async function buildStaticPropGlb(name, spec, io) {
  const doc = new Document();
  const buf = doc.createBuffer('prop');
  const gltfMesh = doc.createMesh(name);

  for (const partBuilder of spec.parts) {
    const p = partBuilder.toPrimitive();
    const mat = doc.createMaterial(p.materialName)
      .setBaseColorFactor(hexToLinearRgba(p.baseColorHex, p.opacity))
      .setRoughnessFactor(p.roughness)
      .setMetallicFactor(p.metallic);
    if (p.emissiveHex && p.emissiveIntensity > 0) {
      const [er, eg, eb] = hexToLinearRgba(p.emissiveHex, 1);
      mat.setEmissiveFactor([er * p.emissiveIntensity, eg * p.emissiveIntensity, eb * p.emissiveIntensity]);
    }
    if (p.opacity < 0.999) {
      mat.setAlphaMode('BLEND');
    }

    const posAcc = doc.createAccessor().setType('VEC3').setArray(p.positions).setBuffer(buf);
    const normAcc = doc.createAccessor().setType('VEC3').setArray(p.normals).setBuffer(buf);
    const uvAcc = doc.createAccessor().setType('VEC2').setArray(p.uvs).setBuffer(buf);
    const idxAcc = doc.createAccessor().setType('SCALAR').setArray(p.indices).setBuffer(buf);

    const prim = doc.createPrimitive()
      .setAttribute('POSITION', posAcc)
      .setAttribute('NORMAL', normAcc)
      .setAttribute('TEXCOORD_0', uvAcc)
      .setIndices(idxAcc)
      .setMaterial(mat);
    gltfMesh.addPrimitive(prim);
  }

  const rootNode = doc.createNode(name).setMesh(gltfMesh);
  for (const sock of spec.sockets ?? []) {
    rootNode.addChild(doc.createNode(sock.name).setTranslation(sock.pos));
  }
  const scene = doc.createScene('Scene').addChild(rootNode);
  doc.getRoot().setDefaultScene(scene);

  await doc.transform(
    dedup(),
    prune({ keepLeaves: true, keepAttributes: true }),
    quantize({ pattern: /^(NORMAL|TEXCOORD)(_\d+)?$/ }),
  );
  doc.createExtension(KHRMeshQuantization).setRequired(true);
  const glbBytes = await io.writeBinary(doc);
  const tris = spec.parts.reduce((acc, part) => acc + part.indices.length / 3, 0);
  return { glbBytes, tris };
}

/**
 * Generates shared 30fps 28-bone pose tables (.bin + v2 manifest.json) into both platform-web and platform-api.
 */
function exportSharedPoseTables() {
  fs.mkdirSync(ANIM_WEB_DIR, { recursive: true });
  fs.mkdirSync(API_ANIM_DIR, { recursive: true });

  const manifest = {
    version: 2,
    fps: FPS,
    boneCount: GAMEPLAY_28_BONES.length,
    bones: GAMEPLAY_28_BONES,
    clips: [],
  };

  const writeIfChanged = (targetPath, nextBuf) => {
    if (fs.existsSync(targetPath)) {
      const prev = fs.readFileSync(targetPath);
      if (Buffer.compare(prev, nextBuf) === 0) return;
    }
    fs.writeFileSync(targetPath, nextBuf);
  };

  for (const spec of CANONICAL_CLIP_SPECS) {
    const sampled = sampleClipAt30Fps(spec.name, spec.frames, spec.loop, 'bo', 0.34);
    const binBuf = encodePoseTableBinary(spec.frames, sampled.binQuats);
    const fileName = `${spec.name}.bin`;
    writeIfChanged(path.join(ANIM_WEB_DIR, fileName), binBuf);
    writeIfChanged(path.join(API_ANIM_DIR, fileName), binBuf);

    manifest.clips.push({
      name: spec.name,
      file: fileName,
      frames: spec.frames,
      fps: FPS,
      loop: spec.loop,
      bytes: binBuf.length,
    });
  }

  const manifestBuf = Buffer.from(JSON.stringify(manifest, null, 2) + '\n', 'utf8');
  writeIfChanged(path.join(ANIM_WEB_DIR, 'manifest.json'), manifestBuf);
  writeIfChanged(path.join(API_ANIM_DIR, 'manifest.json'), manifestBuf);
  return manifest.clips.length;
}

async function copyReferenceSheets() {
  fs.mkdirSync(REF_DIR, { recursive: true });
  const brainDir = process.env.BONKIMALS_REF_SRC_DIR;
  if (!brainDir) return [];
  const mappings = [
    ['bonkimals_roster_lineup_1794982004348.jpg', 'bonkimals_roster_lineup.png'],
    ['bonkimals_turnaround_sheet_1794982009654.jpg', 'bonkimals_turnaround_sheet.png'],
  ];
  const copied = [];
  for (const [srcName, dstName] of mappings) {
    const srcPath = path.join(brainDir, srcName);
    const dstPath = path.join(REF_DIR, dstName);
    if (fs.existsSync(srcPath)) {
      await sharp(srcPath).png({ compressionLevel: 9 }).toFile(dstPath);
      copied.push(dstPath);
    }
  }
  return copied;
}

async function main() {
  await MeshoptEncoder.ready;
  const speciesArg = process.argv.find((arg) => arg.startsWith('--species='));
  const requestedSpecies = speciesArg
    ? speciesArg.slice('--species='.length).split(',').map((sid) => sid.trim()).filter(Boolean)
    : null;
  const speciesOnly = process.argv.includes('--species-only');
  if (speciesOnly && !requestedSpecies) {
    throw new Error('--species-only requires a comma-separated --species list.');
  }
  const unknownSpecies = requestedSpecies?.filter((sid) => !(sid in SPECIES_SPECS)) ?? [];
  if (unknownSpecies.length > 0) {
    throw new Error(`Unknown species: ${unknownSpecies.join(', ')}`);
  }
  const speciesIds = requestedSpecies ?? Object.keys(SPECIES_SPECS);
  fs.mkdirSync(MODELS_DIR, { recursive: true });
  if (!speciesOnly) {
    fs.mkdirSync(WEAPONS_DIR, { recursive: true });
    fs.mkdirSync(ACCESSORIES_DIR, { recursive: true });
  }

  const io = new NodeIO()
    .registerExtensions(ALL_EXTENSIONS)
    .registerDependencies({ 'meshopt.encoder': MeshoptEncoder });

  console.log('1) Baking shared plush/stitch normal & roughness maps...');
  const sharedNormal256 = await generatePlushStitchNormalPng(256);
  const sharedRough256 = await generatePlushRoughnessPng(256);

  console.log(`2) Building ${speciesIds.length} rigged SkinnedMesh characters (LOD0 + LOD1)...`);
  console.log('Species   | LOD0 Tris | LOD0 Size | LOD1 Tris | LOD1 Size | Clips');
  console.log('----------|-----------|-----------|-----------|-----------|------');
  for (const sid of speciesIds) {
    const lod0 = await buildCharacterGlb(sid, 0, sharedNormal256, sharedRough256, io);
    const lod1 = await buildCharacterGlb(sid, 1, sharedNormal256, sharedRough256, io);
    fs.writeFileSync(path.join(MODELS_DIR, `${sid}.glb`), lod0.glbBytes);
    fs.writeFileSync(path.join(MODELS_DIR, `${sid}_lod1.glb`), lod1.glbBytes);
    console.log(
      `${sid.padEnd(9)} | ${String(lod0.tris).padStart(9)} | ${(lod0.glbBytes.length / 1024).toFixed(1).padStart(6)} KB | ${String(lod1.tris).padStart(9)} | ${(lod1.glbBytes.length / 1024).toFixed(1).padStart(6)} KB | ${lod0.clipCount}`,
    );
  }

  console.log('\n3) Exporting 30fps Tier-1 pose tables (anim/*.bin) to platform-web & platform-api...');
  const binCount = exportSharedPoseTables();
  console.log(`Exported ${binCount} binary pose tables + manifest.json to:\n  - ${ANIM_WEB_DIR}\n  - ${API_ANIM_DIR}`);

  if (!speciesOnly) {
    console.log('\n4) Building 14 weapon & prop GLBs...');
    const weapons = buildAllWeapons();
    for (const [wName, wSpec] of Object.entries(weapons)) {
      const { glbBytes, tris } = await buildStaticPropGlb(wName, wSpec, io);
      fs.writeFileSync(path.join(WEAPONS_DIR, `${wName}.glb`), glbBytes);
      console.log(`  weapon: ${wName.padEnd(18)} | ${String(tris).padStart(5)} tris | ${(glbBytes.length / 1024).toFixed(1).padStart(6)} KB`);
    }

    console.log('\n5) Building 5 accessory GLBs...');
    const accessories = buildAllAccessories();
    for (const [aName, aSpec] of Object.entries(accessories)) {
      const { glbBytes, tris } = await buildStaticPropGlb(aName, aSpec, io);
      fs.writeFileSync(path.join(ACCESSORIES_DIR, `${aName}.glb`), glbBytes);
      console.log(`  accessory: ${aName.padEnd(15)} | ${String(tris).padStart(5)} tris | ${(glbBytes.length / 1024).toFixed(1).padStart(6)} KB`);
    }

    console.log('\n6) Converting visual bible turnaround reference sheets...');
    const refs = await copyReferenceSheets();
    for (const r of refs) console.log('  reference:', r);
  }

  console.log('\nBuild completed successfully.');
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
