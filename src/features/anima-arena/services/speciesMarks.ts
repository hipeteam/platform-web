import * as THREE from 'three';

export interface SpeciesMarkColors {
  color: number;
  emissive: number;
}

const DEFAULT_COLORS: SpeciesMarkColors = { color: 0xf8fafc, emissive: 0xf59e0b };

const MARKED = new Set([
  'fox_flame',
  'flame_raptor',
  'inferno_dragon',
  'tidal_tortoise',
  'leviathan_cannon',
  'gaia_titan',
  'spark_rodent',
  'thunder_monarch',
  'polar_bear',
  'basalt_ape',
  'rabbit_battle',
  'rabbit_celestial',
  'void_emperor',
  'eclipse_empress',
  'caldera_tyrant',
  'sky_dragon',
  'shade_naga',
  'silt_serpent',
  'storm_serpent',
  'gleam_fox',
  'solar_lion_king',
  'tyrant_rex_emperor',
  'titan_boar_king',
  'glacier_saber_lord',
  'quartz_golem',
  'astral_white_tiger',
  'eternal_phoenix_god',
]);

export function speciesHasBodyMarks(speciesId: string): boolean {
  return MARKED.has(speciesId);
}

function findNode(root: THREE.Object3D, name: string): THREE.Object3D | null {
  let found: THREE.Object3D | null = null;
  root.traverse((child) => {
    if (!found && child.name === name) found = child;
  });
  return found;
}

function localSpan(from: THREE.Object3D, to: THREE.Object3D): number {
  const start = new THREE.Vector3();
  const end = new THREE.Vector3();
  const scale = new THREE.Vector3();
  from.getWorldPosition(start);
  to.getWorldPosition(end);
  from.getWorldScale(scale);
  return start.distanceTo(end) / Math.max(scale.y, 1e-4);
}

function localBox(host: THREE.Object3D): THREE.Box3 {
  const world = new THREE.Box3().setFromObject(host);
  const inverse = new THREE.Matrix4().copy(host.matrixWorld).invert();
  const box = new THREE.Box3();
  const corner = new THREE.Vector3();
  const xs = [world.min.x, world.max.x];
  const ys = [world.min.y, world.max.y];
  const zs = [world.min.z, world.max.z];
  for (const x of xs) {
    for (const y of ys) {
      for (const z of zs) {
        corner.set(x, y, z).applyMatrix4(inverse);
        box.expandByPoint(corner);
      }
    }
  }
  return box;
}

function solid(color: number, emissive: number, intensity = 0.4): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    emissive,
    emissiveIntensity: intensity,
    roughness: 0.62,
    metalness: 0.05,
  });
}

function curvedTail(length: number, radius: number, body: THREE.Material, tip: THREE.Material): THREE.Group {
  const group = new THREE.Group();
  group.name = 'species-mark';
  const segments = 5;
  const step = length / segments;
  for (let index = 0; index < segments; index += 1) {
    const start = 1 - (index / segments) * 0.72;
    const end = 1 - ((index + 1) / segments) * 0.72;
    const mesh = new THREE.Mesh(
      new THREE.CylinderGeometry(Math.max(radius * end, radius * 0.12), radius * start, step, 6),
      index === segments - 1 ? tip : body,
    );
    mesh.name = 'species-mark';
    mesh.castShadow = true;
    mesh.position.y = step * (index + 0.5);
    mesh.rotation.z = -0.2 * index;
    group.add(mesh);
  }
  return group;
}

function addFoxTails(
  host: THREE.Object3D,
  materials: THREE.MeshStandardMaterial[],
  colors: SpeciesMarkColors,
  extraCount: number,
): boolean {
  const anchor = findNode(host, 'Tail1');
  const tip = findNode(host, 'Tail8');
  if (!anchor || !tip || extraCount < 1) return false;
  const length = localSpan(anchor, tip);
  const body = solid(colors.color, colors.emissive, 0.25);
  const ember = solid(colors.color, colors.emissive, 0.9);
  materials.push(body, ember);
  for (let index = 0; index < extraCount; index += 1) {
    const tail = curvedTail(length * 0.92, length * 0.09, body, ember);
    const fan = extraCount === 1 ? 0.35 : -0.7 + (1.4 * index) / (extraCount - 1);
    tail.position.y = length * 0.22;
    tail.rotation.x = fan;
    tail.rotation.z = fan * 0.18;
    anchor.add(tail);
  }
  return true;
}

