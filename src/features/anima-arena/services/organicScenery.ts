import * as THREE from 'three';
import { GROUND_TEXTURE_ROOT, type GroundKind } from './groundAssets';
import { loadEnvironmentProp3D, type PropModelKey } from './threeModelCache';

export { GROUND_DIFF_URL } from './groundAssets';
export type { GroundKind } from './groundAssets';

export function biomeGroundKind(biome: string): GroundKind {
  if (biome === 'atoll' || biome === 'ocean' || biome === 'aurora') return 'sand';
  if (biome === 'volcano') return 'lava';
  if (biome === 'void' || biome === 'thunder' || biome === 'celestial') return 'pebble';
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
    mix.lerp(new THREE.Color(0xf4f0e6), groundKind === 'grass' ? 0.22 : 0.08);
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
  applyGroundPbr(mat, groundKind, Math.max(2, Math.round(radius * 0.7)), groundKind === 'grass');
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

/** Rectangular habitat yard so beasts can reach the corners, not only the middle oval. */
export function createHabitatPen(
  radiusX: number,
  radiusZ: number,
  turfHex: number,
  groundKind: GroundKind = 'moss'
): THREE.Group {
  const group = new THREE.Group();
  const shape = new THREE.Shape();
  const w = 2;
  const h = 2;
  const r = 0.18;
  const x0 = -1;
  const y0 = -1;
  shape.moveTo(x0 + r, y0);
  shape.lineTo(x0 + w - r, y0);
  shape.quadraticCurveTo(x0 + w, y0, x0 + w, y0 + r);
  shape.lineTo(x0 + w, y0 + h - r);
  shape.quadraticCurveTo(x0 + w, y0 + h, x0 + w - r, y0 + h);
  shape.lineTo(x0 + r, y0 + h);
  shape.quadraticCurveTo(x0, y0 + h, x0, y0 + h - r);
  shape.lineTo(x0, y0 + r);
  shape.quadraticCurveTo(x0, y0, x0 + r, y0);
  const yardGeo = new THREE.ShapeGeometry(shape, 8);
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

  const postMat = new THREE.MeshStandardMaterial({ color: 0x5c4033, roughness: 0.84 });
  applyGroundPbr(postMat, 'bark', 1);
  const corners: [number, number][] = [
    [-0.9, -0.9],
    [0.9, -0.9],
    [-0.9, 0.9],
    [0.9, 0.9],
  ];
  corners.forEach(([cx, cz]) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.55, 6), postMat);
    post.position.set(cx * radiusX, 0.28, cz * radiusZ);
    group.add(post);
  });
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
  const path = new THREE.Mesh(new THREE.RingGeometry(0.78, 0.9, 64), pathMat);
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

function stdMat(color: number, roughness = 0.8): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness: 0.04 });
}

