import fs from 'fs';
import path from 'path';

const dir = 'public/assets/models/beasts';
const files = fs.readdirSync(dir).filter((f) => f.endsWith('.glb') || f.endsWith('.gltf'));

function gltfJson(file) {
  const buf = fs.readFileSync(path.join(dir, file));
  if (file.endsWith('.gltf')) {
    return JSON.parse(buf.toString('utf8'));
  }
  const magic = buf.toString('utf8', 0, 4);
  if (magic !== 'glTF') return { error: 'not glb' };
  const jsonLen = buf.readUInt32LE(12);
  const jsonType = buf.readUInt32LE(16);
  if (jsonType !== 0x4e4f534a) return { error: 'no json chunk' };
  return JSON.parse(buf.slice(20, 20 + jsonLen).toString('utf8'));
}

for (const file of files.sort()) {
  let doc;
  try {
    doc = gltfJson(file);
  } catch (err) {
    console.log(file, 'PARSE', err.message);
    continue;
  }
  const nodes = (doc.nodes || []).map((n) => n.name).filter(Boolean);
  const meshes = (doc.meshes || []).map((n) => n.name).filter(Boolean);
  const anims = (doc.animations || []).map((n) => n.name).filter(Boolean);
  const gen = doc.asset?.generator || '';
  const extras = doc.asset?.extras ? JSON.stringify(doc.asset.extras).slice(0, 180) : '';
  console.log([
    file,
    `gen=${gen.slice(0, 80)}`,
    `nodes=${nodes.slice(0, 8).join('|')}`,
    `meshes=${meshes.slice(0, 6).join('|')}`,
    `anims=${anims.slice(0, 4).join('|')}`,
    extras,
  ].filter(Boolean).join(' :: '));
}
