#!/usr/bin/env node
/**
 * Export all canonical 28-bone 30fps server pose tables (`anim/*.bin` + `manifest.json`)
 * to both platform-web (`public/assets/bonkimals/anim`) and platform-api (`games/bonkimals/maps/anim`).
 *
 * Usage:
 *   node scripts/blender/export_pose_tables_28bone.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  CANONICAL_CLIP_SPECS,
  FPS,
  GAMEPLAY_28_BONES,
  encodePoseTableBinary,
  sampleClipAt30Fps,
} from './lib/poseAnimations.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const WEB_ROOT = path.resolve(__dirname, '../..');
const ANIM_WEB_DIR = path.join(WEB_ROOT, 'public', 'assets', 'bonkimals', 'anim');
const API_ANIM_DIR = path.resolve(WEB_ROOT, '../platform-api/games/bonkimals/maps/anim');

fs.mkdirSync(ANIM_WEB_DIR, { recursive: true });
fs.mkdirSync(API_ANIM_DIR, { recursive: true });

const manifest = {
  version: 2,
  fps: FPS,
  boneCount: GAMEPLAY_28_BONES.length,
  bones: GAMEPLAY_28_BONES,
  clips: [],
};

for (const spec of CANONICAL_CLIP_SPECS) {
  const sampled = sampleClipAt30Fps(spec.name, spec.frames, spec.loop, 'bo');
  const buf = encodePoseTableBinary(spec.frames, sampled.binQuats);
  const fileName = `${spec.name}.bin`;
  fs.writeFileSync(path.join(ANIM_WEB_DIR, fileName), buf);
  fs.writeFileSync(path.join(API_ANIM_DIR, fileName), buf);
  manifest.clips.push({
    name: spec.name,
    file: fileName,
    frames: spec.frames,
    fps: FPS,
    loop: spec.loop,
    bytes: buf.length,
  });
}

const manifestJson = JSON.stringify(manifest, null, 2) + '\n';
fs.writeFileSync(path.join(ANIM_WEB_DIR, 'manifest.json'), manifestJson);
fs.writeFileSync(path.join(API_ANIM_DIR, 'manifest.json'), manifestJson);

console.log(
  `Exported ${manifest.clips.length} native ${GAMEPLAY_28_BONES.length}-bone pose tables (${FPS}fps) to:\n` +
    `  - ${ANIM_WEB_DIR}\n` +
    `  - ${API_ANIM_DIR}`
);