function addDragonMane(
  host: THREE.Object3D,
  materials: THREE.MeshStandardMaterial[],
  colors: SpeciesMarkColors,
  spikes: number,
  withHeart: boolean,
): boolean {
  const neck = findNode(host, 'Neck');
  const head = findNode(host, 'Head');
  const chest = findNode(host, 'Body');
  if (!neck || !head || !chest) return false;
  const length = localSpan(neck, head);
  const mane = solid(colors.color, colors.emissive, 0.7);
  const glow = solid(colors.color, colors.emissive, 1.1);
  materials.push(mane, glow);
  for (let index = 0; index < spikes; index += 1) {
    const spike = new THREE.Mesh(new THREE.ConeGeometry(length * 0.12, length * 0.42, 5), mane);
    spike.name = 'species-mark';
    spike.castShadow = true;
    spike.position.set((index % 2 === 0 ? -1 : 1) * length * 0.16, length * (0.15 + index * 0.16), 0);
    neck.add(spike);
  }
  if (withHeart) {
    const heart = new THREE.Mesh(new THREE.SphereGeometry(length * 0.22, 8, 6), glow);
    heart.name = 'species-mark';
    heart.position.set(0, length * 0.2, length * 0.28);
    chest.add(heart);
  }
  return true;
}

function nodeLength(host: THREE.Object3D, node: THREE.Object3D): number {
  const box = new THREE.Box3().setFromObject(host);
  const size = new THREE.Vector3();
  box.getSize(size);
  const scale = new THREE.Vector3();
  node.getWorldScale(scale);
  return size.y / Math.max(scale.y, 1e-4);
}

function addTreeCanopy(
  host: THREE.Object3D,
  materials: THREE.MeshStandardMaterial[],
  colors: SpeciesMarkColors,
  frondCount: number,
  vineCount: number,
): boolean {
  const head = findNode(host, 'Head');
  if (!head) return false;
  const hips = findNode(host, 'Hips');
  const height = hips ? localSpan(hips, head) : nodeLength(host, head);
  if (height < 1e-3) return false;
  const leaf = solid(colors.color, colors.emissive, 0.28);
  const vineMat = solid(colors.color, colors.emissive, 0.16);
  materials.push(leaf, vineMat);
  for (let index = 0; index < frondCount; index += 1) {
    const angle = (index / frondCount) * Math.PI * 2;
    const frond = new THREE.Mesh(new THREE.ConeGeometry(height * 0.16, height * 0.42, 5), leaf);
    frond.name = 'species-mark';
    frond.castShadow = true;
    frond.position.set(Math.cos(angle) * height * 0.28, height * 0.12, Math.sin(angle) * height * 0.28);
    frond.rotation.z = Math.cos(angle) * 0.8;
    frond.rotation.x = Math.sin(angle) * 0.8;
    head.add(frond);
  }
  for (let index = 0; index < vineCount; index += 1) {
    const vine = new THREE.Mesh(new THREE.CylinderGeometry(height * 0.025, height * 0.04, height * 0.55, 5), vineMat);
    vine.name = 'species-mark';
    const angle = (index / vineCount) * Math.PI * 2 + 0.4;
    vine.position.set(Math.cos(angle) * height * 0.2, -height * 0.28, Math.sin(angle) * height * 0.2);
    head.add(vine);
  }
  return true;
}

function addShellSerpent(
  host: THREE.Object3D,
  materials: THREE.MeshStandardMaterial[],
  colors: SpeciesMarkColors,
  coils: number,
  ridges: number,
): void {
  const box = localBox(host);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);
  const hide = solid(colors.color, colors.emissive, 0.4);
  const bronze = solid(colors.color, colors.emissive, 0.25);
  materials.push(hide, bronze);
  const crest = new THREE.Group();
  crest.name = 'species-mark';
  for (let index = 0; index < coils; index += 1) {
    const along = coils === 1 ? 1 : index / (coils - 1);
    const coil = new THREE.Mesh(new THREE.SphereGeometry(size.x * (0.075 - along * 0.02), 8, 6), hide);
    coil.name = 'species-mark';
    coil.position.set(
      center.x + Math.sin(along * 2.2) * size.x * 0.08,
      box.max.y + Math.sin(along * Math.PI) * size.y * 0.48,
      center.z + along * size.z * 0.28,
    );
    crest.add(coil);
  }
  if (coils > 0) {
    const skull = new THREE.Mesh(new THREE.ConeGeometry(size.x * 0.07, size.y * 0.16, 6), hide);
    skull.name = 'species-mark';
    skull.position.set(center.x, box.max.y + size.y * 0.08, center.z + size.z * 0.32);
    skull.rotation.x = Math.PI / 2;
    crest.add(skull);
  }
  for (let index = 0; index < ridges; index += 1) {
    const ridge = new THREE.Mesh(new THREE.BoxGeometry(size.x * 0.46, size.y * 0.05, size.z * 0.08), bronze);
    ridge.name = 'species-mark';
    ridge.position.set(center.x, box.max.y, center.z + (index - (ridges - 1) / 2) * size.z * 0.16);
    crest.add(ridge);
  }
  host.add(crest);
}

