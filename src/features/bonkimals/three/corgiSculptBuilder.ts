import * as THREE from 'three';
import { type PlushieDef } from '../theme';
import type { Plushie3DRig, Plushie3DState } from './plushie3DBuilder';
import {
  SPECIES_VISUAL_DEFAULTS,
  type BonkimalsSpeciesId,
  type SpeciesVisualDefaults,
  buildSpeciesSculptGeometryData,
  computeSpeciesVertexColor,
  evaluateSpeciesSDF,
  projectPointOntoSpeciesSurface,
  resolveSpeciesId,
} from './plushieSculptMath';

export interface ContrastingAccessoryPalette {
  ribbonPrimary: string;
  ribbonKnot: string;
  crownMetal: string;
  crownGem: string;
  headphonesBand: string;
  headphonesPad: string;
  sproutStem: string;
  sproutLeaf: string;
  glassesFrame: string;
}

/**
 * Computes high-contrast accessory colors dynamically from the active fur color
 * so every accessory (bowtie, crown, headphones, sprout, sunglasses) stands out cleanly.
 */
export function resolveContrastingAccessoryPalette(furHex: string): ContrastingAccessoryPalette {
  const hsl = { h: 0, s: 0, l: 0.5 };
  new THREE.Color(furHex).getHSL(hsl);

  const isNeutral = hsl.s < 0.25;
  const compHue = isNeutral ? 0.96 : (hsl.h + 0.5) % 1;
  const triHue = isNeutral ? 0.60 : (hsl.h + 0.42) % 1;

  const ribbonCol = new THREE.Color().setHSL(compHue, 0.88, hsl.l > 0.58 ? 0.44 : 0.50);
  const hpCol = new THREE.Color().setHSL(triHue, 0.85, hsl.l > 0.58 ? 0.46 : 0.54);

  const isYellowOrOrangeFur = !isNeutral && hsl.h >= 0.05 && hsl.h <= 0.19;
  const isGreenFur = !isNeutral && hsl.h >= 0.21 && hsl.h <= 0.48;

  const ribbonHex = `#${ribbonCol.getHexString()}`;
  const knotHex = hsl.l > 0.65 ? '#FDE047' : '#FFFDF5';

  return {
    ribbonPrimary: ribbonHex,
    ribbonKnot: knotHex,
    crownMetal: isYellowOrOrangeFur ? '#E2E8F0' : '#FFD43B',
    crownGem: isYellowOrOrangeFur ? '#2563EB' : ribbonHex,
    headphonesBand: `#${hpCol.getHexString()}`,
    headphonesPad: hsl.l < 0.25 ? '#F8FAFC' : '#0F172A',
    sproutStem: isGreenFur ? '#EA580C' : '#2B8A3E',
    sproutLeaf: isGreenFur ? '#FDE047' : '#51CF66',
    glassesFrame: hsl.l < 0.25 ? '#F8FAFC' : ribbonHex,
  };
}

/**
 * Populates an accessory group with crisp 3D accessories shared by both GLB and SDF sculpted rigs.
 */