/** Landmarks that tell the islands apart. Props sit on the inner half so stage badges keep the outer arc. */
export function createIslandDressing(biome: string, seed: number, radius: number): THREE.Group {
  const group = new THREE.Group();
  const inner = seed % 2 === 0 ? 1 : -1;
  const place = (obj: THREE.Object3D, x: number, y: number, z: number) => {
    obj.position.set(x, y, z);
    group.add(obj);
  };

  if (biome === 'forest' && seed < 40) {
    for (let i = 0; i < 4; i++) {
      const tree = createNaturalTree(1.15 + (i % 3) * 0.35, i === 0 ? 1.15 : 0.85);
      const ang = -0.8 + i * 0.55;
      place(tree, Math.cos(ang) * radius * 0.34 * inner, 0, Math.sin(ang) * radius * 0.28);
    }
    const log = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, radius * 0.55, 7), stdMat(0x6b4423));
    log.rotation.z = Math.PI / 2;
    place(log, inner * radius * 0.15, 0.1, radius * 0.08);
  } else if (biome === 'forest') {
    const elder = createNaturalTree(2.15, 1.25);
    place(elder, inner * radius * 0.08, 0, 0);
    const stoneMat = stdMat(0x9a8f80);
    for (let i = 0; i < 5; i++) {
      const stone = new THREE.Mesh(new THREE.DodecahedronGeometry(0.16 + (i % 2) * 0.06, 0), stoneMat);
      const ang = (i / 5) * Math.PI * 2;
      place(stone, Math.cos(ang) * radius * 0.42, 0.12, Math.sin(ang) * radius * 0.32);
    }
  } else if (biome === 'meadow') {
    const flowerMat = [stdMat(0xf472b6), stdMat(0xfacc15), stdMat(0xf8fafc)];
    for (let i = 0; i < 8; i++) {
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.28, 5), stdMat(0x4d7c0f));
      const bloom = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), flowerMat[i % 3]);
      bloom.position.y = 0.18;
      stem.add(bloom);
      const ang = (i / 8) * Math.PI * 2;
      place(stem, Math.cos(ang) * radius * 0.36, 0.14, Math.sin(ang) * radius * 0.28);
    }
    place(createNaturalTree(1.05, 0.8), inner * radius * 0.22, 0, radius * 0.05);
  } else if (biome === 'atoll' && seed < 50) {
    const trunkMat = stdMat(0x8d6a43);
    const frondMat = stdMat(0x3f9d4a);
    for (let p = 0; p < 3; p++) {
      const palm = new THREE.Group();
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.09, 1.15, 6), trunkMat);
      trunk.position.y = 0.55;
      trunk.rotation.z = 0.28 * (p - 1);
      palm.add(trunk);
      for (let f = 0; f < 5; f++) {
        const frond = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.14), frondMat);
        const ang = (f / 5) * Math.PI * 2;
        frond.position.set(Math.cos(ang) * 0.18, 1.05, Math.sin(ang) * 0.18);
        frond.rotation.set(0.9, ang, 0);
        palm.add(frond);
      }
      place(palm, inner * (0.35 + p * 0.45), 0, (p - 1) * 0.55);
    }
    const coralMat = stdMat(0xfb7185);
    for (let c = 0; c < 4; c++) {
      const coral = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.28 + (c % 2) * 0.1, 5), coralMat);
      place(coral, -inner * radius * 0.2 + c * 0.18, 0.14, 0.35 - c * 0.16);
    }
  } else if (biome === 'atoll') {
    const pool = new THREE.Mesh(
      new THREE.CircleGeometry(radius * 0.16, 18),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.18, metalness: 0.12, transparent: true, opacity: 0.85 })
    );
    pool.rotation.x = -Math.PI / 2;
    place(pool, inner * radius * 0.12, 0.08, 0);
    const shellMat = stdMat(0xf5e6c8);
    for (let s = 0; s < 5; s++) {
      const shell = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), shellMat);
      shell.scale.set(1.4, 0.45, 1);
      place(shell, -inner * 0.3 + s * 0.22, 0.08, 0.55);
    }
    place(createNaturalTree(0.9, 0.55), inner * radius * 0.34, 0, -0.4);
  } else if (biome === 'volcano' && seed > 43) {
    const caldera = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.22, radius * 0.3, 0.45, 8), stdMat(0x44403c, 0.88));
    place(caldera, inner * 0.2, 0.22, 0);
    const mouth = new THREE.Mesh(
      new THREE.CircleGeometry(radius * 0.1, 12),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xea580c, emissiveIntensity: 0.75, roughness: 0.35 })
    );
    mouth.rotation.x = -Math.PI / 2;
    place(mouth, inner * 0.2, 0.46, 0);
    const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 1.1, 6), stdMat(0x78716c, 0.5));
    place(stack, -inner * 0.55, 0.55, 0.2);
  } else if (biome === 'volcano') {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(radius * 0.28, radius * 0.62, 8), stdMat(0x3f2a2a, 0.9));
    place(cone, inner * radius * 0.08, radius * 0.22, 0);
    const lava = new THREE.Mesh(
      new THREE.CircleGeometry(radius * 0.09, 14),
      new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0xea580c, emissiveIntensity: 0.8, roughness: 0.4 })
    );
    lava.rotation.x = -Math.PI / 2;
    place(lava, inner * radius * 0.08, radius * 0.5, 0);
    const pillarMat = stdMat(0x292524);
    for (let i = 0; i < 3; i++) {
      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 0.7 + i * 0.15, 6), pillarMat);
      place(pillar, -inner * (0.4 + i * 0.28), 0.35, (i - 1) * 0.35);
    }
  } else if (biome === 'thunder') {
    place(createNaturalTree(1.35, 0.7), inner * radius * 0.28, 0, 0.45);
    place(createNaturalTree(1.1, 0.65), inner * radius * 0.22, 0, -0.5);
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.07, 1.5, 6), stdMat(0x64748b, 0.35));
    place(rod, -inner * radius * 0.1, 0.75, 0);
    const crystalMat = new THREE.MeshStandardMaterial({ color: 0xfde047, emissive: 0xfacc15, emissiveIntensity: 0.7, roughness: 0.3 });
    for (let i = 0; i < 3; i++) {
      const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.12, 0), crystalMat);
      place(crystal, -inner * 0.15 + i * 0.22, 0.2, 0.4);
    }
  } else {
    const pillarMat = stdMat(0x4c1d95, 0.55);
    const left = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 1.35, 6), pillarMat);
    const right = left.clone();
    place(left, inner * 0.15, 0.68, -0.38);
    place(right, inner * 0.15, 0.68, 0.38);
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.12, 0.95), pillarMat);
    place(lintel, inner * 0.15, 1.4, 0);
    const shardMat = new THREE.MeshStandardMaterial({ color: 0xc4b5fd, emissive: 0x7c3aed, emissiveIntensity: 0.35, roughness: 0.4 });
    for (let i = 0; i < 4; i++) {
      const shard = new THREE.Mesh(new THREE.OctahedronGeometry(0.1, 0), shardMat);
      place(shard, -inner * (0.25 + (i % 2) * 0.3), 0.55 + i * 0.18, (i - 1.5) * 0.28);
    }
  }
  return group;
}