function coneOn(parent: THREE.Object3D, material: THREE.Material, radius: number, length: number, x: number, y: number, z: number): void {
  const mesh = new THREE.Mesh(new THREE.ConeGeometry(radius, length, 5), material);
  mesh.name = 'species-mark';
  mesh.castShadow = true;
  mesh.position.set(x, y, z);
  parent.add(mesh);
}

function addHorns(host: THREE.Object3D, materials: THREE.MeshStandardMaterial[], colors: SpeciesMarkColors): boolean {
  const head = findNode(host, 'Head');
  const neck = findNode(host, 'Neck');
  if (!head || !neck) return false;
  const length = localSpan(neck, head);
  const horn = solid(colors.color, colors.emissive, 0.85);
  materials.push(horn);
  coneOn(head, horn, length * 0.08, length * 0.55, -length * 0.16, length * 0.2, 0);
  coneOn(head, horn, length * 0.08, length * 0.55, length * 0.16, length * 0.2, 0);
  for (let index = 0; index < 4; index += 1) {
    coneOn(neck, horn, length * 0.07, length * 0.28, (index - 1.5) * length * 0.12, length * 0.15, 0);
  }
  return true;
}

function addCheeks(host: THREE.Object3D, materials: THREE.MeshStandardMaterial[], colors: SpeciesMarkColors): boolean {
  const head = findNode(host, 'Head');
  if (!head) return false;
  const spark = solid(colors.color, colors.emissive, 1);
  materials.push(spark);
  for (const side of [-1, 1]) {
    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), spark);
    cheek.name = 'species-mark';
    cheek.position.set(side * 0.12, 0.02, 0.08);
    head.add(cheek);
  }
  return true;
}

function addTusks(host: THREE.Object3D, materials: THREE.MeshStandardMaterial[], colors: SpeciesMarkColors): boolean {
  const head = findNode(host, 'Head');
  const neck = findNode(host, 'Neck1') || findNode(host, 'Neck');
  if (!head || !neck) return false;
  const length = localSpan(neck, head);
  const ivory = solid(colors.color, colors.emissive, 0.35);
  materials.push(ivory);
  for (const side of [-1, 1]) {
    const tusk = new THREE.Mesh(new THREE.ConeGeometry(length * 0.06, length * 0.42, 5), ivory);
    tusk.name = 'species-mark';
    tusk.castShadow = true;
    tusk.position.set(side * length * 0.1, -length * 0.05, length * 0.16);
    tusk.rotation.x = Math.PI / 2.3;
    head.add(tusk);
  }
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(length * 0.05, length * 0.08, length * 0.5, 6), ivory);
  trunk.name = 'species-mark';
  trunk.position.set(0, -length * 0.28, length * 0.12);
  head.add(trunk);
  return true;
}

function addStoneShoulders(host: THREE.Object3D, materials: THREE.MeshStandardMaterial[], colors: SpeciesMarkColors): boolean {
  const torso = findNode(host, 'Torso');
  const head = findNode(host, 'Head');
  if (!torso || !head) return false;
  const length = localSpan(torso, head);
  const stone = solid(colors.color, colors.emissive, 0.8);
  materials.push(stone);
  for (const side of [-1, 1]) {
    const plate = new THREE.Mesh(new THREE.BoxGeometry(length * 0.28, length * 0.16, length * 0.22), stone);
    plate.name = 'species-mark';
    plate.castShadow = true;
    plate.position.set(side * length * 0.32, length * 0.12, 0);
    torso.add(plate);
  }
  return true;
}

