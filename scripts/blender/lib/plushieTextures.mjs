/**
 * Procedural 512x512 Albedo + Tangent-Space Plush Fabric/Stitch Normal Map + Roughness Map
 * generator using `sharp` for all Bonkimals species.
 *
 * Non-overlapping UV_ATLAS layout (glTF 2.0: (0,0) = top-left, (1,1) = bottom-right).
 */
import sharp from 'sharp';

export const UV_ATLAS = {
  body: [0.02, 0.48, 0.02, 0.58],
  arm_l: [0.52, 0.73, 0.02, 0.13],
  arm_r: [0.52, 0.73, 0.15, 0.26],
  leg_l: [0.76, 0.98, 0.02, 0.13],
  leg_r: [0.76, 0.98, 0.15, 0.26],
  ear_l: [0.52, 0.73, 0.29, 0.41],
  ear_r: [0.52, 0.73, 0.43, 0.55],
  tail: [0.76, 0.98, 0.29, 0.41],
  species: [0.76, 0.98, 0.43, 0.55],
  eye_l: [0.02, 0.23, 0.62, 0.78],
  eye_r: [0.26, 0.47, 0.62, 0.78],
  snout: [0.02, 0.23, 0.81, 0.97],
  mouth: [0.26, 0.47, 0.81, 0.97],
  detail: [0.52, 0.98, 0.62, 0.97],
};