export function layoutCampaignWaypoints(count: number): THREE.Vector3[] {
  const points: THREE.Vector3[] = [];
  let idx = 0;
  ISLAND_LAYOUT.forEach((isle) => {
    const n = isle.stages;
    const side = isle.pos.z >= 0 ? 1 : -1;
    for (let k = 0; k < n && idx < count; k++) {
      const t = n === 1 ? 0.5 : k / (n - 1);
      const x = (t - 0.5) * isle.radius * 1.35;
      const z = side * Math.sin(t * Math.PI) * isle.radius * 0.42;
      points.push(new THREE.Vector3(
        isle.pos.x + x,
        isle.pos.y + isle.height * 0.2 + 0.35,
        isle.pos.z + z
      ));
      idx += 1;
    }
  });
  while (points.length < count) {
    const last = points[points.length - 1] || new THREE.Vector3();
    points.push(new THREE.Vector3(last.x + 1.8, last.y, last.z));
  }
  return points;
}

/** Stage knots plus a bowed midpoint on every long hop, so the trail arcs instead of cutting a chord. */
export function curveCampaignPath(stages: THREE.Vector3[]): THREE.Vector3[] {
  if (stages.length < 2) return stages.map((point) => point.clone());
  const knots: THREE.Vector3[] = [];
  stages.forEach((point, index) => {
    knots.push(point.clone());
    const next = stages[index + 1];
    if (!next) return;
    const span = next.clone().sub(point);
    const len = span.length();
    if (len < 2.4) return;
    const perp = new THREE.Vector3(-span.z, 0, span.x).normalize();
    const bow = Math.min(4.2, len * 0.34) * (index % 2 === 0 ? 1 : -1);
    const mid = point.clone().lerp(next, 0.5);
    mid.addScaledVector(perp, bow);
    mid.y = (point.y + next.y) * 0.5 + 0.18;
    knots.push(mid);
  });
  return knots;
}

export const ISLAND_LAYOUT = [
  { pos: new THREE.Vector3(-30, 0.04, 6.4), radius: 3.7, height: 1.7, turf: 0x3f8f45, rock: 0x6b5344, seed: 11, biome: 'forest' as const, stages: 4 },
  { pos: new THREE.Vector3(-21, 0.06, -6.2), radius: 3.45, height: 1.35, turf: 0xe7d3a1, rock: 0xc4a574, seed: 31, biome: 'atoll' as const, stages: 4 },
  { pos: new THREE.Vector3(-12, 0.1, 6.8), radius: 3.55, height: 1.9, turf: 0x7c4a32, rock: 0x3f2a2a, seed: 41, biome: 'volcano' as const, stages: 4 },
  { pos: new THREE.Vector3(-3, 0.14, -6.4), radius: 3.4, height: 1.6, turf: 0x4d6b3a, rock: 0x334155, seed: 51, biome: 'thunder' as const, stages: 4 },
  { pos: new THREE.Vector3(6, 0.18, 6.2), radius: 3.5, height: 1.3, turf: 0xf3e6c4, rock: 0xd6c4a8, seed: 61, biome: 'atoll' as const, stages: 4 },
  { pos: new THREE.Vector3(15, 0.22, -5.8), radius: 3.6, height: 1.75, turf: 0x2f6b32, rock: 0x78716c, seed: 71, biome: 'forest' as const, stages: 4 },
  { pos: new THREE.Vector3(24, 0.26, 6.0), radius: 3.35, height: 1.85, turf: 0x57534e, rock: 0x292524, seed: 45, biome: 'volcano' as const, stages: 3 },
  { pos: new THREE.Vector3(33, 0.32, -5.6), radius: 3.5, height: 1.7, turf: 0x5b4478, rock: 0x2e1065, seed: 81, biome: 'void' as const, stages: 3 },
];