function addLeafPads(host: THREE.Object3D, materials: THREE.MeshStandardMaterial[], colors: SpeciesMarkColors): boolean {
  const torso = findNode(host, 'Torso');
  if (!torso) return false;
  const leaf = solid(colors.color, colors.emissive, 0.3);
  materials.push(leaf);
  for (const side of [-1, 1]) {
    const pad = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.05, 0.22), leaf);
    pad.name = 'species-mark';
    pad.position.set(side * 0.18, 0.12, 0);
    torso.add(pad);
  }
  return true;
}

function ringAt(
  host: THREE.Object3D,
  material: THREE.Material,
  radius: number,
  tube: number,
  x: number,
  y: number,
  z: number,
): void {
  const ring = new THREE.Mesh(new THREE.TorusGeometry(radius, tube, 6, 12), material);
  ring.name = 'species-mark';
  ring.castShadow = true;
  ring.position.set(x, y, z);
  host.add(ring);
}

function addVoidRings(host: THREE.Object3D, materials: THREE.MeshStandardMaterial[], colors: SpeciesMarkColors): void {
  const box = localBox(host);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);
  const metal = solid(colors.color, colors.emissive, 0.8);
  materials.push(metal);
  const radius = Math.max(size.x, 0.2) * 0.16;
  for (const side of [-1, 1]) {
    ringAt(host, metal, radius, radius * 0.18, center.x + side * size.x * 0.28, center.y + size.y * 0.12, center.z);
  }
}

function addEmpressHalo(host: THREE.Object3D, materials: THREE.MeshStandardMaterial[], colors: SpeciesMarkColors): void {
  const box = localBox(host);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);
  const metal = solid(colors.color, colors.emissive, 0.9);
  materials.push(metal);
  const radius = Math.max(size.x, 0.2) * 0.28;
  ringAt(host, metal, radius, radius * 0.12, center.x, box.max.y - size.y * 0.12, center.z);
}

function spineBones(host: THREE.Object3D): THREE.Object3D[] {
  const bones: THREE.Object3D[] = [];
  for (const name of ['Body', 'Tail1', 'Tail2', 'Tail3']) {
    const bone = findNode(host, name);
    if (bone) bones.push(bone);
  }
  return bones;
}

function addSpinePlates(
  host: THREE.Object3D,
  materials: THREE.MeshStandardMaterial[],
  colors: SpeciesMarkColors,
  count: number,
  thickness: number,
): boolean {
  const body = findNode(host, 'Body');
  const neck = findNode(host, 'Neck');
  if (!body || !neck) return false;
  const length = localSpan(body, neck);
  const plateMat = solid(colors.color, colors.emissive, 0.85);
  materials.push(plateMat);
  const bones = spineBones(host).slice(0, count);
  bones.forEach((bone, index) => {
    const plate = new THREE.Mesh(
      new THREE.BoxGeometry(length * 0.32, length * thickness, length * 0.2),
      plateMat,
    );
    plate.name = 'species-mark';
    plate.castShadow = true;
    plate.position.set(0, length * (0.18 + index * 0.04), -length * 0.16);
    bone.add(plate);
  });
  return bones.length > 0;
}

function addEasternHide(host: THREE.Object3D, materials: THREE.MeshStandardMaterial[], colors: SpeciesMarkColors): boolean {
  const head = findNode(host, 'Head');
  const neck = findNode(host, 'Neck');
  if (!head || !neck) return false;
  const length = localSpan(neck, head);
  const hair = solid(colors.color, colors.emissive, 0.45);
  materials.push(hair);
  for (const side of [-1, 1]) {
    const whisker = new THREE.Mesh(
      new THREE.CylinderGeometry(length * 0.02, length * 0.04, length * 0.75, 5),
      hair,
    );
    whisker.name = 'species-mark';
    whisker.castShadow = true;
    whisker.position.set(side * length * 0.2, length * 0.12, length * 0.04);
    whisker.rotation.z = side * 1.05;
    head.add(whisker);
    coneOn(head, hair, length * 0.06, length * 0.38, side * length * 0.14, length * 0.42, 0);
  }
  return true;
}

function addCobraHood(host: THREE.Object3D, materials: THREE.MeshStandardMaterial[], colors: SpeciesMarkColors): boolean {
  const head = findNode(host, 'Head');
  const neck = findNode(host, 'Neck');
  if (!head || !neck) return false;
  const length = localSpan(neck, head);
  const hood = solid(colors.color, colors.emissive, 0.55);
  materials.push(hood);
  for (const side of [-1, 1]) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(length * 0.28, length * 0.5, length * 0.04), hood);
    fin.name = 'species-mark';
    fin.castShadow = true;
    fin.position.set(side * length * 0.3, length * 0.16, 0);
    fin.rotation.z = side * -0.45;
    head.add(fin);
  }
  return true;
}

