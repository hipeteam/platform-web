#!/usr/bin/env node
/**
 * Anima Arena Beast 3D Asset Optimizer & Validator (Wave 8).
 *
 * Usage:
 *   node scripts/blender/optimize_beast_assets.mjs               # Optimize any GLB > 2MB in public/assets/models/beasts/
 *   node scripts/blender/optimize_beast_assets.mjs --verify-only # Validate all beast GLBs (< 2MB & 0 validator errors)
 */
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { NodeIO } from '@gltf-transform/core';
import {
  ALL_EXTENSIONS,
  EXTMeshoptCompression,
  KHRMeshQuantization,
} from '@gltf-transform/extensions';
import { dedup, prune, quantize, reorder, resample, simplify, weld } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';

const require = createRequire(import.meta.url);
const validator = require('gltf-validator');

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const WEB_ROOT = path.resolve(__dirname, '../..');
const BEASTS_DIR = path.join(WEB_ROOT, 'public', 'assets', 'models', 'beasts');
const MAX_BYTES = 2_000_000;

function countTriangles(doc) {
  let tris = 0;
  for (const mesh of doc.getRoot().listMeshes()) {
    for (const prim of mesh.listPrimitives()) {
      const idx = prim.getIndices();
      const pos = prim.getAttribute('POSITION');
      tris += idx ? idx.getCount() / 3 : pos ? pos.getCount() / 3 : 0;
    }
  }
  return Math.round(tris);
}

async function compressTextures(doc, maxDim = 512) {
  for (const tex of doc.getRoot().listTextures()) {
    const raw = tex.getImage();
    if (!raw || raw.byteLength === 0) continue;
    const out = await sharp(Buffer.from(raw))
      .resize(maxDim, maxDim, { fit: 'inside', withoutEnlargement: true })
      .png({ palette: true, quality: 80, compressionLevel: 9 })
      .toBuffer();
    if (out.byteLength < raw.byteLength) {
      tex.setImage(new Uint8Array(out));
      tex.setMimeType('image/png');
    }
  }
}

async function validateBytes(bytes) {
  const report = await validator.validateBytes(new Uint8Array(bytes));
  return report.issues;
}

const KEEP_ANIM_RE = /^(Idle|Idle_B|Idle_Combat|Walking_A|Walking_B|Running_A|1H_Melee_Attack_Chop|1H_Melee_Attack_Slice_Horizontal|Unarmed_Melee_Attack_Punch_A|Unarmed_Melee_Attack_Kick|Hit_A|Hit_B|Death_A|Death_B|Cheer|Taunt|Spawn_Ground)$/i;

async function sanitizeGlbDefects(doc) {
  const root = doc.getRoot();
  for (const skin of root.listSkins()) {
    skin.setSkeleton(null);
  }
  for (const acc of root.listAccessors()) {
    const arr = acc.getArray();
    if (!arr) continue;
    let dirty = false;
    for (let i = 0; i < arr.length; i += 1) {
      if (Number.isNaN(arr[i])) {
        arr[i] = acc.getType() === 'VEC4' && i % 4 === 3 ? 1 : 0;
        dirty = true;
      }
    }
    if (dirty) acc.setArray(arr);
  }
}

