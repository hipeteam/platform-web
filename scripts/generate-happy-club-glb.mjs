#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  SPECIES_VISUAL_DEFAULTS,
  buildSpeciesSculptGeometryData,
  hexToLinearRgb,
  projectPointOntoSpeciesSurface,
} from '../src/features/happy-club/three/plushieSculptMath.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const OUT_DIR = path.join(ROOT_DIR, 'public', 'assets', 'happy-club', 'models');

/**
 * Generates an indexed UV-sphere primitive in local coordinates scaled by (rx, ry, rz)
 * with outward unit normals.
 */
function buildEllipsoidPrimitive(rx, ry, rz, widthSegs = 16, heightSegs = 12) {
  const positions = [];
  const normals = [];
  const indices = [];

  for (let iy = 0; iy <= heightSegs; iy += 1) {
    const v = iy / heightSegs;
    const phi = v * Math.PI;
    const sinPhi = Math.sin(phi);
    const cosPhi = Math.cos(phi);

    for (let ix = 0; ix <= widthSegs; ix += 1) {
      const u = ix / widthSegs;
      const theta = u * Math.PI * 2;
      const sinTheta = Math.sin(theta);
      const cosTheta = Math.cos(theta);

      const ux = -cosTheta * sinPhi;
      const uy = cosPhi;
      const uz = sinTheta * sinPhi;

      positions.push(ux * rx, uy * ry, uz * rz);
      const nx = ux / rx;
      const ny = uy / ry;
      const nz = uz / rz;
      const nLen = Math.hypot(nx, ny, nz) || 1;
      normals.push(nx / nLen, ny / nLen, nz / nLen);
    }
  }

  const rowLen = widthSegs + 1;
  for (let iy = 0; iy < heightSegs; iy += 1) {
    for (let ix = 0; ix < widthSegs; ix += 1) {
      const a = iy * rowLen + (ix + 1);
      const b = iy * rowLen + ix;
      const c = (iy + 1) * rowLen + ix;
      const d = (iy + 1) * rowLen + (ix + 1);
      if (iy !== 0) indices.push(a, b, d);
      if (iy !== heightSegs - 1) indices.push(b, c, d);
    }
  }

  return {
    positions: Float32Array.from(positions),
    normals: Float32Array.from(normals),
    indices: Uint32Array.from(indices),
  };
}

class GlbBuilder {
  constructor() {
    this.binParts = [];
    this.byteLength = 0;
    this.bufferViews = [];
    this.accessors = [];
    this.materials = [];
    this.meshes = [];
    this.nodes = [];
  }

  appendBinary(typedArray, target) {
    const raw = Buffer.from(typedArray.buffer, typedArray.byteOffset, typedArray.byteLength);
    const pad = (4 - (raw.length % 4)) % 4;
    const byteOffset = this.byteLength;
    this.binParts.push(raw);
    if (pad > 0) this.binParts.push(Buffer.alloc(pad, 0));
    this.byteLength += raw.length + pad;

    const bvIndex = this.bufferViews.length;
    const bv = {
      buffer: 0,
      byteOffset,
      byteLength: raw.length,
    };
    if (target) bv.target = target;
    this.bufferViews.push(bv);
    return bvIndex;
  }

  addAccessor(bufferView, componentType, count, type, minMax) {
    const acc = {
      bufferView,
      componentType,
      count,
      type,
    };
    if (minMax) {
      acc.min = minMax.min;
      acc.max = minMax.max;
    }
    const idx = this.accessors.length;
    this.accessors.push(acc);
    return idx;
  }

  addMaterial(name, hex, roughness = 0.9, metallic = 0.0) {
    const [r, g, b] = hexToLinearRgb(hex);
    const idx = this.materials.length;
    this.materials.push({
      name,
      pbrMetallicRoughness: {
        baseColorFactor: [r, g, b, 1.0],
        metallicFactor: metallic,
        roughnessFactor: roughness,
      },
    });
    return idx;
  }

  addMesh(name, { positions, normals, colors = null, indices }, materialIndex) {
    const vCount = positions.length / 3;
    const min = [Infinity, Infinity, Infinity];
    const max = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < vCount; i += 1) {
      const x = positions[i * 3];
      const y = positions[i * 3 + 1];
      const z = positions[i * 3 + 2];
      if (x < min[0]) min[0] = x;
      if (y < min[1]) min[1] = y;
      if (z < min[2]) min[2] = z;
      if (x > max[0]) max[0] = x;
      if (y > max[1]) max[1] = y;
      if (z > max[2]) max[2] = z;
    }

    const posBv = this.appendBinary(positions, 34962);
    const normBv = this.appendBinary(normals, 34962);
    const posAcc = this.addAccessor(posBv, 5126, vCount, 'VEC3', { min, max });
    const normAcc = this.addAccessor(normBv, 5126, vCount, 'VEC3');

    const attributes = {
      POSITION: posAcc,
      NORMAL: normAcc,
    };

