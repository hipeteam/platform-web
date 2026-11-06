import * as THREE from 'three';
import { GROUND_DIFF_URL, GROUND_TEXTURE_ROOT, type GroundKind } from './groundAssets';
import { loadEnvironmentProp3D, type PropModelKey } from './threeModelCache';

export { GROUND_DIFF_URL } from './groundAssets';
export type { GroundKind } from './groundAssets';

export function biomeGroundKind(biome: string): GroundKind {
  if (biome === 'atoll' || biome === 'ocean') return 'sand';
  if (biome === 'volcano') return 'lava';
  if (biome === 'void' || biome === 'thunder') return 'pebble';
  return 'grass';
}

export interface GroundPbr {
  map: THREE.Texture;
  normalMap: THREE.Texture;
  roughnessMap: THREE.Texture;
}

const groundSourceCache: Partial<Record<GroundKind, Promise<GroundPbr>>> = {};

function configureMap(tex: THREE.Texture, isColor: boolean, repeat: number): THREE.Texture {
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat, repeat);
  tex.anisotropy = 8;
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function loadTexture(url: string): Promise<THREE.Texture> {
  return new Promise((resolve, reject) => {
    const loader = new THREE.TextureLoader();
    loader.load(url, resolve, undefined, reject);
  });
}

function loadGroundSource(kind: GroundKind): Promise<GroundPbr> {
  if (!groundSourceCache[kind]) {
    const prefix = kind;
    groundSourceCache[kind] = Promise.all([
      loadTexture(`${GROUND_TEXTURE_ROOT}/${prefix}_diff_1k.jpg`),
      loadTexture(`${GROUND_TEXTURE_ROOT}/${prefix}_nor_1k.jpg`),
      loadTexture(`${GROUND_TEXTURE_ROOT}/${prefix}_rough_1k.jpg`),
    ]).then(([map, normalMap, roughnessMap]) => {
      map.colorSpace = THREE.SRGBColorSpace;
      normalMap.colorSpace = THREE.NoColorSpace;
      roughnessMap.colorSpace = THREE.NoColorSpace;
      return { map, normalMap, roughnessMap };
    });
  }
  return groundSourceCache[kind] as Promise<GroundPbr>;
}

/** Clone shared CC0 maps so each mesh can have its own UV repeat. */
export function loadGroundPbr(kind: GroundKind, repeat = 4): Promise<GroundPbr> {
  return loadGroundSource(kind).then((src) => ({
    map: configureMap(src.map.clone(), true, repeat),
    normalMap: configureMap(src.normalMap.clone(), false, repeat),
    roughnessMap: configureMap(src.roughnessMap.clone(), false, repeat),
  }));
}

export function applyGroundPbr(
  material: THREE.MeshStandardMaterial,
  kind: GroundKind,
  repeat = 4,
  soften = true
): void {
  loadGroundPbr(kind, repeat)
    .then((pbr) => {
      material.map = pbr.map;
      material.normalMap = pbr.normalMap;
      material.roughnessMap = pbr.roughnessMap;
      material.normalScale = new THREE.Vector2(soften ? 0.12 : 0.35, soften ? 0.12 : 0.35);
      material.roughness = soften ? 0.74 : 0.82;
      material.metalness = Math.min(material.metalness, 0.05);
      if (soften) material.color.lerp(new THREE.Color(0xf6f1e6), 0.52);
      material.needsUpdate = true;
    })
    .catch(() => {
      /* keep vertex/flat color if files fail to load */
    });
}

