/**
 * Parametric Quad-Derived Smooth Indexed SkinnedMesh Generator (LOD0 & LOD1)
 * for all 8 Bonkimals species.
 *
 * - Coordinate System: +Y up, +Z forward, -X left, +X right, feet soles at y = 0.000.
 * - Clean quad-grid construction with area-weighted smooth normals & averaged UV seams.
 * - Non-overlapping UVs mapped strictly into UV_ATLAS tiles in [0, 1]^2.
 * - Full 28-bone skeleton skinning (JOINTS_0, WEIGHTS_0 summing to 1.0).
 * - 7 Facial & Deformation Morph Targets (blink, eyes_x, eyes_happy, mouth_open, mouth_ouch, squash, stretch).
 */
import { SPECIES_SPECS, UV_ATLAS } from './plushieTextures.mjs';
import {
  GAMEPLAY_28_BONES,
  buildCanonical28BoneDefinitions,
  buildSocketNodeDefinitions,
} from './poseAnimations.mjs';

const BONE_INDEX = Object.fromEntries(GAMEPLAY_28_BONES.map((name, i) => [name, i]));

/** Maps legacy Tier-1/Tier-2 weight labels to canonical 28-bone joint names. */
const LEGACY_WEIGHT_BONE_ALIAS = {
  spine: 'spine_01',
  chest: 'spine_03',
  fx_belly: 'spine_02',
  fx_cheek_l: 'head',
  fx_cheek_r: 'head',
  fx_ear_l: 'ear_l',
  fx_ear_r: 'ear_r',
  fx_tail_1: 'tail_01',
  fx_tail_2: 'tail_02',
  fx_foot_l: 'foot_l',
  fx_foot_r: 'foot_r',
  fx_species_crown: 'head',
  socket_hand_l: 'hand_l',
  socket_hand_r: 'hand_r',
};

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function clamp01(v) {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function smoothstep(e0, e1, x) {
  const t = clamp01((x - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

/**
 * Container accumulating geometry for one PBR material primitive while keeping
 * smooth normals, UVs, bone skinning, and semantic vertex roles for morph targets.
 */
class PartMeshBuilder {
  constructor() {
    this.positions = [];
    this.normals = [];
    this.uvs = [];
    this.joints = [];
    this.weights = [];
    this.indices = [];
    this.roles = [];
  }

  vertexCount() {
    return this.positions.length / 3;
  }

  addVertex(x, y, z, u, v, jointWeights, roleMeta = { role: 'body' }) {
    const idx = this.vertexCount();
    this.positions.push(x, y, z);
    this.normals.push(0, 1, 0);
    this.uvs.push(u, v);

    // Remap legacy bone names into canonical 28-bone indices and merge duplicate slots
    const mergedWeights = new Map();
    for (const [rawName, w] of Object.entries(jointWeights)) {
      if (!(w > 1e-4)) continue;
      const canonName = LEGACY_WEIGHT_BONE_ALIAS[rawName] ?? rawName;
      mergedWeights.set(canonName, (mergedWeights.get(canonName) ?? 0) + w);
    }
    // Sort & normalize top 4 bone weights strictly summing to 1.0
    const entries = Array.from(mergedWeights.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4);

    if (entries.length === 0) {
      entries.push(['pelvis', 1.0]);
    }
    const sum = entries.reduce((acc, [, w]) => acc + w, 0) || 1;
    const j4 = [0, 0, 0, 0];
    const w4 = [0, 0, 0, 0];
    for (let i = 0; i < entries.length; i += 1) {
      j4[i] = BONE_INDEX[entries[i][0]] ?? 0;
      w4[i] = entries[i][1] / sum;
    }
    // Enforce exact IEEE sum = 1.0 by fixing residual on dominant weight
    const exactSum = w4[0] + w4[1] + w4[2] + w4[3];
    w4[0] += 1.0 - exactSum;

    this.joints.push(...j4);
    this.weights.push(...w4);
    this.roles.push(roleMeta);
    return idx;
  }

  addTriangle(a, b, c) {
    // Reject degenerate triangles
    const ax = this.positions[a * 3], ay = this.positions[a * 3 + 1], az = this.positions[a * 3 + 2];
    const bx = this.positions[b * 3], by = this.positions[b * 3 + 1], bz = this.positions[b * 3 + 2];
    const cx = this.positions[c * 3], cy = this.positions[c * 3 + 1], cz = this.positions[c * 3 + 2];
    const abx = bx - ax, aby = by - ay, abz = bz - az;
    const acx = cx - ax, acy = cy - ay, acz = cz - az;
    const nx = aby * acz - abz * acy;
    const ny = abz * acx - abx * acz;
    const nz = abx * acy - aby * acx;
    if (nx * nx + ny * ny + nz * nz < 1e-14) return;
    this.indices.push(a, b, c);
  }

  /** Computes smooth area-weighted vertex normals, welding coincidental seam vertices. */
  computeSmoothNormals() {
    const vCount = this.vertexCount();
    const acc = new Float32Array(vCount * 3);

    for (let i = 0; i < this.indices.length; i += 3) {
      const ia = this.indices[i];
      const ib = this.indices[i + 1];
      const ic = this.indices[i + 2];
      const ax = this.positions[ia * 3], ay = this.positions[ia * 3 + 1], az = this.positions[ia * 3 + 2];
      const bx = this.positions[ib * 3], by = this.positions[ib * 3 + 1], bz = this.positions[ib * 3 + 2];
      const cx = this.positions[ic * 3], cy = this.positions[ic * 3 + 1], cz = this.positions[ic * 3 + 2];

      const abx = bx - ax, aby = by - ay, abz = bz - az;
      const acx = cx - ax, acy = cy - ay, acz = cz - az;
      const nx = aby * acz - abz * acy;
      const ny = abz * acx - abx * acz;
      const nz = abx * acy - aby * acx;

      acc[ia * 3] += nx; acc[ia * 3 + 1] += ny; acc[ia * 3 + 2] += nz;
      acc[ib * 3] += nx; acc[ib * 3 + 1] += ny; acc[ib * 3 + 2] += nz;
      acc[ic * 3] += nx; acc[ic * 3 + 1] += ny; acc[ic * 3 + 2] += nz;
    }

    // Weld normals across identical spatial positions (UV seam smoothing)
    const bucket = new Map();
    for (let v = 0; v < vCount; v += 1) {
      const key = `${Math.round(this.positions[v * 3] * 2000)}_${Math.round(this.positions[v * 3 + 1] * 2000)}_${Math.round(this.positions[v * 3 + 2] * 2000)}`;
      let sum = bucket.get(key);
      if (!sum) {
        sum = [0, 0, 0, []];
        bucket.set(key, sum);
      }
      sum[0] += acc[v * 3];
      sum[1] += acc[v * 3 + 1];
      sum[2] += acc[v * 3 + 2];
      sum[3].push(v);
    }

    for (const [sx, sy, sz, verts] of bucket.values()) {
      const len = Math.hypot(sx, sy, sz) || 1;
      const nx = sx / len;
      const ny = sy / len;
      const nz = sz / len;
      for (const v of verts) {
        this.normals[v * 3] = nx;
        this.normals[v * 3 + 1] = ny;
        this.normals[v * 3 + 2] = nz;
      }
    }
  }

  /**
   * Adds a quad-grid lofted surface parameterized by rings iv=0..rows, iu=0..cols.
   * pointFn(uLoc, vLoc) -> { pos:[x,y,z], weights:{bone:w}, role?:object }
   */
  addQuadGrid(rows, cols, uvTile, pointFn, options = {}) {
    const { capBottom = true, capTop = true, flipV = false, flipWinding = false } = options;
    const [u0, u1, v0, v1] = uvTile;
    const grid = [];

    for (let iv = 0; iv <= rows; iv += 1) {
      const vLoc = iv / rows;
      const vTex = flipV ? lerp(v1, v0, vLoc) : lerp(v0, v1, vLoc);
      const rowVerts = [];
      for (let iu = 0; iu <= cols; iu += 1) {
        const uLoc = iu / cols;
        const uTex = lerp(u0, u1, uLoc);
        const res = pointFn(uLoc, vLoc);
        const vi = this.addVertex(
          res.pos[0],
          res.pos[1],
          res.pos[2],
          uTex,
          vTex,
          res.weights,
          res.role ?? { role: 'body' },
        );
        rowVerts.push(vi);
      }
      grid.push(rowVerts);
    }

    for (let iv = 0; iv < rows; iv += 1) {
      for (let iu = 0; iu < cols; iu += 1) {
        const a = grid[iv][iu];
        const b = grid[iv][iu + 1];
        const c = grid[iv + 1][iu + 1];
        const d = grid[iv + 1][iu];
        if (!flipWinding) {
          this.addTriangle(a, b, c);
          this.addTriangle(a, c, d);
        } else {
          this.addTriangle(a, c, b);
          this.addTriangle(a, d, c);
        }
      }
    }

    if (capBottom) {
      const res0 = pointFn(0.5, 0);
      const center = this.addVertex(
        res0.center?.[0] ?? res0.pos[0],
        res0.center?.[1] ?? res0.pos[1],
        res0.center?.[2] ?? res0.pos[2],
        (u0 + u1) * 0.5,
        flipV ? v1 : v0,
        res0.weights,
        res0.role ?? { role: 'body' },
      );
      for (let iu = 0; iu < cols; iu += 1) {
        if (!flipWinding) {
          this.addTriangle(center, grid[0][iu + 1], grid[0][iu]);
        } else {
          this.addTriangle(center, grid[0][iu], grid[0][iu + 1]);
        }
      }
    }

    if (capTop) {
      const res1 = pointFn(0.5, 1);
      const center = this.addVertex(
        res1.center?.[0] ?? res1.pos[0],
        res1.center?.[1] ?? res1.pos[1],
        res1.center?.[2] ?? res1.pos[2],
        (u0 + u1) * 0.5,
        flipV ? v0 : v1,
        res1.weights,
        res1.role ?? { role: 'body' },
      );
      for (let iu = 0; iu < cols; iu += 1) {
        if (!flipWinding) {
          this.addTriangle(center, grid[rows][iu], grid[rows][iu + 1]);
        } else {
          this.addTriangle(center, grid[rows][iu + 1], grid[rows][iu]);
        }
      }
    }
  }

  /** Adds a smooth closed ellipsoid inside a dedicated UV tile. */
  addEllipsoid(rows, cols, uvTile, center, radii, rotY = 0, weights = { head: 1.0 }, roleMeta = { role: 'body' }) {
    const cy = Math.cos(rotY);
    const sy = Math.sin(rotY);
    this.addQuadGrid(
      rows,
      cols,
      uvTile,
      (uLoc, vLoc) => {
        const theta = (uLoc - 0.5) * Math.PI * 2; // uLoc=0.5 -> +Z front (theta=0)
        const phi = lerp(0.06, Math.PI - 0.06, 1 - vLoc);
        const sp = Math.sin(phi);
        const lx = Math.sin(theta) * sp * radii[0];
        const ly = Math.cos(phi) * radii[1];
        const lz = Math.cos(theta) * sp * radii[2];
        const rx = lx * cy + lz * sy;
        const rz = -lx * sy + lz * cy;
        const poleY = vLoc < 0.5 ? center[1] - radii[1] : center[1] + radii[1];
        return {
          pos: [center[0] + rx, center[1] + ly, center[2] + rz],
          center: [center[0], poleY, center[2]],
          weights,
          role: roleMeta,
        };
      },
      { capBottom: true, capTop: true, flipV: false },
    );
  }

  /** Builds 7 glTF Morph Targets (POSITION deltas) across all vertices in this primitive. */
  buildMorphTargets(speciesId) {
    const vCount = this.vertexCount();
    const spec = SPECIES_SPECS[speciesId];
    const [ex, ey, ez] = spec.eyeSocketCenter;
    const mouthCenterY = speciesId === 'hatde' ? 0.90 : speciesId === 'com' ? 0.87 : 0.875;
    const mouthCenterZ = speciesId === 'hatde' ? 0.52 : 0.48;

    const deltas = Array.from({ length: 7 }, () => new Float32Array(vCount * 3));

    for (let i = 0; i < vCount; i += 1) {
      const x = this.positions[i * 3];
      const y = this.positions[i * 3 + 1];
      const z = this.positions[i * 3 + 2];
      const meta = this.roles[i];
      const role = meta.role;

      // 0: blink
      if (role === 'iris' || role === 'pupil') {
        const cy = meta.ey ?? ey;
        deltas[0][i * 3 + 1] = (cy - y) * 0.86;
        deltas[0][i * 3 + 2] = -0.012;
      } else if (role === 'lid') {
        deltas[0][i * 3 + 1] = -0.036;
        deltas[0][i * 3 + 2] = 0.022;
      } else if (role === 'catch') {
        deltas[0][i * 3 + 1] = ((meta.ey ?? ey) - y) * 0.65;
        deltas[0][i * 3 + 2] = -0.028;
      }

      // 1: eyes_x (KO dizzy X_X)
      if (role === 'iris' || role === 'pupil' || role === 'lid' || role === 'catch') {
        deltas[1][i * 3 + 2] = -0.036;
      } else if (role === 'x_eye') {
        const cx = meta.ex ?? (x < 0 ? -ex : ex);
        const cy = meta.ey ?? ey;
        const cz = meta.ez ?? ez;
        // Expand from tucked miniature state to bold X bars at front of eye
        deltas[1][i * 3] = (x - cx) * 5.2;
        deltas[1][i * 3 + 1] = (y - cy) * 5.2;
        deltas[1][i * 3 + 2] = (cz + 0.024) - z;
      }

      // 2: eyes_happy (^ ^ joyful crescent)
      if (role === 'iris' || role === 'pupil') {
        const cx = meta.ex ?? (x < 0 ? -ex : ex);
        const cy = meta.ey ?? ey;
        const dxEye = x - cx;
        const arch = 0.024 - Math.min(0.036, dxEye * dxEye * 11.0);
        const targetY = cy + arch + (y - cy) * 0.22;
        deltas[2][i * 3 + 1] = targetY - y;
      } else if (role === 'catch') {
        deltas[2][i * 3 + 2] = -0.028;
      } else if (role === 'body' && y > 0.85 && y < 1.02 && z > 0.14 && Math.abs(x) > 0.15) {
        deltas[2][i * 3 + 1] = 0.014;
      }

      // 3: mouth_open
      if (role === 'mouth') {
        if (y < mouthCenterY) {
          deltas[3][i * 3 + 1] = -0.044;
          deltas[3][i * 3 + 2] = 0.032;
        } else {
          deltas[3][i * 3 + 1] = 0.010;
          deltas[3][i * 3 + 2] = 0.026;
        }
      } else if (role === 'beak_lower') {
        deltas[3][i * 3 + 1] = -0.042;
        deltas[3][i * 3 + 2] = -0.010;
      } else if (role === 'tooth') {
        deltas[3][i * 3 + 1] = 0.010;
      } else if (role === 'body' && z > mouthCenterZ - 0.12 && Math.abs(x) < 0.12 && y > 0.78 && y < 0.87) {
        deltas[3][i * 3 + 1] = -0.015;
      }

      // 4: mouth_ouch
      if (role === 'mouth') {
        deltas[4][i * 3] = -x * 0.42;
        deltas[4][i * 3 + 1] = -0.010;
        deltas[4][i * 3 + 2] = 0.028;
      } else if (role === 'beak_lower') {
        deltas[4][i * 3 + 1] = -0.016;
      } else if (role === 'body' && z > 0.20 && y > 1.12 && y < 1.24 && Math.abs(x) < 0.18) {
        deltas[4][i * 3 + 1] = -0.012;
      }

      // 5: squash (volume-preserving squish grounded at y=0)
      deltas[5][i * 3] = x * 0.14;
      deltas[5][i * 3 + 1] = -y * 0.19;
      deltas[5][i * 3 + 2] = z * 0.14;

      // 6: stretch (volume-preserving jump stretch grounded at y=0)
      deltas[6][i * 3] = -x * 0.10;
      deltas[6][i * 3 + 1] = y * 0.16;
      deltas[6][i * 3 + 2] = -z * 0.10;
    }

    return deltas;
  }

  toData(speciesId) {
    this.computeSmoothNormals();
    return {
      positions: Float32Array.from(this.positions),
      normals: Float32Array.from(this.normals),
      uvs: Float32Array.from(this.uvs),
      joints: Uint16Array.from(this.joints),
      weights: Float32Array.from(this.weights),
      indices: Uint16Array.from(this.indices),
      targets: this.buildMorphTargets(speciesId),
    };
  }
}

/**
 * Evaluates unified Body+Head lofted cross-section at (uLoc around azimuth, vLoc hip->crown).
 * uLoc=0.5 faces +Z forward, uLoc=0.25 faces -X left, uLoc=0.75 faces +X right.
 */
function sampleUnifiedBodyProfile(speciesId, uLoc, vLoc) {
  // Theta=0 at uLoc=0.5 (+Z forward), pi at back (-Z), -pi/2 at left (-X), +pi/2 at right (+X)
  const theta = (uLoc - 0.5) * Math.PI * 2;
  const sinT = Math.sin(theta);
  const cosT = Math.cos(theta);

  // Smooth chibi height profile (vLoc=0..1 -> y=0.17..crownHeight)
  const crownY = SPECIES_SPECS[speciesId].crownHeight;
  const y = lerp(0.17, crownY - 0.02, vLoc);

  // Base radius envelope (hip -> chubby belly -> neck -> cheeks -> skull -> crown)
  const profileKeys = [
    [0.00, 0.08],
    [0.08, 0.29],
    [0.22, 0.390], // chubby belly
    [0.36, 0.365], // chest
    [0.44, 0.355], // plush neck (gentle, no harsh pinch)
    [0.56, 0.480], // lower cheeks
    [0.68, 0.515], // plump chibi cheek peak
    [0.82, 0.445], // forehead
    [0.94, 0.265],
    [1.00, 0.035],
  ];

  let rx = 0.34;
  for (let i = 0; i < profileKeys.length - 1; i += 1) {
    const [vA, rA] = profileKeys[i];
    const [vB, rB] = profileKeys[i + 1];
    if (vLoc >= vA && vLoc <= vB) {
      const t = smoothstep(vA, vB, vLoc);
      rx = lerp(rA, rB, t);
      break;
    }
  }
  let rz = rx * 0.94;

  // Front belly plush bulge (y in 0.22..0.66, front +Z)
  if (vLoc < 0.45 && cosT > 0) {
    const bellyCurve = Math.sin(clamp01(vLoc / 0.45) * Math.PI);
    rz += bellyCurve * cosT * 0.065;
  }

  // Species silhouette sculpting
  let yOff = 0;
  let zOff = 0;
  if (speciesId === 'com') {
    // Frog: wider smiling cheeks + twin raised eye-domes on crown
    if (vLoc > 0.44) {
      rx *= 1.11;
      rz *= 0.96;
    }
    const domeL = Math.exp(-(Math.pow(sinT + 0.48, 2) / 0.085 + Math.pow(vLoc - 0.85, 2) / 0.012));
    const domeR = Math.exp(-(Math.pow(sinT - 0.48, 2) / 0.085 + Math.pow(vLoc - 0.85, 2) / 0.012));
    const dome = (domeL + domeR) * smoothstep(-0.2, 0.4, cosT);
    yOff += dome * 0.085;
    rz += dome * 0.04;
  } else if (speciesId === 'hatde') {
    // Capybara: thick barrel torso + elongated boxy forward snout
    if (vLoc < 0.44) rx *= 1.07;
    if (vLoc > 0.48 && cosT > 0) {
      const snoutBell = smoothstep(0.48, 0.62, vLoc) * (1 - smoothstep(0.84, 0.96, vLoc));
      const boxWidth = Math.exp(-Math.pow(sinT / 0.55, 4));
      zOff += snoutBell * cosT * boxWidth * 0.19;
    }
  } else if (speciesId === 'bang') {
    // Penguin: broad lower body and narrower shoulders under a dark hood.
    if (vLoc < 0.46) rx *= 1.10;
    else if (vLoc > 0.62) rx *= 0.90;
    rz += Math.max(0, 0.42 - vLoc) * cosT * 0.045;
  } else if (speciesId === 'suong') {
    // Snow fox: tapered muzzle and a slightly narrow runner's torso.
    if (vLoc < 0.42) rx *= 0.95;
    if (vLoc > 0.48 && cosT > 0) {
      const muzzle = Math.exp(-(Math.pow(sinT / 0.42, 2) + Math.pow((vLoc - 0.57) / 0.09, 2)));
      zOff += muzzle * 0.14;
    }
  } else if (speciesId === 'gai') {
    // Hedgehog: round pear-shaped body leaves room for the dorsal quill mantle.
    if (vLoc < 0.48) rx *= 1.07;
    if (cosT < -0.15 && vLoc > 0.30 && vLoc < 0.86) rx += 0.035;
  } else if (speciesId === 'bot') {
    // Seal: low, broad torso with a smooth tapered head.
    if (vLoc < 0.53) {
      rx *= 1.12;
      rz *= 1.08;
      yOff -= 0.025;
    } else if (vLoc > 0.68) {
      rx *= 0.91;
    }
  } else if (speciesId === 'li') {
    // Otter: long, streamlined body and a small forward muzzle.
    if (vLoc < 0.48) {
      rx *= 0.93;
      rz *= 1.08;
    }
    if (vLoc > 0.49 && cosT > 0) {
      const muzzle = Math.exp(-(Math.pow(sinT / 0.43, 2) + Math.pow((vLoc - 0.57) / 0.10, 2)));
      zOff += muzzle * 0.12;
    }
  } else if (speciesId === 'mai') {
    // Turtle: compact neck and a raised shell silhouette along the back.
    if (vLoc < 0.47) rx *= 1.06;
    if (cosT < -0.1 && vLoc > 0.22 && vLoc < 0.67) {
      zOff -= Math.sin(clamp01((vLoc - 0.22) / 0.45) * Math.PI) * 0.12;
    }
  } else if (speciesId === 'bo' || speciesId === 'miu' || speciesId === 'bong') {
    // Fluffy side cheek ruffs
    const cheekArea = smoothstep(0.50, 0.60, vLoc) * (1 - smoothstep(0.68, 0.78, vLoc));
    const sideRuff = Math.pow(Math.abs(sinT), 2.5);
    rx += cheekArea * sideRuff * 0.048;
    if (speciesId === 'bo' && cosT > 0) {
      // Corgi soft forward muzzle
      const muzzle = Math.exp(-(Math.pow(sinT / 0.42, 2) + Math.pow((vLoc - 0.58) / 0.09, 2)));
      zOff += muzzle * 0.11;
    }
  } else if (speciesId === 'bu') {
    // Blue dino slightly forward rounded muzzle
    if (vLoc > 0.50 && cosT > 0) {
      const muzzle = Math.exp(-(Math.pow(sinT / 0.48, 2) + Math.pow((vLoc - 0.61) / 0.10, 2)));
      zOff += muzzle * 0.09;
    }
  }

  const px = sinT * rx;
  const py = y + yOff;
  const pz = cosT * rz + zOff;

  // Smooth multi-bone weights across pelvis -> spine -> chest -> head + fx_belly + fx_cheek_l/r
  const weights = {};
  if (py < 0.41) {
    const t = smoothstep(0.24, 0.41, py);
    weights.pelvis = 1 - t;
    weights.spine = t;
  } else if (py < 0.57) {
    const t = smoothstep(0.41, 0.57, py);
    weights.spine = 1 - t;
    weights.chest = t;
  } else if (py < 0.80) {
    const t = smoothstep(0.66, 0.80, py);
    weights.chest = 1 - t;
    weights.head = t;
  } else {
    weights.head = 1.0;
  }

  // Soft plush belly spring weight on front tummy
  if (py > 0.25 && py < 0.58 && pz > 0.15) {
    const bellyW = 0.36 * Math.sin(clamp01((py - 0.25) / 0.33) * Math.PI) * smoothstep(0.15, 0.32, pz);
    for (const k of Object.keys(weights)) weights[k] *= 1 - bellyW;
    weights.fx_belly = bellyW;
  }

  // Soft cheek spring weight on front cheeks
  if (py > 0.84 && py < 1.06 && pz > 0.02 && Math.abs(px) > 0.18) {
    const cheekW = 0.32 * smoothstep(0.18, 0.38, Math.abs(px)) * Math.sin(clamp01((py - 0.84) / 0.22) * Math.PI);
    weights.head = (weights.head ?? 0) * (1 - cheekW);
    weights[px < 0 ? 'fx_cheek_l' : 'fx_cheek_r'] = cheekW;
  }

  return {
    pos: [px, py, pz],
    center: [0, py, 0],
    weights,
    role: { role: 'body' },
  };
}

/**
 * Adds a 2-segment articulated quad-capsule limb (shoulder->elbow->paw or hip->knee->sole).
 */
function addLimbCapsule(builder, segsU, segsV, uvTile, points, radii, boneChain, options = {}) {
  const { flattenY = 1, flattenZ = 1, soleFlatY = null, footRole = null } = options;
  builder.addQuadGrid(
    segsV,
    segsU,
    uvTile,
    (uLoc, vLoc) => {
      // Sample polyline spine along vLoc in [0, 1]
      const segF = vLoc * (points.length - 1);
      const i0 = Math.min(points.length - 2, Math.floor(segF));
      const t = segF - i0;
      const p0 = points[i0];
      const p1 = points[i0 + 1];
      const cx = lerp(p0[0], p1[0], t);
      const cy = lerp(p0[1], p1[1], t);
      const cz = lerp(p0[2], p1[2], t);

      // Local tangent along limb
      let tx = p1[0] - p0[0];
      let ty = p1[1] - p0[1];
      let tz = p1[2] - p0[2];
      const tLen = Math.hypot(tx, ty, tz) || 1;
      tx /= tLen; ty /= tLen; tz /= tLen;

      // Build orthonormal frame (N, B)
      const ref = Math.abs(tz) < 0.85 ? [0, 0, 1] : [1, 0, 0];
      let bx = ty * ref[2] - tz * ref[1];
      let by = tz * ref[0] - tx * ref[2];
      let bz = tx * ref[1] - ty * ref[0];
      const bLen = Math.hypot(bx, by, bz) || 1;
      bx /= bLen; by /= bLen; bz /= bLen;
      const nx = by * tz - bz * ty;
      const ny = bz * tx - bx * tz;
      const nz = bx * ty - by * tx;

      // Taper radius smoothly at caps
      const baseR = lerp(radii[i0], radii[i0 + 1], t);
      const capScale = vLoc < 0.08
        ? Math.sin(clamp01(vLoc / 0.08) * (Math.PI * 0.5)) * 0.72 + 0.28
        : vLoc > 0.86
          ? Math.cos(clamp01((vLoc - 0.86) / 0.14) * (Math.PI * 0.46))
          : 1.0;
      const r = baseR * capScale;

      const ang = (uLoc - 0.5) * Math.PI * 2;
      const ca = Math.cos(ang);
      const sa = Math.sin(ang);

      let px = cx + (bx * sa + nx * ca) * r;
      let py = cy + (by * sa + ny * ca) * r * flattenY;
      let pz = cz + (bz * sa + nz * ca) * r * flattenZ;

      // Flatten foot soles cleanly onto y = 0.000!
      if (soleFlatY !== null && (py < soleFlatY || vLoc > 0.96)) {
        py = soleFlatY;
      }

      // Smooth 3-bone blending along limb length
      const weights = {};
      if (vLoc < 0.45) {
        const w = smoothstep(0.05, 0.45, vLoc);
        weights[boneChain[0]] = 1 - w;
        weights[boneChain[1]] = w;
      } else if (vLoc < 0.82 || !boneChain[2]) {
        const w = smoothstep(0.45, 0.82, vLoc);
        weights[boneChain[1]] = 1 - w;
        weights[boneChain[2] ?? boneChain[1]] = w;
      } else {
        const w = smoothstep(0.82, 0.98, vLoc);
        weights[boneChain[2]] = 1 - w * 0.55;
        if (footRole) weights[footRole] = w * 0.55;
      }

      return {
        pos: [px, py, pz],
        center: [cx, soleFlatY !== null && (cy < soleFlatY || vLoc > 0.96) ? soleFlatY : cy, cz],
        weights,
        role: { role: 'limb' },
      };
    },
    { capBottom: true, capTop: true },
  );
}

/**
 * Generates LOD0 (3,500-5,500 tris) or LOD1 (<= 1,500 tris) multi-primitive SkinnedMesh
 * for the specified Bonkimals species.
 */
export function buildSpeciesPlushieMeshes(speciesId, lod = 0) {
  const spec = SPECIES_SPECS[speciesId];
  const isLod1 = lod === 1;

  const fur = new PartMeshBuilder();
  const eye = new PartMeshBuilder();
  const catchMesh = new PartMeshBuilder();
  const snout = new PartMeshBuilder();

  // 1. Unified Body + Head
  fur.addQuadGrid(
    isLod1 ? 10 : 24,
    isLod1 ? 14 : 40,
    UV_ATLAS.body,
    (u, v) => sampleUnifiedBodyProfile(speciesId, u, v),
    { capBottom: true, capTop: true, flipV: true },
  );

  // 2. Articulated Left & Right Arms (or Wings for Bep!)
  const armU = isLod1 ? 6 : 12;
  const armV = isLod1 ? 4 : 10;
  for (const side of [-1, 1]) {
    const isL = side < 0;
    const tile = isL ? UV_ATLAS.arm_l : UV_ATLAS.arm_r;
    const chain = isL ? ['chest', 'upper_arm_l', 'forearm_l'] : ['chest', 'upper_arm_r', 'forearm_r'];
    if (speciesId === 'bep' || speciesId === 'bang' || speciesId === 'bot') {
      addLimbCapsule(
        fur,
        armU,
        armV,
        tile,
        [
          [side * 0.23, 0.63, 0.01],
          [side * 0.40, 0.52, 0.0],
          [side * 0.52, 0.40, -0.02],
        ],
        speciesId === 'bep' ? [0.115, 0.11, 0.075] : [0.13, 0.12, 0.07],
        chain,
        { flattenZ: speciesId === 'bot' ? 0.38 : 0.58 },
      );
    } else {
      addLimbCapsule(
        fur,
        armU,
        armV,
        tile,
        [
          [side * 0.24, 0.63, 0.01],
          [side * 0.41, 0.50, 0.05],
          [side * 0.47, 0.35, 0.12],
        ],
        [0.115, 0.11, 0.105],
        chain,
      );
    }
  }

  // 3. Articulated Left & Right Legs with flat soles strictly at y = 0.000
  const legU = isLod1 ? 6 : 12;
  const legV = isLod1 ? 4 : 10;
  for (const side of [-1, 1]) {
    const isL = side < 0;
    const tile = isL ? UV_ATLAS.leg_l : UV_ATLAS.leg_r;
    const chain = isL ? ['pelvis', 'thigh_l', 'shin_l'] : ['pelvis', 'thigh_r', 'shin_r'];
    const footBone = isL ? 'fx_foot_l' : 'fx_foot_r';
    addLimbCapsule(
      fur,
      legU,
      legV,
      tile,
      [
        [side * 0.17, 0.31, 0.02],
        [side * 0.17, 0.15, 0.03],
        [side * 0.17, 0.06, 0.08],
      ],
      [0.132, 0.125, speciesId === 'bep' ? 0.128 : 0.12],
      chain,
      { soleFlatY: 0.0, footRole: footBone },
    );
  }

  // 4. Species Ears & Crown Features
  const earU = isLod1 ? 5 : 12;
  const earV = isLod1 ? 3 : 7;
  for (const side of [-1, 1]) {
    const isL = side < 0;
    const tile = isL ? UV_ATLAS.ear_l : UV_ATLAS.ear_r;
    const earBone = isL ? 'fx_ear_l' : 'fx_ear_r';
    const wEar = { head: 0.2, [earBone]: 0.8 };

    if (speciesId === 'bo') {
      addLimbCapsule(
        fur, earU, earV, tile,
        [[side * 0.22, 1.28, -0.01], [side * 0.31, 1.50, -0.02], [side * 0.38, 1.70, -0.03]],
        [0.145, 0.118, 0.045],
        ['head', earBone, earBone],
        { flattenZ: 0.56 },
      );
    } else if (speciesId === 'miu') {
      addLimbCapsule(
        fur, earU, earV, tile,
        [[side * 0.23, 1.27, -0.01], [side * 0.30, 1.48, -0.02], [side * 0.36, 1.66, -0.03]],
        [0.132, 0.082, 0.022],
        ['head', earBone, earBone],
        { flattenZ: 0.55 },
      );
    } else if (speciesId === 'mochi') {
      addLimbCapsule(
        fur, earU, earV, tile,
        [[side * 0.17, 1.35, -0.02], [side * 0.21, 1.65, -0.03], [side * 0.24, 1.94, -0.05]],
        [0.105, 0.088, 0.055],
        ['head', earBone, earBone],
        { flattenZ: 0.54 },
      );
    } else if (speciesId === 'bep') {
      addLimbCapsule(
        fur, earU, earV, tile,
        [[side * 0.02, 1.42, 0.0], [side * 0.06, 1.54, -0.01], [side * 0.10, 1.62, -0.03]],
        [0.048, 0.034, 0.016],
        ['head', earBone, earBone],
        { flattenZ: 0.62 },
      );
    } else if (speciesId === 'bong') {
      fur.addEllipsoid(earV, earU, tile, [side * 0.34, 1.38, -0.02], [0.135, 0.135, 0.082], side * 0.2, wEar, { role: 'ear' });
    } else if (speciesId === 'hatde') {
      fur.addEllipsoid(earV, earU, tile, [side * 0.34, 1.31, -0.08], [0.085, 0.085, 0.052], side * 0.3, wEar, { role: 'ear' });
    } else if (speciesId === 'suong') {
      addLimbCapsule(
        fur, earU, earV, tile,
        [[side * 0.22, 1.29, -0.01], [side * 0.27, 1.50, -0.03], [side * 0.31, 1.72, -0.04]],
        [0.13, 0.10, 0.018],
        ['head', earBone, earBone],
        { flattenZ: 0.64 },
      );
    } else if (speciesId === 'gai') {
      fur.addEllipsoid(earV, earU, tile, [side * 0.31, 1.30, -0.01], [0.075, 0.08, 0.052], side * 0.2, wEar, { role: 'ear' });
    } else if (speciesId === 'bot') {
      fur.addEllipsoid(earV, earU, tile, [side * 0.35, 1.23, -0.02], [0.045, 0.045, 0.028], side * 0.2, wEar, { role: 'ear' });
    } else if (speciesId === 'li') {
      fur.addEllipsoid(earV, earU, tile, [side * 0.31, 1.31, -0.04], [0.082, 0.082, 0.052], side * 0.2, wEar, { role: 'ear' });
    } else if (speciesId === 'mai') {
      fur.addEllipsoid(earV, earU, tile, [side * 0.23, 1.25, 0.05], [0.045, 0.05, 0.03], side * 0.15, wEar, { role: 'ear' });
    }
  }

  // Species extras (tangerine, dorsal details, shell, and facial accents)
  const spU = isLod1 ? 5 : 10;
  const spV = isLod1 ? 3 : 6;
  if (speciesId === 'hatde') {
    // Tangerine perched on crown (left half of species UV tile -> bright tangerine)
    fur.addQuadGrid(
      spV, spU,
      [UV_ATLAS.species[0], (UV_ATLAS.species[0] + UV_ATLAS.species[1]) * 0.5 - 0.005, UV_ATLAS.species[2], UV_ATLAS.species[3]],
      (uLoc, vLoc) => {
        const theta = (uLoc - 0.5) * Math.PI * 2;
        const phi = lerp(0.08, Math.PI - 0.08, 1 - vLoc);
        const sp = Math.sin(phi);
        const cx = 0, cy = 1.49, cz = 0.02;
        const px = cx + Math.sin(theta) * sp * 0.145;
        const py = cy + Math.cos(phi) * 0.105;
        const pz = cz + Math.cos(theta) * sp * 0.145;
        return { pos: [px, py, pz], center: [cx, py, cz], weights: { fx_species_crown: 0.85, head: 0.15 }, role: { role: 'crown_prop' } };
      },
      { capBottom: true, capTop: true },
    );
    // Green leaf on top of tangerine (right half of species UV tile -> leaf green)
    fur.addQuadGrid(
      spV - 1, spU - 2,
      [(UV_ATLAS.species[0] + UV_ATLAS.species[1]) * 0.5 + 0.005, UV_ATLAS.species[1], UV_ATLAS.species[2], UV_ATLAS.species[3]],
      (uLoc, vLoc) => {
        const theta = (uLoc - 0.5) * Math.PI * 2;
        const phi = lerp(0.1, Math.PI - 0.1, 1 - vLoc);
        const sp = Math.sin(phi);
        const px = 0.05 + Math.sin(theta) * sp * 0.075;
        const py = 1.595 + Math.cos(phi) * 0.018 - px * 0.15;
        const pz = 0.02 + Math.cos(theta) * sp * 0.036;
        return { pos: [px, py, pz], center: [0.05, 1.595, 0.02], weights: { fx_species_crown: 1.0 }, role: { role: 'crown_prop' } };
      },
      { capBottom: true, capTop: true },
    );
  } else if (speciesId === 'bu') {
    // 5 Rounded Cobalt Felt Dorsal Spikes along head, neck, back, tail
    const spikes = [
      [1.46, -0.14, 0.072, { fx_species_crown: 0.8, head: 0.2 }],
      [1.24, -0.37, 0.078, { head: 1.0 }],
      [0.92, -0.35, 0.078, { head: 0.5, chest: 0.5 }],
      [0.64, -0.34, 0.078, { chest: 0.7, spine: 0.3 }],
      [0.40, -0.45, 0.072, { fx_tail_1: 0.7, pelvis: 0.3 }],
    ];
    for (const [sy, sz, sr, sw] of spikes) {
      fur.addEllipsoid(isLod1 ? 3 : 5, isLod1 ? 5 : 8, UV_ATLAS.species, [0, sy, sz], [sr * 0.62, sr * 1.05, sr * 1.32], 0, sw, { role: 'spike' });
    }
  } else if (speciesId === 'bo') {
    // Cozy white chest fluff tuft
    fur.addEllipsoid(spV, spU, UV_ATLAS.species, [0, 0.66, 0.28], [0.11, 0.065, 0.055], 0, { chest: 0.8, fx_belly: 0.2 }, { role: 'tuft' });
  } else if (speciesId === 'bang') {
    fur.addEllipsoid(spV, spU, UV_ATLAS.species, [0.02, 1.48, 0.015], [0.075, 0.09, 0.07], -0.15, { fx_species_crown: 0.75, head: 0.25 }, { role: 'crest' });
  } else if (speciesId === 'gai') {
    const quills = [
      [-0.20, 1.18, -0.20, 0.080],
      [-0.10, 1.36, -0.24, 0.086],
      [0.00, 1.40, -0.23, 0.090],
      [0.10, 1.36, -0.24, 0.086],
      [0.20, 1.18, -0.20, 0.080],
      [-0.20, 0.88, -0.28, 0.082],
      [0.00, 0.96, -0.34, 0.086],
      [0.20, 0.88, -0.28, 0.082],
    ];
    for (const [qx, qy, qz, qr] of quills) {
      const bone = qy > 1.05 ? 'head' : qy > 0.70 ? 'chest' : 'spine';
      fur.addEllipsoid(isLod1 ? 2 : 3, isLod1 ? 4 : 6, UV_ATLAS.species, [qx, qy, qz], [qr * 0.75, qr, qr * 1.45], qx * 0.8, { [bone]: 0.8, chest: bone === 'head' ? 0.2 : 0.0 }, { role: 'quill' });
    }
  } else if (speciesId === 'mai') {
    fur.addEllipsoid(isLod1 ? 4 : 7, isLod1 ? 6 : 10, UV_ATLAS.body, [0, 0.58, -0.22], [0.34, 0.255, 0.31], 0, { chest: 0.65, spine: 0.35 }, { role: 'shell' });
    const shellPlates = [
      [-0.16, 0.69, -0.28], [0, 0.78, -0.27], [0.16, 0.69, -0.28],
      [-0.12, 0.50, -0.40], [0.12, 0.50, -0.40],
    ];
    for (const [sx, sy, sz] of shellPlates) {
      fur.addEllipsoid(isLod1 ? 2 : 3, isLod1 ? 4 : 5, UV_ATLAS.species, [sx, sy, sz], [0.09, 0.065, 0.035], 0, { chest: 0.65, spine: 0.35 }, { role: 'shell_plate' });
    }
  }

  // 5. Articulated Tails
  const tailU = isLod1 ? 6 : 12;
  const tailV = isLod1 ? 3 : 8;
  if (speciesId === 'miu') {
    addLimbCapsule(
      fur, tailU, tailV, UV_ATLAS.tail,
      [[0.0, 0.31, -0.28], [0.08, 0.56, -0.50], [-0.02, 0.88, -0.54], [0.02, 1.03, -0.48]],
      [0.068, 0.058, 0.052, 0.044],
      ['pelvis', 'fx_tail_1', 'fx_tail_2'],
    );
  } else if (speciesId === 'bong') {
    addLimbCapsule(
      fur, tailU, tailV, UV_ATLAS.tail,
      [[0.0, 0.33, -0.27], [0.0, 0.42, -0.47], [0.0, 0.52, -0.65]],
      [0.125, 0.155, 0.145],
      ['pelvis', 'fx_tail_1', 'fx_tail_2'],
    );
  } else if (speciesId === 'bu') {
    addLimbCapsule(
      fur, tailU, tailV, UV_ATLAS.tail,
      [[0.0, 0.34, -0.24], [0.0, 0.29, -0.45], [0.0, 0.24, -0.66]],
      [0.185, 0.125, 0.075],
      ['pelvis', 'fx_tail_1', 'fx_tail_2'],
    );
  } else if (speciesId === 'suong') {
    addLimbCapsule(
      fur, tailU, tailV, UV_ATLAS.tail,
      [[0.0, 0.32, -0.27], [0.02, 0.40, -0.48], [0.04, 0.48, -0.62]],
      [0.13, 0.18, 0.17],
      ['pelvis', 'fx_tail_1', 'fx_tail_2'],
    );
  } else if (speciesId === 'li') {
    addLimbCapsule(
      fur, tailU, tailV, UV_ATLAS.tail,
      [[0.0, 0.31, -0.25], [0.0, 0.27, -0.47], [0.0, 0.23, -0.64]],
      [0.11, 0.10, 0.065],
      ['pelvis', 'fx_tail_1', 'fx_tail_2'],
    );
  } else {
    fur.addEllipsoid(
      tailV, tailU, UV_ATLAS.tail,
      [0, 0.33, -0.33],
      [0.10, 0.10, 0.11],
      0,
      { pelvis: 0.25, fx_tail_1: 0.5, fx_tail_2: 0.25 },
      { role: 'tail' },
    );
  }

  // 6. Glossy Button Eyes, Upper Eyelids & X-Eye Cross Bars (Primitive 1)
  const eyeU = isLod1 ? 5 : 12;
  const eyeV = isLod1 ? 3 : 8;
  const [sx, sy, sz] = spec.eyeSocketCenter;
  const [exS, eyS, ezS] = spec.eyeScale;
  const eyeRx = 0.066 * exS;
  const eyeRy = 0.066 * eyS;
  const eyeRz = 0.066 * ezS;

  for (const side of [-1, 1]) {
    const isL = side < 0;
    const eyeTile = isL ? UV_ATLAS.eye_l : UV_ATLAS.eye_r;
    const cx = side * sx;
    const cy = sy;
    // Sit glossy button eyes +0.022m proud outside head surface to guarantee zero clipping/z-fighting
    const cz = sz + 0.022;
    const yaw = side * spec.eyeTiltY;

    // Button eye sphere
    eye.addEllipsoid(eyeV, eyeU, eyeTile, [cx, cy, cz], [eyeRx, eyeRy, eyeRz], yaw, { head: 1.0 }, {
      role: 'iris',
      ex: cx,
      ey: cy,
      ez: cz,
    });

    // Upper eyelid shutter (tucked slightly back/up, slides forward+down on blink)
    eye.addEllipsoid(
      isLod1 ? 3 : 5,
      isLod1 ? 5 : 9,
      eyeTile,
      [cx, cy + eyeRy * 0.68, cz - 0.008],
      [eyeRx * 1.05, eyeRy * 0.42, eyeRz * 0.92],
      yaw,
      { head: 1.0 },
      { role: 'lid', ex: cx, ey: cy, ez: cz },
    );

    // Optional chill half-lid for Hat De Capybara
    if (spec.halfLidded) {
      fur.addEllipsoid(
        isLod1 ? 3 : 4,
        isLod1 ? 5 : 8,
        UV_ATLAS.body,
        [cx, cy + 0.030, cz + 0.015],
        [eyeRx * 1.06, 0.018, 0.028],
        yaw,
        { head: 1.0 },
        { role: 'half_lid' },
      );
    }

    // Twin diagonal X-eye cross bars (tucked compactly inside socket at rest, pop forward on eyes_x)
    for (const diag of [-1, 1]) {
      eye.addQuadGrid(
        2,
        4,
        eyeTile,
        (uLoc, vLoc) => {
          const tAlong = (vLoc - 0.5) * 0.022;
          const ang = (uLoc - 0.5) * Math.PI * 2;
          const rBar = 0.0024;
          const lx = tAlong * Math.cos(Math.PI * 0.25 * diag) - Math.sin(ang) * rBar * Math.sin(Math.PI * 0.25 * diag);
          const ly = tAlong * Math.sin(Math.PI * 0.25 * diag) + Math.sin(ang) * rBar * Math.cos(Math.PI * 0.25 * diag);
          const lz = Math.cos(ang) * rBar;
          return {
            pos: [cx + lx, cy + ly, cz - 0.026 + lz],
            center: [cx + tAlong * Math.cos(Math.PI * 0.25 * diag), cy + tAlong * Math.sin(Math.PI * 0.25 * diag), cz - 0.026],
            weights: { head: 1.0 },
            role: { role: 'x_eye', ex: cx, ey: cy, ez: cz },
          };
        },
        { capBottom: true, capTop: true },
      );
    }

    // Crisp Eye Catchlights (Primitive 2)
    const cRows = isLod1 ? 3 : 4;
    const cCols = isLod1 ? 4 : 6;
    catchMesh.addEllipsoid(
      cRows, cCols, eyeTile,
      [cx - side * 0.012, cy + 0.020, cz + eyeRz * 0.78],
      [0.015, 0.015, 0.010],
      yaw,
      { head: 1.0 },
      { role: 'catch', ex: cx, ey: cy, ez: cz },
    );
    catchMesh.addEllipsoid(
      cRows, cCols, eyeTile,
      [cx + side * 0.014, cy - 0.016, cz + eyeRz * 0.76],
      [0.008, 0.008, 0.006],
      yaw,
      { head: 1.0 },
      { role: 'catch', ex: cx, ey: cy, ez: cz },
    );
  }

  // Cute white bucktooth for Mochi / twin fangs for Bu in Catchlight/White gloss primitive
  if (speciesId === 'mochi') {
    catchMesh.addEllipsoid(3, 4, UV_ATLAS.mouth, [0, 0.858, 0.486], [0.018, 0.017, 0.009], 0, { head: 1.0 }, { role: 'tooth' });
  } else if (speciesId === 'bu') {
    for (const side of [-1, 1]) {
      catchMesh.addEllipsoid(3, 4, UV_ATLAS.mouth, [side * 0.065, 0.865, 0.485], [0.012, 0.022, 0.010], 0, { head: 1.0 }, { role: 'tooth' });
    }
  }

  // 7. Snout / Duck Beak, Curved Smile Tube & Mouth Pocket (Primitive 3 + Dark Smile on Eye Primitive)
  const snU = isLod1 ? 5 : 12;
  const snV = isLod1 ? 3 : 8;
  const [nx, ny, nzRaw] = spec.noseCenter;
  const nz = nzRaw + 0.020;
  const [nsx, nsy, nsz] = spec.noseScale;

  if (speciesId === 'bep') {
    // Upper duck bill + hinged lower duck bill (mouth_open hinges lower bill down!)
    snout.addEllipsoid(snV, snU, UV_ATLAS.snout, [nx, ny + 0.012, nz + 0.015], [0.056 * nsx, 0.036 * nsy, 0.056 * nsz], 0, { head: 1.0 }, { role: 'beak_upper' });
    snout.addEllipsoid(snV - 1, snU - 2, UV_ATLAS.snout, [nx, ny - 0.016, nz + 0.005], [0.048 * nsx, 0.026 * nsy, 0.048 * nsz], 0, { head: 1.0 }, { role: 'beak_lower' });
  } else if (speciesId === 'bang') {
    snout.addEllipsoid(snV, snU, UV_ATLAS.snout, [nx, ny + 0.006, nz], [0.050 * nsx, 0.035 * nsy, 0.052 * nsz], 0, { head: 1.0 }, { role: 'beak_upper' });
    snout.addEllipsoid(snV - 1, snU - 2, UV_ATLAS.snout, [nx, ny - 0.018, nz - 0.004], [0.042 * nsx, 0.022 * nsy, 0.043 * nsz], 0, { head: 1.0 }, { role: 'beak_lower' });
  } else if (speciesId !== 'com') {
    // Frog (com) has no protruding button nose — just its cute wide smile!
    snout.addEllipsoid(snV, snU, UV_ATLAS.snout, [nx, ny, nz], [0.056 * nsx, 0.056 * nsy, 0.056 * nsz], 0, { head: 1.0 }, { role: 'nose' });
  }

  // Cute curved dark smile tube (restored from original sculpted look)
  const smileSegs = isLod1 ? 6 : 12;
  const smileRing = isLod1 ? 3 : 4;
  if (speciesId === 'com') {
    // Wide happy frog smile arc hugging the front cheek curve
    const rTube = 0.010;
    eye.addQuadGrid(
      smileSegs,
      smileRing,
      UV_ATLAS.eye_l,
      (uLoc, vLoc) => {
        const sx = -0.145 + vLoc * 0.290;
        const sy = 0.875 - Math.sin(vLoc * Math.PI) * 0.044;
        const szBase = 0.448 - (sx * sx) * 0.65;
        const ang = uLoc * Math.PI * 2;
        const nyOff = Math.sin(ang) * rTube;
        const nzOff = Math.cos(ang) * rTube;
        return {
          pos: [sx, sy + nyOff, szBase + nzOff],
          center: [sx, sy, szBase],
          weights: { head: 1.0 },
          role: { role: 'smile' },
        };
      },
      { capBottom: true, capTop: true },
    );
  } else if (speciesId !== 'bep') {
    // Classic cute ':3' double-U plushie smile
    const mY = speciesId === 'hatde' ? 0.905 : 0.882;
    const mZ = speciesId === 'hatde' ? 0.545 : 0.495;
    const rTube = 0.007;
    for (const side of [-1, 1]) {
      eye.addQuadGrid(
        isLod1 ? 4 : 6,
        smileRing,
        UV_ATLAS.eye_l,
        (uLoc, vLoc) => {
          const sx = side * (vLoc * 0.050);
          const sy = mY - Math.sin(vLoc * Math.PI) * 0.016;
          const szBase = mZ - (sx * sx) * 0.8;
          const ang = uLoc * Math.PI * 2;
          return {
            pos: [sx, sy + Math.sin(ang) * rTube, szBase + Math.cos(ang) * rTube],
            center: [sx, sy, szBase],
            weights: { head: 1.0 },
            role: { role: 'smile' },
          };
        },
        { capBottom: true, capTop: true },
      );
    }
  }

  // Sculpted plush mouth pocket (tucked cleanly behind smile at rest; pops open on mouth_open / mouth_ouch)
  const mouthY = speciesId === 'hatde' ? 0.895 : speciesId === 'com' ? 0.865 : 0.872;
  const mouthZ = (speciesId === 'hatde' ? 0.515 : 0.468) - 0.024;
  snout.addEllipsoid(
    isLod1 ? 3 : 5,
    isLod1 ? 6 : 10,
    UV_ATLAS.mouth,
    [0, mouthY, mouthZ],
    [0.038, 0.014, 0.010],
    0,
    { head: 1.0 },
    { role: 'mouth' },
  );

  const primitives = [
    { name: 'MattePlushFur', materialKey: 'fur', data: fur.toData(speciesId) },
    { name: 'EyeButtonGloss', materialKey: 'eye', data: eye.toData(speciesId) },
    { name: 'EyeCatchlightGloss', materialKey: 'catch', data: catchMesh.toData(speciesId) },
    { name: 'SnoutAndMouth', materialKey: 'snout', data: snout.toData(speciesId) },
  ];

  // Enforce exact ground contact: soles of feet cleanly at minY = 0.000m
  let minY = Infinity;
  for (const prim of primitives) {
    const pos = prim.data.positions;
    for (let i = 1; i < pos.length; i += 3) {
      if (pos[i] < minY) minY = pos[i];
    }
  }
  const bones = buildCanonical28BoneDefinitions(spec);
  const sockets = buildSocketNodeDefinitions(spec);
  if (Number.isFinite(minY) && Math.abs(minY) > 1e-5) {
    for (const prim of primitives) {
      const pos = prim.data.positions;
      for (let i = 1; i < pos.length; i += 3) {
        pos[i] -= minY;
      }
    }
    for (const b of bones) {
      b.world[1] -= minY;
    }
    for (const s of sockets) {
      s.world[1] -= minY;
    }
  }

  const totalTris = primitives.reduce((sum, p) => sum + p.data.indices.length / 3, 0);
  const totalVerts = primitives.reduce((sum, p) => sum + p.data.positions.length / 3, 0);

  return {
    speciesId,
    lod,
    bones,
    sockets,
    primitives,
    totalTris,
    totalVerts,
  };
}
