import fs from 'fs';
import path from 'path';

const dir = 'public/assets/models/beasts';
const out = 'tmp-glb-preview';
fs.mkdirSync(out, { recursive: true });

const targets = [
  'coral-manta.glb',
  'tempest-hydra.glb',
  'saber-tooth-tiger.glb',
  'swamp-boar.glb',
  'downloaded-lion.glb',
  'dawn-lion.glb',
  'aurora-wyrm.glb',
  'dragon.glb',
  'gaia-titan.glb',
  'qilin.glb',
  'phoenix.glb',
  'turtle.glb',
  'wolf.glb',
  'white-tiger.glb',
  'demon.glb',
  'fox.glb',
  'slime.glb',
  'golem.glb',
  'phoenix-solar.glb',
  'halo-crane.glb',
  'aberrant.glb',
  'caldera-tyrant.glb',
  'fox-spirit.glb',
  'ember-lizard.glb',
];

function extract(file) {
  const buf = fs.readFileSync(path.join(dir, file));
  const jsonLen = buf.readUInt32LE(12);
  const json = JSON.parse(buf.slice(20, 20 + jsonLen).toString('utf8'));
  const binStart = 20 + jsonLen;
  const binLen = buf.readUInt32LE(binStart);
  const bin = buf.slice(binStart + 8, binStart + 8 + binLen);
  const images = json.images || [];
  const views = json.bufferViews || [];
  let saved = 0;
  images.forEach((image, index) => {
    if (image.bufferView == null) return;
    const view = views[image.bufferView];
    const bytes = bin.slice(view.byteOffset || 0, (view.byteOffset || 0) + view.byteLength);
    const mime = image.mimeType || '';
    const ext = mime.includes('png') ? 'png' : mime.includes('jpeg') || mime.includes('jpg') ? 'jpg' : 'bin';
    const name = `${file.replace('.glb', '')}-${index}.${ext}`;
    fs.writeFileSync(path.join(out, name), bytes);
    saved += 1;
  });
  console.log(file, 'images', images.length, 'saved', saved);
}

for (const file of targets) extract(file);
