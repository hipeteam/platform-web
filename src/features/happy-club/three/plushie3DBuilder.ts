import * as THREE from 'three';
import { type PlushieDef } from '../theme';

export interface Plushie3DRig {
  group: THREE.Group;
  head: THREE.Mesh;
  torso: THREE.Mesh;
  belly: THREE.Mesh;
  snout: THREE.Mesh | null;
  leftEar: THREE.Mesh | null;
  rightEar: THREE.Mesh | null;
  leftArm: THREE.Mesh;
  rightArm: THREE.Mesh;
  leftFoot: THREE.Mesh;
  rightFoot: THREE.Mesh;
  tail: THREE.Mesh;
  leftEye: THREE.Mesh;
  rightEye: THREE.Mesh;
  leftBlush: THREE.Mesh;
  rightBlush: THREE.Mesh;
  backAccessory: THREE.Group | null;
  accessoryGroup: THREE.Group | null;
  dizzyStars: THREE.Group | null;
  update: (timeSec: number, state: Plushie3DState) => void;
  setAccessory: (accessory: string) => void;
  dispose: () => void;
}

export interface Plushie3DState {
  expression: 'idle' | 'dash' | 'stunned' | 'victory';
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

/** Shared subtle plush-fabric bump texture for realistic soft toy surface. */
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
    const v = 115 + Math.floor(Math.random() * 35);
    img.data[i] = v;
    img.data[i + 1] = v;
    img.data[i + 2] = v;
    img.data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  cachedFurBumpTex = tex;
  return tex;
}

/**
 * Generates a bespoke UV-mapped head fur pattern texture per species
 * (e.g., Corgi blaze + eyebrows, Calico patches, Red Panda mask, Capybara shading).
 */
