export type BonkimalsSpeciesId =
  | 'bo'
  | 'miu'
  | 'mochi'
  | 'bep'
  | 'com'
  | 'bong'
  | 'hatde'
  | 'bu'
  | 'bang'
  | 'suong'
  | 'gai'
  | 'bot'
  | 'li'
  | 'mai';

export interface SpeciesVisualDefaults {
  id: BonkimalsSpeciesId;
  defaultBaseHex: string;
  accentHex: string;
  noseHex: string;
  eyeTiltY: number;
  eyeSocketCenter: [number, number, number];
  eyeScale: [number, number, number];
  noseCenter: [number, number, number];
  noseScale: [number, number, number];
  halfLidded: boolean;
  crownHeight: number;
}

export interface SculptMeshData {
  positions: Float32Array;
  normals: Float32Array;
  colors: Float32Array;
  indices: Uint32Array;
}

// Bounding volume for Surface Nets grid covering ears up to y=2.04 and tails to z=-0.74
const MIN_X = -0.76;
const MAX_X = 0.76;
const MIN_Y = -0.04;
const MAX_Y = 2.08;
const MIN_Z = -0.76;
const MAX_Z = 0.62;

const NX = 72;
const NY = 98;
const NZ = 66;

const DX = (MAX_X - MIN_X) / (NX - 1);
const DY = (MAX_Y - MIN_Y) / (NY - 1);
const DZ = (MAX_Z - MIN_Z) / (NZ - 1);

export const SPECIES_VISUAL_DEFAULTS: Record<BonkimalsSpeciesId, SpeciesVisualDefaults> = {
  bo: {
    id: 'bo',
    defaultBaseHex: '#E59A4C',
    accentHex: '#8B5E3C',
    noseHex: '#121216',
    eyeTiltY: 0.22,
    eyeSocketCenter: [0.162, 1.045, 0.415],
    eyeScale: [0.92, 1.12, 0.52],
    noseCenter: [0, 0.935, 0.525],
    noseScale: [1.25, 0.85, 0.78],
    halfLidded: false,
    crownHeight: 1.48,
  },
  miu: {
    id: 'miu',
    defaultBaseHex: '#F7E3CE',
    accentHex: '#FF922B',
    noseHex: '#FF85A1',
    eyeTiltY: 0.22,
    eyeSocketCenter: [0.168, 1.045, 0.405],
    eyeScale: [0.96, 1.12, 0.50],
    noseCenter: [0, 0.935, 0.485],
    noseScale: [1.05, 0.78, 0.72],
    halfLidded: false,
    crownHeight: 1.44,
  },
  mochi: {
    id: 'mochi',
    defaultBaseHex: '#FFFDFB',
    accentHex: '#FFB3D9',
    noseHex: '#FF85A1',
    eyeTiltY: 0.20,
    eyeSocketCenter: [0.158, 1.05, 0.395],
    eyeScale: [0.95, 1.16, 0.52],
    noseCenter: [0, 0.935, 0.47],
    noseScale: [1.05, 0.78, 0.72],
    halfLidded: false,
    crownHeight: 1.46,
  },
  bep: {
    id: 'bep',
    defaultBaseHex: '#FFD43B',
    accentHex: '#FF922B',
    noseHex: '#FF922B',
    eyeTiltY: 0.24,
    eyeSocketCenter: [0.17, 1.055, 0.385],
    eyeScale: [0.92, 1.08, 0.50],
    noseCenter: [0, 0.945, 0.455],
    noseScale: [2.25, 0.92, 1.85],
    halfLidded: false,
    crownHeight: 1.47,
  },
  com: {
    id: 'com',
    defaultBaseHex: '#51CF66',
    accentHex: '#D8F5A2',
    noseHex: '#2B8A3E',
    eyeTiltY: 0.16,
    eyeSocketCenter: [0.225, 1.295, 0.215],
    eyeScale: [1.14, 1.14, 0.78],
    noseCenter: [0, 1.00, 0.415],
    noseScale: [0.55, 0.35, 0.4],
    halfLidded: false,
    crownHeight: 1.38,
  },
  bong: {
    id: 'bong',
    defaultBaseHex: '#E06D4C',
    accentHex: '#5C1A1B',
    noseHex: '#18181B',
    eyeTiltY: 0.22,
    eyeSocketCenter: [0.166, 1.045, 0.40],
    eyeScale: [0.92, 1.10, 0.52],
    noseCenter: [0, 0.93, 0.485],
    noseScale: [1.15, 0.82, 0.75],
    halfLidded: false,
    crownHeight: 1.45,
  },
  hatde: {
    id: 'hatde',
    defaultBaseHex: '#B8956A',
    accentHex: '#7A5B3E',
    noseHex: '#261C15',
    eyeTiltY: 0.26,
    eyeSocketCenter: [0.195, 1.085, 0.355],
    eyeScale: [0.96, 0.86, 0.52],
    noseCenter: [0, 0.985, 0.545],
    noseScale: [1.35, 0.95, 0.85],
    halfLidded: true,
    crownHeight: 1.39,
  },
  bu: {
    id: 'bu',
    defaultBaseHex: '#68B5FA',
    accentHex: '#228BE6',
    noseHex: '#1D4ED8',
    eyeTiltY: 0.24,
    eyeSocketCenter: [0.175, 1.06, 0.395],
    eyeScale: [0.95, 1.12, 0.52],
    noseCenter: [0, 0.965, 0.485],
    noseScale: [0.85, 0.55, 0.55],
    halfLidded: false,
    crownHeight: 1.46,
  },
  bang: {
    id: 'bang',
    defaultBaseHex: '#72C7E5',
    accentHex: '#315A7D',
    noseHex: '#F4A340',
    eyeTiltY: 0.20,
    eyeSocketCenter: [0.16, 1.05, 0.40],
    eyeScale: [0.94, 1.10, 0.52],
    noseCenter: [0, 0.925, 0.49],
    noseScale: [1.65, 0.78, 1.05],
    halfLidded: false,
    crownHeight: 1.50,
  },
  suong: {
    id: 'suong',
    defaultBaseHex: '#D9E5F0',
    accentHex: '#8198B0',
    noseHex: '#35465C',
    eyeTiltY: 0.23,
    eyeSocketCenter: [0.17, 1.05, 0.40],
    eyeScale: [0.94, 1.10, 0.54],
    noseCenter: [0, 0.925, 0.52],
    noseScale: [1.0, 0.78, 0.72],
    halfLidded: false,
    crownHeight: 1.72,
  },
  gai: {
    id: 'gai',
    defaultBaseHex: '#D8B182',
    accentHex: '#6B4E3D',
    noseHex: '#362217',
    eyeTiltY: 0.20,
    eyeSocketCenter: [0.16, 1.04, 0.39],
    eyeScale: [0.94, 1.08, 0.52],
    noseCenter: [0, 0.925, 0.49],
    noseScale: [0.95, 0.70, 0.66],
    halfLidded: false,
    crownHeight: 1.56,
  },
  bot: {
    id: 'bot',
    defaultBaseHex: '#CFEAF0',
    accentHex: '#5795A5',
    noseHex: '#233F49',
    eyeTiltY: 0.18,
    eyeSocketCenter: [0.16, 1.02, 0.42],
    eyeScale: [1.02, 1.08, 0.54],
    noseCenter: [0, 0.91, 0.52],
    noseScale: [0.95, 0.72, 0.70],
    halfLidded: false,
    crownHeight: 1.43,
  },
  li: {
    id: 'li',
    defaultBaseHex: '#9A674A',
    accentHex: '#F0D1A8',
    noseHex: '#35241B',
    eyeTiltY: 0.22,
    eyeSocketCenter: [0.165, 1.04, 0.40],
    eyeScale: [0.96, 1.10, 0.54],
    noseCenter: [0, 0.92, 0.52],
    noseScale: [1.0, 0.75, 0.72],
    halfLidded: false,
    crownHeight: 1.48,
  },
  mai: {
    id: 'mai',
    defaultBaseHex: '#6FBC9A',
    accentHex: '#3D7058',
    noseHex: '#345A49',
    eyeTiltY: 0.18,
    eyeSocketCenter: [0.16, 1.04, 0.37],
    eyeScale: [0.96, 1.08, 0.52],
    noseCenter: [0, 0.92, 0.48],
    noseScale: [0.80, 0.62, 0.56],
    halfLidded: false,
    crownHeight: 1.48,
  },
};

