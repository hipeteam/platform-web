import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, rmSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '..');
const crateDir = path.resolve(repoRoot, '../platform-api/games/bonkimals/bm-sim');
const outDir = path.resolve(repoRoot, 'src/features/bonkimals/wasm');
const requiredFiles = ['bm_sim.js', 'bm_sim.d.ts', 'bm_sim_bg.wasm', 'package.json'];

function hasPrebuiltBindings() {
  return requiredFiles.every((file) => existsSync(path.join(outDir, file)));
}

function hasWasmPack() {
  const probe = spawnSync('wasm-pack', ['--version'], { stdio: 'ignore' });
  return probe.status === 0;
}

mkdirSync(outDir, { recursive: true });

if (!hasWasmPack()) {
  if (hasPrebuiltBindings()) {
    console.warn('[build:wasm] wasm-pack not found; using prebuilt bindings in src/features/bonkimals/wasm.');
    process.exit(0);
  }
  console.error('[build:wasm] wasm-pack is not installed and no prebuilt bindings exist in src/features/bonkimals/wasm.');
  process.exit(1);
}

if (!existsSync(path.join(crateDir, 'Cargo.toml'))) {
  if (hasPrebuiltBindings()) {
    console.warn(`[build:wasm] bm-sim crate not found at ${crateDir}; using prebuilt bindings in src/features/bonkimals/wasm.`);
    process.exit(0);
  }
  console.error(`[build:wasm] bm-sim crate not found at ${crateDir} and no prebuilt bindings exist.`);
  process.exit(1);
}

const result = spawnSync(
  'wasm-pack',
  [
    'build',
    crateDir,
    '--target',
    'web',
    '--out-dir',
    outDir,
    '--',
    '--no-default-features',
    '--features',
    'wasm',
  ],
  { stdio: 'inherit' },
);

if (result.status !== 0) {
  process.exit(result.status ?? 1);
}

const generatedGitignore = path.join(outDir, '.gitignore');
if (existsSync(generatedGitignore)) {
  rmSync(generatedGitignore);
}