export function populateSculptedAccessoryGroup(
  accessoryGroup: THREE.Group,
  acc: string,
  sid: BonkimalsSpeciesId,
  spec: SpeciesVisualDefaults,
  furHex: string,
  ownedGeometries: THREE.BufferGeometry[],
  ownedMaterials: THREE.Material[],
): void {
  const pal = resolveContrastingAccessoryPalette(furHex);
  const crownY = sid === 'hatde' ? 1.66 : spec.crownHeight;
  if (acc === 'crown') {
    const goldMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(pal.crownMetal),
      emissive: new THREE.Color(pal.crownMetal),
      emissiveIntensity: 0.14,
      roughness: 0.28,
      metalness: 0.4,
    });
    const gemMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(pal.crownGem),
      roughness: 0.15,
      clearcoat: 0.9,
    });
    ownedMaterials.push(goldMat, gemMat);

    const ringGeo = new THREE.TorusGeometry(0.16, 0.032, 10, 24);
    ringGeo.rotateX(Math.PI / 2);
    const spikeGeo = new THREE.ConeGeometry(0.042, 0.11, 10);
    const gemGeo = new THREE.SphereGeometry(0.028, 10, 8);
    ownedGeometries.push(ringGeo, spikeGeo, gemGeo);

    const crown = new THREE.Group();
    crown.position.set(0, crownY, 0.02);
    crown.add(new THREE.Mesh(ringGeo, goldMat));
    for (let i = 0; i < 5; i += 1) {
      const a = (i / 5) * Math.PI * 2;
      const spike = new THREE.Mesh(spikeGeo, goldMat);
      spike.position.set(Math.sin(a) * 0.15, 0.07, Math.cos(a) * 0.15);
      crown.add(spike);
    }
    const gem = new THREE.Mesh(gemGeo, gemMat);
    gem.position.set(0, 0.02, 0.175);
    crown.add(gem);
    accessoryGroup.add(crown);
  } else if (acc === 'sunglasses') {
    const glassMat = new THREE.MeshPhysicalMaterial({ color: 0x0f172a, roughness: 0.12, clearcoat: 0.9 });
    const frameMat = new THREE.MeshPhysicalMaterial({ color: new THREE.Color(pal.glassesFrame), roughness: 0.35 });
    ownedMaterials.push(glassMat, frameMat);
    const lensGeo = new THREE.BoxGeometry(0.175, 0.095, 0.032);
    const bridgeGeo = new THREE.BoxGeometry(0.12, 0.026, 0.026);
    ownedGeometries.push(lensGeo, bridgeGeo);

    const [sx, sy, sz] = spec.eyeSocketCenter;
    const [lx, ly, lz] = projectPointOntoSpeciesSurface(sid, -sx, sy, sz, 0.035);
    const [rx, ry, rz] = projectPointOntoSpeciesSurface(sid, sx, sy, sz, 0.035);

    const l = new THREE.Mesh(lensGeo, glassMat);
    l.position.set(lx, ly, lz);
    l.rotation.y = -spec.eyeTiltY * 0.6;
    const r = new THREE.Mesh(lensGeo, glassMat);
    r.position.set(rx, ry, rz);
    r.rotation.y = spec.eyeTiltY * 0.6;
    const bridge = new THREE.Mesh(bridgeGeo, frameMat);
    bridge.position.set(0, (ly + ry) / 2 + 0.015, Math.max(lz, rz) + 0.005);
    accessoryGroup.add(l, r, bridge);
  } else if (acc === 'headphones') {
    const bandMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(pal.headphonesBand),
      emissive: new THREE.Color(pal.headphonesBand),
      emissiveIntensity: 0.12,
      roughness: 0.35,
    });
    const padMat = new THREE.MeshPhysicalMaterial({ color: new THREE.Color(pal.headphonesPad), roughness: 0.68 });
    ownedMaterials.push(bandMat, padMat);
    const bandGeo = new THREE.TorusGeometry(0.49, 0.036, 12, 32, Math.PI);
    const cupGeo = new THREE.CylinderGeometry(0.125, 0.125, 0.08, 18);
    cupGeo.rotateZ(Math.PI / 2);
    ownedGeometries.push(bandGeo, cupGeo);

    const band = new THREE.Mesh(bandGeo, bandMat);
    band.position.set(0, 1.07, 0);
    const lCup = new THREE.Mesh(cupGeo, padMat);
    lCup.position.set(-0.49, 1.04, 0.0);
    const rCup = new THREE.Mesh(cupGeo, padMat);
    rCup.position.set(0.49, 1.04, 0.0);
    accessoryGroup.add(band, lCup, rCup);
  } else if (acc === 'sprout') {
    const stemMat = new THREE.MeshPhysicalMaterial({ color: new THREE.Color(pal.sproutStem), roughness: 0.55 });
    const leafMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(pal.sproutLeaf),
      emissive: new THREE.Color(pal.sproutLeaf),
      emissiveIntensity: 0.1,
      roughness: 0.5,
    });
    ownedMaterials.push(stemMat, leafMat);
    const stemGeo = new THREE.CylinderGeometry(0.018, 0.022, 0.18, 8);
    const leafGeo = new THREE.SphereGeometry(0.068, 12, 10);
    leafGeo.scale(1.5, 0.35, 0.75);
    ownedGeometries.push(stemGeo, leafGeo);

    const stem = new THREE.Mesh(stemGeo, stemMat);
    stem.position.set(0, crownY + 0.06, 0);
    const l1 = new THREE.Mesh(leafGeo, leafMat);
    l1.position.set(-0.07, crownY + 0.15, 0);
    l1.rotation.z = 0.42;
    const l2 = new THREE.Mesh(leafGeo, leafMat);
    l2.position.set(0.07, crownY + 0.15, 0);
    l2.rotation.z = -0.42;
    accessoryGroup.add(stem, l1, l2);
  } else if (acc === 'ribbon' || acc === 'bowtie') {
    // High-contrast 3D front bowtie dynamically contrasted against active fur color
    const bowMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(pal.ribbonPrimary),
      emissive: new THREE.Color(pal.ribbonPrimary),
      emissiveIntensity: 0.14,
      roughness: 0.45,
    });
    const knotMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(pal.ribbonKnot),
      emissive: new THREE.Color(pal.ribbonKnot),
      emissiveIntensity: 0.1,
      roughness: 0.35,
    });
    ownedMaterials.push(bowMat, knotMat);

    const wingGeo = new THREE.SphereGeometry(0.066, 16, 12);
    wingGeo.scale(1.28, 0.84, 0.48);
    const knotGeo = new THREE.SphereGeometry(0.042, 14, 12);
    knotGeo.scale(0.95, 0.95, 0.78);
    const tailGeo = new THREE.BoxGeometry(0.032, 0.095, 0.016);
    ownedGeometries.push(wingGeo, knotGeo, tailGeo);

    const [bx, by, bz] = projectPointOntoSpeciesSurface(sid, 0, 0.71, 0.36, 0.028);
    const bowGroup = new THREE.Group();
    bowGroup.position.set(bx, by, bz);

    const leftWing = new THREE.Mesh(wingGeo, bowMat);
    leftWing.position.set(-0.075, 0.006, 0);
    leftWing.rotation.z = 0.22;
    leftWing.rotation.y = 0.25;

    const rightWing = new THREE.Mesh(wingGeo, bowMat);
    rightWing.position.set(0.075, 0.006, 0);
    rightWing.rotation.z = -0.22;
    rightWing.rotation.y = -0.25;

    const knot = new THREE.Mesh(knotGeo, knotMat);
    knot.position.set(0, 0, 0.014);

    const leftTail = new THREE.Mesh(tailGeo, bowMat);
    leftTail.position.set(-0.035, -0.062, -0.005);
    leftTail.rotation.z = -0.26;

    const rightTail = new THREE.Mesh(tailGeo, bowMat);
    rightTail.position.set(0.035, -0.062, -0.005);
    rightTail.rotation.z = 0.26;

    bowGroup.add(leftWing, rightWing, knot, leftTail, rightTail);
    accessoryGroup.add(bowGroup);
  }
}