function createHeadPatternTexture(
  speciesId: string,
  baseHex: string,
  accentHex: string,
): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const w = 512;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, w, h);

  // SphereGeometry UV center-front is u = 0.75 (or u = 0.5 depending on rotation; we align sphere rotation.y = -Math.PI/2 so u = 0.5 is +Z front!)
  const fx = w * 0.5;
  const fy = h * 0.5;

  if (speciesId === 'bo') {
    // Corgi white lower cheeks + center forehead blaze + cute cream eyebrows
    ctx.fillStyle = '#FFF8EE';
    ctx.beginPath();
    ctx.ellipse(fx, fy + 44, 118, 58, 0, 0, Math.PI * 2);
    ctx.fill();
    // Blaze strip up forehead
    ctx.beginPath();
    ctx.moveTo(fx - 26, fy + 20);
    ctx.quadraticCurveTo(fx, fy - 75, fx + 26, fy + 20);
    ctx.fill();
    // Two cute cream eyebrow dots
    ctx.beginPath();
    ctx.ellipse(fx - 46, fy - 34, 14, 10, -0.2, 0, Math.PI * 2);
    ctx.ellipse(fx + 46, fy - 34, 14, 10, 0.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (speciesId === 'miu') {
    // Calico cat asymmetric patches (warm orange & dark chocolate)
    ctx.fillStyle = '#FF922B';
    ctx.beginPath();
    ctx.ellipse(fx - 64, fy - 42, 68, 52, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#5C4033';
    ctx.beginPath();
    ctx.ellipse(fx + 62, fy - 46, 56, 46, 0.25, 0, Math.PI * 2);
    ctx.fill();
    // Forehead tabby stripes
    ctx.fillStyle = accentHex;
    for (let i = -1; i <= 1; i += 1) {
      ctx.beginPath();
      ctx.roundRect(fx + i * 16 - 4, fy - 86, 8, 28, 4);
      ctx.fill();
    }
  } else if (speciesId === 'bong') {
    // Red Panda signature cream eyebrow spots + white muzzle cheeks + dark tear streaks
    ctx.fillStyle = '#FFF8EE';
    ctx.beginPath();
    ctx.ellipse(fx, fy + 38, 92, 46, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(fx - 42, fy - 36, 18, 12, -0.25, 0, Math.PI * 2);
    ctx.ellipse(fx + 42, fy - 36, 18, 12, 0.25, 0, Math.PI * 2);
    ctx.fill();
    // Dark chestnut tear marks below eyes
    ctx.fillStyle = '#5C1A1B';
    ctx.beginPath();
    ctx.ellipse(fx - 46, fy + 16, 16, 26, 0.1, 0, Math.PI * 2);
    ctx.ellipse(fx + 46, fy + 16, 16, 26, -0.1, 0, Math.PI * 2);
    ctx.fill();
  } else if (speciesId === 'com') {
    // Frog lighter green chin
    ctx.fillStyle = '#D8F5A2';
    ctx.beginPath();
    ctx.ellipse(fx, fy + 58, 130, 52, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (speciesId === 'hatde') {
    // Capybara darker nose bridge gradient
    ctx.fillStyle = accentHex;
    ctx.beginPath();
    ctx.ellipse(fx, fy + 12, 54, 42, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (speciesId === 'bu') {
    // Cute dino freckles & lighter jaw
    ctx.fillStyle = '#D0EBFF';
    ctx.beginPath();
    ctx.ellipse(fx, fy + 54, 110, 44, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = accentHex;
    ctx.beginPath();
    ctx.arc(fx - 76, fy - 24, 14, 0, Math.PI * 2);
    ctx.arc(fx + 78, fy - 10, 10, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createPlushieMaterial(
  color: string,
  mapTex?: THREE.Texture | null,
  useFur = true,
): THREE.MeshPhysicalMaterial {
  const baseColor = new THREE.Color(mapTex ? '#ffffff' : color);
  const sheenColor = new THREE.Color(color).multiplyScalar(1.3);
  sheenColor.r = Math.min(1, Math.max(0, sheenColor.r));
  sheenColor.g = Math.min(1, Math.max(0, sheenColor.g));
  sheenColor.b = Math.min(1, Math.max(0, sheenColor.b));

  const bumpMap = useFur ? getFurBumpTexture() : null;

  return new THREE.MeshPhysicalMaterial({
    color: baseColor,
    map: mapTex ?? null,
    emissive: new THREE.Color(color),
    emissiveIntensity: mapTex ? 0.08 : 0.14,
    roughness: 0.78,
    metalness: 0.0,
    sheen: 0.85,
    sheenRoughness: 0.65,
    sheenColor,
    clearcoat: 0.04,
    bumpMap: bumpMap ?? null,
    bumpScale: bumpMap ? 0.014 : 0,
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
 * Builds 8 truly distinct, sculpted 3D plushie characters (not 1 template with swapped ears):
 * - Custom head/muzzle proportions per species (boxy Capybara, wide Frog, long-snout Dino, pear Duck)
 * - Custom UV fur/marking textures + subtle plush fabric bump + soft sheen
 * - Distinct tails (curly S-tail Cat, 5-ring fluffy Red Panda tail, thick Dino tail, pompom Bunny tail)
 */
export function createPlushie3DMesh(plushie: PlushieDef, customColor?: string | null): Plushie3DRig {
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

  const headTex = customColor ? null : createHeadPatternTexture(sid, bodyColor, accentColor);
  if (headTex) textureCache.push(headTex);

  const headMat = getMaterial(`head_${bodyColor}_${sid}`, () => createPlushieMaterial(bodyColor, headTex, true));
  const bodyMat = getMaterial(`body_${bodyColor}`, () => createPlushieMaterial(bodyColor, null, true));
  const accentMat = getMaterial(`accent_${accentColor}`, () => createPlushieMaterial(accentColor, null, true));
  const bellyColor = sid === 'mochi' ? '#FFE8F2' : sid === 'com' ? '#D8F5A2' : '#FFF8EE';
  const bellyMat = getMaterial(`belly_${bellyColor}`, () => createPlushieMaterial(bellyColor, null, true));
  const eyeMat = getMaterial('eye', createEyeMaterial);
  const catchlightMat = getMaterial('catchlight', () => new THREE.MeshBasicMaterial({ color: 0xffffff }));
  const blushMat = getMaterial('blush', createBlushMaterial);
  const dizzyStarMat = getMaterial('dizzyStar', () => new THREE.MeshBasicMaterial({ color: 0xffd43b, side: THREE.DoubleSide }));

  // --- 1. Species-Specific Torso Silhouette ---
  let torsoGeo: THREE.BufferGeometry;
  let torsoY = 0.48;
  if (sid === 'hatde') {
    // Capybara: extra chubby barrel body
    torsoGeo = new THREE.SphereGeometry(0.46, 32, 24);
    torsoGeo.scale(1.06, 0.96, 1.15);
    torsoY = 0.45;
  } else if (sid === 'bep') {
    // Duck: pear-shaped body blending smoothly into head
    torsoGeo = new THREE.SphereGeometry(0.42, 32, 24);
    torsoGeo.scale(1.02, 1.12, 0.98);
    torsoY = 0.50;
  } else if (sid === 'bu') {
    // Dino: sturdy upright body
    torsoGeo = new THREE.SphereGeometry(0.44, 32, 24);
    torsoGeo.scale(1.04, 1.08, 1.05);
    torsoY = 0.49;
  } else {
    torsoGeo = new THREE.SphereGeometry(0.41, 32, 24);
    torsoGeo.scale(1.0, 1.04, 0.94);
  }
  const torso = new THREE.Mesh(torsoGeo, bodyMat);
  torso.position.set(0, torsoY, 0);
  torso.castShadow = true;
  torso.receiveShadow = true;
  group.add(torso);

  // Belly patch hugging torso
  const bellyGeo = new THREE.SphereGeometry(0.415, 28, 22);
  bellyGeo.scale(sid === 'com' ? 0.96 : 0.88, 0.76, 0.88);
  const belly = new THREE.Mesh(bellyGeo, bellyMat);
  belly.position.set(0, torsoY - 0.01, 0.06);
  if (sid === 'hatde') belly.visible = false; // Capybaras have solid warm fur
  group.add(belly);

  // --- 2. Species-Specific Feet (rest cleanly at y = 0.0) ---
  let footGeo: THREE.BufferGeometry;
  if (sid === 'bep' || sid === 'com') {
    // Webbed duck/frog flipper feet
    footGeo = new THREE.SphereGeometry(0.14, 18, 12);
    footGeo.scale(1.15, 0.45, 1.45);
  } else {
    footGeo = new THREE.CapsuleGeometry(0.11, 0.11, 10, 16);
    footGeo.rotateX(Math.PI / 2);
  }
  const footMat = sid === 'bep' ? getMaterial('duckFoot', () => createPlushieMaterial('#FF922B', null, false)) : accentMat;
  const leftFoot = new THREE.Mesh(footGeo, footMat);
  const rightFoot = new THREE.Mesh(footGeo, footMat);
  const footY = sid === 'bep' || sid === 'com' ? 0.065 : 0.11;
  leftFoot.position.set(-0.20, footY, 0.09);
  rightFoot.position.set(0.20, footY, 0.09);
  leftFoot.castShadow = true;
  rightFoot.castShadow = true;
  group.add(leftFoot, rightFoot);

  // --- 3. Species-Specific Arms / Wings ---
  const armGeo = sid === 'bep'
    ? new THREE.SphereGeometry(0.16, 18, 14).scale(0.58, 1.35, 0.9)
    : new THREE.CapsuleGeometry(0.105, 0.18, 10, 16);
  const leftArm = new THREE.Mesh(armGeo, bodyMat);
  const rightArm = new THREE.Mesh(armGeo, bodyMat);
  leftArm.position.set(-0.39, 0.45, 0.02);
  rightArm.position.set(0.39, 0.45, 0.02);
  leftArm.rotation.z = -0.32;
  rightArm.rotation.z = 0.32;
  leftArm.castShadow = true;
  rightArm.castShadow = true;

  if (sid !== 'bep') {
    const pawGeo = new THREE.SphereGeometry(0.092, 14, 12);
    const lPaw = new THREE.Mesh(pawGeo, sid === 'bo' || sid === 'mochi' ? bellyMat : accentMat);
    const rPaw = new THREE.Mesh(pawGeo, sid === 'bo' || sid === 'mochi' ? bellyMat : accentMat);
    lPaw.position.set(0, -0.12, 0);
    rPaw.position.set(0, -0.12, 0);
    leftArm.add(lPaw);
    rightArm.add(rPaw);
  }
  group.add(leftArm, rightArm);

  // --- 4. Species-Specific Head Sculpt (8 distinct silhouettes!) ---
  const headGeo = new THREE.SphereGeometry(0.52, 36, 28);
  let headY = 1.03;
  if (sid === 'com') {
    // Wide flat frog head
    headGeo.scale(1.26, 0.72, 1.04);
    headY = 0.96;
  } else if (sid === 'hatde') {
    // Capybara boxy elongated head
    headGeo.scale(1.0, 0.92, 1.28);
    headY = 1.00;
  } else if (sid === 'miu') {
    // Cat wide cheeks
    headGeo.scale(1.18, 0.94, 1.0);
  } else if (sid === 'bu') {
    // Dino slightly longer snout-head
    headGeo.scale(1.06, 0.96, 1.16);
  } else if (sid === 'bep') {
    // Round duckling head
    headGeo.scale(1.08, 1.0, 1.02);
    headY = 1.06;
  } else {
    headGeo.scale(1.14, 0.98, 1.04);
  }

  const head = new THREE.Mesh(headGeo, headMat);
  // Rotate sphere so UV u=0.5 faces +Z front!
  head.rotation.y = -Math.PI / 2;
  head.position.set(0, headY, 0);
  head.castShadow = true;
  head.receiveShadow = true;
  group.add(head);

  // --- 5. Species-Specific Eyes ---
  const eyeGeo = new THREE.SphereGeometry(0.082, 20, 16);
  eyeGeo.scale(1, sid === 'hatde' ? 0.35 : 1.14, 0.45);
  const bigCatchGeo = new THREE.SphereGeometry(0.026, 10, 10);
  const smallCatchGeo = new THREE.SphereGeometry(0.013, 8, 8);

  const eyeY = sid === 'com' ? 1.32 : sid === 'hatde' ? 1.08 : sid === 'bu' ? 1.13 : headY + 0.02;
  const eyeX = sid === 'com' ? 0.27 : sid === 'hatde' ? 0.25 : sid === 'bu' ? 0.23 : 0.20;
  const eyeZ = sid === 'com'
    ? 0.32
    : sid === 'hatde'
      ? 0.62
      : sid === 'bu'
        ? 0.57
        : sid === 'miu'
          ? 0.525
          : sid === 'bep'
            ? 0.535
            : 0.545;

  const createEye = (side: -1 | 1): THREE.Mesh => {
    const eye = new THREE.Mesh(eyeGeo, eyeMat);
    eye.position.set(side * eyeX, eyeY, eyeZ);
    eye.rotation.y = side * 0.16;

    if (sid !== 'hatde') {
      const c1 = new THREE.Mesh(bigCatchGeo, catchlightMat);
      c1.position.set(-0.021, 0.026, 0.041);
      eye.add(c1);
      const c2 = new THREE.Mesh(smallCatchGeo, catchlightMat);
      c2.position.set(0.021, -0.021, 0.041);
      eye.add(c2);
    } else {
      // Chill sleepy eyelid bar for Capybara
      const lid = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.028, 0.04), bodyMat);
      lid.position.set(0, 0.025, 0.02);
      eye.add(lid);
    }
    return eye;
  };

  if (sid === 'com') {
    const bumpGeo = new THREE.SphereGeometry(0.15, 20, 16);
    ([-1, 1] as const).forEach((s) => {
      const bump = new THREE.Mesh(bumpGeo, bodyMat);
      bump.position.set(s * 0.27, 1.34, 0.20);
      group.add(bump);
    });
  }

  const leftEye = createEye(-1);
  const rightEye = createEye(1);
  group.add(leftEye, rightEye);

  // --- 6. Blush Cheeks ---
  const blushGeo = new THREE.SphereGeometry(0.082, 14, 10);
  blushGeo.scale(1.25, 0.62, 0.32);
  const leftBlush = new THREE.Mesh(blushGeo, blushMat);
  const rightBlush = new THREE.Mesh(blushGeo, blushMat);
  leftBlush.position.set(-0.34, headY - 0.1, 0.44);
  rightBlush.position.set(0.34, headY - 0.1, 0.44);
  leftBlush.rotation.y = -0.45;
  rightBlush.rotation.y = 0.45;
  group.add(leftBlush, rightBlush);

  // --- 7. Species-Specific Snout / Beak / Muzzle ---
  let snout: THREE.Mesh | null = null;
  if (sid === 'bep') {
    const beakGeo = new THREE.SphereGeometry(0.145, 24, 16);
    beakGeo.scale(1.35, 0.5, 0.88);
    const beakMat = getMaterial('beak', () => createPlushieMaterial('#FF922B', null, false));
    snout = new THREE.Mesh(beakGeo, beakMat);
    snout.position.set(0, headY - 0.09, 0.55);
    group.add(snout);
  } else if (sid === 'com') {
    // Wide smiling frog mouth line (no protruding snout)
    const smileMat = getMaterial('mouth', () => createPlushieMaterial('#1E293B', null, false));
    const smile = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.015, 8, 24, Math.PI), smileMat);
    smile.rotation.z = Math.PI;
    smile.position.set(0, headY - 0.04, 0.52);
    snout = smile;
    group.add(smile);
  } else if (sid === 'hatde') {
    // Capybara broad boxy muzzle
    const capyMuzzleGeo = new THREE.SphereGeometry(0.24, 24, 16);
    capyMuzzleGeo.scale(1.12, 0.85, 0.95);
    snout = new THREE.Mesh(capyMuzzleGeo, accentMat);
    snout.position.set(0, headY - 0.08, 0.52);
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.06, 14, 12), getMaterial('nose_dark', () => createPlushieMaterial('#1E293B', null, false)));
    nose.scale.set(1.3, 0.8, 0.7);
    nose.position.set(0, 0.08, 0.21);
    snout.add(nose);
    group.add(snout);
  } else if (sid === 'bu') {
    // Dino forward snout + 2 cute little white fangs!
    const dinoSnoutGeo = new THREE.SphereGeometry(0.22, 24, 16);
    dinoSnoutGeo.scale(1.05, 0.78, 1.0);
    snout = new THREE.Mesh(dinoSnoutGeo, bodyMat);
    snout.position.set(0, headY - 0.08, 0.50);
    const fangGeo = new THREE.ConeGeometry(0.032, 0.075, 10);
    fangGeo.rotateX(Math.PI);
    const fangMat = getMaterial('fang', () => createPlushieMaterial('#FFFFFF', null, false));
    const f1 = new THREE.Mesh(fangGeo, fangMat);
    f1.position.set(-0.08, -0.10, 0.16);
    const f2 = new THREE.Mesh(fangGeo, fangMat);
    f2.position.set(0.08, -0.10, 0.16);
    snout.add(f1, f2);
    group.add(snout);
  } else {
    const snoutGeo = new THREE.SphereGeometry(0.135, 24, 16);
    snoutGeo.scale(1.2, 0.78, 0.55);
    snout = new THREE.Mesh(snoutGeo, bellyMat);
    snout.position.set(0, headY - 0.09, 0.52);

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
      // Cute bunny buck teeth!
      const toothMat = getMaterial('tooth', () => createPlushieMaterial('#FFFFFF', null, false));
      const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.042, 0.015), toothMat);
      tooth.position.set(0, -0.055, 0.074);
      snout.add(tooth);
    }

    if (sid === 'miu') {
      // Cute cat whiskers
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

  // --- 8. Species-Specific Ears ---
  let leftEar: THREE.Mesh | null = null;
  let rightEar: THREE.Mesh | null = null;

  if (sid === 'bep') {
    const featherGeo = new THREE.CapsuleGeometry(0.045, 0.14, 8, 12);
    const f1 = new THREE.Mesh(featherGeo, bodyMat);
    f1.position.set(-0.04, 1.59, 0.02);
    f1.rotation.z = 0.28;
    const f2 = new THREE.Mesh(featherGeo, bodyMat);
    f2.position.set(0.05, 1.61, 0.0);
    f2.rotation.z = -0.22;
    group.add(f1, f2);
  } else if (sid !== 'com' && sid !== 'bu') {
    let earGeo: THREE.BufferGeometry;
    let earY = 1.46;
    let earX = 0.36;
    const earZ = -0.02;

    if (sid === 'mochi') {
      earGeo = new THREE.CapsuleGeometry(0.095, 0.36, 12, 16);
      earY = 1.64;
      earX = 0.24;
    } else if (sid === 'bo') {
      earGeo = new THREE.SphereGeometry(0.17, 20, 16);
      earGeo.scale(0.85, 1.48, 0.45);
      earY = 1.48;
      earX = 0.35;
    } else if (sid === 'miu') {
      earGeo = new THREE.SphereGeometry(0.16, 20, 16);
      earGeo.scale(0.92, 1.32, 0.48);
      earY = 1.46;
      earX = 0.34;
    } else if (sid === 'hatde') {
      earGeo = new THREE.SphereGeometry(0.11, 16, 12);
      earGeo.scale(0.9, 1.0, 0.5);
      earY = 1.34;
      earX = 0.46;
    } else {
      // Red Panda round ears
      earGeo = new THREE.SphereGeometry(0.16, 20, 14);
      earGeo.scale(1.05, 1.05, 0.52);
      earY = 1.44;
      earX = 0.42;
    }

    const leftEarMat = sid === 'miu' ? getMaterial('miuEarL', () => createPlushieMaterial('#FF922B', null, true)) : sid === 'bo' ? accentMat : bodyMat;
    const rightEarMat = sid === 'miu' ? getMaterial('miuEarR', () => createPlushieMaterial('#5C4033', null, true)) : sid === 'bo' ? accentMat : bodyMat;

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

    const innerEarMat = sid === 'bong'
      ? bellyMat
      : getMaterial('innerEarPink', () => createPlushieMaterial('#FFB3D9', null, false));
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

  // --- 9. Species-Specific Tails ---
  let tail: THREE.Mesh;
  if (sid === 'miu') {
    // Long graceful S-curve cat tail
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.34, -0.35),
      new THREE.Vector3(0.08, 0.48, -0.62),
      new THREE.Vector3(-0.06, 0.78, -0.68),
      new THREE.Vector3(0.02, 0.96, -0.58),
    ]);
    const catTailGeo = new THREE.TubeGeometry(curve, 20, 0.068, 12, false);
    tail = new THREE.Mesh(catTailGeo, accentMat);
    tail.castShadow = true;
    group.add(tail);
  } else if (sid === 'bong') {
    // Big fluffy striped Red Panda tail!
    const pandaTailGeo = new THREE.CapsuleGeometry(0.17, 0.42, 12, 18);
    tail = new THREE.Mesh(pandaTailGeo, bodyMat);
    tail.position.set(0, 0.38, -0.52);
    tail.rotation.x = -0.85;
    tail.castShadow = true;
    group.add(tail);

    const stripeMat = getMaterial('tailStripe', () => createPlushieMaterial('#5C1A1B', null, true));
    for (let i = 0; i < 3; i += 1) {
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.032, 8, 18), stripeMat);
      band.position.set(0, -0.14 + i * 0.14, 0);
      band.rotation.x = Math.PI / 2;
      tail.add(band);
    }
  } else if (sid === 'bu') {
    // Thick tapered Dino tail!
    const dinoTailGeo = new THREE.ConeGeometry(0.22, 0.65, 20);
    dinoTailGeo.rotateX(-Math.PI / 2);
    tail = new THREE.Mesh(dinoTailGeo, bodyMat);
    tail.position.set(0, 0.34, -0.56);
    tail.rotation.x = 0.25;
    tail.castShadow = true;
    group.add(tail);
  } else if (sid === 'mochi' || sid === 'bo') {
    // Fluffy round pompom tail
    const pomGeo = new THREE.SphereGeometry(0.14, 16, 14);
    tail = new THREE.Mesh(pomGeo, bellyMat);
    tail.position.set(0, 0.34, -0.39);
    tail.castShadow = true;
    group.add(tail);
  } else {
    const tailGeo = new THREE.CapsuleGeometry(0.095, 0.18, 8, 14);
    tail = new THREE.Mesh(tailGeo, accentMat);
    tail.position.set(0, 0.34, -0.38);
    tail.rotation.x = -0.6;
    tail.castShadow = true;
    group.add(tail);
  }

  // --- 10. Species-Specific Props (Capybara tangerine, Dino spine spikes) ---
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
      { y: 0.92, z: -0.46 },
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

  // --- 11. User-equipped Accessory Anchor ---
  const accessoryGroup = new THREE.Group();
  group.add(accessoryGroup);

  function createAccessoryMesh(accessory: string): THREE.Object3D | null {
    switch (accessory) {
      case 'crown': {
        const crown = new THREE.Group();
        const goldMat = new THREE.MeshPhysicalMaterial({ color: 0xffd43b, emissive: 0xffd43b, emissiveIntensity: 0.15, roughness: 0.35, metalness: 0.3 });
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.04, 10, 24), goldMat);
        ring.rotation.x = Math.PI / 2;
        crown.add(ring);
        for (let i = 0; i < 5; i += 1) {
          const a = (i / 5) * Math.PI * 2;
          const spike = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.15, 10), goldMat);
          spike.position.set(Math.cos(a) * 0.18, 0.09, Math.sin(a) * 0.18);
          crown.add(spike);
        }
        crown.position.set(0, headY + 0.54, 0.02);
        return crown;
      }
      case 'sunglasses': {
        const glasses = new THREE.Group();
        const frameMat = new THREE.MeshPhysicalMaterial({ color: 0x0f172a, roughness: 0.25 });
        const lensGeo = new THREE.BoxGeometry(0.24, 0.14, 0.04);
        const lLens = new THREE.Mesh(lensGeo, frameMat);
        lLens.position.set(-eyeX, eyeY, eyeZ + 0.05);
        const rLens = new THREE.Mesh(lensGeo, frameMat);
        rLens.position.set(eyeX, eyeY, eyeZ + 0.05);
        const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.03, 0.03), frameMat);
        bridge.position.set(0, eyeY + 0.02, eyeZ + 0.05);
        glasses.add(lLens, rLens, bridge);
        return glasses;
      }
      case 'headphones': {
        const hp = new THREE.Group();
        const bandMat = new THREE.MeshPhysicalMaterial({ color: 0x38bdf8, emissive: 0x38bdf8, emissiveIntensity: 0.15, roughness: 0.4 });
        const band = new THREE.Mesh(new THREE.TorusGeometry(0.58, 0.045, 12, 32, Math.PI), bandMat);
        band.position.set(0, headY, 0.0);
        const cupGeo = new THREE.CylinderGeometry(0.16, 0.16, 0.09, 20);
        cupGeo.rotateZ(Math.PI / 2);
        const lCup = new THREE.Mesh(cupGeo, bandMat);
        lCup.position.set(-0.59, headY, 0.02);
        const rCup = new THREE.Mesh(cupGeo, bandMat);
        rCup.position.set(0.59, headY, 0.02);
        hp.add(band, lCup, rCup);
        return hp;
      }
      case 'sprout': {
        const sprout = new THREE.Group();
        const leafMat = new THREE.MeshPhysicalMaterial({ color: 0x51cf66, emissive: 0x51cf66, emissiveIntensity: 0.15, roughness: 0.6 });
        const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.24, 8), leafMat);
        stem.position.set(0, headY + 0.62, 0);
        const leaf1 = new THREE.Mesh(new THREE.SphereGeometry(0.085, 12, 10), leafMat);
        leaf1.scale.set(1.5, 0.35, 0.8);
        leaf1.position.set(-0.09, headY + 0.74, 0);
        leaf1.rotation.z = 0.4;
        const leaf2 = leaf1.clone();
        leaf2.position.set(0.09, headY + 0.74, 0);
        leaf2.rotation.z = -0.4;
        sprout.add(stem, leaf1, leaf2);
        return sprout;
      }
      case 'ribbon': {
        const ribbon = new THREE.Group();
        const rMat = new THREE.MeshPhysicalMaterial({ color: 0xf472b6, emissive: 0xf472b6, emissiveIntensity: 0.18, roughness: 0.55 });
        const knot = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 10), rMat);
        knot.position.set(0.24, headY + 0.46, 0.22);
        const lLoop = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 10), rMat);
        lLoop.scale.set(1.4, 0.8, 0.5);
        lLoop.position.set(0.14, headY + 0.49, 0.22);
        const rLoop = lLoop.clone();
        rLoop.position.set(0.34, headY + 0.44, 0.22);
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
      baseY: headY + 0.68,
      speed: 3.5,
      phase: (i / 4) * Math.PI * 2,
      radius: 0.36,
    } satisfies StarUserData;
    dizzyStars.add(star);
  }
  group.add(dizzyStars);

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
    update: (timeSec: number, state: Plushie3DState) => {
      const { expression, speed, angularVel } = state;

      const isMoving = speed > 0.15;
      const walkPhase = timeSec * (4 + speed * 4.2);
      const bob = isMoving ? Math.abs(Math.sin(walkPhase)) * 0.08 : Math.sin(timeSec * 3.0) * 0.025;
      const waddle = isMoving ? Math.sin(walkPhase) * 0.11 : 0;

      group.rotation.z = waddle;
      head.position.y = headY + bob;
      torso.position.y = torsoY + bob * 0.7;
      belly.position.y = torsoY - 0.01 + bob * 0.7;
      if (snout) snout.position.y = (sid === 'com' ? headY - 0.04 : headY - 0.085) + bob;
      leftBlush.position.y = headY - 0.1 + bob;
      rightBlush.position.y = headY - 0.1 + bob;
      accessoryGroup.position.y = bob;

      const stride = isMoving ? Math.sin(walkPhase) * 0.13 : 0;
      leftFoot.position.z = 0.09 + stride;
      rightFoot.position.z = 0.09 - stride;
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
      leftEye.position.y = eyeY + bob;
      rightEye.position.y = eyeY + bob;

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
    dispose: () => {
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
