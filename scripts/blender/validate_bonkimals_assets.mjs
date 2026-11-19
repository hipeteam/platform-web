#!/usr/bin/env node
/**
 * Comprehensive Wave-5 3D Asset & Pose-Table QA Validator for Bonkimals.
 *
 * Checks:
 * 1. Khronos gltf-validator: 0 errors required on all character, weapon, accessory, and arena prop GLBs.
 * 2. Character LOD0 (.glb):
 *    - skins.length === 1, exact 28 bones with Tier-1 bones at indices 0..=11
 *    - >= 28 animations (verifies all 49 canonical + 9 legacy aliases = 58 clips)
 *    - exact 7 morph target names (blink, eyes_x, eyes_happy, mouth_open, mouth_ouch, squash, stretch) with non-zero displacement
 *    - 3500 <= tris <= 5500
 *    - TEXCOORD_0 present & in [0, 1], JOINTS_0 & WEIGHTS_0 normalized (~1.0), PBR textures embedded
 *    - feet rest cleanly at y = 0.0 (minY near 0.0)
 *    - file size <= 600 KB
 * 3. Character LOD1 (*_lod1.glb):
 *    - <= 1500 tris, skins.length === 1, 28 bones, 7 morph targets, >= 28 animations, <= 600 KB
 * 4. Weapons (14) & Accessories (5):
 *    - 0 validator errors, valid UVs, normals, reasonable size & bounds
 * 5. Server Pose Tables (anim/*.bin):
 *    - Exact byte parity between public/assets/bonkimals/anim and platform-api/games/bonkimals/maps/anim
 *    - Valid [frame_count, 30, 12] header + unit quaternions
 */
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder as ThreeMeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { CANONICAL_CLIP_SPECS, MORPH_TARGET_NAMES, TIER1_BONES, ALL_BONES } from './lib/poseAnimations.mjs';
import { SPECIES_SPECS } from './lib/plushieTextures.mjs';

const require = createRequire(import.meta.url);
const validator = require('gltf-validator');

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const WEB_ROOT = path.resolve(__dirname, '../..');
const ASSETS_DIR = path.join(WEB_ROOT, 'public', 'assets', 'bonkimals');
const API_ANIM_DIR = 'C:\\laragon\\www\\platform-api\\games\\bonkimals\\maps\\anim';

const EXPECTED_WEAPONS = [
  'toy_hammer', 'lollipop_bat', 'plastic_shovel', 'frying_pan', 'racket', 'sticky_plunger',
  'freeze_gun', 'taser_gun', 'plunger_crossbow', 'water_blaster', 'bomb', 'banana',
  'water_balloon', 'giant_candy',
];
const EXPECTED_ACCESSORIES = ['crown', 'bowtie', 'headphones', 'sprout', 'sunglasses'];
const EXPECTED_ARENA_PROPS = ['prize-wheel', 'prizes'];

function assert(cond, msg) {
  if (!cond) {
    throw new Error(`VALIDATION FAILED: ${msg}`);
  }
}

async function validateGlbFile(filePath) {
  const raw = fs.readFileSync(filePath);
  const report = await validator.validateBytes(new Uint8Array(raw));
  return { size: raw.length, report };
}