interface StarUserData {
  baseY: number;
  speed: number;
  phase: number;
  radius: number;
}

const geometryCache = new Map<string, THREE.BufferGeometry>();

function buildSpeciesGeometry(speciesKey: string, baseColor: string): THREE.BufferGeometry {
  const cacheKey = `${speciesKey}:${baseColor}`;
  const cached = geometryCache.get(cacheKey);
  if (cached) return cached;

  const sid = resolveSpeciesId(speciesKey);
  const meshData = buildSpeciesSculptGeometryData(sid, baseColor);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(meshData.positions, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(meshData.normals, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(meshData.colors, 3));
  geo.setIndex(new THREE.BufferAttribute(meshData.indices, 1));

  geometryCache.set(cacheKey, geo);
  return geo;
}

/**
 * Recolors an existing sculpted (or loaded GLB) Body BufferGeometry in-place using analytical SDF markings.
 * Preserves crisp white belly, cheek patches, blaze, and crevice AO when a custom color swatch is chosen.
 */
export function recolorSculptedGeometry(
  geo: THREE.BufferGeometry,
  speciesKey: string,
  baseHex: string,
): void {
  const sid = resolveSpeciesId(speciesKey);
  const pos = geo.getAttribute('position');
  const norm = geo.getAttribute('normal');
  if (!pos || !norm) return;

  const count = pos.count;
  const colors = new Float32Array(count * 3);
  for (let i = 0; i < count; i += 1) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const nx = norm.getX(i);
    const ny = norm.getY(i);
    const nz = norm.getZ(i);
    const d1 = evaluateSpeciesSDF(sid, x + nx * 0.045, y + ny * 0.045, z + nz * 0.045);
    const d2 = evaluateSpeciesSDF(sid, x + nx * 0.105, y + ny * 0.105, z + nz * 0.105);
    const occ1 = Math.max(0, Math.min(1, d1 / 0.045));
    const occ2 = Math.max(0, Math.min(1, d2 / 0.105));
    const ao = 0.78 + 0.22 * (occ1 * 0.6 + occ2 * 0.4);
    const [r, g, b] = computeSpeciesVertexColor(sid, x, y, z, ao, baseHex);
    colors[i * 3] = r;
    colors[i * 3 + 1] = g;
    colors[i * 3 + 2] = b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.attributes.color.needsUpdate = true;
}

/**
 * Attaches a custom GLSL brushed micro-fur fiber & warm velvet rim shader onto MeshPhysicalMaterial,
 * eliminating plastic specular highlights while rendering soft directional plush hairs.
 */
export function applyMattePlushFurShader(mat: THREE.MeshPhysicalMaterial): void {
  mat.customProgramCacheKey = () => 'bonkimals-matte-plush-fur-v1';
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vFurModelPos;
        varying vec3 vFurViewNormal;`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vFurModelPos = position;
        vFurViewNormal = normalize(normalMatrix * normal);`,
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vFurModelPos;
        varying vec3 vFurViewNormal;
        float hcFurHash(vec3 p) {
          p = fract(p * 0.3183099 + 0.1);
          p *= 17.0;
          return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
        }
        float hcFurNoise(vec3 x) {
          vec3 i = floor(x);
          vec3 f = fract(x);
          f = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(mix(hcFurHash(i + vec3(0,0,0)), hcFurHash(i + vec3(1,0,0)), f.x),
                mix(hcFurHash(i + vec3(0,1,0)), hcFurHash(i + vec3(1,1,0)), f.x), f.y),
            mix(mix(hcFurHash(i + vec3(0,0,1)), hcFurHash(i + vec3(1,0,1)), f.x),
                mix(hcFurHash(i + vec3(0,1,1)), hcFurHash(i + vec3(1,1,1)), f.x), f.y),
            f.z);
        }`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        float furGrain = hcFurNoise(vFurModelPos * vec3(110.0, 34.0, 110.0));
        float furFine = hcFurNoise(vFurModelPos * vec3(220.0, 90.0, 220.0));
        float furMod = (furGrain * 0.65 + furFine * 0.35 - 0.5) * 0.085;
        diffuseColor.rgb *= (1.0 + furMod);`,
      )
      .replace(
        '#include <dithering_fragment>',
        `float furRim = pow(1.0 - clamp(abs(normalize(vFurViewNormal).z), 0.0, 1.0), 2.8);
        gl_FragColor.rgb += furRim * 0.22 * vec3(1.0, 0.94, 0.86);
        #include <dithering_fragment>`,
      );
  };
}

