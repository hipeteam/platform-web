import fs from 'fs';
import path from 'path';

const dir = 'public/assets/models/beasts';
const files = [
  'coral-manta.glb', 'saber-tooth-tiger.glb', 'swamp-boar.glb', 'dawn-lion.glb',
  'aurora-wyrm.glb', 'tempest-hydra.glb', 'gaia-titan.glb', 'qilin.glb',
  'white-tiger.glb', 'downloaded-lion.glb', 'fox-spirit.glb', 'halo-crane.glb',
  'phoenix-solar.glb', 'caldera-tyrant.glb', 'wolf.glb', 'aberrant.glb',
];

for (const file of files) {
  const buf = fs.readFileSync(path.join(dir, file));
  const jsonLen = buf.readUInt32LE(12);
  const json = JSON.parse(buf.slice(20, 20 + jsonLen).toString('utf8'));
  const mats = (json.materials || []).map((m) => {
    const p = m.pbrMetallicRoughness || {};
    return {
      name: m.name,
      base: p.baseColorTexture?.index,
      mr: p.metallicRoughnessTexture?.index,
      normal: m.normalTexture?.index,
      emissive: m.emissiveTexture?.index,
    };
  });
  console.log(file, JSON.stringify(mats));
}
