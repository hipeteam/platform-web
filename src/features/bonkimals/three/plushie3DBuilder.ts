import * as THREE from 'three';
import { type PlushieDef } from '../theme';
import type { PlushieExpression } from '../components/PlushieAvatar';
import { createPlushieRigV2 } from './PlushieRigV2';
import { resolveContrastingAccessoryPalette } from './corgiSculptBuilder';

export type PlushieMeshStyle = '3d-glb' | '3d-geo';

export interface Plushie3DRig {
  group: THREE.Group;
  head: THREE.Object3D;
  torso: THREE.Object3D;
  belly: THREE.Object3D;
  snout: THREE.Object3D | null;
  leftEar: THREE.Object3D | null;
  rightEar: THREE.Object3D | null;
  leftArm: THREE.Object3D;
  rightArm: THREE.Object3D;
  leftFoot: THREE.Object3D;
  rightFoot: THREE.Object3D;
  tail: THREE.Object3D;
  leftEye: THREE.Object3D;
  rightEye: THREE.Object3D;
  leftBlush: THREE.Object3D;
  rightBlush: THREE.Object3D;
  backAccessory: THREE.Group | null;
  accessoryGroup: THREE.Group | null;
  dizzyStars: THREE.Group | null;
  mixer: THREE.AnimationMixer | null;
  clips: Map<string, THREE.AnimationClip>;
  bones?: Partial<Record<'torso' | 'head' | 'left_arm' | 'right_arm' | 'left_foot' | 'right_foot' | 'ear_left' | 'ear_right' | 'tail', THREE.Object3D>>;
  update: (timeSec: number, state: Plushie3DState) => void;
  setAccessory: (accessory: string) => void;
  playAnimation: (name: string, loop?: boolean, crossfade?: number) => void;
  stopAnimation: (name: string, crossfade?: number) => void;
  dispose: () => void;
}

export interface Plushie3DState {
  expression: PlushieExpression;
  speed: number;
  yawRad: number;
  angularVel: number;
}

interface StarUserData {
  baseY: number;
  speed: number;
  phase: number;
  radius: number;
}

let cachedFurBumpTex: THREE.CanvasTexture | null = null;
let cachedFurShellAlphaTex: THREE.CanvasTexture | null = null;

function getFurBumpTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  if (cachedFurBumpTex) return cachedFurBumpTex;
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const img = ctx.createImageData(128, 128);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = 110 + Math.floor(Math.random() * 45);
    img.data[i] = v;
    img.data[i + 1] = v;
    img.data[i + 2] = v;
    img.data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  cachedFurBumpTex = tex;
  return tex;
}