/**
 * Builds the seamless SDF sculpted 3D plushie rig for any of the 8 Bonkimals species.
 */
export function buildSculptedPlushieRig(
  plushie: PlushieDef,
  customColor?: string | null,
): Plushie3DRig {
  const sid = resolveSpeciesId(plushie.id);
  const spec = SPECIES_VISUAL_DEFAULTS[sid];
  const baseHex = customColor ?? spec.defaultBaseHex;

  const group = new THREE.Group();
  const ownedGeometries: THREE.BufferGeometry[] = [];
  const ownedMaterials: THREE.Material[] = [];

  const bodyGeo = buildSpeciesGeometry(sid, baseHex);
  const bodyMat = new THREE.MeshPhysicalMaterial({
    vertexColors: true,
    roughness: 0.96,
    metalness: 0.0,
    specularIntensity: 0.05,
    sheen: 1.0,
    sheenRoughness: 0.38,
    sheenColor: new THREE.Color('#FFF2DC'),
    clearcoat: 0.0,
    emissive: new THREE.Color(baseHex),
    emissiveIntensity: 0.07,
  });
  applyMattePlushFurShader(bodyMat);
  ownedMaterials.push(bodyMat);

  const torso = new THREE.Mesh(bodyGeo, bodyMat);
  torso.name = 'SculptedBody';
  torso.castShadow = true;
  torso.receiveShadow = true;
  group.add(torso);

  // Invisible anchor meshes kept for Plushie3DRig interface compatibility
  const anchorGeo = new THREE.BufferGeometry();
  const dummyMat = new THREE.MeshBasicMaterial({ visible: false });
  ownedGeometries.push(anchorGeo);
  ownedMaterials.push(dummyMat);

  const head = new THREE.Mesh(anchorGeo, dummyMat);
  head.position.set(0, 1.05, 0);
  const belly = new THREE.Mesh(anchorGeo, dummyMat);
  const leftArm = new THREE.Mesh(anchorGeo, dummyMat);
  const rightArm = new THREE.Mesh(anchorGeo, dummyMat);
  const leftFoot = new THREE.Mesh(anchorGeo, dummyMat);
  const rightFoot = new THREE.Mesh(anchorGeo, dummyMat);
  const tail = new THREE.Mesh(anchorGeo, dummyMat);
  const leftBlush = new THREE.Mesh(anchorGeo, dummyMat);
  const rightBlush = new THREE.Mesh(anchorGeo, dummyMat);
  group.add(head, belly, leftArm, rightArm, leftFoot, rightFoot, tail, leftBlush, rightBlush);

  // 3-Layer Glossy Eyes seated inside sculpted eye sockets
  const irisGeo = new THREE.SphereGeometry(0.068, 22, 18);
  irisGeo.scale(...spec.eyeScale);
  const amberGeo = new THREE.SphereGeometry(0.056, 18, 14, 0, Math.PI * 2, Math.PI * 0.45, Math.PI * 0.55);
  amberGeo.scale(0.95, 1.1, 0.6);
  const pupilGeo = new THREE.SphereGeometry(0.048, 20, 16);
  pupilGeo.scale(0.92, 1.10, 0.56);
  const lidGeo = new THREE.TorusGeometry(0.064, 0.011, 8, 18, Math.PI);
  const cBigGeo = new THREE.SphereGeometry(0.019, 10, 10);
  const cSmallGeo = new THREE.SphereGeometry(0.009, 8, 8);
  ownedGeometries.push(irisGeo, amberGeo, pupilGeo, lidGeo, cBigGeo, cSmallGeo);

  const irisMat = new THREE.MeshPhysicalMaterial({ color: 0x2c160c, roughness: 0.14, clearcoat: 0.85 });
  const amberMat = new THREE.MeshPhysicalMaterial({ color: 0x6b3410, emissive: 0x451f06, emissiveIntensity: 0.2, roughness: 0.15, clearcoat: 0.8 });
  const pupilMat = new THREE.MeshPhysicalMaterial({ color: 0x090808, roughness: 0.04, clearcoat: 1.0 });
  const lidMat = new THREE.MeshPhysicalMaterial({ color: 0x3b2114, roughness: 0.55 });
  const catchMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  ownedMaterials.push(irisMat, amberMat, pupilMat, lidMat, catchMat);

  const [sx, sy, sz] = spec.eyeSocketCenter;
  const buildEye = (side: -1 | 1): THREE.Mesh => {
    const [ex, ey, ez] = projectPointOntoSpeciesSurface(sid, side * sx, sy, sz, -0.008);
    const eye = new THREE.Mesh(irisGeo, irisMat);
    eye.name = side < 0 ? 'LeftEye' : 'RightEye';
    eye.position.set(ex, ey, ez);
    eye.rotation.y = side * spec.eyeTiltY;

    const amber = new THREE.Mesh(amberGeo, amberMat);
    amber.position.set(0, -0.003, 0.004);
    eye.add(amber);

    const pupil = new THREE.Mesh(pupilGeo, pupilMat);
    pupil.position.set(0, 0.002, 0.015);
    eye.add(pupil);

    const lid = new THREE.Mesh(lidGeo, lidMat);
    lid.position.set(0, 0.008, 0.022);
    eye.add(lid);

    if (spec.halfLidded) {
      const chillLidGeo = new THREE.BoxGeometry(0.14, 0.036, 0.055);
      const chillMat = new THREE.MeshPhysicalMaterial({ color: new THREE.Color(baseHex), roughness: 0.92 });
      ownedGeometries.push(chillLidGeo);
      ownedMaterials.push(chillMat);
      const chillLid = new THREE.Mesh(chillLidGeo, chillMat);
      chillLid.position.set(0, 0.032, 0.018);
      eye.add(chillLid);
    }

    const c1 = new THREE.Mesh(cBigGeo, catchMat);
    c1.position.set(-0.016, 0.024, 0.039);
    const c2 = new THREE.Mesh(cSmallGeo, catchMat);
    c2.position.set(0.018, -0.018, 0.038);
    eye.add(c1, c2);

    torso.add(eye);
    return eye;
  };

  const leftEye = buildEye(-1);
  const rightEye = buildEye(1);

  // Glossy Nose or Orange Duck Bill
  const [nxTarget, nyTarget, nzTarget] = spec.noseCenter;
  const [nx, ny, nz] = projectPointOntoSpeciesSurface(
    sid,
    nxTarget,
    nyTarget,
    nzTarget,
    sid === 'bep' ? 0.026 : 0.010,
  );
  const noseGeo = new THREE.SphereGeometry(0.058, 22, 16);
  noseGeo.scale(...spec.noseScale);
  const noseMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(spec.noseHex),
    roughness: sid === 'bep' ? 0.35 : 0.08,
    clearcoat: sid === 'bep' ? 0.45 : 1.0,
  });
  ownedGeometries.push(noseGeo);
  ownedMaterials.push(noseMat);
  const snout = new THREE.Mesh(noseGeo, noseMat);
  snout.name = 'Snout';
  snout.position.set(nx, ny, nz);
  torso.add(snout);

  // Mouth / Smile / Species Facial Props
  const smileMat = new THREE.MeshPhysicalMaterial({ color: 0x261a14, roughness: 0.45 });
  ownedMaterials.push(smileMat);

  if (sid === 'com') {
    const frogPoints: THREE.Vector3[] = [];
    for (let i = 0; i <= 12; i += 1) {
      const f = i / 12;
      const fx = -0.15 + f * 0.30;
      const fy = 0.86 - Math.sin(f * Math.PI) * 0.045;
      const p = projectPointOntoSpeciesSurface(sid, fx, fy, 0.43, 0.006);
      frogPoints.push(new THREE.Vector3(...p));
    }
    const frogGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(frogPoints), 20, 0.010, 8, false);
    ownedGeometries.push(frogGeo);
    torso.add(new THREE.Mesh(frogGeo, smileMat));
  } else if (sid !== 'bep') {
    const mouthY = sid === 'hatde' ? 0.90 : 0.883;
    const mouthZ = sid === 'hatde' ? 0.52 : 0.50;
    ([-1, 1] as const).forEach((side) => {
      const p0 = projectPointOntoSpeciesSurface(sid, 0, mouthY, mouthZ, 0.005);
      const p1 = projectPointOntoSpeciesSurface(sid, side * 0.025, mouthY - 0.015, mouthZ, 0.005);
      const p2 = projectPointOntoSpeciesSurface(sid, side * 0.050, mouthY + 0.002, mouthZ - 0.01, 0.005);
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(...p0),
        new THREE.Vector3(...p1),
        new THREE.Vector3(...p2),
      ]);
      const tubeGeo = new THREE.TubeGeometry(curve, 12, 0.007, 8, false);
      ownedGeometries.push(tubeGeo);
      torso.add(new THREE.Mesh(tubeGeo, smileMat));
    });
  }

  if (sid === 'mochi') {
    const toothMat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.3 });
    const toothGeo = new THREE.BoxGeometry(0.036, 0.034, 0.016);
    ownedMaterials.push(toothMat);
    ownedGeometries.push(toothGeo);
    const tp = projectPointOntoSpeciesSurface(sid, 0, 0.855, 0.49, 0.004);
    const tooth = new THREE.Mesh(toothGeo, toothMat);
    tooth.position.set(...tp);
    torso.add(tooth);
  } else if (sid === 'bu') {
    const fangMat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.3 });
    const fangGeo = new THREE.ConeGeometry(0.024, 0.055, 10);
    fangGeo.rotateX(Math.PI);
    ownedMaterials.push(fangMat);
    ownedGeometries.push(fangGeo);
    ([-1, 1] as const).forEach((side) => {
      const fp = projectPointOntoSpeciesSurface(sid, side * 0.07, 0.865, 0.49, 0.010);
      const fang = new THREE.Mesh(fangGeo, fangMat);
      fang.position.set(...fp);
      torso.add(fang);
    });
  } else if (sid === 'hatde') {
    // Capybara's signature cozy Mandarin Tangerine & Leaf
    const tangerineMat = new THREE.MeshPhysicalMaterial({ color: 0xff922b, roughness: 0.42, clearcoat: 0.2 });
    const leafMat = new THREE.MeshPhysicalMaterial({ color: 0x51cf66, roughness: 0.55 });
    const orangeGeo = new THREE.SphereGeometry(0.135, 22, 16);
    orangeGeo.scale(1.12, 0.82, 1.12);
    const leafGeo = new THREE.SphereGeometry(0.052, 12, 10);
    leafGeo.scale(1.6, 0.38, 0.72);
    ownedMaterials.push(tangerineMat, leafMat);
    ownedGeometries.push(orangeGeo, leafGeo);

    const orange = new THREE.Mesh(orangeGeo, tangerineMat);
    orange.name = 'SpeciesProp';
    orange.position.set(0, 1.49, 0.02);
    orange.castShadow = true;
    const leaf = new THREE.Mesh(leafGeo, leafMat);
    leaf.position.set(0.05, 0.11, 0);
    leaf.rotation.z = -0.3;
    orange.add(leaf);
    torso.add(orange);
  }

  // Accessory anchor
  const accessoryGroup = new THREE.Group();
  torso.add(accessoryGroup);
  let currentAccessory = 'none';

  const setAccessory = (acc: string) => {
    if (currentAccessory === acc) return;
    accessoryGroup.clear();
    currentAccessory = acc;
    populateSculptedAccessoryGroup(accessoryGroup, acc, sid, spec, baseHex, ownedGeometries, ownedMaterials);
  };

  // Dizzy stars
  const dizzyStars = new THREE.Group();
  dizzyStars.visible = false;
  const starGeo = new THREE.OctahedronGeometry(0.065, 0);
  const starMat = new THREE.MeshBasicMaterial({ color: 0xffd43b, side: THREE.DoubleSide });
  ownedGeometries.push(starGeo);
  ownedMaterials.push(starMat);
  for (let i = 0; i < 4; i += 1) {
    const s = new THREE.Mesh(starGeo, starMat);
    s.userData = { baseY: spec.crownHeight + 0.18, speed: 3.5, phase: (i / 4) * Math.PI * 2, radius: 0.34 } satisfies StarUserData;
    dizzyStars.add(s);
  }
  torso.add(dizzyStars);

  const mixer = new THREE.AnimationMixer(group);
  const clips = new Map<string, THREE.AnimationClip>();
  ['idle', 'walk', 'run', 'jump', 'stunned', 'celebrate', 'bump', 'slap', 'grab'].forEach((name) => {
    clips.set(name, new THREE.AnimationClip(name, 1, []));
  });

  const rig: Plushie3DRig = {
    group,
    head,
    torso,
    belly,
    snout,
    leftEar: null,
    rightEar: null,
    leftArm,
    rightArm,
    leftFoot,
    rightFoot,
    tail,
    leftEye,
    rightEye,
    leftBlush,
    rightBlush,
    backAccessory: null,
    accessoryGroup,
    dizzyStars,
    mixer,
    clips,
    update: (timeSec: number, state: Plushie3DState) => {
      const { expression, speed } = state;
      const isMoving = speed > 0.15;
      const walkPhase = timeSec * (4 + speed * 4.2);

      const breath = 1 + Math.sin(timeSec * 2.8) * 0.014;
      const hop = isMoving ? Math.abs(Math.sin(walkPhase)) * 0.075 : 0;
      const waddle = isMoving ? Math.sin(walkPhase) * 0.11 : 0;

      torso.position.y = hop;
      torso.scale.set(breath, 2 - breath, breath);
      group.rotation.z = waddle;
      group.rotation.x = expression === 'dash' ? 0.26 : expression === 'victory' ? -0.1 : 0;

      const blink = Math.sin(timeSec * 1.45) > 0.975;
      const eyeScaleY = blink || expression === 'victory' ? 0.14 : 1.0;
      rig.leftEye.scale.y = eyeScaleY;
      rig.rightEye.scale.y = eyeScaleY;

      if (expression === 'stunned') {
        dizzyStars.visible = true;
        dizzyStars.children.forEach((star) => {
          const data = star.userData as StarUserData;
          const a = timeSec * data.speed + data.phase;
          star.position.set(Math.cos(a) * data.radius, data.baseY, Math.sin(a) * data.radius);
          star.rotation.y = a * 2;
        });
      } else {
        dizzyStars.visible = false;
      }
    },
    setAccessory,
    playAnimation: () => {},
    stopAnimation: () => {},
    dispose: () => {
      mixer.uncacheRoot(group);
      ownedGeometries.forEach((g) => g.dispose());
      ownedMaterials.forEach((m) => m.dispose());
    },
  };

  return rig;
}

/** Backward-compatible alias */
export function buildSculptedCorgiRig(plushie: PlushieDef, customColor?: string | null): Plushie3DRig {
  return buildSculptedPlushieRig(plushie, customColor);
}