function createFoliageAlphaMap(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, 256, 256);
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 16; i++) {
      const x = 40 + (i * 47) % 180 + (i % 3) * 12;
      const y = 36 + (i * 31) % 170;
      ctx.beginPath();
      ctx.ellipse(x, y, 28 + (i % 4) * 6, 18 + (i % 3) * 5, i * 0.7, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Real-texture tree: bark trunk + leaf photo cards.
 * Never uses sphere / icosahedron / cone blobs as canopy.
 */
export function createNaturalTree(height: number, bush = 1): THREE.Group {
  const tree = new THREE.Group();
  const trunkH = height * 0.52 * bush;
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x6b4f32, roughness: 0.9 });
  applyGroundPbr(trunkMat, 'bark', 2, false);
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(height * 0.028 * bush, height * 0.055 * bush, trunkH, 10),
    trunkMat
  );
  trunk.position.y = trunkH * 0.5;
  trunk.castShadow = true;
  tree.add(trunk);

  const branchMat = trunkMat;
  for (let b = 0; b < 3; b++) {
    const branch = new THREE.Mesh(
      new THREE.CylinderGeometry(height * 0.012, height * 0.02, height * 0.22 * bush, 6),
      branchMat
    );
    const ang = (b / 3) * Math.PI * 2 + 0.4;
    branch.position.set(Math.cos(ang) * height * 0.08, trunkH * (0.62 + b * 0.08), Math.sin(ang) * height * 0.08);
    branch.rotation.z = Math.cos(ang) * 0.7;
    branch.rotation.x = Math.sin(ang) * 0.35;
    tree.add(branch);
  }

  const leafMat = new THREE.MeshStandardMaterial({
    color: 0x7cae4a,
    roughness: 0.88,
    metalness: 0.02,
    side: THREE.DoubleSide,
    transparent: true,
    alphaTest: 0.28,
    depthWrite: true,
  });
  leafMat.alphaMap = createFoliageAlphaMap();
  applyGroundPbr(leafMat, 'leaf', 1, false);

  const cardGeo = new THREE.PlaneGeometry(height * 0.62 * bush, height * 0.5 * bush);
  const crownY = trunkH * 0.95;
  const cards = 11;
  for (let i = 0; i < cards; i++) {
    const card = new THREE.Mesh(cardGeo, leafMat);
    const ang = (i / cards) * Math.PI * 2;
    const lift = (i % 4) * height * 0.045;
    const rad = height * (0.16 + (i % 3) * 0.05) * bush;
    card.position.set(Math.cos(ang) * rad, crownY + lift, Math.sin(ang) * rad);
    card.rotation.set((i % 5) * 0.31 - 0.4, ang, (i % 3) * 0.22 - 0.2);
    card.castShadow = true;
    tree.add(card);
  }
  return tree;
}

/** Cheap tileable noise for rolling hills — no extra package. */
export function hashNoise(x: number, z: number, seed: number): number {
  const n = Math.sin(x * 12.9898 + z * 78.233 + seed * 43.12) * 43758.5453;
  return n - Math.floor(n);
}

export function fbm(x: number, z: number, seed: number): number {
  return (
    hashNoise(x, z, seed) * 0.55 +
    hashNoise(x * 2.17, z * 2.17, seed + 3) * 0.28 +
    hashNoise(x * 4.91, z * 4.91, seed + 7) * 0.17
  );
}

/** Soft sky bowl: warm horizon, cool zenith — reads like daylight, not a dark void. */
export function createSkyDome(): THREE.Mesh {
  const canvas = document.createElement('canvas');
  canvas.width = 8;
  canvas.height = 32;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const g = ctx.createLinearGradient(0, 0, 0, 32);
    g.addColorStop(0, '#7ec8f8');
    g.addColorStop(0.38, '#c9e7fb');
    g.addColorStop(0.62, '#f4efe4');
    g.addColorStop(1, '#87b6d9');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 8, 32);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  const geo = new THREE.SphereGeometry(80, 32, 20);
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    side: THREE.BackSide,
    depthWrite: false,
  });
  return new THREE.Mesh(geo, mat);
}

export function createSoftCloud(seed: number): THREE.Group {
  const group = new THREE.Group();
  const mat = new THREE.MeshLambertMaterial({
    color: 0xf8fafc,
    transparent: true,
    opacity: 0.88,
  });
  const puffs = 5 + (seed % 3);
  for (let i = 0; i < puffs; i++) {
    const geo = new THREE.SphereGeometry(0.55 + (i % 3) * 0.18, 14, 10);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.scale.set(1.15 + i * 0.08, 0.48, 0.9);
    mesh.position.set((i - puffs / 2) * 0.62, Math.sin(i) * 0.12, (i % 2) * 0.22);
    group.add(mesh);
  }
  return group;
}

/**
 * Hill / floating isle: high-segment sphere squashed into a plateau + rocky keel.
 * Vertex colors blend turf on top and stone below.
 */
export function createOrganicIsland(options: {
  radius: number;
  height: number;
  seed: number;
  turf: number;
  rock: number;
  groundKind?: GroundKind;
}): THREE.Mesh {
  const { radius, height, seed, turf, rock, groundKind = 'grass' } = options;
  const geo = new THREE.SphereGeometry(1, 56, 40);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const turfC = new THREE.Color(turf);
  const rockC = new THREE.Color(rock);
  const mix = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);
    const n = fbm(x * 1.35, z * 1.35, seed);
    const flare = 1 + (n - 0.5) * 0.1;
    x *= radius * flare;
    z *= radius * flare;
    if (y >= 0.08) {
      y = height * (0.07 + n * 0.12);
    } else {
      y = y * height * 1.35 - height * 0.04;
    }
    pos.setXYZ(i, x, y, z);
    const t = THREE.MathUtils.clamp((y + height * 0.4) / (height * 0.7), 0, 1);
    mix.copy(rockC).lerp(turfC, t * t);
    mix.lerp(new THREE.Color(0xf4f0e6), 0.58);
    colors[i * 3] = mix.r;
    colors[i * 3 + 1] = mix.g;
    colors[i * 3 + 2] = mix.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();

  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.68,
    metalness: 0.02,
  });
  applyGroundPbr(mat, groundKind, Math.max(2, Math.round(radius * 0.7)));
  return new THREE.Mesh(geo, mat);
}