async function optimizeGlbFile(filePath, io) {
  const originalBytes = fs.readFileSync(filePath);
  const preIssues = originalBytes.byteLength <= MAX_BYTES ? await validateBytes(originalBytes) : null;
  if (originalBytes.byteLength <= MAX_BYTES && preIssues && preIssues.numErrors === 0) {
    return { skipped: true, before: originalBytes.byteLength, after: originalBytes.byteLength };
  }

  const doc = await io.readBinary(new Uint8Array(originalBytes));
  const root = doc.getRoot();
  const hasSkins = root.listSkins().length > 0;
  const trisBefore = countTriangles(doc);

  if (preIssues && preIssues.numErrors > 0) {
    await sanitizeGlbDefects(doc);
  }

  if (root.listAnimations().length > 20) {
    for (const anim of root.listAnimations()) {
      if (!KEEP_ANIM_RE.test(anim.getName())) {
        anim.dispose();
      }
    }
  }

  await compressTextures(doc, 512);

  if (!hasSkins && trisBefore > 12_000) {
    const ratio = Math.max(0.14, Math.min(0.25, 11_000 / trisBefore));
    await doc.transform(
      dedup(),
      weld(),
      simplify({ simplifier: MeshoptSimplifier, ratio, error: 0.01 }),
      prune(),
    );
  } else {
    await doc.transform(
      dedup(),
      resample({ tolerance: 0.001 }),
      prune(),
    );
  }

  let candidateBytes = await io.writeBinary(doc);

  if (candidateBytes.byteLength >= MAX_BYTES || !hasSkins) {
    const quantPattern = hasSkins
      ? /^(NORMAL|TANGENT|TEXCOORD|COLOR)(_\d+)?$/
      : /^(POSITION|NORMAL|TANGENT|TEXCOORD|COLOR)(_\d+)?$/;

    await doc.transform(
      reorder({ encoder: MeshoptEncoder, target: 'size' }),
      quantize({ pattern: quantPattern }),
    );
    doc.createExtension(KHRMeshQuantization).setRequired(true);
    doc
      .createExtension(EXTMeshoptCompression)
      .setRequired(true)
      .setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.FILTER });

    candidateBytes = await io.writeBinary(doc);
  }

  // If still >= MAX_BYTES (e.g., ultra-large textures or 80k-tri static meshes), retry at 256px textures
  if (candidateBytes.byteLength >= MAX_BYTES) {
    await compressTextures(doc, 256);
    candidateBytes = await io.writeBinary(doc);
  }

  const issues = await validateBytes(candidateBytes);
  if (issues.numErrors > 0) {
    throw new Error(`gltf-validator failed for ${path.basename(filePath)}: ${JSON.stringify(issues.messages.slice(0, 5))}`);
  }
  if (candidateBytes.byteLength >= MAX_BYTES) {
    throw new Error(`${path.basename(filePath)} still ${(candidateBytes.byteLength / 1048576).toFixed(2)} MB (>= 2MB)`);
  }

  fs.writeFileSync(filePath, Buffer.from(candidateBytes));
  return {
    skipped: false,
    before: originalBytes.byteLength,
    after: candidateBytes.byteLength,
    trisBefore,
    trisAfter: countTriangles(doc),
    errors: issues.numErrors,
  };
}

async function verifyAllBeastGlbs() {
  const files = fs.readdirSync(BEASTS_DIR).filter((f) => f.toLowerCase().endsWith('.glb')).sort();
  let failures = 0;
  for (const file of files) {
    const full = path.join(BEASTS_DIR, file);
    const bytes = fs.readFileSync(full);
    const issues = await validateBytes(bytes);
    const mb = (bytes.byteLength / 1048576).toFixed(2);
    if (bytes.byteLength >= MAX_BYTES || issues.numErrors > 0) {
      failures += 1;
      console.error(`FAIL  ${file.padEnd(24)} ${mb} MB | validator errors=${issues.numErrors}`);
    } else {
      console.log(`PASS  ${file.padEnd(24)} ${mb} MB | validator errors=0`);
    }
  }
  if (failures > 0) {
    throw new Error(`${failures} beast GLB(s) failed size (< 2MB) or validator gate.`);
  }
  console.log(`\nALL PASSED: ${files.length} beast GLBs verified (< 2 MB, 0 validator errors).`);
}

async function main() {
  await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready, MeshoptSimplifier.ready]);
  const io = new NodeIO()
    .registerExtensions(ALL_EXTENSIONS)
    .registerDependencies({
      'meshopt.decoder': MeshoptDecoder,
      'meshopt.encoder': MeshoptEncoder,
    });

  const verifyOnly = process.argv.includes('--verify-only');
  if (!verifyOnly) {
    const files = fs.readdirSync(BEASTS_DIR).filter((f) => f.toLowerCase().endsWith('.glb')).sort();
    for (const file of files) {
      const full = path.join(BEASTS_DIR, file);
      const res = await optimizeGlbFile(full, io);
      if (!res.skipped) {
        console.log(
          `OPT   ${file.padEnd(24)} ${(res.before / 1048576).toFixed(2)} MB -> ${(res.after / 1048576).toFixed(2)} MB (tris ${res.trisBefore} -> ${res.trisAfter})`,
        );
      }
    }
  }

  await verifyAllBeastGlbs();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