/** Alpha-masked micro-strand texture used for multi-layer Fur Shell rim fluff. */
function getFurShellAlphaTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  if (cachedFurShellAlphaTex) return cachedFurShellAlphaTex;
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.clearRect(0, 0, size, size);
  // Deterministic pseudo-random hair tufts
  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 8500; i += 1) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 0.7 + rand() * 1.1;
    const alpha = 0.45 + rand() * 0.55;
    ctx.fillStyle = `rgba(255, 255, 255, ${alpha.toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 3);
  cachedFurShellAlphaTex = tex;
  return tex;
}

/**
 * Generates a continuous 1-piece sculpted LatheGeometry from bottom hip (y = 0.14)
 * smoothly through chubby belly -> seamless neck -> big chibi head -> crown (y = 1.54).
 * Then applies organic vertex sculpting per species so there is zero head/torso seam!
 */
function createContinuousBodyGeometry(sid: string): THREE.BufferGeometry {
  // Profile points (radius, y) from bottom to top
  const profile: Array<[number, number]> = [
    [0.01, 0.12],
    [0.24, 0.16],
    [0.37, 0.28],
    [0.43, 0.45], // chubby belly peak
    [0.40, 0.62],
    [0.36, 0.74], // seamless neck (no sharp pinch!)
    [0.46, 0.88], // lower cheeks
    [0.54, 1.06], // cheek peak
    [0.50, 1.26],
    [0.38, 1.43],
    [0.20, 1.52],
    [0.01, 1.55],
  ];

  // Species-specific silhouette tweaks before Lathe
  if (sid === 'com') {
    // Frog: wider, rounder, more "cute frog" head profile
    profile[3] = [0.46, 0.44];
    profile[4] = [0.44, 0.60];
    profile[6] = [0.50, 0.90];
    profile[7] = [0.62, 1.04];
    profile[8] = [0.52, 1.18];
    profile[9] = [0.32, 1.30];
    profile[10] = [0.16, 1.36];
    profile[11] = [0.01, 1.38];
  } else if (sid === 'bu') {
    // Dino: chunkier body + wider head
    profile[3] = [0.46, 0.44];
    profile[7] = [0.52, 1.00];
    profile[8] = [0.46, 1.16];
  } else if (sid === 'hatde') {
    // Capybara: thick barrel torso + boxy crown
    profile[3] = [0.47, 0.44];
    profile[5] = [0.42, 0.74];
    profile[7] = [0.51, 1.06];
  } else if (sid === 'bep') {
    // Duck: classic smooth pear silhouette
    profile[5] = [0.34, 0.75];
  }

  const pts = profile.map(([r, y]) => new THREE.Vector2(r, y));
  const geo = new THREE.LatheGeometry(pts, 44);

  // Organic vertex sculpting (chubby front belly + species snout/head width)
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i += 1) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    // Chubby front belly bulge around y = 0.25..0.65
    if (y < 0.72 && z > 0) {
      const bellyFactor = Math.sin(Math.max(0, Math.min(1, (y - 0.14) / 0.58)) * Math.PI);
      z += bellyFactor * 0.065;
    }

    // Species head proportions
    if (y > 0.74) {
      const headT = Math.min(1, (y - 0.74) / 0.75);
      if (sid === 'hatde') {
        // Elongated boxy Capybara head toward +Z
        z *= 1.24;
        x *= 0.96;
        if (z > 0) z += headT * 0.05;
      } else if (sid === 'com') {
        x *= 1.18;
        z *= 0.92;
        if (z < 0) z *= 0.80;
      } else if (sid === 'bu') {
        z *= 1.10;
        x *= 1.06;
        if (y > 1.0) x *= 1.08;
      } else if (sid === 'miu') {
        x *= 1.10;
        z *= 0.96;
      } else {
        x *= 1.06;
        z *= 0.98;
      }
    }

    pos.setXYZ(i, x, y, z);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

/**
 * Generates a full-body UV texture (top = head, bottom = belly/torso)
 * aligned so front (+Z) sits cleanly at u = 0.5 when mesh is rotated -PI/2 on Y.
 */
function createContinuousBodyTexture(
  sid: string,
  baseHex: string,
  accentHex: string,
): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const w = 512;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, w, h);

  // Subtle top-to-bottom warm ambient shading
  const shadeGrad = ctx.createLinearGradient(0, 0, 0, h);
  shadeGrad.addColorStop(0, 'rgba(255,255,255,0.08)');
  shadeGrad.addColorStop(0.6, 'rgba(0,0,0,0)');
  shadeGrad.addColorStop(1, 'rgba(0,0,0,0.12)');
  ctx.fillStyle = shadeGrad;
  ctx.fillRect(0, 0, w, h);

  // In Three.js LatheGeometry (with mesh.rotation.y = -Math.PI/2),
  // u = 0.5 is front (+Z), v = 0 is top of profile (head), v = 1 is bottom (hip)!
  // Wait: LatheGeometry maps phi=0..2PI to u=0..1, and profile index 0 (bottom y=0.12) to v=0, top (y=1.55) to v=1!
  // On HTML5 Canvas, y=0 is v=1 (top of head) and y=h is v=0 (bottom hip).
  const fx = w * 0.5;
  const headCenterY = h * 0.34;
  const bellyCenterY = h * 0.74;

  // Seamless Belly Patch (drawn directly onto body texture — zero protruding geometry!)
  if (sid !== 'hatde') {
    const bellyColor = sid === 'mochi' ? '#FFE8F2' : sid === 'com' ? '#D8F5A2' : '#FFF8EE';
    ctx.fillStyle = bellyColor;
    ctx.beginPath();
    ctx.ellipse(fx, bellyCenterY, 76, 98, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  if (sid === 'bo') {
    // Corgi white cheeks, forehead blaze & cream eyebrows
    ctx.fillStyle = '#FFF8EE';
    ctx.beginPath();
    ctx.ellipse(fx, headCenterY + 46, 92, 52, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(fx - 22, headCenterY + 22);
    ctx.quadraticCurveTo(fx, headCenterY - 82, fx + 22, headCenterY + 22);
    ctx.fill();
    // Eyebrow dots
    ctx.beginPath();
    ctx.ellipse(fx - 40, headCenterY - 38, 13, 9, -0.2, 0, Math.PI * 2);
    ctx.ellipse(fx + 40, headCenterY - 38, 13, 9, 0.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (sid === 'miu') {
    // Calico patches & forehead tabby stripes
    ctx.fillStyle = '#FF922B';
    ctx.beginPath();
    ctx.ellipse(fx - 56, headCenterY - 40, 54, 46, -0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#5C4033';
    ctx.beginPath();
    ctx.ellipse(fx + 54, headCenterY - 44, 48, 42, 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = accentHex;
    for (let i = -1; i <= 1; i += 1) {
      ctx.beginPath();
      ctx.roundRect(fx + i * 14 - 3, headCenterY - 82, 6, 26, 3);
      ctx.fill();
    }
  } else if (sid === 'bong') {
    // Red Panda signature cream muzzle, eyebrow spots & chestnut eye mask
    ctx.fillStyle = '#FFF8EE';
    ctx.beginPath();
    ctx.ellipse(fx, headCenterY + 38, 82, 42, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(fx - 38, headCenterY - 38, 15, 11, -0.25, 0, Math.PI * 2);
    ctx.ellipse(fx + 38, headCenterY - 38, 15, 11, 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#5C1A1B';
    ctx.beginPath();
    ctx.ellipse(fx - 40, headCenterY + 12, 15, 24, 0.1, 0, Math.PI * 2);
    ctx.ellipse(fx + 40, headCenterY + 12, 15, 24, -0.1, 0, Math.PI * 2);
    ctx.fill();
  } else if (sid === 'com') {
    ctx.fillStyle = '#D8F5A2';
    ctx.beginPath();
    ctx.ellipse(fx, headCenterY + 52, 118, 52, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (sid === 'hatde') {
    ctx.fillStyle = accentHex;
    ctx.beginPath();
    ctx.ellipse(fx, headCenterY + 16, 48, 38, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (sid === 'bu') {
    ctx.fillStyle = '#D0EBFF';
    ctx.beginPath();
    ctx.ellipse(fx, headCenterY + 46, 96, 40, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = accentHex;
    ctx.beginPath();
    ctx.arc(fx - 64, headCenterY - 26, 12, 0, Math.PI * 2);
    ctx.arc(fx + 66, headCenterY - 14, 9, 0, Math.PI * 2);
    ctx.fill();
  }

  // Smooth skin iridescent top highlight (com + bu only)
  if (sid === 'com' || sid === 'bu') {
    const hiGrad = ctx.createRadialGradient(fx, headCenterY - 20, 0, fx, headCenterY - 20, 80);
    hiGrad.addColorStop(0, 'rgba(255,255,255,0.12)');
    hiGrad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = hiGrad;
    ctx.beginPath();
    ctx.ellipse(fx, headCenterY - 20, 80, 60, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

type GeoSkinType = 'fur' | 'smooth' | 'feather';

function createPlushieMaterial(
  color: string,
  mapTex?: THREE.Texture | null,
  useFur = true,
  skinType: GeoSkinType = 'fur',
): THREE.MeshStandardMaterial {
  const baseColor = new THREE.Color(mapTex ? '#ffffff' : color);
  const bumpMap = useFur && skinType !== 'smooth' ? getFurBumpTexture() : null;
  const roughness = skinType === 'smooth' ? 0.85 : 0.92;

  return new THREE.MeshStandardMaterial({
    color: baseColor,
    map: mapTex ?? null,
    emissive: new THREE.Color('#000000'),
    emissiveIntensity: 0.0,
    roughness,
    metalness: 0.0,
    envMapIntensity: 0.0,
    bumpMap: bumpMap ?? null,
    bumpScale: bumpMap ? 0.012 : 0,
  });
}

function createFurShellMaterial(
  color: string,
  mapTex?: THREE.Texture | null,
): THREE.MeshStandardMaterial {
  const alphaMap = getFurShellAlphaTexture();
  const baseCol = new THREE.Color(mapTex ? '#ffffff' : color);
  const emissiveCol = new THREE.Color(color);

  return new THREE.MeshStandardMaterial({
    color: baseCol,
    map: mapTex ?? null,
    alphaMap: alphaMap ?? null,
    emissive: emissiveCol,
    emissiveIntensity: 0.16,
    alphaTest: 0.32,
    transparent: false,
    roughness: 0.9,
    metalness: 0.0,
  });
}

function createEyeMaterial(): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: 0x0f172a,
    roughness: 0.06,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
  });
}

function createBlushMaterial(): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: 0xff7597,
    emissive: 0xff7597,
    emissiveIntensity: 0.22,
    roughness: 0.85,
    metalness: 0.0,
    transparent: true,
    opacity: 0.56,
  });
}

/**
 * Builds a 3D plushie rig in either:
 * - `'3d-glb'` (default): pre-generated seamless `.glb` model via GLTFLoader + Matte Plush Fur GLSL shader
 * - `'3d-geo'`: lightweight procedural geometric 3D primitives (Lathe + Sphere + Capsule)
 */
export function createPlushie3DMesh(
  plushie: PlushieDef,
  customColor?: string | null,
  meshStyle: PlushieMeshStyle = '3d-glb',
): Plushie3DRig {
  if (meshStyle === '3d-glb') {
    return createPlushieRigV2(plushie, customColor);
  }
  const bodyColor = customColor ?? plushie.color;
  const accentColor = plushie.accent;
  const sid = plushie.id;

  const group = new THREE.Group();
  const materialCache = new Map<string, THREE.Material>();
  const textureCache: THREE.Texture[] = [];

  const getMaterial = <T extends THREE.Material>(key: string, factory: () => T): T => {
    if (!materialCache.has(key)) materialCache.set(key, factory());
    return materialCache.get(key) as T;
  };

  const fullBodyTex = customColor ? null : createContinuousBodyTexture(sid, bodyColor, accentColor);
  if (fullBodyTex) textureCache.push(fullBodyTex);

  const st = (plushie.skinType ?? 'fur') as GeoSkinType;

  const mainBodyMat = getMaterial(`full_${bodyColor}_${sid}`, () => createPlushieMaterial(bodyColor, fullBodyTex, true, st));
  const bodyMat = getMaterial(`body_${bodyColor}`, () => createPlushieMaterial(bodyColor, null, true, st));
  // When custom color is active, derive harmonious accent (darker shade of custom)
  function deriveCustomAccent(customHex: string): string {
    const c = new THREE.Color(customHex);
    const hsl = { h: 0, s: 0, l: 0 };
    c.getHSL(hsl);
    return '#' + new THREE.Color().setHSL(hsl.h, Math.min(1, hsl.s * 1.15), Math.max(0.15, hsl.l * 0.65)).getHexString();
  }
  const effectiveAccent = customColor ? deriveCustomAccent(customColor) : accentColor;
  const accentMat = getMaterial(`accent_${effectiveAccent}`, () => createPlushieMaterial(effectiveAccent, null, true, st));
  // Belly: when custom color active, use a very light tint of the custom color
  const bellyColor = customColor
    ? (() => { const c = new THREE.Color(customColor); const h = { h: 0, s: 0, l: 0 }; c.getHSL(h); return '#' + new THREE.Color().setHSL(h.h, Math.max(0, h.s * 0.3), Math.min(0.95, h.l * 1.35 + 0.25)).getHexString(); })()
    : (sid === 'mochi' ? '#FFE8F2' : sid === 'com' ? '#D8F5A2' : '#FFF8EE');
  const bellyMat = getMaterial(`belly_${bellyColor}`, () => createPlushieMaterial(bellyColor, null, false, st));
  const eyeMat = getMaterial('eye', createEyeMaterial);
  const catchlightMat = getMaterial('catchlight', () => new THREE.MeshBasicMaterial({ color: 0xffffff }));
  const blushMat = getMaterial('blush', createBlushMaterial);
  const dizzyStarMat = getMaterial('dizzyStar', () => new THREE.MeshBasicMaterial({ color: 0xffd43b, side: THREE.DoubleSide }));

  // --- 1. Continuous 1-Piece Sculpted Body (Torso + Neck + Head) ---
  const continuousGeo = createContinuousBodyGeometry(sid);
  const torso = new THREE.Mesh(continuousGeo, mainBodyMat);
  torso.rotation.y = Math.PI; // LatheGeometry u=0.5 is -Z, rotate PI so u=0.5 faces +Z front!
  torso.castShadow = true;
  torso.receiveShadow = true;
  group.add(torso);

  // Fur Shell: only for fur/feather species — smooth-skin species (ếch, khủng long) MUST NOT have this layer
  if (plushie.skinType === 'fur' || plushie.skinType === 'feather') {
    const furShellMat = getMaterial(`fur1_${bodyColor}_${sid}`, () => createFurShellMaterial(bodyColor, fullBodyTex));
    const furShell = new THREE.Mesh(continuousGeo, furShellMat);
    // Feather species get thinner shell (duck, bird), fur species get standard
    furShell.scale.setScalar(plushie.skinType === 'feather' ? 1.009 : 1.012);
    furShell.castShadow = false;
    torso.add(furShell);
  }

  // Invisible anchor meshes kept for API compatibility
  const anchorGeo = new THREE.BufferGeometry();
  const head = new THREE.Mesh(anchorGeo, bodyMat);
  head.position.set(0, 1.04, 0);
  const belly = new THREE.Mesh(anchorGeo, bellyMat);
  belly.position.set(0, 0.45, 0);
  group.add(head, belly);

  // --- 2. Stubby Feet (tucked cleanly into lower body) ---
  let footGeo: THREE.BufferGeometry;
  if (sid === 'bep' || sid === 'com') {
    footGeo = new THREE.SphereGeometry(0.135, 18, 12);
    footGeo.scale(1.15, 0.45, 1.45);
  } else {
    footGeo = new THREE.CapsuleGeometry(0.11, 0.10, 10, 16);
    footGeo.rotateX(Math.PI / 2);
  }
  const footMat = sid === 'bep' ? getMaterial(`duckFoot_${effectiveAccent}`, () => createPlushieMaterial(customColor ? effectiveAccent : '#FF922B', null, false)) : accentMat;
  const leftFoot = new THREE.Mesh(footGeo, footMat);
  const rightFoot = new THREE.Mesh(footGeo, footMat);
  const footY = sid === 'bep' || sid === 'com' ? 0.065 : 0.11;
  leftFoot.position.set(-0.18, footY, 0.08);
  rightFoot.position.set(0.18, footY, 0.08);
  leftFoot.castShadow = true;
  rightFoot.castShadow = true;
  group.add(leftFoot, rightFoot);

  // --- 3. Arms / Wings blended smoothly into upper torso ---
  const armGeo = sid === 'bep'
    ? new THREE.SphereGeometry(0.15, 18, 14).scale(0.58, 1.35, 0.9)
    : new THREE.CapsuleGeometry(0.105, 0.18, 10, 16);
  const leftArm = new THREE.Mesh(armGeo, bodyMat);
  const rightArm = new THREE.Mesh(armGeo, bodyMat);
  leftArm.position.set(-0.40, 0.52, 0.03);
  rightArm.position.set(0.40, 0.52, 0.03);
  leftArm.rotation.z = -0.36;
  rightArm.rotation.z = 0.36;
  leftArm.castShadow = true;
  rightArm.castShadow = true;

  if (sid !== 'bep') {
    const pawGeo = new THREE.SphereGeometry(0.09, 14, 12);
    const pawMat = (sid === 'bo' || sid === 'mochi' || sid === 'com' || sid === 'bu') ? bellyMat : accentMat;
    const lPaw = new THREE.Mesh(pawGeo, pawMat);
    const rPaw = new THREE.Mesh(pawGeo, pawMat);
    lPaw.position.set(0, -0.12, 0);
    rPaw.position.set(0, -0.12, 0);
    leftArm.add(lPaw);
    rightArm.add(rPaw);
  }
  group.add(leftArm, rightArm);

  // --- 4. Facial Features aligned to continuous head contour ---
  const headY = sid === 'com' ? 0.96 : sid === 'hatde' ? 1.00 : 1.04;
  const eyeGeo = new THREE.SphereGeometry(0.08, 20, 16);
  eyeGeo.scale(1, sid === 'hatde' ? 0.35 : 1.14, 0.45);
  const bigCatchGeo = new THREE.SphereGeometry(0.025, 10, 10);
  const smallCatchGeo = new THREE.SphereGeometry(0.012, 8, 8);

  const eyeY = sid === 'com' ? 1.28 : sid === 'hatde' ? 1.08 : sid === 'bu' ? 1.12 : 1.06;
  const eyeX = sid === 'com' ? 0.25 : sid === 'hatde' ? 0.24 : sid === 'bu' ? 0.22 : 0.20;
  const eyeZ = sid === 'com' ? 0.30 : sid === 'hatde' ? 0.61 : sid === 'bu' ? 0.57 : 0.525;

  const createEye = (side: -1 | 1): THREE.Mesh => {
    const eye = new THREE.Mesh(eyeGeo, eyeMat);
    eye.position.set(side * eyeX, eyeY, eyeZ);
    eye.rotation.y = side * 0.16;
    if (sid !== 'hatde') {
      const c1 = new THREE.Mesh(bigCatchGeo, catchlightMat);
      c1.position.set(-0.02, 0.025, 0.039);
      eye.add(c1);
      const c2 = new THREE.Mesh(smallCatchGeo, catchlightMat);
      c2.position.set(0.02, -0.02, 0.039);
      eye.add(c2);
    } else {
      const lid = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.026, 0.04), bodyMat);
      lid.position.set(0, 0.024, 0.02);
      eye.add(lid);
    }
    return eye;
  };

  if (sid === 'com') {
    const bumpGeo = new THREE.SphereGeometry(0.145, 20, 16);
    ([-1, 1] as const).forEach((s) => {
      const bump = new THREE.Mesh(bumpGeo, bodyMat);
      bump.position.set(s * 0.25, 1.29, 0.18);
      group.add(bump);
    });
  }

  const leftEye = createEye(-1);
  const rightEye = createEye(1);
  group.add(leftEye, rightEye);

  const blushGeo = new THREE.SphereGeometry(0.08, 14, 10);
  blushGeo.scale(1.25, 0.62, 0.32);
  const leftBlush = new THREE.Mesh(blushGeo, blushMat);
  const rightBlush = new THREE.Mesh(blushGeo, blushMat);
  leftBlush.position.set(-0.34, headY - 0.08, 0.44);
  rightBlush.position.set(0.34, headY - 0.08, 0.44);
  leftBlush.rotation.y = -0.45;
  rightBlush.rotation.y = 0.45;
  group.add(leftBlush, rightBlush);

  // --- 5. Snout / Beak / Muzzle ---
  let snout: THREE.Mesh | null = null;
  if (sid === 'bep') {
    const beakGeo = new THREE.SphereGeometry(0.14, 24, 16);
    beakGeo.scale(1.35, 0.5, 0.88);
    const beakMat = getMaterial(`beak_${effectiveAccent}`, () => createPlushieMaterial(customColor ? effectiveAccent : '#FF922B', null, false));
    snout = new THREE.Mesh(beakGeo, beakMat);
    snout.position.set(0, headY - 0.08, 0.54);
    group.add(snout);
  } else if (sid === 'com') {
    const smileMat = getMaterial('mouth', () => createPlushieMaterial('#1E293B', null, false));
    const smile = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.015, 8, 24, Math.PI), smileMat);
    smile.rotation.z = Math.PI;
    smile.position.set(0, headY - 0.04, 0.50);
    snout = smile;
    group.add(smile);
  } else if (sid === 'hatde') {
    const capyMuzzleGeo = new THREE.SphereGeometry(0.23, 24, 16);
    capyMuzzleGeo.scale(1.12, 0.85, 0.95);
    snout = new THREE.Mesh(capyMuzzleGeo, accentMat);
    snout.position.set(0, headY - 0.07, 0.52);
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.058, 14, 12), getMaterial('nose_dark', () => createPlushieMaterial('#1E293B', null, false)));
    nose.scale.set(1.3, 0.8, 0.7);
    nose.position.set(0, 0.075, 0.20);
    snout.add(nose);
    group.add(snout);
  } else if (sid === 'bu') {
    const dinoSnoutGeo = new THREE.SphereGeometry(0.21, 24, 16);
    dinoSnoutGeo.scale(1.05, 0.78, 1.0);
    snout = new THREE.Mesh(dinoSnoutGeo, bodyMat);
    snout.position.set(0, headY - 0.07, 0.50);
    const fangGeo = new THREE.ConeGeometry(0.032, 0.072, 10);
    fangGeo.rotateX(Math.PI);
    const fangMat = getMaterial('fang', () => createPlushieMaterial('#FFFFFF', null, false));
    const f1 = new THREE.Mesh(fangGeo, fangMat);
    f1.position.set(-0.08, -0.095, 0.15);
    const f2 = new THREE.Mesh(fangGeo, fangMat);
    f2.position.set(0.08, -0.095, 0.15);
    snout.add(f1, f2);
    group.add(snout);
  } else {
    const snoutGeo = new THREE.SphereGeometry(0.135, 24, 16);
    snoutGeo.scale(1.2, 0.78, 0.55);
    snout = new THREE.Mesh(snoutGeo, bellyMat);
    snout.position.set(0, headY - 0.08, 0.51);

    const noseColor = sid === 'mochi' || sid === 'miu' ? '#FF85A1' : '#1E293B';
    const noseMat = getMaterial(`nose_${noseColor}`, () => createPlushieMaterial(noseColor, null, false));
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.05, 14, 12), noseMat);
    nose.scale.set(1.25, 0.85, 0.75);
    nose.position.set(0, 0.032, 0.076);
    snout.add(nose);

    const mouthMat = getMaterial('mouth', () => createPlushieMaterial('#1E293B', null, false));
    const mouth = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.009, 8, 16, Math.PI), mouthMat);
    mouth.rotation.z = Math.PI;
    mouth.position.set(0, -0.024, 0.074);
    snout.add(mouth);

    if (sid === 'mochi') {
      const toothMat = getMaterial('tooth', () => createPlushieMaterial('#FFFFFF', null, false));
      const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.042, 0.015), toothMat);
      tooth.position.set(0, -0.055, 0.074);
      snout.add(tooth);
    }

    if (sid === 'miu') {
      const wMat = getMaterial('whisker', () => createPlushieMaterial('#475569', null, false));
      const wGeo = new THREE.CylinderGeometry(0.006, 0.006, 0.22, 6);
      wGeo.rotateZ(Math.PI / 2);
      ([-1, 1] as const).forEach((s) => {
        const w1 = new THREE.Mesh(wGeo, wMat);
        w1.position.set(s * 0.24, 0.01, 0.01);
        w1.rotation.z = s * 0.14;
        const w2 = new THREE.Mesh(wGeo, wMat);
        w2.position.set(s * 0.24, -0.03, 0.01);
        w2.rotation.z = -s * 0.12;
        snout!.add(w1, w2);
      });
    }
    group.add(snout);
  }

  // --- 6. Ears ---
  let leftEar: THREE.Mesh | null = null;
  let rightEar: THREE.Mesh | null = null;

  if (sid === 'bep') {
    const featherGeo = new THREE.CapsuleGeometry(0.045, 0.14, 8, 12);
    const f1 = new THREE.Mesh(featherGeo, bodyMat);
    f1.position.set(-0.04, 1.56, 0.02);
    f1.rotation.z = 0.28;
    const f2 = new THREE.Mesh(featherGeo, bodyMat);
    f2.position.set(0.05, 1.58, 0.0);
    f2.rotation.z = -0.22;
    group.add(f1, f2);
  } else if (sid !== 'com' && sid !== 'bu') {
    let earGeo: THREE.BufferGeometry;
    let earY = 1.44;
    let earX = 0.34;
    const earZ = -0.02;

    if (sid === 'mochi') {
      earGeo = new THREE.CapsuleGeometry(0.095, 0.34, 12, 16);
      earY = 1.62;
      earX = 0.22;
    } else if (sid === 'bo') {
      earGeo = new THREE.SphereGeometry(0.165, 20, 16);
      earGeo.scale(0.85, 1.45, 0.45);
      earY = 1.46;
      earX = 0.32;
    } else if (sid === 'miu') {
      earGeo = new THREE.SphereGeometry(0.155, 20, 16);
      earGeo.scale(0.92, 1.30, 0.48);
      earY = 1.44;
      earX = 0.32;
    } else if (sid === 'hatde') {
      earGeo = new THREE.SphereGeometry(0.11, 16, 12);
      earGeo.scale(0.9, 1.0, 0.5);
      earY = 1.32;
      earX = 0.44;
    } else {
      earGeo = new THREE.SphereGeometry(0.155, 20, 14);
      earGeo.scale(1.05, 1.05, 0.52);
      earY = 1.42;
      earX = 0.40;
    }

    const leftEarMat = sid === 'miu' ? getMaterial(`miuEarL_${effectiveAccent}`, () => createPlushieMaterial(effectiveAccent, null, true)) : sid === 'bo' ? accentMat : bodyMat;
    const rightEarMat = sid === 'miu' ? getMaterial(`miuEarR_${effectiveAccent}`, () => createPlushieMaterial(effectiveAccent, null, true)) : sid === 'bo' ? accentMat : bodyMat;

    leftEar = new THREE.Mesh(earGeo, leftEarMat);
    rightEar = new THREE.Mesh(earGeo, rightEarMat);
    leftEar.position.set(-earX, earY, earZ);
    rightEar.position.set(earX, earY, earZ);

    if (sid === 'mochi') {
      leftEar.rotation.z = -0.12;
      rightEar.rotation.z = 0.12;
    } else if (sid === 'miu' || sid === 'bo') {
      leftEar.rotation.z = -0.24;
      rightEar.rotation.z = 0.24;
    }
    leftEar.castShadow = true;
    rightEar.castShadow = true;
    group.add(leftEar, rightEar);

    const innerEarMat = sid === 'bong' ? bellyMat : getMaterial('innerEarPink', () => createPlushieMaterial('#FFB3D9', null, false));
    const innerGeo = earGeo.clone();
    innerGeo.scale(0.55, 0.55, 0.55);
    const innerL = new THREE.Mesh(innerGeo, innerEarMat);
    const innerR = new THREE.Mesh(innerGeo, innerEarMat);
    innerL.position.set(-earX, earY, earZ + 0.035);
    innerR.position.set(earX, earY, earZ + 0.035);
    innerL.rotation.copy(leftEar.rotation);
    innerR.rotation.copy(rightEar.rotation);
    group.add(innerL, innerR);
  }

  // --- 7. Tails ---
  let tail: THREE.Mesh;
  if (sid === 'miu') {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.34, -0.35),
      new THREE.Vector3(0.08, 0.48, -0.62),
      new THREE.Vector3(-0.06, 0.78, -0.68),
      new THREE.Vector3(0.02, 0.96, -0.58),
    ]);
    tail = new THREE.Mesh(new THREE.TubeGeometry(curve, 20, 0.068, 12, false), accentMat);
    tail.castShadow = true;
    group.add(tail);
  } else if (sid === 'bong') {
    tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.165, 0.42, 12, 18), bodyMat);
    tail.position.set(0, 0.38, -0.52);
    tail.rotation.x = -0.85;
    tail.castShadow = true;
    group.add(tail);
    const stripeMat = getMaterial('tailStripe', () => createPlushieMaterial('#5C1A1B', null, true));
    for (let i = 0; i < 3; i += 1) {
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.03, 8, 18), stripeMat);
      band.position.set(0, -0.14 + i * 0.14, 0);
      band.rotation.x = Math.PI / 2;
      tail.add(band);
    }
  } else if (sid === 'bu') {
    const dinoTailGeo = new THREE.ConeGeometry(0.22, 0.65, 20);
    dinoTailGeo.rotateX(-Math.PI / 2);
    tail = new THREE.Mesh(dinoTailGeo, bodyMat);
    tail.position.set(0, 0.34, -0.54);
    tail.rotation.x = 0.25;
    tail.castShadow = true;
    group.add(tail);
  } else if (sid === 'mochi' || sid === 'bo') {
    tail = new THREE.Mesh(new THREE.SphereGeometry(0.14, 16, 14), bellyMat);
    tail.position.set(0, 0.34, -0.38);
    tail.castShadow = true;
    group.add(tail);
  } else {
    tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.18, 8, 14), accentMat);
    tail.position.set(0, 0.34, -0.37);
    tail.rotation.x = -0.6;
    tail.castShadow = true;
    group.add(tail);
  }

  // --- 8. Species Props ---
  let backAccessory: THREE.Group | null = null;
  if (sid === 'hatde') {
    backAccessory = new THREE.Group();
    const orangeMat = getMaterial('tangerine', () => createPlushieMaterial('#FF922B', null, false));
    const leafMat = getMaterial('leaf', () => createPlushieMaterial('#51CF66', null, false));
    const orange = new THREE.Mesh(new THREE.SphereGeometry(0.15, 20, 16), orangeMat);
    orange.scale.set(1.1, 0.85, 1.1);
    orange.position.set(0, 1.54, 0.04);
    orange.castShadow = true;
    backAccessory.add(orange);
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), leafMat);
    leaf.scale.set(1.6, 0.4, 0.7);
    leaf.position.set(0.05, 1.66, 0.04);
    leaf.rotation.z = -0.3;
    backAccessory.add(leaf);
    group.add(backAccessory);
  } else if (sid === 'bu') {
    backAccessory = new THREE.Group();
    const spikeMat = getMaterial(`spike_${accentColor}`, () => createPlushieMaterial(accentColor, null, true));
    [
      { y: 1.48, z: -0.22 },
      { y: 1.24, z: -0.46 },
      { y: 0.92, z: -0.44 },
      { y: 0.62, z: -0.44 },
      { y: 0.38, z: -0.58 },
    ].forEach((sp) => {
      const spike = new THREE.Mesh(new THREE.SphereGeometry(0.105, 14, 12), spikeMat);
      spike.scale.set(0.65, 1.0, 1.25);
      spike.position.set(0, sp.y, sp.z);
      spike.castShadow = true;
      backAccessory!.add(spike);
    });
    group.add(backAccessory);
  }

  // --- 9. User-equipped Accessories ---
  const accessoryGroup = new THREE.Group();
  group.add(accessoryGroup);

  function createAccessoryMesh(accessory: string): THREE.Object3D | null {
    const pal = resolveContrastingAccessoryPalette(bodyColor);
    switch (accessory) {
      case 'crown': {
        const crown = new THREE.Group();
        const goldMat = new THREE.MeshPhysicalMaterial({ color: new THREE.Color(pal.crownMetal), emissive: new THREE.Color(pal.crownMetal), emissiveIntensity: 0.15, roughness: 0.35, metalness: 0.35 });
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.04, 10, 24), goldMat);
        ring.rotation.x = Math.PI / 2;
        crown.add(ring);
        for (let i = 0; i < 5; i += 1) {
          const a = (i / 5) * Math.PI * 2;
          const spike = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.15, 10), goldMat);
          spike.position.set(Math.cos(a) * 0.18, 0.09, Math.sin(a) * 0.18);
          crown.add(spike);
        }
        crown.position.set(0, headY + 0.52, 0.02);
        return crown;
      }
      case 'sunglasses': {
        const glasses = new THREE.Group();
        const frameMat = new THREE.MeshPhysicalMaterial({ color: 0x0f172a, roughness: 0.25 });
        const bridgeMat = new THREE.MeshPhysicalMaterial({ color: new THREE.Color(pal.glassesFrame), roughness: 0.35 });
        const lensGeo = new THREE.BoxGeometry(0.24, 0.14, 0.04);
        const lLens = new THREE.Mesh(lensGeo, frameMat);
        lLens.position.set(-eyeX, eyeY, eyeZ + 0.05);
        const rLens = new THREE.Mesh(lensGeo, frameMat);
        rLens.position.set(eyeX, eyeY, eyeZ + 0.05);
        const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.03, 0.03), bridgeMat);
        bridge.position.set(0, eyeY + 0.02, eyeZ + 0.05);
        glasses.add(lLens, rLens, bridge);
        return glasses;
      }
      case 'headphones': {
        const hp = new THREE.Group();
        const bandMat = new THREE.MeshPhysicalMaterial({ color: new THREE.Color(pal.headphonesBand), emissive: new THREE.Color(pal.headphonesBand), emissiveIntensity: 0.15, roughness: 0.4 });
        const cupMat = new THREE.MeshPhysicalMaterial({ color: new THREE.Color(pal.headphonesPad), roughness: 0.65 });
        const band = new THREE.Mesh(new THREE.TorusGeometry(0.58, 0.045, 12, 32, Math.PI), bandMat);
        band.position.set(0, headY, 0.0);
        const cupGeo = new THREE.CylinderGeometry(0.16, 0.16, 0.09, 20);
        cupGeo.rotateZ(Math.PI / 2);
        const lCup = new THREE.Mesh(cupGeo, cupMat);
        lCup.position.set(-0.59, headY, 0.02);
        const rCup = new THREE.Mesh(cupGeo, cupMat);
        rCup.position.set(0.59, headY, 0.02);
        hp.add(band, lCup, rCup);
        return hp;
      }
      case 'sprout': {
        const sprout = new THREE.Group();
        const stemMat = new THREE.MeshPhysicalMaterial({ color: new THREE.Color(pal.sproutStem), roughness: 0.6 });
        const leafMat = new THREE.MeshPhysicalMaterial({ color: new THREE.Color(pal.sproutLeaf), emissive: new THREE.Color(pal.sproutLeaf), emissiveIntensity: 0.12, roughness: 0.5 });
        const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.24, 8), stemMat);
        stem.position.set(0, headY + 0.60, 0);
        const leaf1 = new THREE.Mesh(new THREE.SphereGeometry(0.085, 12, 10), leafMat);
        leaf1.scale.set(1.5, 0.35, 0.8);
        leaf1.position.set(-0.09, headY + 0.72, 0);
        leaf1.rotation.z = 0.4;
        const leaf2 = leaf1.clone();
        leaf2.position.set(0.09, headY + 0.72, 0);
        leaf2.rotation.z = -0.4;
        sprout.add(stem, leaf1, leaf2);
        return sprout;
      }
      case 'ribbon':
      case 'bowtie': {
        const ribbon = new THREE.Group();
        const rMat = new THREE.MeshPhysicalMaterial({ color: new THREE.Color(pal.ribbonPrimary), emissive: new THREE.Color(pal.ribbonPrimary), emissiveIntensity: 0.15, roughness: 0.45 });
        const kMat = new THREE.MeshPhysicalMaterial({ color: new THREE.Color(pal.ribbonKnot), roughness: 0.35 });
        const knot = new THREE.Mesh(new THREE.SphereGeometry(0.048, 12, 10), kMat);
        knot.position.set(0, 0.68, 0.39);
        const lLoop = new THREE.Mesh(new THREE.SphereGeometry(0.078, 14, 10), rMat);
        lLoop.scale.set(1.3, 0.8, 0.48);
        lLoop.position.set(-0.085, 0.685, 0.38);
        lLoop.rotation.z = 0.22;
        const rLoop = lLoop.clone();
        rLoop.position.set(0.085, 0.685, 0.38);
        rLoop.rotation.z = -0.22;
        ribbon.add(knot, lLoop, rLoop);
        return ribbon;
      }
      default:
        return null;
    }
  }

  let currentAccessory = 'none';
  function setAccessoryMesh(accessory: string) {
    if (currentAccessory === accessory) return;
    accessoryGroup.clear();
    currentAccessory = accessory;
    const mesh = createAccessoryMesh(accessory);
    if (mesh) accessoryGroup.add(mesh);
  }

  const dizzyStars = new THREE.Group();
  dizzyStars.visible = false;
  const starGeo = new THREE.OctahedronGeometry(0.075, 0);
  for (let i = 0; i < 4; i += 1) {
    const star = new THREE.Mesh(starGeo, dizzyStarMat);
    star.userData = {
      baseY: headY + 0.66,
      speed: 3.5,
      phase: (i / 4) * Math.PI * 2,
      radius: 0.36,
    } satisfies StarUserData;
    dizzyStars.add(star);
  }
  group.add(dizzyStars);

  // --- Animation System ---
  const mixer = new THREE.AnimationMixer(group);
  const clips = new Map<string, THREE.AnimationClip>();

  function createAnimationClips(): void {
    const clipNames: Array<
      | 'idle'
      | 'walk'
      | 'run'
      | 'jump'
      | 'stunned'
      | 'celebrate'
      | 'bump'
      | 'slap'
      | 'grab'
      | 'roll_dodge'
      | 'hit_light'
      | 'hit_heavy'
      | 'dizzy_stagger'
      | 'skill_windup'
      | 'ultimate_windup'
      | 'ultimate'
    > = [
      'idle',
      'walk',
      'run',
      'jump',
      'stunned',
      'celebrate',
      'bump',
      'slap',
      'grab',
      'roll_dodge',
      'hit_light',
      'hit_heavy',
      'dizzy_stagger',
      'skill_windup',
      'ultimate_windup',
      'ultimate',
    ];

    clipNames.forEach((name) => {
      const tracks: THREE.KeyframeTrack[] = [];
      const duration =
        name === 'idle'
          ? 4.0
          : name === 'walk'
            ? 0.8
            : name === 'run'
              ? 0.5
              : name === 'jump'
                ? 1.0
                : name === 'stunned'
                  ? 1.5
                  : name === 'celebrate'
                    ? 2.0
                    : name === 'bump'
                      ? 0.4
                      : name === 'slap'
                        ? 0.3
                        : name === 'roll_dodge'
                          ? 0.35
                          : name === 'hit_light'
                            ? 0.25
                            : name === 'hit_heavy'
                              ? 0.45
                              : name === 'dizzy_stagger'
                                ? 1.2
                                : name === 'skill_windup'
                                  ? 0.5
                                  : name === 'ultimate_windup'
                                    ? 0.5
                                    : name === 'ultimate'
                                      ? 0.6
                                      : 0.6;
      const times = new Float32Array(duration * 30 + 1).fill(0).map((_, i) => i / 30);
      
      const bodyParts = [
        { obj: head, prefix: 'head' },
        { obj: torso, prefix: 'torso' },
        { obj: leftArm, prefix: 'leftArm' },
        { obj: rightArm, prefix: 'rightArm' },
        { obj: leftFoot, prefix: 'leftFoot' },
        { obj: rightFoot, prefix: 'rightFoot' },
        { obj: tail, prefix: 'tail' },
      ];

      if (leftEar && rightEar) {
        bodyParts.push({ obj: leftEar, prefix: 'leftEar' }, { obj: rightEar, prefix: 'rightEar' });
      }

      bodyParts.forEach(({ obj, prefix }) => {
        if (!obj) return;
        
        const positionValues = new Float32Array((duration * 30 + 1) * 3);
        const rotationValues = new Float32Array((duration * 30 + 1) * 4);
        const scaleValues = new Float32Array((duration * 30 + 1) * 3);

        for (let i = 0; i <= duration * 30; i++) {
          const t = i / 30;
          const phase = t * Math.PI * 2;
          
          let posX = 0, posY = 0, posZ = 0;
          let rotX = 0, rotY = 0, rotZ = 0;
          let scaleX = 1, scaleY = 1, scaleZ = 1;

          switch (name) {
            case 'idle':
              posY = Math.sin(phase * 0.75) * 0.02;
              rotX = Math.sin(phase * 0.5) * 0.02;
              break;
            case 'walk':
              posY = Math.abs(Math.sin(phase)) * 0.05;
              rotX = Math.sin(phase) * 0.3;
              break;
            case 'run':
              posY = Math.abs(Math.sin(phase)) * 0.08;
              rotX = Math.sin(phase) * 0.5;
              break;
            case 'jump':
              posY = Math.sin(phase * 0.5) * 0.3;
              rotX = -Math.sin(phase * 0.5) * 0.4;
              break;
            case 'stunned':
              rotX = Math.sin(phase * 2) * 0.15;
              rotZ = Math.cos(phase * 2) * 0.1;
              scaleX = scaleY = scaleZ = 1 + Math.sin(phase * 4) * 0.02;
              break;
            case 'celebrate':
              rotY = t * Math.PI * 2;
              posY = Math.sin(phase) * 0.05;
              break;
            case 'bump':
              posZ = -Math.sin(phase * 2.5) * 0.15;
              rotX = Math.sin(phase * 2.5) * 0.3;
              break;
            case 'slap':
              if (prefix === 'leftArm' || prefix === 'rightArm') {
                rotX = Math.sin(phase * 3) * 1.2;
              }
              break;
            case 'grab':
              if (prefix === 'leftArm' || prefix === 'rightArm') {
                rotX = -0.8;
                posZ = 0.1;
              }
              break;
            case 'roll_dodge':
              if (prefix === 'leftFoot' || prefix === 'rightFoot') {
                rotX = Math.sin(phase * 4) * 1.4;
                posY = Math.abs(Math.sin(phase * 2)) * 0.12;
              }
              rotY = t * Math.PI * 2;
              break;
            case 'hit_light':
              rotX = Math.sin(phase * 5) * 0.25;
              rotZ = Math.cos(phase * 5) * 0.15;
              break;
            case 'hit_heavy':
              rotX = Math.sin(phase * 6) * 0.5;
              rotZ = Math.cos(phase * 6) * 0.3;
              scaleX = scaleY = scaleZ = 1 - Math.sin(phase * 3) * 0.08;
              break;
            case 'dizzy_stagger':
              rotX = Math.sin(phase * 3) * 0.2;
              rotZ = Math.cos(phase * 3) * 0.15;
              scaleX = scaleY = scaleZ = 1 + Math.sin(phase * 5) * 0.03;
              break;
            case 'skill_windup':
              scaleX = scaleY = scaleZ = 1 - Math.sin(phase * 2) * 0.12;
              rotZ = Math.sin(phase * 2) * 0.1;
              break;
            case 'ultimate_windup':
            case 'ultimate':
              scaleX = scaleY = scaleZ = 1 + Math.sin(phase * 4) * 0.15;
              rotY = t * Math.PI * 4;
              break;
          }

          positionValues[i * 3] = posX;
          positionValues[i * 3 + 1] = posY;
          positionValues[i * 3 + 2] = posZ;

          const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(rotX, rotY, rotZ));
          rotationValues[i * 4] = q.x;
          rotationValues[i * 4 + 1] = q.y;
          rotationValues[i * 4 + 2] = q.z;
          rotationValues[i * 4 + 3] = q.w;

          scaleValues[i * 3] = scaleX;
          scaleValues[i * 3 + 1] = scaleY;
          scaleValues[i * 3 + 2] = scaleZ;
        }

        tracks.push(
          new THREE.VectorKeyframeTrack(`${prefix}.position`, times, positionValues),
          new THREE.QuaternionKeyframeTrack(`${prefix}.quaternion`, times, rotationValues),
          new THREE.VectorKeyframeTrack(`${prefix}.scale`, times, scaleValues)
        );
      });

      clips.set(name, new THREE.AnimationClip(name, duration, tracks));
    });
  }

  createAnimationClips();

  return {
    group,
    head,
    torso,
    belly,
    snout,
    leftEar,
    rightEar,
    leftArm,
    rightArm,
    leftFoot,
    rightFoot,
    tail,
    leftEye,
    rightEye,
    leftBlush,
    rightBlush,
    backAccessory,
    accessoryGroup,
    dizzyStars,
    mixer,
    clips,
    update: (timeSec: number, state: Plushie3DState) => {
      const { expression, speed, angularVel } = state;

      const isMoving = speed > 0.15;
      const walkPhase = timeSec * (4 + speed * 4.2);
      const bob = isMoving ? Math.abs(Math.sin(walkPhase)) * 0.08 : Math.sin(timeSec * 3.0) * 0.025;
      const waddle = isMoving ? Math.sin(walkPhase) * 0.11 : 0;

      group.rotation.z = waddle;
      torso.position.y = bob * 0.65;
      if (snout) snout.position.y = (sid === 'com' ? headY - 0.04 : headY - 0.08) + bob * 0.65;
      leftBlush.position.y = headY - 0.08 + bob * 0.65;
      rightBlush.position.y = headY - 0.08 + bob * 0.65;
      accessoryGroup.position.y = bob * 0.65;

      const stride = isMoving ? Math.sin(walkPhase) * 0.13 : 0;
      leftFoot.position.z = 0.08 + stride;
      rightFoot.position.z = 0.08 - stride;
      leftFoot.position.y = footY + Math.max(0, stride * 0.35);
      rightFoot.position.y = footY + Math.max(0, -stride * 0.35);

      const armSwing = expression === 'victory' ? -0.9 : stride * 0.9;
      leftArm.rotation.x = armSwing;
      rightArm.rotation.x = -armSwing;

      if (expression === 'dash') {
        group.rotation.x = 0.28;
      } else if (expression === 'victory') {
        group.rotation.x = -0.12;
      } else {
        group.rotation.x = 0;
      }

      if (leftEar && rightEar) {
        const lag = Math.max(-0.22, Math.min(0.22, angularVel * 0.02));
        leftEar.rotation.x = lag + (isMoving ? Math.sin(walkPhase) * 0.08 : 0);
        rightEar.rotation.x = -lag + (isMoving ? -Math.sin(walkPhase) * 0.08 : 0);
      }

      if (sid !== 'miu') {
        tail.rotation.y = Math.sin(timeSec * 6.5) * 0.18;
      } else {
        tail.rotation.z = Math.sin(timeSec * 3.5) * 0.14;
      }

      const blink = Math.sin(timeSec * 1.45) > 0.975;
      const eyeScaleY = blink || expression === 'victory' ? 0.12 : 1;
      leftEye.scale.y = eyeScaleY;
      rightEye.scale.y = eyeScaleY;
      leftEye.position.y = eyeY + bob * 0.65;
      rightEye.position.y = eyeY + bob * 0.65;

      if (expression === 'stunned') {
        dizzyStars.visible = true;
        dizzyStars.children.forEach((star) => {
          const data = star.userData as StarUserData;
          const angle = timeSec * data.speed + data.phase;
          star.position.set(Math.cos(angle) * data.radius, data.baseY + bob, Math.sin(angle) * data.radius);
          star.rotation.y = angle * 2;
        });
      } else {
        dizzyStars.visible = false;
      }
    },
    setAccessory: setAccessoryMesh,
    playAnimation: (name: string, loop: boolean = true, crossfade: number = 0.15) => {
      const clip = clips.get(name);
      if (!clip || !mixer) return;
      const action = mixer.clipAction(clip);
      action.setLoop(loop ? THREE.LoopRepeat : THREE.LoopOnce, loop ? Infinity : 1);
      action.clampWhenFinished = !loop;
      action.reset().fadeIn(crossfade).play();
    },
    stopAnimation: (name: string, crossfade: number = 0.15) => {
      const clip = clips.get(name);
      if (!clip || !mixer) return;
      const action = mixer.clipAction(clip);
      action.fadeOut(crossfade);
    },
    dispose: () => {
      mixer?.uncacheRoot(group);
      group.traverse((obj) => {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.Line) {
          obj.geometry.dispose();
          if (Array.isArray(obj.material)) {
            obj.material.forEach((m) => m.dispose());
          } else {
            obj.material.dispose();
          }
        }
      });
      materialCache.forEach((m) => m.dispose());
      textureCache.forEach((t) => t.dispose());
    },
  };
}

export function disposePlushie3DRig(rig: Plushie3DRig): void {
  rig.dispose();
}