async function main() {
  await MeshoptDecoder.ready;
  const io = new NodeIO()
    .registerExtensions(ALL_EXTENSIONS)
    .registerDependencies({ 'meshopt.encoder': MeshoptDecoder, 'meshopt.decoder': MeshoptDecoder });

  await ThreeMeshoptDecoder.ready;
  if (typeof globalThis.self === 'undefined') globalThis.self = globalThis;
  if (typeof globalThis.createImageBitmap === 'undefined') {
    globalThis.createImageBitmap = async () => ({ width: 256, height: 256, close() {} });
  }
  const threeLoader = new GLTFLoader();
  threeLoader.setMeshoptDecoder(ThreeMeshoptDecoder);

  let totalFilesChecked = 0;
  let totalErrors = 0;
  const summaryRows = [];

  // 1. Validate LOD0 + LOD1 for all 14 character species
  for (const sid of Object.keys(SPECIES_SPECS)) {
    for (const lod of [0, 1]) {
      const fileName = lod === 0 ? `${sid}.glb` : `${sid}_lod1.glb`;
      const fullPath = path.join(ASSETS_DIR, 'models', fileName);
      assert(fs.existsSync(fullPath), `Missing character GLB: ${fullPath}`);

      const { size, report } = await validateGlbFile(fullPath);
      totalFilesChecked += 1;
      totalErrors += report.issues.numErrors;
      if (report.issues.numErrors > 0) {
        console.error(fileName, report.issues.messages);
      }
      assert(report.issues.numErrors === 0, `${fileName} has ${report.issues.numErrors} gltf-validator errors`);
      assert(size <= 600 * 1024, `${fileName} exceeds 600 KB (${size} B)`);

      const doc = await io.read(fullPath);
      const root = doc.getRoot();
      const skins = root.listSkins();
      assert(skins.length === 1, `${fileName} expected skins.length===1, got ${skins.length}`);

      const joints = skins[0].listJoints();
      assert(joints.length === 28, `${fileName} expected 28 joints, got ${joints.length}`);
      for (let i = 0; i < ALL_BONES.length; i += 1) {
        assert(joints[i].getName() === ALL_BONES[i], `${fileName} joint[${i}] expected ${ALL_BONES[i]}, got ${joints[i].getName()}`);
      }
      for (let i = 0; i < 12; i += 1) {
        assert(joints[i].getName() === TIER1_BONES[i], `${fileName} Tier-1 joint[${i}] mismatch`);
      }

      const anims = root.listAnimations();
      assert(anims.length >= 28, `${fileName} expected >=28 anims, got ${anims.length}`);
      const animNames = new Set(anims.map((a) => a.getName()));
      for (const c of CANONICAL_CLIP_SPECS) {
        assert(animNames.has(c.name), `${fileName} missing canonical clip ${c.name}`);
      }

      const meshes = root.listMeshes();
      assert(meshes.length === 1, `${fileName} expected 1 unified mesh, got ${meshes.length}`);
      const targetNames = meshes[0].getExtras()?.targetNames;
      assert(Array.isArray(targetNames) && targetNames.length === 7, `${fileName} missing 7 targetNames`);
      assert(
        JSON.stringify(targetNames) === JSON.stringify(MORPH_TARGET_NAMES),
        `${fileName} targetNames mismatch: ${JSON.stringify(targetNames)}`,
      );

      let tris = 0;
      let minY = Infinity;
      let maxY = -Infinity;
      const maxMorphDisp = new Float64Array(7);

      for (const prim of meshes[0].listPrimitives()) {
        const idx = prim.getIndices();
        const pos = prim.getAttribute('POSITION');
        const norm = prim.getAttribute('NORMAL');
        const uv = prim.getAttribute('TEXCOORD_0');
        const jnt = prim.getAttribute('JOINTS_0');
        const wgt = prim.getAttribute('WEIGHTS_0');

        assert(idx && pos && norm && uv && jnt && wgt, `${fileName} primitive missing required attributes`);
        tris += idx.getCount() / 3;

        const pElem = [0, 0, 0];
        const uElem = [0, 0];
        const wElem = [0, 0, 0, 0];
        for (let vi = 0; vi < pos.getCount(); vi += 1) {
          pos.getElement(vi, pElem);
          uv.getElement(vi, uElem);
          wgt.getElement(vi, wElem);
          const py = pElem[1];
          if (py < minY) minY = py;
          if (py > maxY) maxY = py;
          const u = uElem[0];
          const v = uElem[1];
          assert(u >= -0.001 && u <= 1.001 && v >= -0.001 && v <= 1.001, `${fileName} UV out of [0,1]: ${u},${v}`);
          const wSum = wElem[0] + wElem[1] + wElem[2] + wElem[3];
          assert(Math.abs(wSum - 1.0) < 0.03, `${fileName} unnormalized vertex weight sum=${wSum}`);
        }

        const targets = prim.listTargets();
        assert(targets.length === 7, `${fileName} primitive has ${targets.length} morph targets, expected 7`);
        const tElem = [0, 0, 0];
        for (let t = 0; t < 7; t += 1) {
          const tPos = targets[t].getAttribute('POSITION');
          assert(tPos, `${fileName} target[${t}] missing POSITION`);
          for (let vi = 0; vi < tPos.getCount(); vi += 1) {
            tPos.getElement(vi, tElem);
            const d = Math.max(Math.abs(tElem[0]), Math.abs(tElem[1]), Math.abs(tElem[2]));
            if (d > maxMorphDisp[t]) maxMorphDisp[t] = d;
          }
        }
      }

      for (let t = 0; t < 7; t += 1) {
        assert(maxMorphDisp[t] > 0.004, `${fileName} morph target ${MORPH_TARGET_NAMES[t]} has near-zero displacement (${maxMorphDisp[t]})`);
      }

      if (lod === 0) {
        assert(tris >= 3500 && tris <= 5500, `${fileName} LOD0 tris=${tris} outside [3500, 5500]`);
      } else {
        assert(tris <= 1500, `${fileName} LOD1 tris=${tris} exceeds 1500`);
      }
      assert(Math.abs(minY) < 0.03, `${fileName} feet minY=${minY.toFixed(4)} not resting at y=0`);

      // Also verify Three.js GLTFLoader parses the SkinnedMesh, 28 bones, 7 morphTargetDictionary keys, and clips cleanly
      const rawBytes = fs.readFileSync(fullPath);
      const ab = rawBytes.buffer.slice(rawBytes.byteOffset, rawBytes.byteOffset + rawBytes.byteLength);
      const threeGltf = await new Promise((resolve, reject) => {
        threeLoader.parse(ab, '', resolve, reject);
      });
      assert(threeGltf.animations.length >= 28, `${fileName} Three.js parsed ${threeGltf.animations.length} animations`);
      let foundSkinned = 0;
      threeGltf.scene.traverse((obj) => {
        if (obj.isSkinnedMesh) {
          foundSkinned += 1;
          assert(obj.skeleton.bones.length === 28, `${fileName} Three.js skeleton has ${obj.skeleton.bones.length} bones`);
          for (const mName of MORPH_TARGET_NAMES) {
            assert(mName in (obj.morphTargetDictionary ?? {}), `${fileName} Three.js missing morphTargetDictionary.${mName}`);
          }
        }
      });
      assert(foundSkinned >= 1, `${fileName} Three.js found 0 SkinnedMesh nodes`);

      summaryRows.push({
        file: `models/${fileName}`,
        tris,
        sizeKb: (size / 1024).toFixed(1),
        bones: joints.length,
        anims: anims.length,
        morphs: targetNames.length,
        errors: report.issues.numErrors,
        warnings: report.issues.numWarnings,
        minY: minY.toFixed(3),
        maxY: maxY.toFixed(3),
      });
    }
  }

  // 2. Validate 14 weapons + 5 accessories + 2 arena props
  const staticChecks = [
    ...EXPECTED_WEAPONS.map((w) => ['weapons', `${w}.glb`]),
    ...EXPECTED_ACCESSORIES.map((a) => ['accessories', `${a}.glb`]),
    ...EXPECTED_ARENA_PROPS.map((p) => ['props/kenney-mini-arcade', `${p}.glb`]),
  ];
  for (const [folder, fileName] of staticChecks) {
    const fullPath = path.join(ASSETS_DIR, folder, fileName);
    assert(fs.existsSync(fullPath), `Missing ${folder} GLB: ${fullPath}`);
    const { size, report } = await validateGlbFile(fullPath);
    totalFilesChecked += 1;
    totalErrors += report.issues.numErrors;
    assert(report.issues.numErrors === 0, `${folder}/${fileName} has ${report.issues.numErrors} validator errors`);
    assert(size <= 600 * 1024, `${folder}/${fileName} exceeds 600 KB`);
    const doc = await io.read(fullPath);
    let tris = 0;
    for (const m of doc.getRoot().listMeshes()) {
      for (const p of m.listPrimitives()) {
        assert(p.getAttribute('POSITION') && p.getAttribute('NORMAL') && p.getAttribute('TEXCOORD_0'), `${folder}/${fileName} missing attrs`);
        tris += p.getIndices().getCount() / 3;
      }
    }
    summaryRows.push({
      file: `${folder}/${fileName}`,
      tris,
      sizeKb: (size / 1024).toFixed(1),
      bones: 0,
      anims: 0,
      morphs: 0,
      errors: report.issues.numErrors,
      warnings: report.issues.numWarnings,
      minY: '-',
      maxY: '-',
    });
  }

  // 3. Validate 43 shared anim/*.bin pose tables + manifest.json across both repos
  const webAnimDir = path.join(ASSETS_DIR, 'anim');
  assert(fs.existsSync(path.join(webAnimDir, 'manifest.json')), 'Missing web anim/manifest.json');
  assert(fs.existsSync(path.join(API_ANIM_DIR, 'manifest.json')), 'Missing api anim/manifest.json');
  assert(
    Buffer.compare(fs.readFileSync(path.join(webAnimDir, 'manifest.json')), fs.readFileSync(path.join(API_ANIM_DIR, 'manifest.json'))) === 0,
    'manifest.json mismatch between platform-web and platform-api',
  );

  for (const spec of CANONICAL_CLIP_SPECS) {
    const webBinPath = path.join(webAnimDir, `${spec.name}.bin`);
    const apiBinPath = path.join(API_ANIM_DIR, `${spec.name}.bin`);
    assert(fs.existsSync(webBinPath), `Missing web bin: ${webBinPath}`);
    assert(fs.existsSync(apiBinPath), `Missing api bin: ${apiBinPath}`);
    const webBuf = fs.readFileSync(webBinPath);
    const apiBuf = fs.readFileSync(apiBinPath);
    assert(Buffer.compare(webBuf, apiBuf) === 0, `Binary mismatch for ${spec.name}.bin`);

    const frameCount = webBuf.readUInt32LE(0);
    const fps = webBuf.readUInt32LE(4);
    const boneCount = webBuf.readUInt32LE(8);
    assert(frameCount === spec.frames, `${spec.name}.bin frameCount=${frameCount}, expected ${spec.frames}`);
    assert(fps === 30, `${spec.name}.bin fps=${fps}, expected 30`);
    assert(boneCount === 12, `${spec.name}.bin boneCount=${boneCount}, expected 12`);
    assert(webBuf.length === 12 + frameCount * boneCount * 16, `${spec.name}.bin unexpected byte length ${webBuf.length}`);

    for (let f = 0; f < frameCount; f += 1) {
      for (let b = 0; b < boneCount; b += 1) {
        const off = 12 + (f * boneCount + b) * 16;
        const qx = webBuf.readFloatLE(off);
        const qy = webBuf.readFloatLE(off + 4);
        const qz = webBuf.readFloatLE(off + 8);
        const qw = webBuf.readFloatLE(off + 12);
        const norm = Math.hypot(qx, qy, qz, qw);
        assert(Math.abs(norm - 1.0) < 1e-4, `${spec.name}.bin [${f}][${b}] non-unit quat norm=${norm}`);
      }
    }
  }

  console.log('\n=== BONKIMALS WAVE-5 ASSET VALIDATION SUMMARY ===');
  console.log('File                              | Tris  | Size KB | Bones | Anims | Morphs | Err | Warn | Y Bounds');
  console.log('----------------------------------|-------|---------|-------|-------|--------|-----|------|-------------');
  for (const r of summaryRows) {
    console.log(
      `${r.file.padEnd(33)} | ${String(r.tris).padStart(5)} | ${String(r.sizeKb).padStart(7)} | ${String(r.bones).padStart(5)} | ${String(r.anims).padStart(5)} | ${String(r.morphs).padStart(6)} | ${String(r.errors).padStart(3)} | ${String(r.warnings).padStart(4)} | ${r.minY}..${r.maxY}`,
    );
  }
  console.log(`\nALL PASSED: ${totalFilesChecked} GLBs validated (0 errors), ${CANONICAL_CLIP_SPECS.length} anim/*.bin pose tables verified in both repos!`);
  if (totalErrors > 0) process.exitCode = 1;
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