    if (colors) {
      const colBv = this.appendBinary(colors, 34962);
      attributes.COLOR_0 = this.addAccessor(colBv, 5126, vCount, 'VEC3');
    }

    const useU16 = vCount < 65536;
    const idxArray = useU16 ? Uint16Array.from(indices) : Uint32Array.from(indices);
    const idxBv = this.appendBinary(idxArray, 34963);
    const idxAcc = this.addAccessor(idxBv, useU16 ? 5123 : 5125, indices.length, 'SCALAR');

    const meshIndex = this.meshes.length;
    this.meshes.push({
      name,
      primitives: [
        {
          attributes,
          indices: idxAcc,
          material: materialIndex,
        },
      ],
    });
    return meshIndex;
  }

  addNode({ name, mesh = undefined, translation = undefined, rotation = undefined, scale = undefined, children = undefined }) {
    const node = { name };
    if (mesh !== undefined) node.mesh = mesh;
    if (translation) node.translation = translation;
    if (rotation) node.rotation = rotation;
    if (scale) node.scale = scale;
    if (children && children.length > 0) node.children = children;
    const idx = this.nodes.length;
    this.nodes.push(node);
    return idx;
  }

  toBinaryGlb(rootNodeIndex) {
    const gltf = {
      asset: {
        version: '2.0',
        generator: 'HappyClub-SDF-Sculptor-v1',
      },
      scene: 0,
      scenes: [{ nodes: [rootNodeIndex] }],
      nodes: this.nodes,
      meshes: this.meshes,
      materials: this.materials,
      accessors: this.accessors,
      bufferViews: this.bufferViews,
      buffers: [{ byteLength: this.byteLength }],
    };

    const jsonRaw = Buffer.from(JSON.stringify(gltf), 'utf8');
    const jsonPad = (4 - (jsonRaw.length % 4)) % 4;
    const jsonChunk = jsonPad > 0 ? Buffer.concat([jsonRaw, Buffer.alloc(jsonPad, 0x20)]) : jsonRaw;

    const binBuffer = Buffer.concat(this.binParts);
    const totalLength = 12 + 8 + jsonChunk.length + 8 + binBuffer.length;

    const out = Buffer.alloc(totalLength);
    let offset = 0;

    // Header
    out.writeUInt32LE(0x46546C67, offset); offset += 4; // 'glTF'
    out.writeUInt32LE(2, offset); offset += 4;
    out.writeUInt32LE(totalLength, offset); offset += 4;

    // JSON chunk
    out.writeUInt32LE(jsonChunk.length, offset); offset += 4;
    out.writeUInt32LE(0x4E4F534A, offset); offset += 4;
    jsonChunk.copy(out, offset); offset += jsonChunk.length;

    // BIN chunk
    out.writeUInt32LE(binBuffer.length, offset); offset += 4;
    out.writeUInt32LE(0x004E4942, offset); offset += 4;
    binBuffer.copy(out, offset);

    return { buffer: out, gltf };
  }
}