export function placeNaturalProp(key: PropModelKey, height: number): THREE.Group {
  if (key === 'tree' || key === 'plant') {
    return createNaturalTree(height, key === 'plant' ? 0.62 : 1);
  }
  const holder = new THREE.Group();
  void loadEnvironmentProp3D(key, height).then((prop) => {
    holder.add(prop);
  });
  return holder;
}

export function createCanopyTree(height: number, _leaf?: number, _trunk?: number): THREE.Group {
  return createNaturalTree(height, 1);
}

export function createWavySea(color = 0x3d7ea6): { mesh: THREE.Mesh; update: (t: number) => void } {
  const geo = new THREE.PlaneGeometry(160, 90, 48, 48);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshStandardMaterial({
    color,
    roughness: 0.22,
    metalness: 0.18,
    transparent: true,
    opacity: 0.9,
  });
  applyGroundPbr(mat, 'water', 8);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = -2.6;
  const base = geo.attributes.position.array as Float32Array;

  return {
    mesh,
    update(t: number) {
      const pos = geo.attributes.position;
      const arr = pos.array as Float32Array;
      for (let i = 0; i < pos.count; i++) {
        const x = base[i * 3];
        const z = base[i * 3 + 2];
        arr[i * 3 + 1] = Math.sin(x * 0.12 + t * 0.7) * 0.12 + Math.cos(z * 0.1 + t * 0.55) * 0.1;
      }
      pos.needsUpdate = true;
      geo.computeVertexNormals();
    },
  };
}

/** Oval habitat yard + bark rail so overlay sprites stay on a visible meadow. */
export function createHabitatPen(
  radiusX: number,
  radiusZ: number,
  turfHex: number,
  groundKind: GroundKind = 'moss'
): THREE.Group {
  const group = new THREE.Group();
  const yardGeo = new THREE.CircleGeometry(1, 56);
  const yardPos = yardGeo.attributes.position;
  for (let i = 0; i < yardPos.count; i++) {
    const x = yardPos.getX(i);
    const y = yardPos.getY(i);
    const n = hashNoise(x * 3.2, y * 3.2, 5) * 0.018;
    yardPos.setZ(i, n);
  }
  yardGeo.computeVertexNormals();
  const yardMat = new THREE.MeshStandardMaterial({
    color: turfHex,
    roughness: 0.8,
    metalness: 0.02,
  });
  applyGroundPbr(yardMat, groundKind, 3);
  const yard = new THREE.Mesh(yardGeo, yardMat);
  yard.rotation.x = -Math.PI / 2;
  yard.scale.set(radiusX, radiusZ, 1);
  yard.receiveShadow = true;
  group.add(yard);

  const railMat = new THREE.MeshStandardMaterial({ color: 0x6b4f32, roughness: 0.82 });
  applyGroundPbr(railMat, 'bark', 3);
  const rail = new THREE.Mesh(new THREE.TorusGeometry(1, 0.045, 8, 56), railMat);
  rail.rotation.x = Math.PI / 2;
  rail.position.y = 0.22;
  rail.scale.set(radiusX, radiusZ, 1);
  group.add(rail);

  const postMat = new THREE.MeshStandardMaterial({ color: 0x5c4033, roughness: 0.84 });
  applyGroundPbr(postMat, 'bark', 1);
  for (let i = 0; i < 14; i++) {
    const ang = (i / 14) * Math.PI * 2;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.55, 6), postMat);
    post.position.set(Math.cos(ang) * radiusX * 0.98, 0.28, Math.sin(ang) * radiusZ * 0.98);
    group.add(post);
  }
  return group;
}