function addStormMane(host: THREE.Object3D, materials: THREE.MeshStandardMaterial[], colors: SpeciesMarkColors): boolean {
  const neck = findNode(host, 'Neck');
  const body = findNode(host, 'Body');
  if (!neck || !body) return false;
  const length = localSpan(body, neck);
  const mane = solid(colors.color, colors.emissive, 0.75);
  materials.push(mane);
  const bones = [neck, ...spineBones(host)].slice(0, 4);
  bones.forEach((bone, index) => {
    coneOn(bone, mane, length * 0.08, length * 0.36, 0, length * (0.2 + index * 0.02), -length * 0.08);
  });
  return true;
}

function addMoonRing(host: THREE.Object3D, materials: THREE.MeshStandardMaterial[], colors: SpeciesMarkColors): boolean {
  const neck = findNode(host, 'Neck');
  if (!neck) return false;
  const ringMat = solid(colors.color, colors.emissive, 0.7);
  materials.push(ringMat);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.025, 6, 14), ringMat);
  ring.name = 'species-mark';
  ring.position.set(0, 0.05, -0.12);
  ring.rotation.y = Math.PI / 2;
  neck.add(ring);
  return true;
}

/** Attaches readable body parts for species that still share another creature's mesh. */
export function attachSpeciesMarks(
  host: THREE.Object3D,
  speciesId: string,
  colors: SpeciesMarkColors = DEFAULT_COLORS,
): THREE.MeshStandardMaterial[] {
  if (!speciesHasBodyMarks(speciesId)) return [];
  host.updateMatrixWorld(true);
  const materials: THREE.MeshStandardMaterial[] = [];
  if (speciesId === 'fox_flame') addFoxTails(host, materials, colors, 2);
  if (speciesId === 'flame_raptor') addDragonMane(host, materials, colors, 3, false);
  if (speciesId === 'inferno_dragon') addDragonMane(host, materials, colors, 5, true);
  if (speciesId === 'gaia_titan') addTreeCanopy(host, materials, colors, 6, 4);
  if (speciesId === 'tidal_tortoise') addShellSerpent(host, materials, colors, 0, 3);
  if (speciesId === 'leviathan_cannon') addShellSerpent(host, materials, colors, 6, 3);
  if (speciesId === 'spark_rodent') addCheeks(host, materials, colors);
  if (speciesId === 'thunder_monarch') addHorns(host, materials, colors);
  if (speciesId === 'polar_bear') addTusks(host, materials, colors);
  if (speciesId === 'basalt_ape') addStoneShoulders(host, materials, colors);
  if (speciesId === 'rabbit_battle') addLeafPads(host, materials, colors);
  if (speciesId === 'rabbit_celestial') addMoonRing(host, materials, colors);
  if (speciesId === 'void_emperor') addVoidRings(host, materials, colors);
  if (speciesId === 'eclipse_empress') addEmpressHalo(host, materials, colors);
  if (speciesId === 'caldera_tyrant') addSpinePlates(host, materials, colors, 4, 0.1);
  if (speciesId === 'silt_serpent') addSpinePlates(host, materials, colors, 3, 0.045);
  if (speciesId === 'sky_dragon') addEasternHide(host, materials, colors);
  if (speciesId === 'shade_naga') addCobraHood(host, materials, colors);
  if (speciesId === 'storm_serpent') addStormMane(host, materials, colors);
  if (speciesId === 'gleam_fox') addFoxTails(host, materials, colors, 2);
  if (speciesId === 'solar_lion_king') addStormMane(host, materials, colors);
  if (speciesId === 'tyrant_rex_emperor') addSpinePlates(host, materials, colors, 5, 0.12);
  if (speciesId === 'titan_boar_king') {
    addTusks(host, materials, colors);
    addStoneShoulders(host, materials, colors);
  }
  if (speciesId === 'glacier_saber_lord') addTusks(host, materials, colors);
  if (speciesId === 'quartz_golem') addStoneShoulders(host, materials, colors);
  if (speciesId === 'astral_white_tiger') addStoneShoulders(host, materials, colors);
  if (speciesId === 'eternal_phoenix_god') addEmpressHalo(host, materials, colors);
  return materials;
}