export function resolveSpeciesId(id: string): BonkimalsSpeciesId {
  if (id in SPECIES_VISUAL_DEFAULTS) {
    return id as BonkimalsSpeciesId;
  }
  return 'bo';
}

function smin(a: number, b: number, k: number): number {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - 0.25 * k * h * h;
}

function smax(a: number, b: number, k: number): number {
  return -smin(-a, -b, k);
}

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

function srgbChannelToLinear(c: number): number {
  if (c <= 0.04045) return c / 12.92;
  return Math.pow((c + 0.055) / 1.055, 2.4);
}

export function hexToLinearRgb(hex: string): [number, number, number] {
  const clean = hex.trim().replace(/^#/, '');
  const full = clean.length === 3
    ? clean.split('').map((ch) => ch + ch).join('')
    : clean.padEnd(6, '0').slice(0, 6);
  const num = parseInt(full, 16);
  const r = srgbChannelToLinear(((num >> 16) & 255) / 255);
  const g = srgbChannelToLinear(((num >> 8) & 255) / 255);
  const b = srgbChannelToLinear((num & 255) / 255);
  return [r, g, b];
}

function lerpRgb(
  dst: [number, number, number],
  target: readonly [number, number, number],
  t: number,
): void {
  const a = clamp01(t);
  dst[0] += (target[0] - dst[0]) * a;
  dst[1] += (target[1] - dst[1]) * a;
  dst[2] += (target[2] - dst[2]) * a;
}

function sdEllipsoid(
  px: number,
  py: number,
  pz: number,
  cx: number,
  cy: number,
  cz: number,
  rx: number,
  ry: number,
  rz: number,
): number {
  const x = (px - cx) / rx;
  const y = (py - cy) / ry;
  const z = (pz - cz) / rz;
  const k0 = Math.sqrt(x * x + y * y + z * z);
  if (k0 < 1e-6) return -Math.min(rx, ry, rz);
  const k1 = Math.sqrt((x / rx) * (x / rx) + (y / ry) * (y / ry) + (z / rz) * (z / rz));
  return (k0 * (k0 - 1)) / Math.max(1e-6, k1);
}

function sdTaperedCapsule(
  px: number,
  py: number,
  pz: number,
  ax: number,
  ay: number,
  az: number,
  bx: number,
  by: number,
  bz: number,
  r1: number,
  r2: number,
): number {
  const pax = px - ax;
  const pay = py - ay;
  const paz = pz - az;
  const bax = bx - ax;
  const bay = by - ay;
  const baz = bz - az;
  const lenSq = bax * bax + bay * bay + baz * baz;
  const h = clamp01((pax * bax + pay * bay + paz * baz) / lenSq);
  const dx = pax - bax * h;
  const dy = pay - bay * h;
  const dz = paz - baz * h;
  return Math.sqrt(dx * dx + dy * dy + dz * dz) - (r1 + (r2 - r1) * h);
}

/**
 * Watertight Organic Smooth-Minimum SDF for all Bonkimals plushie species.
 */
export function evaluateSpeciesSDF(speciesId: BonkimalsSpeciesId, x: number, y: number, z: number): number {
  const ax = Math.abs(x);

  // 1. Plump Chibi Torso
  const torsoRx =
    speciesId === 'hatde' || speciesId === 'bot'
      ? 0.38
      : speciesId === 'com' || speciesId === 'gai' || speciesId === 'mai'
        ? 0.36
        : speciesId === 'li'
          ? 0.33
          : 0.34;
  const dTorso = sdTaperedCapsule(x, y, z, 0, 0.37, 0.02, 0, 0.69, 0.0, torsoRx, 0.28);

  // 2. Two Distinct Short Legs + Clean Inner Separation + Toe Clefts
  const dLegs = sdTaperedCapsule(ax, y, z, 0.175, 0.075, 0.03, 0.17, 0.37, 0.02, 0.128, 0.138);
  let dBody = smin(dTorso, dLegs, 0.048);
  if (y < 0.28) {
    const dGap = sdEllipsoid(x, y, z, 0, 0.10, 0.02, 0.062, 0.145, 0.18);
    dBody = smax(dBody, -dGap, 0.015);
  }
  dBody = smax(dBody, 0.015 - y, 0.018);
  if (y > 0.018 && y < 0.085 && z > 0.105) {
    const dToeCleft = sdTaperedCapsule(ax, y, z, 0.175, 0.025, 0.125, 0.175, 0.068, 0.16, 0.012, 0.007);
    dBody = smax(dBody, -dToeCleft, 0.008);
  }

  // 3. Chubby Curved Plushie Arms / Wings in cozy hug-pose
  if (speciesId === 'bep' || speciesId === 'bang' || speciesId === 'bot') {
    const dWing = sdTaperedCapsule(ax, y, z, 0.25, 0.63, 0.01, 0.50, 0.42, -0.02, 0.128, 0.082);
    dBody = smin(dBody, dWing, 0.06);
  } else {
    const dUpperArm = sdTaperedCapsule(ax, y, z, 0.25, 0.63, 0.01, 0.42, 0.50, 0.05, 0.126, 0.120);
    const dForeArm = sdTaperedCapsule(ax, y, z, 0.42, 0.50, 0.05, 0.47, 0.35, 0.12, 0.120, 0.110);
    const dArm = smin(dUpperArm, dForeArm, 0.038);
    dBody = smin(dBody, dArm, 0.055);
  }

  // 4. Species Head, Cheeks & Muzzle
  let dHead: number;
  if (speciesId === 'com') {
    const dSkull = sdEllipsoid(x, y, z, 0, 0.99, 0.01, 0.495, 0.355, 0.415);
    const dEyeDome = sdEllipsoid(ax, y, z, 0.225, 1.29, 0.09, 0.145, 0.145, 0.145);
    dHead = smin(dSkull, dEyeDome, 0.055);
  } else if (speciesId === 'bang') {
    const dSkull = sdEllipsoid(x, y, z, 0, 1.03, 0.0, 0.425, 0.385, 0.39);
    const dCheeks = sdEllipsoid(ax, y, z, 0.19, 0.92, 0.08, 0.22, 0.18, 0.24);
    dHead = smin(dSkull, dCheeks, 0.07);
  } else if (speciesId === 'suong') {
    const dSkull = sdEllipsoid(x, y, z, 0, 1.05, 0.0, 0.43, 0.39, 0.405);
    const dCheeks = sdEllipsoid(ax, y, z, 0.19, 0.94, 0.07, 0.24, 0.19, 0.24);
    dHead = smin(dSkull, dCheeks, 0.07);
  } else if (speciesId === 'gai') {
    const dSkull = sdEllipsoid(x, y, z, 0, 1.04, 0.0, 0.445, 0.40, 0.415);
    const dCheeks = sdEllipsoid(ax, y, z, 0.20, 0.92, 0.07, 0.24, 0.19, 0.24);
    dHead = smin(dSkull, dCheeks, 0.07);
  } else if (speciesId === 'bot') {
    const dSkull = sdEllipsoid(x, y, z, 0, 1.00, 0.0, 0.45, 0.36, 0.40);
    const dMuzzle = sdEllipsoid(x, y, z, 0, 0.91, 0.31, 0.22, 0.15, 0.19);
    dHead = smin(dSkull, dMuzzle, 0.06);
  } else if (speciesId === 'li') {
    const dSkull = sdEllipsoid(x, y, z, 0, 1.04, 0.0, 0.435, 0.39, 0.41);
    const dCheeks = sdEllipsoid(ax, y, z, 0.19, 0.93, 0.08, 0.24, 0.19, 0.24);
    dHead = smin(dSkull, dCheeks, 0.07);
  } else if (speciesId === 'mai') {
    const dSkull = sdEllipsoid(x, y, z, 0, 1.00, 0.04, 0.405, 0.355, 0.38);
    const dCheeks = sdEllipsoid(ax, y, z, 0.18, 0.91, 0.10, 0.22, 0.17, 0.22);
    dHead = smin(dSkull, dCheeks, 0.06);
  } else if (speciesId === 'hatde') {
    const dSkull = sdEllipsoid(x, y, z, 0, 1.03, -0.03, 0.41, 0.38, 0.42);
    const dBoxSnout = sdTaperedCapsule(x, y, z, 0, 1.00, 0.05, 0, 0.99, 0.36, 0.27, 0.22);
    dHead = smin(dSkull, dBoxSnout, 0.07);
  } else if (speciesId === 'bep') {
    const dSkull = sdEllipsoid(x, y, z, 0, 1.06, 0.0, 0.445, 0.405, 0.415);
    const dCheeks = sdEllipsoid(ax, y, z, 0.19, 0.93, 0.04, 0.23, 0.185, 0.24);
    dHead = smin(dSkull, dCheeks, 0.075);
  } else {
    const skullRx = speciesId === 'miu' || speciesId === 'bong' ? 0.475 : 0.465;
    const dSkull = sdEllipsoid(x, y, z, 0, 1.07, 0.0, skullRx, 0.415, 0.425);
    const dCheeks = sdEllipsoid(ax, y, z, 0.21, 0.94, 0.05, 0.26, 0.205, 0.26);
    dHead = smin(dSkull, dCheeks, 0.075);

    if (speciesId === 'bo' || speciesId === 'bong' || speciesId === 'miu') {
      const dRuffUpper = sdTaperedCapsule(ax, y, z, 0.37, 0.955, 0.02, 0.49, 0.94, 0.02, 0.072, 0.022);
      const dRuffLower = sdTaperedCapsule(ax, y, z, 0.36, 0.895, 0.02, 0.46, 0.875, 0.02, 0.065, 0.02);
      dHead = smin(dHead, dRuffUpper, 0.035);
      dHead = smin(dHead, dRuffLower, 0.035);
    }
  }
  dBody = smin(dBody, dHead, 0.06);

  // Muzzle (for non-Capybara, non-Frog, non-Duck)
  if (speciesId === 'bo') {
    const dMuzzle = sdEllipsoid(x, y, z, 0, 0.905, 0.355, 0.205, 0.145, 0.185);
    dBody = smin(dBody, dMuzzle, 0.065);
  } else if (speciesId === 'miu' || speciesId === 'mochi' || speciesId === 'bong') {
    const dMuzzle = sdEllipsoid(x, y, z, 0, 0.91, 0.33, 0.18, 0.125, 0.16);
    dBody = smin(dBody, dMuzzle, 0.06);
  } else if (speciesId === 'bu') {
    const dMuzzle = sdEllipsoid(x, y, z, 0, 0.93, 0.34, 0.22, 0.145, 0.185);
    dBody = smin(dBody, dMuzzle, 0.06);
  }

  // Eye socket recesses
  const spec = SPECIES_VISUAL_DEFAULTS[speciesId];
  const [ex, ey, ez] = spec.eyeSocketCenter;
  if (z > 0.12 && y > 0.92 && y < 1.38) {
    const dSocket = sdEllipsoid(ax, y, z, ex, ey, ez, 0.076, 0.082, 0.060);
    dBody = smax(dBody, -dSocket, 0.018);
  }

  // Chest fur tufts on Corgi & Red Panda
  if (speciesId === 'bo' || speciesId === 'bong') {
    const dTuftCenter = sdTaperedCapsule(x, y, z, 0, 0.69, 0.29, 0, 0.61, 0.34, 0.062, 0.028);
    const dTuftSide = sdTaperedCapsule(ax, y, z, 0.082, 0.70, 0.28, 0.086, 0.64, 0.325, 0.052, 0.024);
    dBody = smin(dBody, smin(dTuftCenter, dTuftSide, 0.025), 0.022);
  }

  // 5. Ears / Crown Features
  if (speciesId === 'bo') {
    const earZ = (z + 0.02) * 1.42 - 0.02;
    const dEarOuter = sdTaperedCapsule(ax, y, earZ, 0.235, 1.30, -0.02, 0.385, 1.69, -0.04, 0.175, 0.102);
    const dEarHollow = sdTaperedCapsule(ax, y, z, 0.235, 1.37, 0.095, 0.365, 1.63, 0.06, 0.102, 0.048);
    let dEar = y > 1.24 ? smax(dEarOuter, -dEarHollow, 0.025) : dEarOuter;
    const dEarTuft = sdEllipsoid(ax, y, z, 0.195, 1.39, 0.04, 0.055, 0.045, 0.045);
    dEar = smin(dEar, dEarTuft, 0.022);
    dBody = smin(dBody, dEar, 0.055);
  } else if (speciesId === 'miu') {
    const earZ = (z + 0.01) * 1.45 - 0.01;
    const dEarOuter = sdTaperedCapsule(ax, y, earZ, 0.24, 1.30, -0.02, 0.365, 1.67, -0.04, 0.145, 0.036);
    const dEarHollow = sdTaperedCapsule(ax, y, z, 0.24, 1.36, 0.085, 0.34, 1.59, 0.05, 0.085, 0.022);
    const dEar = y > 1.25 ? smax(dEarOuter, -dEarHollow, 0.02) : dEarOuter;
    dBody = smin(dBody, dEar, 0.045);
  } else if (speciesId === 'mochi') {
    const earZ = (z + 0.02) * 1.35 - 0.02;
    const dEarOuter = sdTaperedCapsule(ax, y, earZ, 0.175, 1.36, -0.03, 0.235, 1.94, -0.05, 0.118, 0.074);
    const dEarHollow = sdTaperedCapsule(ax, y, z, 0.178, 1.45, 0.075, 0.228, 1.85, 0.055, 0.065, 0.038);
    const dEar = y > 1.32 ? smax(dEarOuter, -dEarHollow, 0.02) : dEarOuter;
    dBody = smin(dBody, dEar, 0.05);
  } else if (speciesId === 'bep') {
    // Duckling cute top head feather tufts
    const dTuft1 = sdTaperedCapsule(x, y, z, -0.02, 1.44, 0.0, -0.09, 1.63, -0.04, 0.055, 0.024);
    const dTuft2 = sdTaperedCapsule(x, y, z, 0.03, 1.44, 0.02, 0.11, 1.60, 0.01, 0.05, 0.022);
    dBody = smin(dBody, smin(dTuft1, dTuft2, 0.02), 0.03);
  } else if (speciesId === 'bong') {
    // Round fluffy red panda ears
    const earZ = (z + 0.02) * 1.45 - 0.02;
    const dEarOuter = sdEllipsoid(ax, y, earZ, 0.34, 1.39, -0.02, 0.145, 0.145, 0.11);
    const dEarHollow = sdEllipsoid(ax, y, z, 0.33, 1.39, 0.09, 0.085, 0.085, 0.06);
    const dEar = smax(dEarOuter, -dEarHollow, 0.02);
    dBody = smin(dBody, dEar, 0.045);
  } else if (speciesId === 'hatde') {
    // Small rounded side capybara ears
    const dEar = sdEllipsoid(ax, y, z, 0.34, 1.32, -0.08, 0.095, 0.095, 0.06);
    dBody = smin(dBody, dEar, 0.035);
  } else if (speciesId === 'bu') {
    // Rounded felt dorsal spikes along head, neck, back & tail
    const spikeCenters: Array<[number, number, number]> = [
      [1.46, -0.16, 0.072],
      [1.24, -0.40, 0.082],
      [0.92, -0.37, 0.082],
      [0.64, -0.35, 0.082],
      [0.40, -0.47, 0.075],
    ];
    for (let i = 0; i < spikeCenters.length; i += 1) {
      const [sy, sz, sr] = spikeCenters[i];
      const dSpike = sdEllipsoid(x, y, z, 0, sy, sz, sr * 0.65, sr * 1.05, sr * 1.35);
      dBody = smin(dBody, dSpike, 0.022);
    }
  } else if (speciesId === 'suong') {
    const dEar = sdTaperedCapsule(ax, y, z, 0.22, 1.28, -0.01, 0.31, 1.70, -0.04, 0.13, 0.025);
    dBody = smin(dBody, dEar, 0.045);
  } else if (speciesId === 'gai') {
    for (const [sy, sz, sr] of [[1.38, -0.16, 0.09], [1.19, -0.28, 0.10], [0.98, -0.32, 0.10], [0.76, -0.30, 0.095], [0.56, -0.25, 0.08]] as const) {
      const dQuill = sdEllipsoid(x, y, z, 0, sy, sz, sr * 0.7, sr, sr * 1.25);
      dBody = smin(dBody, dQuill, 0.018);
    }
  } else if (speciesId === 'li') {
    const dEar = sdEllipsoid(ax, y, z, 0.31, 1.32, -0.04, 0.095, 0.10, 0.065);
    dBody = smin(dBody, dEar, 0.035);
  } else if (speciesId === 'mai') {
    const dShell = sdEllipsoid(x, y, z, 0, 0.57, -0.12, 0.39, 0.28, 0.38);
    dBody = smin(dBody, dShell, 0.04);
  } else if (speciesId === 'bang') {
    const dCrest = sdTaperedCapsule(x, y, z, -0.015, 1.40, 0.0, 0.055, 1.55, -0.03, 0.05, 0.024);
    dBody = smin(dBody, dCrest, 0.025);
  }

  // 6. Tails
  if (speciesId === 'miu') {
    const t1 = sdTaperedCapsule(x, y, z, 0, 0.32, -0.30, 0.09, 0.56, -0.52, 0.072, 0.062);
    const t2 = sdTaperedCapsule(x, y, z, 0.09, 0.56, -0.52, -0.03, 0.88, -0.56, 0.062, 0.056);
    const t3 = sdTaperedCapsule(x, y, z, -0.03, 0.88, -0.56, 0.03, 1.04, -0.49, 0.056, 0.048);
    dBody = smin(dBody, smin(t1, smin(t2, t3, 0.04), 0.04), 0.045);
  } else if (speciesId === 'bong') {
    const dTail = sdTaperedCapsule(x, y, z, 0, 0.34, -0.28, 0, 0.52, -0.63, 0.135, 0.16);
    dBody = smin(dBody, dTail, 0.05);
  } else if (speciesId === 'bu') {
    const dTail = sdTaperedCapsule(x, y, z, 0, 0.35, -0.24, 0, 0.25, -0.67, 0.20, 0.085);
    dBody = smin(dBody, dTail, 0.055);
  } else if (speciesId === 'suong') {
    const dTailBase = sdTaperedCapsule(x, y, z, 0, 0.34, -0.28, 0.04, 0.43, -0.50, 0.16, 0.18);
    const dTailTip = sdEllipsoid(x, y, z, 0.04, 0.48, -0.57, 0.18, 0.18, 0.20);
    dBody = smin(dBody, smin(dTailBase, dTailTip, 0.08), 0.06);
  } else if (speciesId === 'li') {
    const dTail = sdTaperedCapsule(x, y, z, 0, 0.32, -0.28, 0, 0.24, -0.63, 0.12, 0.075);
    dBody = smin(dBody, dTail, 0.05);
  } else if (speciesId === 'hatde' || speciesId === 'com' || speciesId === 'mai') {
    const dTail = sdEllipsoid(x, y, z, 0, 0.32, -0.30, 0.08, 0.075, 0.08);
    dBody = smin(dBody, dTail, 0.035);
  } else {
    // Cute pom tail (bo, mochi, bep)
    const dTail = sdEllipsoid(x, y, z, 0, 0.34, -0.33, 0.105, 0.105, 0.115);
    dBody = smin(dBody, dTail, 0.045);
  }

  return dBody;
}

export function evaluateSpeciesGradient(
  speciesId: BonkimalsSpeciesId,
  x: number,
  y: number,
  z: number,
): [number, number, number] {
  const eps = 0.0035;
  const gx = evaluateSpeciesSDF(speciesId, x + eps, y, z) - evaluateSpeciesSDF(speciesId, x - eps, y, z);
  const gy = evaluateSpeciesSDF(speciesId, x, y + eps, z) - evaluateSpeciesSDF(speciesId, x, y - eps, z);
  const gz = evaluateSpeciesSDF(speciesId, x, y, z + eps) - evaluateSpeciesSDF(speciesId, x, y, z - eps);
  const len = Math.hypot(gx, gy, gz) || 1;
  return [gx / len, gy / len, gz / len];
}

function evaluateSDFCreviceAO(
  speciesId: BonkimalsSpeciesId,
  x: number,
  y: number,
  z: number,
  nx: number,
  ny: number,
  nz: number,
): number {
  const d1 = evaluateSpeciesSDF(speciesId, x + nx * 0.045, y + ny * 0.045, z + nz * 0.045);
  const d2 = evaluateSpeciesSDF(speciesId, x + nx * 0.105, y + ny * 0.105, z + nz * 0.105);
  const occ1 = clamp01(d1 / 0.045);
  const occ2 = clamp01(d2 / 0.105);
  return 0.78 + 0.22 * (occ1 * 0.6 + occ2 * 0.4);
}

export function projectPointOntoSpeciesSurface(
  speciesId: BonkimalsSpeciesId,
  px: number,
  py: number,
  pz: number,
  offset = 0,
): [number, number, number] {
  let x = px;
  let y = py;
  let z = pz;
  for (let i = 0; i < 6; i += 1) {
    const d = evaluateSpeciesSDF(speciesId, x, y, z) - offset;
    const [nx, ny, nz] = evaluateSpeciesGradient(speciesId, x, y, z);
    x -= d * nx;
    y -= d * ny;
    z -= d * nz;
  }
  return [x, y, z];
}

const COL_WHITE = hexToLinearRgb('#FFFFFF');
const COL_CREAM = hexToLinearRgb('#FFF1D4');
const COL_CAPY_BELLY = hexToLinearRgb('#EBD3B0');
const COL_EAR_PINK = hexToLinearRgb('#F3AAC0');
const COL_EAR_TUFT = hexToLinearRgb('#FCE0E8');
const COL_CHEEK_BLUSH = hexToLinearRgb('#F58B94');
const COL_ORANGE_PATCH = hexToLinearRgb('#F59F00');
const COL_CHOCO_PATCH = hexToLinearRgb('#5C4033');
const COL_PANDA_DARK = hexToLinearRgb('#4A1F1A');
const COL_LIME_CREAM = hexToLinearRgb('#D8F5A2');
const COL_CAPY_DARK = hexToLinearRgb('#6E4E33');
const COL_DINO_CREAM = hexToLinearRgb('#D0EBFF');
const COL_DINO_SPIKE = hexToLinearRgb('#228BE6');
const COL_ORANGE_PAW = hexToLinearRgb('#FF922B');
const COL_PENGUIN_DARK = hexToLinearRgb('#315A7D');
const COL_FOX_WHITE = hexToLinearRgb('#F7FAFC');
const COL_HEDGEHOG_CREAM = hexToLinearRgb('#F1DFC7');
const COL_SEAL_SHADE = hexToLinearRgb('#5795A5');
const COL_OTTER_CREAM = hexToLinearRgb('#F0D1A8');
const COL_TURTLE_BELLY = hexToLinearRgb('#D8C99A');
const COL_TURTLE_SHELL = hexToLinearRgb('#3D7058');

export function computeSpeciesVertexColor(
  speciesId: BonkimalsSpeciesId,
  x: number,
  y: number,
  z: number,
  ao: number,
  baseHex: string,
): [number, number, number] {
  const col = hexToLinearRgb(baseHex);
  const ax = Math.abs(x);

  if (speciesId === 'bo') {
    const scallopWave = Math.cos(ax * 38) * 0.025;
    const chestTop = 0.725 + scallopWave * (1 - smoothstep(0.12, 0.25, ax));
    const bellyMask =
      (1 - smoothstep(0.215, 0.265, ax)) *
      smoothstep(0.14, 0.21, y) *
      (1 - smoothstep(chestTop - 0.025, chestTop + 0.025, y)) *
      smoothstep(0.08, 0.18, z);
    lerpRgb(col, COL_WHITE, bellyMask);

    const lowerCheekLimit = 0.96 - 0.032 * Math.sin(clamp01(ax / 0.36) * Math.PI);
    const muzzleMask =
      (1 - smoothstep(lowerCheekLimit - 0.028, lowerCheekLimit + 0.028, y)) *
      smoothstep(0.73, 0.79, y) *
      smoothstep(0.05, 0.19, z);
    const blazeWidth = 0.064 * (1 - smoothstep(1.06, 1.32, y) * 0.42);
    const blazeMask =
      (1 - smoothstep(blazeWidth - 0.016, blazeWidth + 0.016, ax)) *
      smoothstep(0.90, 0.96, y) *
      (1 - smoothstep(1.26, 1.34, y)) *
      smoothstep(0.24, 0.34, z);
    lerpRgb(col, COL_WHITE, clamp01(Math.max(muzzleMask, blazeMask)));

    const browDist = Math.hypot((ax - 0.165) / 0.050, (y - 1.21) / 0.034);
    lerpRgb(col, COL_CREAM, (1 - smoothstep(0.75, 1.12, browDist)) * smoothstep(0.25, 0.34, z));

    const earMask =
      smoothstep(1.34, 1.41, y) *
      smoothstep(-0.01, 0.025, z) *
      smoothstep(0.20, 0.25, ax) *
      (1 - smoothstep(0.38, 0.43, ax));
    lerpRgb(col, COL_EAR_PINK, earMask);

    const tuftDist = Math.hypot((ax - 0.195) / 0.06, (y - 1.39) / 0.05);
    lerpRgb(col, COL_EAR_TUFT, (1 - smoothstep(0.6, 1.1, tuftDist)) * smoothstep(0.0, 0.03, z));

    const blushDist = Math.hypot((ax - 0.275) / 0.068, (y - 0.91) / 0.042);
    lerpRgb(col, COL_CHEEK_BLUSH, (1 - smoothstep(0.65, 1.15, blushDist)) * smoothstep(0.22, 0.32, z) * 0.42);

    const handTipMask = 1 - smoothstep(0.095, 0.135, Math.hypot(ax - 0.47, y - 0.35, z - 0.12));
    const footTipMask = (1 - smoothstep(0.05, 0.10, y)) * smoothstep(0.04, 0.11, z);
    lerpRgb(col, COL_WHITE, clamp01(Math.max(handTipMask, footTipMask)) * 0.85);
  } else if (speciesId === 'miu') {
    // Calico patches (left crown orange, right crown chocolate, belly cream, pink inner ears)
    const leftOrangePatch = 1 - smoothstep(0.22, 0.32, Math.hypot(x + 0.22, y - 1.34, z));
    lerpRgb(col, COL_ORANGE_PATCH, leftOrangePatch);
    const rightDarkPatch = 1 - smoothstep(0.20, 0.30, Math.hypot(x - 0.24, y - 1.34, z));
    lerpRgb(col, COL_CHOCO_PATCH, rightDarkPatch);
    const tailTipMask = smoothstep(0.76, 0.92, y) * (1 - smoothstep(-0.42, -0.35, z));
    lerpRgb(col, COL_CHOCO_PATCH, tailTipMask);

    const bellyMask =
      (1 - smoothstep(0.21, 0.26, ax)) *
      smoothstep(0.15, 0.22, y) *
      (1 - smoothstep(0.63, 0.69, y)) *
      smoothstep(0.08, 0.19, z);
    lerpRgb(col, COL_WHITE, bellyMask);

    const earMask =
      smoothstep(1.33, 1.39, y) *
      smoothstep(0.0, 0.04, z) *
      smoothstep(0.20, 0.24, ax) *
      (1 - smoothstep(0.35, 0.40, ax));
    lerpRgb(col, COL_EAR_PINK, earMask);

    const handTipMask = 1 - smoothstep(0.095, 0.135, Math.hypot(ax - 0.47, y - 0.35, z - 0.12));
    lerpRgb(col, COL_WHITE, handTipMask * 0.85);

    const blushDist = Math.hypot((ax - 0.27) / 0.068, (y - 0.92) / 0.042);
    lerpRgb(col, COL_CHEEK_BLUSH, (1 - smoothstep(0.65, 1.15, blushDist)) * smoothstep(0.22, 0.32, z) * 0.45);
  } else if (speciesId === 'mochi') {
    const bellyMask =
      (1 - smoothstep(0.21, 0.26, ax)) *
      smoothstep(0.15, 0.23, y) *
      (1 - smoothstep(0.61, 0.67, y)) *
      smoothstep(0.08, 0.19, z);
    lerpRgb(col, COL_EAR_PINK, bellyMask * 0.55);

    const earInnerMask =
      smoothstep(1.42, 1.49, y) *
      smoothstep(0.0, 0.045, z) *
      smoothstep(0.13, 0.165, ax) *
      (1 - smoothstep(0.23, 0.27, ax));
    lerpRgb(col, COL_EAR_PINK, earInnerMask);

    const handTipMask = 1 - smoothstep(0.095, 0.135, Math.hypot(ax - 0.47, y - 0.35, z - 0.12));
    lerpRgb(col, COL_EAR_PINK, handTipMask * 0.65);

    const blushDist = Math.hypot((ax - 0.25) / 0.068, (y - 0.92) / 0.042);
    lerpRgb(col, COL_CHEEK_BLUSH, (1 - smoothstep(0.65, 1.15, blushDist)) * smoothstep(0.22, 0.32, z) * 0.50);
  } else if (speciesId === 'bep') {
    const bellyMask =
      (1 - smoothstep(0.21, 0.26, ax)) *
      smoothstep(0.16, 0.24, y) *
      (1 - smoothstep(0.61, 0.67, y)) *
      smoothstep(0.08, 0.19, z);
    lerpRgb(col, COL_WHITE, bellyMask * 0.85);

    const wingTipMask = 1 - smoothstep(0.09, 0.14, Math.hypot(ax - 0.49, y - 0.42, z + 0.02));
    lerpRgb(col, COL_CREAM, wingTipMask * 0.7);

    const footMask = 1 - smoothstep(0.06, 0.13, y);
    lerpRgb(col, COL_ORANGE_PAW, footMask);

    const blushDist = Math.hypot((ax - 0.26) / 0.065, (y - 0.92) / 0.04);
    lerpRgb(col, COL_CHEEK_BLUSH, (1 - smoothstep(0.65, 1.15, blushDist)) * smoothstep(0.20, 0.30, z) * 0.38);
  } else if (speciesId === 'com') {
    const bellyMask =
      (1 - smoothstep(0.21, 0.27, ax)) *
      smoothstep(0.15, 0.22, y) *
      (1 - smoothstep(0.65, 0.72, y)) *
      smoothstep(0.08, 0.19, z);
    const chinMask =
      (1 - smoothstep(0.24, 0.32, ax)) *
      smoothstep(0.66, 0.72, y) *
      (1 - smoothstep(0.88, 0.94, y)) *
      smoothstep(0.16, 0.26, z);
    lerpRgb(col, COL_LIME_CREAM, clamp01(Math.max(bellyMask, chinMask)));

    const handTipMask = 1 - smoothstep(0.095, 0.135, Math.hypot(ax - 0.47, y - 0.35, z - 0.12));
    lerpRgb(col, COL_LIME_CREAM, handTipMask * 0.85);

    const blushDist = Math.hypot((ax - 0.30) / 0.072, (y - 0.93) / 0.044);
    lerpRgb(col, COL_CHEEK_BLUSH, (1 - smoothstep(0.65, 1.15, blushDist)) * smoothstep(0.18, 0.29, z) * 0.45);
  } else if (speciesId === 'bong') {
    // Red panda: dark mahogany belly, paws & tail stripes + cream muzzle/eyebrows
    const darkBellyMask =
      (1 - smoothstep(0.22, 0.28, ax)) *
      smoothstep(0.05, 0.14, y) *
      (1 - smoothstep(0.56, 0.64, y)) *
      smoothstep(0.08, 0.18, z);
    const darkHandMask = 1 - smoothstep(0.10, 0.14, Math.hypot(ax - 0.47, y - 0.35, z - 0.12));
    const darkPawsMask = (1 - smoothstep(0.08, 0.14, y)) + darkHandMask;
    lerpRgb(col, COL_PANDA_DARK, clamp01(Math.max(darkBellyMask, darkPawsMask)));

    // Striped tail bands
    if (z < -0.30) {
      const bandWave = Math.sin(z * 42);
      const bandMask = smoothstep(-0.34, -0.40, z) * smoothstep(0.05, 0.45, bandWave);
      lerpRgb(col, COL_PANDA_DARK, bandMask);
    }

    const muzzleMask =
      (1 - smoothstep(0.95, 0.985, y)) *
      smoothstep(0.75, 0.81, y) *
      smoothstep(0.08, 0.22, z);
    const cheekSpot = 1 - smoothstep(0.10, 0.16, Math.hypot(ax - 0.24, y - 0.92, z - 0.26));
    const browDist = Math.hypot((ax - 0.165) / 0.052, (y - 1.20) / 0.036);
    const browMask = (1 - smoothstep(0.75, 1.12, browDist)) * smoothstep(0.25, 0.34, z);
    lerpRgb(col, COL_WHITE, clamp01(Math.max(muzzleMask, cheekSpot, browMask)));

    const eyePatch = 1 - smoothstep(0.05, 0.095, Math.hypot(ax - 0.175, y - 0.98, z - 0.35));
    lerpRgb(col, COL_PANDA_DARK, eyePatch * 0.85);
  } else if (speciesId === 'hatde') {
    // Capybara: soft warm cream-tan tummy + darker toasted snout & paws
    const bellyMask =
      (1 - smoothstep(0.21, 0.26, ax)) *
      smoothstep(0.15, 0.23, y) *
      (1 - smoothstep(0.62, 0.68, y)) *
      smoothstep(0.08, 0.19, z);
    lerpRgb(col, COL_CAPY_BELLY, bellyMask * 0.9);

    const snoutDark =
      (1 - smoothstep(0.16, 0.23, ax)) *
      smoothstep(0.84, 0.91, y) *
      (1 - smoothstep(1.06, 1.12, y)) *
      smoothstep(0.32, 0.42, z);
    const handDark = 1 - smoothstep(0.095, 0.135, Math.hypot(ax - 0.47, y - 0.35, z - 0.12));
    const pawDark = clamp01((1 - smoothstep(0.07, 0.13, y)) + handDark);
    lerpRgb(col, COL_CAPY_DARK, clamp01(Math.max(snoutDark, pawDark * 0.85)));

    const blushDist = Math.hypot((ax - 0.27) / 0.068, (y - 0.92) / 0.042);
    lerpRgb(col, COL_CHEEK_BLUSH, (1 - smoothstep(0.65, 1.15, blushDist)) * smoothstep(0.18, 0.28, z) * 0.35);
  } else if (speciesId === 'bu') {
    const bellyMask =
      (1 - smoothstep(0.21, 0.26, ax)) *
      smoothstep(0.15, 0.22, y) *
      (1 - smoothstep(0.65, 0.71, y)) *
      smoothstep(0.08, 0.19, z);
    lerpRgb(col, COL_DINO_CREAM, bellyMask);

    const handTipMask = 1 - smoothstep(0.095, 0.135, Math.hypot(ax - 0.47, y - 0.35, z - 0.12));
    lerpRgb(col, COL_DINO_CREAM, handTipMask * 0.85);

    // Contrasting teal dorsal spikes along back/crown
    const spikeMask =
      (1 - smoothstep(0.055, 0.095, ax)) *
      (smoothstep(1.38, 1.44, y) * (1 - smoothstep(-0.08, -0.02, z)) +
        smoothstep(0.32, 0.40, y) * (1 - smoothstep(1.26, 1.36, y)) * (1 - smoothstep(-0.32, -0.26, z)));
    lerpRgb(col, COL_DINO_SPIKE, clamp01(spikeMask));

    const spotDist = Math.hypot((ax - 0.32) / 0.07, (y - 0.52) / 0.07, (z + 0.08) / 0.07);
    lerpRgb(col, COL_DINO_SPIKE, (1 - smoothstep(0.65, 1.0, spotDist)) * 0.65);

    const blushDist = Math.hypot((ax - 0.28) / 0.068, (y - 0.94) / 0.042);
    lerpRgb(col, COL_CHEEK_BLUSH, (1 - smoothstep(0.65, 1.15, blushDist)) * smoothstep(0.20, 0.30, z) * 0.42);
  } else if (speciesId === 'bang') {
    const bellyMask =
      (1 - smoothstep(0.22, 0.28, ax)) *
      smoothstep(0.12, 0.20, y) *
      (1 - smoothstep(0.70, 0.76, y)) *
      smoothstep(0.08, 0.19, z);
    const hoodMask = smoothstep(0.92, 1.02, y) * smoothstep(0.12, 0.20, z);
    const beakMask =
      (1 - smoothstep(0.10, 0.18, ax)) *
      smoothstep(0.86, 0.91, y) *
      (1 - smoothstep(0.99, 1.04, y)) *
      smoothstep(0.40, 0.48, z);
    lerpRgb(col, COL_PENGUIN_DARK, hoodMask);
    lerpRgb(col, COL_WHITE, bellyMask);
    lerpRgb(col, COL_ORANGE_PAW, beakMask);
    lerpRgb(col, COL_CHEEK_BLUSH, (1 - smoothstep(0.65, 1.1, Math.hypot((ax - 0.27) / 0.07, (y - 0.91) / 0.045))) * smoothstep(0.22, 0.32, z) * 0.35);
  } else if (speciesId === 'suong') {
    const bellyMask =
      (1 - smoothstep(0.21, 0.27, ax)) *
      smoothstep(0.14, 0.22, y) *
      (1 - smoothstep(0.67, 0.73, y)) *
      smoothstep(0.08, 0.19, z);
    const muzzleMask =
      (1 - smoothstep(0.17, 0.24, ax)) *
      smoothstep(0.80, 0.87, y) *
      (1 - smoothstep(1.02, 1.08, y)) *
      smoothstep(0.32, 0.42, z);
    const earTipMask = smoothstep(1.53, 1.63, y) * smoothstep(0.18, 0.24, ax);
    const tailTipMask = smoothstep(-0.49, -0.56, z) * smoothstep(0.35, 0.44, y);
    lerpRgb(col, COL_FOX_WHITE, Math.max(bellyMask, muzzleMask));
    lerpRgb(col, COL_CHOCO_PATCH, Math.max(earTipMask, tailTipMask) * 0.48);
  } else if (speciesId === 'gai') {
    const faceMask =
      (1 - smoothstep(0.20, 0.28, ax)) *
      smoothstep(0.78, 0.85, y) *
      (1 - smoothstep(1.12, 1.20, y)) *
      smoothstep(0.22, 0.31, z);
    const bellyMask =
      (1 - smoothstep(0.22, 0.28, ax)) *
      smoothstep(0.14, 0.22, y) *
      (1 - smoothstep(0.62, 0.69, y)) *
      smoothstep(0.08, 0.19, z);
    const quillMask = smoothstep(-0.02, -0.12, z) * smoothstep(0.48, 0.62, y) * (1 - smoothstep(1.48, 1.58, y));
    lerpRgb(col, COL_HEDGEHOG_CREAM, Math.max(faceMask, bellyMask));
    lerpRgb(col, COL_CHOCO_PATCH, quillMask * 0.75);
  } else if (speciesId === 'bot') {
    const bellyMask =
      (1 - smoothstep(0.22, 0.29, ax)) *
      smoothstep(0.15, 0.22, y) *
      (1 - smoothstep(0.62, 0.69, y)) *
      smoothstep(0.08, 0.19, z);
    const flipperMask = 1 - smoothstep(0.085, 0.14, Math.hypot(ax - 0.48, y - 0.42, z + 0.02));
    lerpRgb(col, COL_WHITE, bellyMask);
    lerpRgb(col, COL_SEAL_SHADE, flipperMask * 0.62);
    lerpRgb(col, COL_CHEEK_BLUSH, (1 - smoothstep(0.65, 1.1, Math.hypot((ax - 0.26) / 0.07, (y - 0.91) / 0.045))) * smoothstep(0.22, 0.32, z) * 0.3);
  } else if (speciesId === 'li') {
    const bellyMask =
      (1 - smoothstep(0.21, 0.28, ax)) *
      smoothstep(0.14, 0.22, y) *
      (1 - smoothstep(0.70, 0.77, y)) *
      smoothstep(0.08, 0.19, z);
    const muzzleMask =
      (1 - smoothstep(0.16, 0.23, ax)) *
      smoothstep(0.81, 0.88, y) *
      (1 - smoothstep(1.03, 1.10, y)) *
      smoothstep(0.34, 0.43, z);
    const tailTipMask = smoothstep(-0.48, -0.58, z) * (1 - smoothstep(0.30, 0.40, y));
    lerpRgb(col, COL_OTTER_CREAM, Math.max(bellyMask, muzzleMask));
    lerpRgb(col, COL_CAPY_DARK, tailTipMask * 0.45);
  } else if (speciesId === 'mai') {
    const bellyMask =
      (1 - smoothstep(0.22, 0.29, ax)) *
      smoothstep(0.13, 0.21, y) *
      (1 - smoothstep(0.65, 0.72, y)) *
      smoothstep(0.08, 0.19, z);
    const shellMask =
      smoothstep(-0.12, -0.22, z) *
      smoothstep(0.43, 0.51, y) *
      (1 - smoothstep(0.88, 0.96, y));
    lerpRgb(col, COL_TURTLE_BELLY, bellyMask);
    lerpRgb(col, COL_TURTLE_SHELL, shellMask * 0.82);
  }

  col[0] *= ao;
  col[1] *= ao;
  col[2] *= ao;
  return col;
}

export function buildSpeciesSculptGeometryData(
  speciesId: BonkimalsSpeciesId,
  baseHex: string,
): SculptMeshData {
  const field = new Float32Array(NX * NY * NZ);
  const idx = (i: number, j: number, k: number) => i + NX * (j + NY * k);

  for (let k = 0; k < NZ; k += 1) {
    const z = MIN_Z + k * DZ;
    for (let j = 0; j < NY; j += 1) {
      const y = MIN_Y + j * DY;
      for (let i = 0; i < NX; i += 1) {
        const x = MIN_X + i * DX;
        field[idx(i, j, k)] = evaluateSpeciesSDF(speciesId, x, y, z);
      }
    }
  }

  const cellVert = new Int32Array((NX - 1) * (NY - 1) * (NZ - 1)).fill(-1);
  const verts: number[] = [];
  const cornersOffset = [
    [0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0],
    [0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1],
  ];
  const edges = [
    [0, 1], [1, 2], [2, 3], [3, 0],
    [4, 5], [5, 6], [6, 7], [7, 4],
    [0, 4], [1, 5], [2, 6], [3, 7],
  ];

  const cIdx = (i: number, j: number, k: number) => i + (NX - 1) * (j + (NY - 1) * k);

  for (let k = 0; k < NZ - 1; k += 1) {
    for (let j = 0; j < NY - 1; j += 1) {
      for (let i = 0; i < NX - 1; i += 1) {
        let mask = 0;
        const vals = new Float32Array(8);
        for (let c = 0; c < 8; c += 1) {
          const [oi, oj, ok] = cornersOffset[c];
          const v = field[idx(i + oi, j + oj, k + ok)];
          vals[c] = v;
          if (v <= 0) mask |= 1 << c;
        }
        if (mask === 0 || mask === 255) continue;

        let sx = 0;
        let sy = 0;
        let sz = 0;
        let count = 0;
        for (let e = 0; e < 12; e += 1) {
          const [a, b] = edges[e];
          const va = vals[a];
          const vb = vals[b];
          if ((va <= 0) !== (vb <= 0)) {
            const t = va / (va - vb);
            const [ax, ay, az] = cornersOffset[a];
            const [bx, by, bz] = cornersOffset[b];
            sx += ax + (bx - ax) * t;
            sy += ay + (by - ay) * t;
            sz += az + (bz - az) * t;
            count += 1;
          }
        }
        cellVert[cIdx(i, j, k)] = verts.length / 3;
        verts.push(
          MIN_X + (i + sx / count) * DX,
          MIN_Y + (j + sy / count) * DY,
          MIN_Z + (k + sz / count) * DZ,
        );
      }
    }
  }

  const indicesArr: number[] = [];
  const pushQuad = (v0: number, v1: number, v2: number, v3: number) => {
    if (v0 < 0 || v1 < 0 || v2 < 0 || v3 < 0) return;

    const pushTri = (a: number, b: number, c: number) => {
      const ax = verts[a * 3], ay = verts[a * 3 + 1], az = verts[a * 3 + 2];
      const bx = verts[b * 3], by = verts[b * 3 + 1], bz = verts[b * 3 + 2];
      const cx = verts[c * 3], cy = verts[c * 3 + 1], cz = verts[c * 3 + 2];
      const abx = bx - ax, aby = by - ay, abz = bz - az;
      const acx = cx - ax, acy = cy - ay, acz = cz - az;
      const tnx = aby * acz - abz * acy;
      const tny = abz * acx - abx * acz;
      const tnz = abx * acy - aby * acx;
      const mx = (ax + bx + cx) / 3;
      const my = (ay + by + cy) / 3;
      const mz = (az + bz + cz) / 3;
      const [gx, gy, gz] = evaluateSpeciesGradient(speciesId, mx, my, mz);
      if (tnx * gx + tny * gy + tnz * gz >= 0) {
        indicesArr.push(a, b, c);
      } else {
        indicesArr.push(a, c, b);
      }
    };

    pushTri(v0, v1, v2);
    pushTri(v0, v2, v3);
  };

  for (let k = 1; k < NZ - 1; k += 1) {
    for (let j = 1; j < NY - 1; j += 1) {
      for (let i = 1; i < NX - 1; i += 1) {
        const vCenter = field[idx(i, j, k)] <= 0;
        if (i < NX - 1 && (field[idx(i + 1, j, k)] <= 0) !== vCenter) {
          pushQuad(
            cellVert[cIdx(i, j - 1, k - 1)],
            cellVert[cIdx(i, j, k - 1)],
            cellVert[cIdx(i, j, k)],
            cellVert[cIdx(i, j - 1, k)],
          );
        }
        if (j < NY - 1 && (field[idx(i, j + 1, k)] <= 0) !== vCenter) {
          pushQuad(
            cellVert[cIdx(i - 1, j, k - 1)],
            cellVert[cIdx(i - 1, j, k)],
            cellVert[cIdx(i, j, k)],
            cellVert[cIdx(i, j, k - 1)],
          );
        }
        if (k < NZ - 1 && (field[idx(i, j, k + 1)] <= 0) !== vCenter) {
          pushQuad(
            cellVert[cIdx(i - 1, j - 1, k)],
            cellVert[cIdx(i, j - 1, k)],
            cellVert[cIdx(i, j, k)],
            cellVert[cIdx(i - 1, j, k)],
          );
        }
      }
    }
  }

  const vCount = verts.length / 3;
  const neighbors: number[][] = Array.from({ length: vCount }, () => []);
  for (let t = 0; t < indicesArr.length; t += 3) {
    const a = indicesArr[t];
    const b = indicesArr[t + 1];
    const c = indicesArr[t + 2];
    neighbors[a].push(b, c);
    neighbors[b].push(a, c);
    neighbors[c].push(a, b);
  }

  let curr = Float32Array.from(verts);
  let next = new Float32Array(curr.length);

  for (let pass = 0; pass < 2; pass += 1) {
    for (let v = 0; v < vCount; v += 1) {
      const nb = neighbors[v];
      if (nb.length === 0) {
        next[v * 3] = curr[v * 3];
        next[v * 3 + 1] = curr[v * 3 + 1];
        next[v * 3 + 2] = curr[v * 3 + 2];
        continue;
      }
      let ax = 0, ay = 0, az = 0;
      for (let n = 0; n < nb.length; n += 1) {
        const ni = nb[n];
        ax += curr[ni * 3];
        ay += curr[ni * 3 + 1];
        az += curr[ni * 3 + 2];
      }
      ax /= nb.length;
      ay /= nb.length;
      az /= nb.length;
      next[v * 3] = curr[v * 3] * 0.55 + ax * 0.45;
      next[v * 3 + 1] = curr[v * 3 + 1] * 0.55 + ay * 0.45;
      next[v * 3 + 2] = curr[v * 3 + 2] * 0.55 + az * 0.45;
    }
    const tmp = curr;
    curr = next;
    next = tmp;
  }

  const positions = new Float32Array(vCount * 3);
  const normals = new Float32Array(vCount * 3);
  const colors = new Float32Array(vCount * 3);

  for (let v = 0; v < vCount; v += 1) {
    const [px, py, pz] = projectPointOntoSpeciesSurface(
      speciesId,
      curr[v * 3],
      curr[v * 3 + 1],
      curr[v * 3 + 2],
    );
    positions[v * 3] = px;
    positions[v * 3 + 1] = py;
    positions[v * 3 + 2] = pz;

    const [nx, ny, nz] = evaluateSpeciesGradient(speciesId, px, py, pz);
    normals[v * 3] = nx;
    normals[v * 3 + 1] = ny;
    normals[v * 3 + 2] = nz;

    const ao = evaluateSDFCreviceAO(speciesId, px, py, pz, nx, ny, nz);
    const [r, g, b] = computeSpeciesVertexColor(speciesId, px, py, pz, ao, baseHex);
    colors[v * 3] = r;
    colors[v * 3 + 1] = g;
    colors[v * 3 + 2] = b;
  }

  return {
    positions,
    normals,
    colors,
    indices: Uint32Array.from(indicesArr),
  };
}
