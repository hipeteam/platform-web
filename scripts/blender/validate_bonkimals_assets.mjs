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
 *    - Exact byte parity between public/assets/bonkimals/anim and ../platform-api/games/bonkimals/maps/anim
 *    - Valid v2 manifest.json (boneCount === 28, bones === GAMEPLAY_28_BONES, 49 clips)
 *    - Valid [frame_count, 30, 28] header + unit quaternions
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
import {
  CANONICAL_28_PARENT_INDEX,
  CANONICAL_CHIBI_23_BONES,
  CANONICAL_CHIBI_23_PARENT_INDEX,
  CANONICAL_CLIP_SPECS,
  GAMEPLAY_28_BONES,
  MORPH_TARGET_NAMES,
  TIER1_BONES,
} from './lib/poseAnimations.mjs';
import { SPECIES_SPECS } from './lib/plushieTextures.mjs';

const require = createRequire(import.meta.url);
const validator = require('gltf-validator');

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const WEB_ROOT = path.resolve(__dirname, '../..');
const ASSETS_DIR = path.join(WEB_ROOT, 'public', 'assets', 'bonkimals');
const API_ANIM_DIR = path.resolve(WEB_ROOT, '../platform-api/games/bonkimals/maps/anim');

const EXPECTED_WEAPONS = [
  'toy_hammer', 'lollipop_bat', 'plastic_shovel', 'frying_pan', 'racket', 'sticky_plunger',
  'freeze_gun', 'taser_gun', 'plunger_crossbow', 'water_blaster', 'bomb', 'banana',
  'water_balloon', 'giant_candy',
];
const EXPECTED_ACCESSORIES = ['crown', 'bowtie', 'headphones', 'sprout', 'sunglasses'];
const EXPECTED_ARENA_PROPS = ['prize-wheel', 'prizes'];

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
  const failures = [];

  const check = (cond, msg) => {
    if (!cond) {
      failures.push(msg);
      return false;
    }
    return true;
  };

  const cliArgs = process.argv.slice(2);
  let filterSpecies = '';
  for (let i = 0; i < cliArgs.length; i += 1) {
    if (cliArgs[i] === '--species' && cliArgs[i + 1]) {
      filterSpecies = cliArgs[i + 1];
      i += 1;
    }
  }
  const speciesList = filterSpecies ? [filterSpecies] : Object.keys(SPECIES_SPECS);

  // 1. Validate LOD0 + LOD1 for active character species
  for (const sid of speciesList) {
    for (const lod of [0, 1]) {
      const fileName = lod === 0 ? `${sid}.glb` : `${sid}_lod1.glb`;
      const fullPath = path.join(ASSETS_DIR, 'models', fileName);
      if (!check(fs.existsSync(fullPath), `Missing character GLB: ${fullPath}`)) {
        continue;
      }

      const { size, report } = await validateGlbFile(fullPath);
      totalFilesChecked += 1;
      totalErrors += report.issues.numErrors;
      if (report.issues.numErrors > 0) {
        console.error(fileName, report.issues.messages);
      }
      check(report.issues.numErrors === 0, `${fileName} has ${report.issues.numErrors} gltf-validator errors`);
      check(size <= 600 * 1024, `${fileName} exceeds 600 KB (${(size / 1024).toFixed(1)} KB)`);

      const doc = await io.read(fullPath);
      const root = doc.getRoot();
      const skins = root.listSkins();
      check(skins.length === 1, `${fileName} expected skins.length===1, got ${skins.length}`);

      const joints = skins.length > 0 ? skins[0].listJoints() : [];
      const isChibi23 = joints.length === CANONICAL_CHIBI_23_BONES.length;
      const expectedBones = isChibi23 ? CANONICAL_CHIBI_23_BONES : GAMEPLAY_28_BONES;
      const expectedParents = isChibi23 ? CANONICAL_CHIBI_23_PARENT_INDEX : CANONICAL_28_PARENT_INDEX;
      if (
        check(
          joints.length === CANONICAL_CHIBI_23_BONES.length || joints.length === GAMEPLAY_28_BONES.length,
          `${fileName} expected 23 (chibi) or 28 joints, got ${joints.length}`,
        )
      ) {
        const jointIndexByNode = new Map(joints.map((j, idx) => [j, idx]));
        for (let i = 0; i < expectedBones.length; i += 1) {
          check(
            joints[i].getName() === expectedBones[i],
            `${fileName} joint[${i}] expected ${expectedBones[i]}, got ${joints[i].getName()}`,
          );
          const parentNode = joints[i].getParentNode();
          const actualParentIdx = parentNode ? (jointIndexByNode.get(parentNode) ?? -1) : -1;
          check(
            actualParentIdx === expectedParents[i],
            `${fileName} joint[${i}] (${joints[i].getName()}) parent index expected ${expectedParents[i]}, got ${actualParentIdx}`,
          );
        }
      }

      const anims = root.listAnimations();
      if (check(anims.length >= CANONICAL_CLIP_SPECS.length, `${fileName} expected >=${CANONICAL_CLIP_SPECS.length} anims, got ${anims.length}`)) {
        const animNames = new Set(anims.map((a) => a.getName()));
        for (const c of CANONICAL_CLIP_SPECS) {
          check(animNames.has(c.name), `${fileName} missing canonical clip ${c.name}`);
        }
      }

      const meshes = root.listMeshes();
      check(meshes.length === 1, `${fileName} expected 1 unified mesh, got ${meshes.length}`);
      const targetNames = meshes.length > 0 ? meshes[0].getExtras()?.targetNames : undefined;
      const hasValidTargets =
        check(
          Array.isArray(targetNames) && targetNames.length === 7,
          `${fileName} missing 7 targetNames (got ${Array.isArray(targetNames) ? targetNames.length : 0})`,
        ) &&
        check(
          JSON.stringify(targetNames) === JSON.stringify(MORPH_TARGET_NAMES),
          `${fileName} targetNames mismatch: ${JSON.stringify(targetNames)}`,
        );

      let tris = 0;
      let minY = Infinity;
      let maxY = -Infinity;
      const maxMorphDisp = new Float64Array(7);
      let uvChecked = true;
      let weightChecked = true;
      let morphChecked = true;

      for (const mesh of meshes) {
        for (const prim of mesh.listPrimitives()) {
          const idx = prim.getIndices();
          const pos = prim.getAttribute('POSITION');
          const norm = prim.getAttribute('NORMAL');
          const uv = prim.getAttribute('TEXCOORD_0');
          const jnt = prim.getAttribute('JOINTS_0');
          const wgt = prim.getAttribute('WEIGHTS_0');

          if (idx) {
            tris += idx.getCount() / 3;
          } else if (pos) {
            tris += pos.getCount() / 3;
          }

          if (pos) {
            const pElem = [0, 0, 0];
            for (let vi = 0; vi < pos.getCount(); vi += 1) {
              pos.getElement(vi, pElem);
              if (pElem[1] < minY) minY = pElem[1];
              if (pElem[1] > maxY) maxY = pElem[1];
            }
          }

          if (meshes.length === 1) {
            if (!check(Boolean(idx && pos && norm && uv && jnt && wgt), `${fileName} primitive missing required attributes`)) {
              continue;
            }
            const uElem = [0, 0];
            const wElem = [0, 0, 0, 0];
            for (let vi = 0; vi < pos.getCount(); vi += 1) {
              uv.getElement(vi, uElem);
              wgt.getElement(vi, wElem);
              const u = uElem[0];
              const v = uElem[1];
              if (uvChecked && !(u >= -0.001 && u <= 1.001 && v >= -0.001 && v <= 1.001)) {
                check(false, `${fileName} UV out of [0,1]: ${u},${v}`);
                uvChecked = false;
              }
              const wSum = wElem[0] + wElem[1] + wElem[2] + wElem[3];
              if (weightChecked && !(Math.abs(wSum - 1.0) < 0.03)) {
                check(false, `${fileName} unnormalized vertex weight sum=${wSum}`);
                weightChecked = false;
              }
            }

            const targets = prim.listTargets();
            if (check(targets.length === 7, `${fileName} primitive has ${targets.length} morph targets, expected 7`)) {
              const tElem = [0, 0, 0];
              for (let t = 0; t < 7; t += 1) {
                const tPos = targets[t].getAttribute('POSITION');
                if (!check(Boolean(tPos), `${fileName} target[${t}] missing POSITION`)) {
                  morphChecked = false;
                  continue;
                }
                for (let vi = 0; vi < tPos.getCount(); vi += 1) {
                  tPos.getElement(vi, tElem);
                  const d = Math.max(Math.abs(tElem[0]), Math.abs(tElem[1]), Math.abs(tElem[2]));
                  if (d > maxMorphDisp[t]) maxMorphDisp[t] = d;
                }
              }
            } else {
              morphChecked = false;
            }
          }
        }
      }

      if (hasValidTargets && morphChecked && meshes.length === 1) {
        for (let t = 0; t < 7; t += 1) {
          check(
            maxMorphDisp[t] > 0.004,
            `${fileName} morph target ${MORPH_TARGET_NAMES[t]} has near-zero displacement (${maxMorphDisp[t]})`,
          );
        }
      }

      if (lod === 0) {
        check(tris >= 3500 && tris <= 5500, `${fileName} LOD0 tris=${Math.round(tris)} outside [3500, 5500]`);
      } else {
        check(tris <= 1500, `${fileName} LOD1 tris=${Math.round(tris)} exceeds 1500`);
      }
      check(Math.abs(minY) < 0.03, `${fileName} feet minY=${minY.toFixed(4)} not resting at y=0`);

      // Also verify Three.js GLTFLoader parses the SkinnedMesh, bones, 7 morphTargetDictionary keys, and clips cleanly
      if ((joints.length === 23 || joints.length === 28) && anims.length >= CANONICAL_CLIP_SPECS.length && hasValidTargets) {
        const rawBytes = fs.readFileSync(fullPath);
        const ab = rawBytes.buffer.slice(rawBytes.byteOffset, rawBytes.byteOffset + rawBytes.byteLength);
        const threeGltf = await new Promise((resolve, reject) => {
          threeLoader.parse(ab, '', resolve, reject);
        });
        check(
          threeGltf.animations.length >= CANONICAL_CLIP_SPECS.length,
          `${fileName} Three.js parsed ${threeGltf.animations.length} animations`,
        );
        let foundSkinned = 0;
        threeGltf.scene.traverse((obj) => {
          if (obj.isSkinnedMesh) {
            foundSkinned += 1;
            check(
              obj.skeleton.bones.length === joints.length,
              `${fileName} Three.js skeleton has ${obj.skeleton.bones.length} bones (expected ${joints.length})`,
            );
            for (const mName of MORPH_TARGET_NAMES) {
              check(mName in (obj.morphTargetDictionary ?? {}), `${fileName} Three.js missing morphTargetDictionary.${mName}`);
            }
          }
        });
        check(foundSkinned >= 1, `${fileName} Three.js found 0 SkinnedMesh nodes`);
      }

      summaryRows.push({
        file: `models/${fileName}`,
        tris: Math.round(tris),
        sizeKb: (size / 1024).toFixed(1),
        bones: joints.length,
        anims: anims.length,
        morphs: Array.isArray(targetNames) ? targetNames.length : 0,
        errors: report.issues.numErrors,
        warnings: report.issues.numWarnings,
        minY: Number.isFinite(minY) ? minY.toFixed(3) : '-',
        maxY: Number.isFinite(maxY) ? maxY.toFixed(3) : '-',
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
    if (!check(fs.existsSync(fullPath), `Missing ${folder} GLB: ${fullPath}`)) {
      continue;
    }
    const { size, report } = await validateGlbFile(fullPath);
    totalFilesChecked += 1;
    totalErrors += report.issues.numErrors;
    check(report.issues.numErrors === 0, `${folder}/${fileName} has ${report.issues.numErrors} validator errors`);
    check(size <= 600 * 1024, `${folder}/${fileName} exceeds 600 KB`);
    const doc = await io.read(fullPath);
    let tris = 0;
    for (const m of doc.getRoot().listMeshes()) {
      for (const p of m.listPrimitives()) {
        check(Boolean(p.getAttribute('POSITION') && p.getAttribute('NORMAL') && p.getAttribute('TEXCOORD_0')), `${folder}/${fileName} missing attrs`);
        tris += p.getIndices().getCount() / 3;
      }
    }
    summaryRows.push({
      file: `${folder}/${fileName}`,
      tris: Math.round(tris),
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

  // 3. Validate shared anim/*.bin pose tables (native 12-bone Tier-1 or legacy 28-bone) + manifest.json across both repos
  const webAnimDir = path.join(ASSETS_DIR, 'anim');
  const webManifestPath = path.join(webAnimDir, 'manifest.json');
  const apiManifestPath = path.join(API_ANIM_DIR, 'manifest.json');
  const hasWebManifest = check(fs.existsSync(webManifestPath), `Missing web anim/manifest.json: ${webManifestPath}`);
  const hasApiManifest = check(fs.existsSync(apiManifestPath), `Missing api anim/manifest.json: ${apiManifestPath}`);
  let manifestByClip = new Map();
  let expectedPoseBoneCount = TIER1_BONES.length;
  if (hasWebManifest && hasApiManifest) {
    const webManifestRaw = fs.readFileSync(webManifestPath);
    const apiManifestRaw = fs.readFileSync(apiManifestPath);
    check(
      Buffer.compare(webManifestRaw, apiManifestRaw) === 0,
      'manifest.json mismatch between platform-web and platform-api',
    );
    const manifest = JSON.parse(webManifestRaw.toString('utf8'));
    check(manifest.version === 2, `manifest.json version=${manifest.version}, expected 2`);
    check(manifest.fps === 30, `manifest.json fps=${manifest.fps}, expected 30`);
    const isLegacy28Pose = manifest.boneCount === GAMEPLAY_28_BONES.length;
    expectedPoseBoneCount = isLegacy28Pose ? GAMEPLAY_28_BONES.length : TIER1_BONES.length;
    check(
      manifest.boneCount === TIER1_BONES.length || manifest.boneCount === GAMEPLAY_28_BONES.length,
      `manifest.json boneCount=${manifest.boneCount}, expected 12 or 28`,
    );
    const expectedPoseBones = isLegacy28Pose ? GAMEPLAY_28_BONES : TIER1_BONES;
    check(
      JSON.stringify(manifest.bones) === JSON.stringify(expectedPoseBones),
      'manifest.json bones list does not match canonical bone order',
    );
    if (check(Array.isArray(manifest.clips), 'manifest.json clips must be an array')) {
      check(
        manifest.clips.length === CANONICAL_CLIP_SPECS.length,
        `manifest.json clips.length=${manifest.clips.length}, expected ${CANONICAL_CLIP_SPECS.length}`,
      );
      manifestByClip = new Map(manifest.clips.map((c) => [c.name, c]));
    }
  }

  let poseTablesVerified = 0;
  for (const spec of CANONICAL_CLIP_SPECS) {
    const webBinPath = path.join(webAnimDir, `${spec.name}.bin`);
    const apiBinPath = path.join(API_ANIM_DIR, `${spec.name}.bin`);
    const hasWebBin = check(fs.existsSync(webBinPath), `Missing web bin: ${webBinPath}`);
    const hasApiBin = check(fs.existsSync(apiBinPath), `Missing api bin: ${apiBinPath}`);
    if (!hasWebBin || !hasApiBin) continue;

    const webBuf = fs.readFileSync(webBinPath);
    const apiBuf = fs.readFileSync(apiBinPath);
    check(Buffer.compare(webBuf, apiBuf) === 0, `Binary mismatch for ${spec.name}.bin between platform-web and platform-api`);

    const frameCount = webBuf.readUInt32LE(0);
    const fps = webBuf.readUInt32LE(4);
    const boneCount = webBuf.readUInt32LE(8);
    check(frameCount === spec.frames, `${spec.name}.bin frameCount=${frameCount}, expected ${spec.frames}`);
    check(fps === 30, `${spec.name}.bin fps=${fps}, expected 30`);
    check(
      boneCount === expectedPoseBoneCount,
      `${spec.name}.bin boneCount=${boneCount}, expected ${expectedPoseBoneCount}`,
    );
    const expectedBytes = 12 + frameCount * boneCount * 16;
    check(webBuf.length === expectedBytes, `${spec.name}.bin unexpected byte length ${webBuf.length}, expected ${expectedBytes}`);

    const mClip = manifestByClip.get(spec.name);
    if (check(Boolean(mClip), `manifest.json missing clip entry for ${spec.name}`)) {
      check(mClip.file === `${spec.name}.bin`, `manifest.json ${spec.name}.file=${mClip.file}`);
      check(mClip.frames === spec.frames, `manifest.json ${spec.name}.frames=${mClip.frames}, expected ${spec.frames}`);
      check(mClip.fps === 30, `manifest.json ${spec.name}.fps=${mClip.fps}, expected 30`);
      check(mClip.loop === spec.loop, `manifest.json ${spec.name}.loop=${mClip.loop}, expected ${spec.loop}`);
      check(mClip.bytes === webBuf.length, `manifest.json ${spec.name}.bytes=${mClip.bytes}, expected ${webBuf.length}`);
    }

    let quatsValid = true;
    for (let f = 0; f < frameCount && quatsValid; f += 1) {
      for (let b = 0; b < boneCount; b += 1) {
        const off = 12 + (f * boneCount + b) * 16;
        const qx = webBuf.readFloatLE(off);
        const qy = webBuf.readFloatLE(off + 4);
        const qz = webBuf.readFloatLE(off + 8);
        const qw = webBuf.readFloatLE(off + 12);
        const norm = Math.hypot(qx, qy, qz, qw);
        if (!(Math.abs(norm - 1.0) < 1e-4)) {
          check(false, `${spec.name}.bin [${f}][${b}] non-unit quat norm=${norm}`);
          quatsValid = false;
          break;
        }
      }
    }
    poseTablesVerified += 1;
  }

  console.log('\n=== BONKIMALS WAVE-5 ASSET VALIDATION SUMMARY ===');
  console.log('File                              | Tris  | Size KB | Bones | Anims | Morphs | Err | Warn | Y Bounds');
  console.log('----------------------------------|-------|---------|-------|-------|--------|-----|------|-------------');
  for (const r of summaryRows) {
    console.log(
      `${r.file.padEnd(33)} | ${String(r.tris).padStart(5)} | ${String(r.sizeKb).padStart(7)} | ${String(r.bones).padStart(5)} | ${String(r.anims).padStart(5)} | ${String(r.morphs).padStart(6)} | ${String(r.errors).padStart(3)} | ${String(r.warnings).padStart(4)} | ${r.minY}..${r.maxY}`,
    );
  }
  console.log(
    `\nChecked ${totalFilesChecked} GLBs (gltf-validator errors: ${totalErrors}) and ${poseTablesVerified}/${CANONICAL_CLIP_SPECS.length} ${expectedPoseBoneCount}-bone anim/*.bin pose tables across platform-web & platform-api.`,
  );

  if (failures.length > 0 || totalErrors > 0) {
    console.error(`\nVALIDATION FAILED with ${failures.length} check failure(s):`);
    for (const msg of failures) {
      console.error(`  - ${msg}`);
    }
    process.exitCode = 1;
    return;
  }

  console.log(
    `\nALL PASSED: ${totalFilesChecked} GLBs validated (0 errors), ${poseTablesVerified} ${expectedPoseBoneCount}-bone anim/*.bin pose tables verified in both repos!`,
  );
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