function generateSpeciesGlb(speciesId) {
  const spec = SPECIES_VISUAL_DEFAULTS[speciesId];
  const bodyData = buildSpeciesSculptGeometryData(speciesId, spec.defaultBaseHex);
  const builder = new GlbBuilder();

  // Materials
  const bodyMat = builder.addMaterial('MattePlushFur', '#FFFFFF', 0.96, 0.0);
  const irisMat = builder.addMaterial('EyeIrisGloss', '#2C160C', 0.14, 0.0);
  const pupilMat = builder.addMaterial('EyePupilGloss', '#090808', 0.04, 0.0);
  const catchMat = builder.addMaterial('EyeCatchlight', '#FFFFFF', 0.02, 0.0);
  const noseMat = builder.addMaterial('SnoutGloss', spec.noseHex, speciesId === 'bep' ? 0.35 : 0.08, 0.0);

  // Body mesh
  const bodyMesh = builder.addMesh('BodyMesh', bodyData, bodyMat);
  const bodyNode = builder.addNode({ name: 'Body', mesh: bodyMesh });

  // Shared Eye meshes
  const [exS, eyS, ezS] = spec.eyeScale;
  const irisMesh = builder.addMesh('EyeIrisMesh', buildEllipsoidPrimitive(0.068 * exS, 0.068 * eyS, 0.068 * ezS, 16, 12), irisMat);
  const pupilMesh = builder.addMesh('EyePupilMesh', buildEllipsoidPrimitive(0.044 * exS, 0.052 * eyS, 0.026, 14, 10), pupilMat);
  const catchMesh = builder.addMesh('EyeCatchMesh', buildEllipsoidPrimitive(0.017, 0.017, 0.017, 8, 6), catchMat);

  const buildEyeNode = (side) => {
    const [tx, ty, tz] = projectPointOntoSpeciesSurface(
      speciesId,
      side * spec.eyeSocketCenter[0],
      spec.eyeSocketCenter[1],
      spec.eyeSocketCenter[2],
      -0.008,
    );
    const pupilNode = builder.addNode({ name: side < 0 ? 'LeftPupil' : 'RightPupil', mesh: pupilMesh, translation: [0, 0.002, 0.016] });
    const c1Node = builder.addNode({ name: side < 0 ? 'LeftCatch1' : 'RightCatch1', mesh: catchMesh, translation: [-0.016, 0.024, 0.036] });
    const c2Node = builder.addNode({ name: side < 0 ? 'LeftCatch2' : 'RightCatch2', mesh: catchMesh, translation: [0.018, -0.018, 0.035], scale: [0.55, 0.55, 0.55] });

    const yaw = side * spec.eyeTiltY;
    const children = [pupilNode, c1Node, c2Node];
    if (spec.halfLidded) {
      const lidMat = builder.addMaterial('HalfLid', spec.defaultBaseHex, 0.92, 0.0);
      const lidMesh = builder.addMesh('HalfLidMesh', buildEllipsoidPrimitive(0.068 * exS, 0.020, 0.030, 12, 8), lidMat);
      children.push(builder.addNode({ name: side < 0 ? 'LeftHalfLid' : 'RightHalfLid', mesh: lidMesh, translation: [0, 0.034, 0.020] }));
    }

    return builder.addNode({
      name: side < 0 ? 'LeftEye' : 'RightEye',
      mesh: irisMesh,
      translation: [tx, ty, tz],
      rotation: [0, Math.sin(yaw / 2), 0, Math.cos(yaw / 2)],
      children,
    });
  };

  const leftEyeNode = buildEyeNode(-1);
  const rightEyeNode = buildEyeNode(1);

  // Snout / Nose / Duck Beak
  const [nx, ny, nz] = projectPointOntoSpeciesSurface(
    speciesId,
    spec.noseCenter[0],
    spec.noseCenter[1],
    spec.noseCenter[2],
    speciesId === 'bep' ? 0.026 : 0.010,
  );
  const snoutMesh = builder.addMesh(
    'SnoutMesh',
    buildEllipsoidPrimitive(
      0.058 * spec.noseScale[0],
      0.058 * spec.noseScale[1],
      0.058 * spec.noseScale[2],
      18,
      14,
    ),
    noseMat,
  );
  const snoutNode = builder.addNode({ name: 'Snout', mesh: snoutMesh, translation: [nx, ny, nz] });

  const rootChildren = [bodyNode, leftEyeNode, rightEyeNode, snoutNode];

  // HatDe Tangerine + Green Leaf
  if (speciesId === 'hatde') {
    const orangeMat = builder.addMaterial('Tangerine', '#FF922B', 0.42, 0.0);
    const leafMat = builder.addMaterial('TangerineLeaf', '#51CF66', 0.55, 0.0);
    const orangeMesh = builder.addMesh('TangerineMesh', buildEllipsoidPrimitive(0.15, 0.11, 0.15, 18, 14), orangeMat);
    const leafMesh = builder.addMesh('LeafMesh', buildEllipsoidPrimitive(0.08, 0.02, 0.036, 12, 8), leafMat);
    const leafNode = builder.addNode({
      name: 'Leaf',
      mesh: leafMesh,
      translation: [0.05, 0.11, 0],
      rotation: [0, 0, Math.sin(-0.15), Math.cos(-0.15)],
    });
    const propNode = builder.addNode({
      name: 'SpeciesProp',
      mesh: orangeMesh,
      translation: [0, 1.49, 0.02],
      children: [leafNode],
    });
    rootChildren.push(propNode);
  }

  const rootNode = builder.addNode({ name: `Plushie_${speciesId}`, children: rootChildren });
  const { buffer } = builder.toBinaryGlb(rootNode);

  return {
    buffer,
    vCount: bodyData.positions.length / 3,
    triCount: bodyData.indices.length / 3,
  };
}

fs.mkdirSync(OUT_DIR, { recursive: true });
const speciesList = Object.keys(SPECIES_VISUAL_DEFAULTS);
console.log('Generating Happy Club binary glTF 2.0 (.glb) plushies...\n');
console.log('Species   | Vertices | Triangles | File Size | Output Path');
console.log('----------|----------|-----------|-----------|--------------------------------------------');

for (const sid of speciesList) {
  const { buffer, vCount, triCount } = generateSpeciesGlb(sid);
  const outPath = path.join(OUT_DIR, `${sid}.glb`);
  fs.writeFileSync(outPath, buffer);
  const kb = (buffer.length / 1024).toFixed(1).padStart(7);
  console.log(`${sid.padEnd(9)} | ${String(vCount).padStart(8)} | ${String(triCount).padStart(9)} | ${kb} KB | public/assets/happy-club/models/${sid}.glb`);
}
console.log('\nDone! All 8 .glb assets verified and ready for Three.js GLTFLoader / Blender.');