/** Rounded meadow floor for combat — moss/path turf and pebble bank. */
export function createRoundedArenaFloor(
  width: number,
  depth: number,
  floorHex: number,
  groundKind: GroundKind = 'moss'
): THREE.Group {
  const group = new THREE.Group();
  const geo = new THREE.CircleGeometry(1, 64);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const n = hashNoise(x * 2.4, y * 2.4, 2) * 0.028;
    pos.setZ(i, n);
  }
  geo.computeVertexNormals();
  const mat = new THREE.MeshStandardMaterial({
    color: floorHex,
    roughness: 0.78,
    metalness: 0.02,
  });
  applyGroundPbr(mat, groundKind, 3);
  const floor = new THREE.Mesh(geo, mat);
  floor.rotation.x = -Math.PI / 2;
  floor.scale.set(width * 0.52, depth * 0.52, 1);
  floor.receiveShadow = true;
  group.add(floor);

  const pathMat = new THREE.MeshStandardMaterial({ color: 0xdcc9a4, roughness: 0.82 });
  applyGroundPbr(pathMat, 'path', 2);
  const path = new THREE.Mesh(new THREE.RingGeometry(0.22, 0.3, 48), pathMat);
  path.rotation.x = -Math.PI / 2;
  path.position.y = 0.012;
  path.scale.set(width * 0.52, depth * 0.52, 1);
  group.add(path);

  const rimMat = new THREE.MeshStandardMaterial({ color: 0xb7a48c, roughness: 0.78 });
  applyGroundPbr(rimMat, 'pebble', 3);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(1, 0.055, 10, 56), rimMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.04;
  rim.scale.set(width * 0.52, depth * 0.52, 1);
  group.add(rim);

  return group;
}

export function createSoftPedestal(_color = 0x4a5560): THREE.Group {
  const group = new THREE.Group();
  void loadEnvironmentProp3D('rock', 1.45).then((rock) => {
    rock.scale.set(1.2, 0.38, 1.2);
    group.add(rock);
  });
  const capMat = new THREE.MeshStandardMaterial({ color: 0xc5d6a4, roughness: 0.86 });
  applyGroundPbr(capMat, 'grass', 2);
  const cap = new THREE.Mesh(new THREE.CircleGeometry(0.78, 28), capMat);
  cap.rotation.x = -Math.PI / 2;
  cap.position.y = 0.22;
  group.add(cap);
  return group;
}

export function layoutCampaignWaypoints(count: number): THREE.Vector3[] {
  const islands = [
    { x: -16.5, y: 0.12, z: 2.6 },
    { x: -11.2, y: 0.22, z: -2.8 },
    { x: -5.8, y: 0.32, z: 2.9 },
    { x: -0.4, y: 0.48, z: -2.4 },
    { x: 5.0, y: 0.62, z: 2.5 },
    { x: 10.4, y: 0.78, z: -2.6 },
    { x: 15.6, y: 0.95, z: 2.2 },
    { x: 21.0, y: 1.18, z: -2.5 },
  ];
  const perIsland = [4, 4, 4, 4, 4, 4, 3, 3];
  const points: THREE.Vector3[] = [];
  let idx = 0;
  islands.forEach((isle, isleIdx) => {
    const n = perIsland[isleIdx] ?? 3;
    for (let k = 0; k < n && idx < count; k++) {
      const a = (k / Math.max(1, n - 1) - 0.5) * 2.8;
      points.push(new THREE.Vector3(isle.x + a * 0.9, isle.y + 0.88 + k * 0.06, isle.z + Math.sin(k * 1.1) * 0.75));
      idx += 1;
    }
  });
  while (points.length < count) {
    const last = points[points.length - 1] || new THREE.Vector3();
    points.push(new THREE.Vector3(last.x + 1.35, last.y, last.z - 0.35));
  }
  return points;
}

export const ISLAND_LAYOUT = [
  { pos: new THREE.Vector3(-16.5, 0.02, 2.6), radius: 3.35, height: 2.05, turf: 0x4a9a4a, rock: 0x6b5344, seed: 11, biome: 'forest' as const },
  { pos: new THREE.Vector3(-11.2, 0.12, -2.8), radius: 3.15, height: 1.95, turf: 0x7cb342, rock: 0x8d6e63, seed: 21, biome: 'meadow' as const },
  { pos: new THREE.Vector3(-5.8, 0.22, 2.9), radius: 3.2, height: 2.0, turf: 0xc2b280, rock: 0x7a6a55, seed: 31, biome: 'atoll' as const },
  { pos: new THREE.Vector3(-0.4, 0.38, -2.4), radius: 3.1, height: 2.2, turf: 0x8d6e4a, rock: 0x3e2723, seed: 41, biome: 'volcano' as const },
  { pos: new THREE.Vector3(5.0, 0.52, 2.5), radius: 3.05, height: 2.05, turf: 0x5d8a66, rock: 0x37474f, seed: 51, biome: 'thunder' as const },
  { pos: new THREE.Vector3(10.4, 0.68, -2.6), radius: 3.15, height: 2.15, turf: 0x4d7c8a, rock: 0x455a64, seed: 61, biome: 'atoll' as const },
  { pos: new THREE.Vector3(15.6, 0.85, 2.2), radius: 3.0, height: 2.1, turf: 0x689f38, rock: 0x5d4037, seed: 71, biome: 'forest' as const },
  { pos: new THREE.Vector3(21.0, 1.08, -2.5), radius: 3.2, height: 2.45, turf: 0x5e548e, rock: 0x2d2438, seed: 81, biome: 'void' as const },
];