export const SPECIES_SPECS = {
  bo: {
    id: 'bo',
    name: 'Bo',
    viName: 'Bơ',
    species: 'Corgi',
    baseHex: '#E59A4C',
    accentHex: '#8B5E3C',
    bellyHex: '#FFFDF8',
    noseHex: '#181414',
    earInnerHex: '#F3AAC0',
    crownHeight: 1.48,
    eyeSocketCenter: [0.162, 1.05, 0.415],
    eyeScale: [0.92, 1.12, 0.55],
    eyeTiltY: 0.22,
    noseCenter: [0, 0.935, 0.51],
    noseScale: [1.18, 0.82, 0.78],
    halfLidded: false,
    earBase: [0.22, 1.32, -0.01],
    tailBase: [0.0, 0.33, -0.32],
    tailTip: [0.0, 0.39, -0.44],
  },
  miu: {
    id: 'miu',
    name: 'Miu',
    viName: 'Miu',
    species: 'Mèo Tam Thể (Calico Cat)',
    baseHex: '#F7E3CE',
    accentHex: '#FF922B',
    bellyHex: '#FFFFFF',
    noseHex: '#FF85A1',
    earInnerHex: '#F3AAC0',
    crownHeight: 1.44,
    eyeSocketCenter: [0.168, 1.05, 0.405],
    eyeScale: [0.96, 1.12, 0.52],
    eyeTiltY: 0.22,
    noseCenter: [0, 0.935, 0.48],
    noseScale: [1.0, 0.76, 0.72],
    halfLidded: false,
    earBase: [0.23, 1.31, -0.01],
    tailBase: [0.0, 0.32, -0.29],
    tailTip: [0.02, 0.68, -0.52],
  },
  mochi: {
    id: 'mochi',
    name: 'Mochi',
    viName: 'Mochi',
    species: 'Thỏ Trắng (White Bunny)',
    baseHex: '#FFFDFB',
    accentHex: '#FFB3D9',
    bellyHex: '#FFE8F2',
    noseHex: '#FF85A1',
    earInnerHex: '#F3AAC0',
    crownHeight: 1.46,
    eyeSocketCenter: [0.158, 1.05, 0.395],
    eyeScale: [0.95, 1.16, 0.54],
    eyeTiltY: 0.20,
    noseCenter: [0, 0.935, 0.465],
    noseScale: [1.0, 0.76, 0.72],
    halfLidded: false,
    earBase: [0.17, 1.37, -0.02],
    tailBase: [0.0, 0.33, -0.32],
    tailTip: [0.0, 0.38, -0.44],
  },
  bep: {
    id: 'bep',
    name: 'Bep',
    viName: 'Bếp',
    species: 'Vịt Vàng (Yellow Duckling)',
    baseHex: '#FFD43B',
    accentHex: '#FF922B',
    bellyHex: '#FFFDF5',
    noseHex: '#FF922B',
    earInnerHex: '#FFE066',
    crownHeight: 1.47,
    eyeSocketCenter: [0.17, 1.055, 0.385],
    eyeScale: [0.92, 1.08, 0.52],
    eyeTiltY: 0.24,
    noseCenter: [0, 0.935, 0.455],
    noseScale: [2.2, 0.88, 1.75],
    halfLidded: false,
    earBase: [0.06, 1.43, 0.0],
    tailBase: [0.0, 0.34, -0.32],
    tailTip: [0.0, 0.42, -0.45],
  },
  com: {
    id: 'com',
    name: 'Com',
    viName: 'Cốm',
    species: 'Ếch Xanh (Green Frog)',
    baseHex: '#51CF66',
    accentHex: '#D8F5A2',
    bellyHex: '#D8F5A2',
    noseHex: '#2B8A3E',
    earInnerHex: '#8CE99A',
    crownHeight: 1.35,
    eyeSocketCenter: [0.195, 1.24, 0.255],
    eyeScale: [1.18, 1.18, 0.84],
    eyeTiltY: 0.16,
    noseCenter: [0, 0.99, 0.415],
    noseScale: [0.52, 0.34, 0.38],
    halfLidded: false,
    earBase: [0.22, 1.27, 0.08],
    tailBase: [0.0, 0.32, -0.29],
    tailTip: [0.0, 0.35, -0.39],
  },
  bong: {
    id: 'bong',
    name: 'Xu / Bong',
    viName: 'Xù (Bông)',
    species: 'Gấu Trúc Đỏ (Red Panda)',
    baseHex: '#E06D4C',
    accentHex: '#4A1F1A',
    bellyHex: '#4A1F1A',
    noseHex: '#18181B',
    earInnerHex: '#FFF5EB',
    crownHeight: 1.45,
    eyeSocketCenter: [0.166, 1.05, 0.40],
    eyeScale: [0.92, 1.10, 0.54],
    eyeTiltY: 0.22,
    noseCenter: [0, 0.93, 0.48],
    noseScale: [1.12, 0.80, 0.75],
    halfLidded: false,
    earBase: [0.33, 1.38, -0.02],
    tailBase: [0.0, 0.34, -0.29],
    tailTip: [0.0, 0.48, -0.60],
  },
  hatde: {
    id: 'hatde',
    name: 'Hat De',
    viName: 'Hạt Dẻ',
    species: 'Capybara',
    baseHex: '#B8956A',
    accentHex: '#6E4E33',
    bellyHex: '#EBD3B0',
    noseHex: '#261C15',
    earInnerHex: '#8B6B4A',
    crownHeight: 1.40,
    eyeSocketCenter: [0.195, 1.08, 0.355],
    eyeScale: [0.96, 0.84, 0.54],
    eyeTiltY: 0.26,
    noseCenter: [0, 0.985, 0.53],
    noseScale: [1.30, 0.90, 0.82],
    halfLidded: true,
    earBase: [0.33, 1.31, -0.08],
    tailBase: [0.0, 0.32, -0.30],
    tailTip: [0.0, 0.35, -0.40],
  },
  bu: {
    id: 'bu',
    name: 'Bu',
    viName: 'Bự',
    species: 'Khủng Long (Blue Plush Dino)',
    baseHex: '#68B5FA',
    accentHex: '#228BE6',
    bellyHex: '#D0EBFF',
    noseHex: '#1D4ED8',
    earInnerHex: '#228BE6',
    crownHeight: 1.46,
    eyeSocketCenter: [0.175, 1.06, 0.395],
    eyeScale: [0.95, 1.12, 0.54],
    eyeTiltY: 0.24,
    noseCenter: [0, 0.965, 0.48],
    noseScale: [0.85, 0.54, 0.54],
    halfLidded: false,
    earBase: [0.0, 1.42, -0.10],
    tailBase: [0.0, 0.34, -0.26],
    tailTip: [0.0, 0.26, -0.62],
  },
  bang: {
    id: 'bang',
    name: 'Bang',
    viName: 'Băng',
    species: 'Chim Cánh Cụt',
    baseHex: '#72C7E5',
    accentHex: '#315A7D',
    bellyHex: '#F7FAFC',
    noseHex: '#F4A340',
    earInnerHex: '#D9F1F8',
    crownHeight: 1.50,
    eyeSocketCenter: [0.16, 1.05, 0.40],
    eyeScale: [0.94, 1.10, 0.54],
    eyeTiltY: 0.20,
    noseCenter: [0, 0.925, 0.49],
    noseScale: [1.65, 0.78, 1.05],
    halfLidded: false,
    earBase: [0.12, 1.40, 0.0],
    tailBase: [0.0, 0.32, -0.29],
    tailTip: [0.0, 0.29, -0.43],
  },
  suong: {
    id: 'suong',
    name: 'Suong',
    viName: 'Sương',
    species: 'Cáo Tuyết',
    baseHex: '#D9E5F0',
    accentHex: '#8198B0',
    bellyHex: '#F7FAFC',
    noseHex: '#35465C',
    earInnerHex: '#F0BDD0',
    crownHeight: 1.72,
    eyeSocketCenter: [0.17, 1.055, 0.40],
    eyeScale: [0.94, 1.10, 0.54],
    eyeTiltY: 0.23,
    noseCenter: [0, 0.925, 0.52],
    noseScale: [1.0, 0.78, 0.72],
    halfLidded: false,
    earBase: [0.22, 1.30, -0.01],
    tailBase: [0.0, 0.34, -0.29],
    tailTip: [0.04, 0.48, -0.58],
  },
  gai: {
    id: 'gai',
    name: 'Gai',
    viName: 'Gai',
    species: 'Nhím',
    baseHex: '#D8B182',
    accentHex: '#6B4E3D',
    bellyHex: '#F1DFC7',
    noseHex: '#362217',
    earInnerHex: '#E8B4A0',
    crownHeight: 1.56,
    eyeSocketCenter: [0.16, 1.04, 0.39],
    eyeScale: [0.94, 1.08, 0.52],
    eyeTiltY: 0.20,
    noseCenter: [0, 0.925, 0.49],
    noseScale: [0.95, 0.70, 0.66],
    halfLidded: false,
    earBase: [0.27, 1.28, 0.0],
    tailBase: [0.0, 0.32, -0.29],
    tailTip: [0.0, 0.35, -0.40],
  },
  bot: {
    id: 'bot',
    name: 'Bot',
    viName: 'Bọt',
    species: 'Hải Cẩu',
    baseHex: '#CFEAF0',
    accentHex: '#5795A5',
    bellyHex: '#F7FAFC',
    noseHex: '#233F49',
    earInnerHex: '#B9DEE5',
    crownHeight: 1.43,
    eyeSocketCenter: [0.16, 1.02, 0.42],
    eyeScale: [1.02, 1.08, 0.54],
    eyeTiltY: 0.18,
    noseCenter: [0, 0.91, 0.52],
    noseScale: [0.95, 0.72, 0.70],
    halfLidded: false,
    earBase: [0.30, 1.20, -0.02],
    tailBase: [0.0, 0.30, -0.27],
    tailTip: [0.0, 0.28, -0.42],
  },
  li: {
    id: 'li',
    name: 'Li',
    viName: 'Lì',
    species: 'Rái Cá',
    baseHex: '#9A674A',
    accentHex: '#F0D1A8',
    bellyHex: '#F0D1A8',
    noseHex: '#35241B',
    earInnerHex: '#D6A98A',
    crownHeight: 1.48,
    eyeSocketCenter: [0.165, 1.04, 0.40],
    eyeScale: [0.96, 1.10, 0.54],
    eyeTiltY: 0.22,
    noseCenter: [0, 0.92, 0.52],
    noseScale: [1.0, 0.75, 0.72],
    halfLidded: false,
    earBase: [0.31, 1.30, -0.04],
    tailBase: [0.0, 0.32, -0.28],
    tailTip: [0.0, 0.24, -0.63],
  },
  mai: {
    id: 'mai',
    name: 'Mai',
    viName: 'Mai',
    species: 'Rùa',
    baseHex: '#6FBC9A',
    accentHex: '#3D7058',
    bellyHex: '#D8C99A',
    noseHex: '#345A49',
    earInnerHex: '#A6D8C1',
    crownHeight: 1.48,
    eyeSocketCenter: [0.16, 1.04, 0.37],
    eyeScale: [0.96, 1.08, 0.52],
    eyeTiltY: 0.18,
    noseCenter: [0, 0.92, 0.48],
    noseScale: [0.80, 0.62, 0.56],
    halfLidded: false,
    earBase: [0.21, 1.25, 0.06],
    tailBase: [0.0, 0.30, -0.30],
    tailTip: [0.0, 0.30, -0.40],
  },
};

function parseHex(hex) {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return [r, g, b];
}

function clamp01(v) {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function smoothstep(e0, e1, x) {
  const t = clamp01((x - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
}

function mixRgb(dst, src, a) {
  const t = clamp01(a);
  return [
    dst[0] + (src[0] - dst[0]) * t,
    dst[1] + (src[1] - dst[1]) * t,
    dst[2] + (src[2] - dst[2]) * t,
  ];
}

function hash2d(x, y) {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

function softEllipse(px, py, cx, cy, rx, ry, feather = 0.22) {
  const d = Math.hypot((px - cx) / rx, (py - cy) / ry);
  return 1 - smoothstep(1 - feather, 1 + feather * 0.4, d);
}

/** Draw subtle hand-stitched plush cross-stitch seam intensity [0..1] along u=const or ellipse edge */
function crossStitchLine(px, py, x0, y0, x1, y1, period = 10) {
  const vx = x1 - x0;
  const vy = y1 - y0;
  const len = Math.hypot(vx, vy) || 1;
  const tx = vx / len;
  const ty = vy / len;
  const dx = px - x0;
  const dy = py - y0;
  const along = dx * tx + dy * ty;
  if (along < -2 || along > len + 2) return 0;
  const perp = Math.abs(dx * -ty + dy * tx);
  if (perp > 3.2) return 0;
  const phase = ((along % period) + period) % period;
  // Tiny diagonal X tick every period px
  const pNorm = phase / period;
  const xDist = Math.abs(perp - Math.abs(pNorm - 0.5) * 4.2);
  return 1 - smoothstep(0.6, 1.8, xDist);
}

/**
 * Generates a 512x512 sRGB PNG albedo texture buffer for the given species.
 */
export async function generateSpeciesAlbedoPng(speciesId, size = 512) {
  const spec = SPECIES_SPECS[speciesId];
  const baseRgb = parseHex(spec.baseHex);
  const accentRgb = parseHex(spec.accentHex);
  const bellyRgb = parseHex(spec.bellyHex);
  const noseRgb = parseHex(spec.noseHex);
  const earInRgb = parseHex(spec.earInnerHex);
  const whiteRgb = [255, 253, 248];
  const creamRgb = [255, 242, 214];
  const blushRgb = [245, 139, 148];
  const stitchThreadRgb = [
    Math.max(20, Math.round(baseRgb[0] * 0.62)),
    Math.max(20, Math.round(baseRgb[1] * 0.62)),
    Math.max(20, Math.round(baseRgb[2] * 0.62)),
  ];
  const orangeRgb = [245, 159, 0];
  const chocoRgb = [92, 64, 51];
  const orangePawRgb = [255, 146, 43];
  const tangerineRgb = [255, 146, 43];
  const leafRgb = [81, 207, 102];
  const mouthInteriorRgb = [138, 42, 62];
  const tongueRgb = [244, 114, 152];

  const data = Buffer.alloc(size * size * 4);
  const [bu0, bu1, bv0, bv1] = UV_ATLAS.body;
  const [auL0, auL1, avL0, avL1] = UV_ATLAS.arm_l;
  const [auR0, auR1, avR0, avR1] = UV_ATLAS.arm_r;
  const [luL0, luL1, lvL0, lvL1] = UV_ATLAS.leg_l;
  const [luR0, luR1, lvR0, lvR1] = UV_ATLAS.leg_r;
  const [euL0, euL1, evL0, evL1] = UV_ATLAS.ear_l;
  const [euR0, euR1, evR0, evR1] = UV_ATLAS.ear_r;
  const [tu0, tu1, tv0, tv1] = UV_ATLAS.tail;
  const [su0, su1, sv0, sv1] = UV_ATLAS.species;
  const [nu0, nu1, nv0, nv1] = UV_ATLAS.snout;
  const [mu0, mu1, mv0, mv1] = UV_ATLAS.mouth;

  for (let py = 0; py < size; py += 1) {
    const v = (py + 0.5) / size;
    for (let px = 0; px < size; px += 1) {
      const u = (px + 0.5) / size;
      let rgb = [...baseRgb];

      // Smooth directional plush pile weave (compressible & soft brushed felt look)
      const fiber = Math.sin(px * 0.42 + Math.sin(py * 0.25) * 1.4) * 4.5
        + Math.cos(py * 0.55) * 3.0;

      // 1. Body + Head Tile (u: [0.02..0.48], v: [0.02..0.58]; front uLocal=0.5, top crown v=0.02, bottom hip v=0.58)
      if (u <= 0.50 && v <= 0.60) {
        const uLoc = clamp01((u - bu0) / (bu1 - bu0));
        const vLoc = clamp01(1 - (v - bv0) / (bv1 - bv0)); // 0=hip, 1=crown
        const frontDist = Math.abs(uLoc - 0.5);

        // Soft vertical gradient + crevice shading at neck (vLoc ~ 0.44)
        const neckShade = 1 - 0.08 * Math.exp(-Math.pow((vLoc - 0.44) / 0.06, 2));
        rgb = rgb.map((c) => c * neckShade);

        // Belly oval on front chest/tummy (vLoc in 0.08..0.38)
        if (speciesId !== 'bong') {
          const bellyA = softEllipse(uLoc, vLoc, 0.5, 0.23, 0.145, 0.145, 0.18);
          rgb = mixRgb(rgb, bellyRgb, bellyA);
          // Subtle stitched border around belly patch
          const bDist = Math.hypot((uLoc - 0.5) / 0.145, (vLoc - 0.23) / 0.145);
          if (Math.abs(bDist - 1.0) < 0.055 && ((Math.floor(uLoc * 140) + Math.floor(vLoc * 140)) % 2 === 0)) {
            rgb = mixRgb(rgb, stitchThreadRgb, 0.45);
          }
        } else {
          // Bong red panda dark mahogany belly
          const bellyA = softEllipse(uLoc, vLoc, 0.5, 0.21, 0.155, 0.155, 0.2);
          rgb = mixRgb(rgb, bellyRgb, bellyA);
        }

        // Cheek blush (symmetric left uLoc~0.37, right uLoc~0.63, vLoc~0.59)
        const blushL = softEllipse(uLoc, vLoc, 0.37, 0.59, 0.058, 0.040, 0.48);
        const blushR = softEllipse(uLoc, vLoc, 0.63, 0.59, 0.058, 0.040, 0.48);
        rgb = mixRgb(rgb, blushRgb, Math.max(blushL, blushR) * (speciesId === 'hatde' ? 0.45 : 0.62));

        // Species face & body markings
        if (speciesId === 'bo') {
          const muzzle = softEllipse(uLoc, vLoc, 0.5, 0.57, 0.155, 0.082, 0.18);
          const blaze = softEllipse(uLoc, vLoc, 0.5, 0.72, 0.042, 0.13, 0.2);
          const browL = softEllipse(uLoc, vLoc, 0.415, 0.79, 0.032, 0.022, 0.3);
          const browR = softEllipse(uLoc, vLoc, 0.585, 0.79, 0.032, 0.022, 0.3);
          rgb = mixRgb(rgb, whiteRgb, Math.max(muzzle, blaze));
          rgb = mixRgb(rgb, creamRgb, Math.max(browL, browR));
        } else if (speciesId === 'miu') {
          // Calico asymmetric crown patches (left orange, right chocolate)
          const patchL = softEllipse(uLoc, vLoc, 0.36, 0.87, 0.12, 0.11, 0.25);
          const patchR = softEllipse(uLoc, vLoc, 0.64, 0.87, 0.12, 0.11, 0.25);
          rgb = mixRgb(rgb, orangeRgb, patchL);
          rgb = mixRgb(rgb, chocoRgb, patchR);
        } else if (speciesId === 'com') {
          // Lime chin mask
          const chin = softEllipse(uLoc, vLoc, 0.5, 0.52, 0.18, 0.07, 0.25);
          rgb = mixRgb(rgb, accentRgb, chin);
        } else if (speciesId === 'bong') {
          // Cream muzzle, cheek spots, eyebrows, dark eye masks
          const muzzle = softEllipse(uLoc, vLoc, 0.5, 0.57, 0.14, 0.075, 0.22);
          const eyeMaskL = softEllipse(uLoc, vLoc, 0.41, 0.68, 0.055, 0.052, 0.25);
          const eyeMaskR = softEllipse(uLoc, vLoc, 0.59, 0.68, 0.055, 0.052, 0.25);
          const browL = softEllipse(uLoc, vLoc, 0.41, 0.78, 0.034, 0.022, 0.3);
          const browR = softEllipse(uLoc, vLoc, 0.59, 0.78, 0.034, 0.022, 0.3);
          rgb = mixRgb(rgb, accentRgb, Math.max(eyeMaskL, eyeMaskR) * 0.85);
          rgb = mixRgb(rgb, whiteRgb, Math.max(muzzle, browL, browR));
        } else if (speciesId === 'hatde') {
          // Toasted dark snout bridge on front face
          const snoutDark = softEllipse(uLoc, vLoc, 0.5, 0.62, 0.125, 0.10, 0.28);
          rgb = mixRgb(rgb, accentRgb, snoutDark * 0.72);
        } else if (speciesId === 'bu') {
          // Cobalt blue side hip spots
          const spotL = softEllipse(uLoc, vLoc, 0.28, 0.24, 0.055, 0.055, 0.25);
          const spotR = softEllipse(uLoc, vLoc, 0.72, 0.24, 0.055, 0.055, 0.25);
          rgb = mixRgb(rgb, accentRgb, Math.max(spotL, spotR) * 0.75);
        } else if (speciesId === 'bang') {
          const hood = smoothstep(0.67, 0.76, vLoc);
          const belly = softEllipse(uLoc, vLoc, 0.5, 0.23, 0.16, 0.17, 0.2);
          const beakPatch = softEllipse(uLoc, vLoc, 0.5, 0.57, 0.085, 0.06, 0.24);
          rgb = mixRgb(rgb, accentRgb, hood);
          rgb = mixRgb(rgb, bellyRgb, belly);
          rgb = mixRgb(rgb, noseRgb, beakPatch);
        } else if (speciesId === 'suong') {
          const muzzle = softEllipse(uLoc, vLoc, 0.5, 0.56, 0.15, 0.075, 0.2);
          rgb = mixRgb(rgb, bellyRgb, muzzle);
        } else if (speciesId === 'gai') {
          const face = softEllipse(uLoc, vLoc, 0.5, 0.58, 0.16, 0.10, 0.2);
          const quillSide = Math.max(
            softEllipse(uLoc, vLoc, 0.06, 0.54, 0.07, 0.38, 0.2),
            softEllipse(uLoc, vLoc, 0.94, 0.54, 0.07, 0.38, 0.2),
          );
          rgb = mixRgb(rgb, bellyRgb, face * 0.85);
          rgb = mixRgb(rgb, accentRgb, quillSide);
        } else if (speciesId === 'bot') {
          const muzzle = softEllipse(uLoc, vLoc, 0.5, 0.56, 0.15, 0.075, 0.2);
          rgb = mixRgb(rgb, bellyRgb, muzzle);
        } else if (speciesId === 'li') {
          const muzzle = softEllipse(uLoc, vLoc, 0.5, 0.57, 0.15, 0.075, 0.2);
          rgb = mixRgb(rgb, bellyRgb, muzzle);
        } else if (speciesId === 'mai') {
          const shellBack = Math.max(
            softEllipse(uLoc, vLoc, 0.02, 0.42, 0.12, 0.36, 0.16),
            softEllipse(uLoc, vLoc, 0.98, 0.42, 0.12, 0.36, 0.16),
          );
          rgb = mixRgb(rgb, accentRgb, shellBack);
        }

        // Back center plush stitch seam (uLoc near 0.0 or 1.0)
        if (frontDist > 0.475) {
          const seam = ((Math.floor(py / 6) % 2 === 0) ? 0.35 : 0.12);
          rgb = mixRgb(rgb, stitchThreadRgb, seam);
        }
      }

      // 2. Arms L/R
      const inArmL = u >= auL0 - 0.015 && u <= auL1 + 0.015 && v >= avL0 - 0.015 && v <= avL1 + 0.015;
      const inArmR = u >= auR0 - 0.015 && u <= auR1 + 0.015 && v >= avR0 - 0.015 && v <= avR1 + 0.015;
      if (inArmL || inArmR) {
        const vLoc = clamp01(inArmL ? (v - avL0) / (avL1 - avL0) : (v - avR0) / (avR1 - avR0)); // 0=shoulder, 1=paw
        const tipMask = smoothstep(0.62, 0.82, vLoc);
        const pawCol =
          speciesId === 'bo' || speciesId === 'miu'
            ? whiteRgb
            : speciesId === 'mochi' || speciesId === 'bang' || speciesId === 'bot' || speciesId === 'li'
              ? earInRgb
              : speciesId === 'bong' || speciesId === 'hatde' || speciesId === 'gai' || speciesId === 'mai'
                ? accentRgb
                : bellyRgb;
        rgb = mixRgb(rgb, pawCol, tipMask * 0.9);
      }

      // 3. Legs L/R
      const inLegL = u >= luL0 - 0.015 && u <= luL1 + 0.015 && v >= lvL0 - 0.015 && v <= lvL1 + 0.015;
      const inLegR = u >= luR0 - 0.015 && u <= luR1 + 0.015 && v >= lvR0 - 0.015 && v <= lvR1 + 0.015;
      if (inLegL || inLegR) {
        const vLoc = clamp01(inLegL ? (v - lvL0) / (lvL1 - lvL0) : (v - lvR0) / (lvR1 - lvR0)); // 0=hip, 1=sole
        const tipMask = smoothstep(0.58, 0.80, vLoc);
        const footCol =
          speciesId === 'bep'
            ? orangePawRgb
            : speciesId === 'bo' || speciesId === 'miu'
              ? whiteRgb
              : speciesId === 'bong' || speciesId === 'hatde' || speciesId === 'bang' || speciesId === 'bot' || speciesId === 'gai' || speciesId === 'li' || speciesId === 'mai'
                ? accentRgb
                : bellyRgb;
        rgb = mixRgb(rgb, footCol, tipMask * 0.92);
      }

      // 4. Ears L/R
      const inEarL = u >= euL0 - 0.015 && u <= euL1 + 0.015 && v >= evL0 - 0.015 && v <= evL1 + 0.015;
      const inEarR = u >= euR0 - 0.015 && u <= euR1 + 0.015 && v >= evR0 - 0.015 && v <= evR1 + 0.015;
      if (inEarL || inEarR) {
        const uLoc = clamp01(inEarL ? (u - euL0) / (euL1 - euL0) : (u - euR0) / (euR1 - euR0));
        const vLoc = clamp01(1 - (inEarL ? (v - evL0) / (evL1 - evL0) : (v - evR0) / (evR1 - evR0)));
        if (speciesId === 'miu') {
          rgb = mixRgb(rgb, inEarL ? orangeRgb : chocoRgb, 0.92);
        } else if (speciesId === 'bu') {
          rgb = [...accentRgb];
        } else if (speciesId === 'suong' || speciesId === 'gai' || speciesId === 'li' || speciesId === 'mai') {
          rgb = mixRgb(rgb, earInRgb, 0.85);
        }
        const innerEar = softEllipse(uLoc, vLoc, 0.5, 0.45, 0.22, 0.34, 0.25);
        if (speciesId !== 'bep' && speciesId !== 'com' && speciesId !== 'bu') {
          rgb = mixRgb(rgb, earInRgb, innerEar);
        }
      }

      // 5. Tail Tile
      if (u >= tu0 - 0.015 && u <= tu1 + 0.015 && v >= tv0 - 0.015 && v <= tv1 + 0.015) {
        const vLoc = clamp01(1 - (v - tv0) / (tv1 - tv0)); // 0=base, 1=tip
        if (speciesId === 'bong') {
          const band = Math.sin(vLoc * Math.PI * 7);
          rgb = mixRgb(rgb, accentRgb, smoothstep(0.05, 0.4, band));
        } else if (speciesId === 'miu') {
          rgb = mixRgb(rgb, chocoRgb, smoothstep(0.55, 0.78, vLoc));
        } else if (speciesId === 'bo' || speciesId === 'mochi') {
          rgb = mixRgb(rgb, whiteRgb, 0.4 * vLoc);
        } else if (speciesId === 'suong') {
          rgb = mixRgb(rgb, whiteRgb, smoothstep(0.62, 0.88, vLoc));
        } else if (speciesId === 'li') {
          rgb = mixRgb(rgb, accentRgb, smoothstep(0.65, 0.90, vLoc));
        }
      }

      // 6. Species Extras Tile (u in [0.76..0.98], v in [0.43..0.55])
      if (u >= su0 - 0.015 && u <= su1 + 0.015 && v >= sv0 - 0.015 && v <= sv1 + 0.015) {
        const uLoc = clamp01((u - su0) / (su1 - su0));
        if (speciesId === 'hatde') {
          // Left half [0..0.5] = bright tangerine, Right half [0.5..1.0] = crisp leaf green
          rgb = uLoc < 0.55 ? [...tangerineRgb] : [...leafRgb];
        } else if (speciesId === 'bu') {
          rgb = [...accentRgb];
        } else if (speciesId === 'bo' || speciesId === 'mochi') {
          rgb = [...whiteRgb];
        } else if (speciesId === 'bang' || speciesId === 'gai' || speciesId === 'mai') {
          rgb = [...accentRgb];
        }
      }

      // 7. Eyes L/R Tiles (glossy obsidian-espresso iris)
      if (u < 0.49 && v >= 0.60 && v <= 0.80) {
        rgb = [34, 18, 12];
      }

      // 8. Snout & Mouth Tiles
      if (u <= nu1 + 0.015 && v >= nv0 - 0.015) {
        rgb = [...noseRgb];
      } else if (u >= mu0 - 0.015 && u <= mu1 + 0.015 && v >= mv0 - 0.015) {
        const uLoc = clamp01((u - mu0) / (mu1 - mu0));
        const vLoc = clamp01((v - mv0) / (mv1 - mv0));
        rgb = mixRgb(mouthInteriorRgb, tongueRgb, softEllipse(uLoc, vLoc, 0.5, 0.72, 0.25, 0.22, 0.3));
      }

      // 9. Detail Swatch (Cross-stitch paw pad & tag showcase)
      if (u >= 0.50 && v >= 0.60) {
        rgb = mixRgb(bellyRgb, stitchThreadRgb, 0.15 * crossStitchLine(px, py, size * 0.54, size * 0.80, size * 0.94, size * 0.80));
      }

      // Add subtle plush micro-fiber variation on fur tiles only
      const isGlossyTile = u < 0.49 && v >= 0.60;
      const mod = isGlossyTile ? 0 : fiber;
      const idx = (py * size + px) * 4;
      data[idx] = Math.max(0, Math.min(255, Math.round(rgb[0] + mod)));
      data[idx + 1] = Math.max(0, Math.min(255, Math.round(rgb[1] + mod)));
      data[idx + 2] = Math.max(0, Math.min(255, Math.round(rgb[2] + mod)));
      data[idx + 3] = 255;
    }
  }

  return sharp(data, { raw: { width: size, height: size, channels: 4 } })
    .png({ compressionLevel: 9, palette: true, quality: 92 })
    .toBuffer();
}

/**
 * Generates a shared 512x512 Tangent-Space Normal Map PNG featuring woven plush micro-fur
 * fibers and embossed cross-stitch seams along belly/back/limb boundaries.
 */
export async function generatePlushStitchNormalPng(size = 512) {
  const data = Buffer.alloc(size * size * 4);
  const heightMap = new Float32Array(size * size);

  const [bu0, bu1, bv0, bv1] = UV_ATLAS.body;

  for (let py = 0; py < size; py += 1) {
    const v = (py + 0.5) / size;
    for (let px = 0; px < size; px += 1) {
      const u = (px + 0.5) / size;
      // Keep eyes & snout glossy/smooth
      if (u < 0.49 && v >= 0.60) {
        heightMap[py * size + px] = 0;
        continue;
      }

      // Smooth woven plush micro-tuft pattern (multi-frequency knit without white-noise bloat)
      const tuft1 = Math.sin(px * 0.78 + Math.sin(py * 0.42) * 1.4) * Math.cos(py * 0.88);
      const tuft2 = Math.sin(px * 0.35 - py * 0.45) * 0.35;
      let h = (tuft1 * 0.55 + tuft2) * 0.45;

      // Cross-stitch seams on body tile
      if (u <= 0.50 && v <= 0.60) {
        const uLoc = (u - bu0) / (bu1 - bu0);
        const vLoc = 1 - (v - bv0) / (bv1 - bv0);
        // Belly oval stitch depression + raised thread X
        const bDist = Math.hypot((uLoc - 0.5) / 0.145, (vLoc - 0.23) / 0.145);
        if (Math.abs(bDist - 1.0) < 0.06) {
          h -= 0.75 * Math.cos((bDist - 1.0) * 50);
        }
        // Center back seam
        if (Math.abs(uLoc - 0.0) < 0.025 || Math.abs(uLoc - 1.0) < 0.025) {
          h -= 0.6;
        }
      }

      // Cross-stitch showcase band in detail area
      const stitch = crossStitchLine(px, py, size * 0.54, size * 0.80, size * 0.94, size * 0.80, 14);
      h += stitch * 1.1;

      heightMap[py * size + px] = h;
    }
  }

  const strength = 2.6;
  for (let py = 0; py < size; py += 1) {
    const py0 = Math.max(0, py - 1);
    const py1 = Math.min(size - 1, py + 1);
    for (let px = 0; px < size; px += 1) {
      const px0 = Math.max(0, px - 1);
      const px1 = Math.min(size - 1, px + 1);
      const dx = (heightMap[py * size + px1] - heightMap[py * size + px0]) * strength;
      const dy = (heightMap[py1 * size + px] - heightMap[py0 * size + px]) * strength;
      let nx = -dx;
      let ny = -dy;
      let nz = 1.0;
      const len = Math.hypot(nx, ny, nz) || 1;
      nx /= len;
      ny /= len;
      nz /= len;

      const idx = (py * size + px) * 4;
      data[idx] = Math.round((nx * 0.5 + 0.5) * 255);
      data[idx + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      data[idx + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      data[idx + 3] = 255;
    }
  }

  return sharp(data, { raw: { width: size, height: size, channels: 4 } })
    .png({ compressionLevel: 9, palette: true, colours: 64, dither: 0 })
    .toBuffer();
}

/**
 * Generates a compact 256x256 Metallic-Roughness map PNG (G=roughness ~0.92..0.98 for plush fur, B=metallic 0).
 */
export async function generatePlushRoughnessPng(size = 256) {
  const data = Buffer.alloc(size * size * 4);
  for (let py = 0; py < size; py += 1) {
    const v = (py + 0.5) / size;
    for (let px = 0; px < size; px += 1) {
      const u = (px + 0.5) / size;
      const isEye = u < 0.49 && v >= 0.60 && v <= 0.79;
      const isNose = u <= 0.24 && v >= 0.80;
      const rough = isEye ? 22 : isNose ? 48 : Math.round(236 + Math.sin(px * 0.4) * Math.cos(py * 0.4) * 8);
      const idx = (py * size + px) * 4;
      data[idx] = 255;
      data[idx + 1] = Math.max(0, Math.min(255, rough)); // Green = Roughness
      data[idx + 2] = 0; // Blue = Metallic (0.0)
      data[idx + 3] = 255;
    }
  }
  return sharp(data, { raw: { width: size, height: size, channels: 4 } })
    .png({ compressionLevel: 9, palette: true })
    .toBuffer();
}
