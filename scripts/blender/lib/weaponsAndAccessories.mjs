/**
 * Procedural Quad-Derived PBR GLB Geometry Builders for:
 * - 12 Weapons + 2 Props (14 total under public/assets/bonkimals/weapons/*.glb)
 * - 5 Socket Accessories (5 total under public/assets/bonkimals/accessories/*.glb)
 *
 * All coordinates are +Y up, +Z forward, centered cleanly at attachment socket origin (0,0,0).
 */

function lerp(a, b, t) {
  return a + (b - a) * t;
}

class StaticPartBuilder {
  constructor(materialName, baseColorHex, roughness = 0.45, metallic = 0.0, options = {}) {
    this.materialName = materialName;
    this.baseColorHex = baseColorHex;
    this.roughness = roughness;
    this.metallic = metallic;
    this.emissiveHex = options.emissiveHex ?? null;
    this.emissiveIntensity = options.emissiveIntensity ?? 0.0;
    this.opacity = options.opacity ?? 1.0;
    this.positions = [];
    this.normals = [];
    this.uvs = [];
    this.indices = [];
  }

  addVertex(x, y, z, u, v) {
    const idx = this.positions.length / 3;
    this.positions.push(x, y, z);
    this.normals.push(0, 1, 0);
    this.uvs.push(u, v);
    return idx;
  }

  addTriangle(a, b, c) {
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

  addQuadGrid(rows, cols, fn, { capBottom = true, capTop = true } = {}) {
    const grid = [];
    for (let iv = 0; iv <= rows; iv += 1) {
      const v = iv / rows;
      const row = [];
      for (let iu = 0; iu <= cols; iu += 1) {
        const u = iu / cols;
        const p = fn(u, v);
        row.push(this.addVertex(p.pos[0], p.pos[1], p.pos[2], lerp(0.04, 0.96, u), lerp(0.04, 0.96, v)));
      }
      grid.push(row);
    }
    for (let iv = 0; iv < rows; iv += 1) {
      for (let iu = 0; iu < cols; iu += 1) {
        const a = grid[iv][iu];
        const b = grid[iv][iu + 1];
        const c = grid[iv + 1][iu + 1];
        const d = grid[iv + 1][iu];
        this.addTriangle(a, b, c);
        this.addTriangle(a, c, d);
      }
    }
    if (capBottom) {
      const p0 = fn(0.5, 0);
      const cIdx = this.addVertex(p0.center[0], p0.center[1], p0.center[2], 0.5, 0.02);
      for (let iu = 0; iu < cols; iu += 1) {
        this.addTriangle(cIdx, grid[0][iu + 1], grid[0][iu]);
      }
    }
    if (capTop) {
      const p1 = fn(0.5, 1);
      const cIdx = this.addVertex(p1.center[0], p1.center[1], p1.center[2], 0.5, 0.98);
      for (let iu = 0; iu < cols; iu += 1) {
        this.addTriangle(cIdx, grid[rows][iu], grid[rows][iu + 1]);
      }
    }
  }

  addEllipsoid(center, radii, rot = [0, 0, 0], rows = 10, cols = 14) {
    this.addQuadGrid(rows, cols, (u, v) => {
      const theta = (u - 0.5) * Math.PI * 2;
      const phi = lerp(0.06, Math.PI - 0.06, 1 - v);
      const sp = Math.sin(phi);
      let x = Math.sin(theta) * sp * radii[0];
      let y = Math.cos(phi) * radii[1];
      let z = Math.cos(theta) * sp * radii[2];
      [x, y, z] = rotateXYZ(x, y, z, rot);
      let [cx, cy, cz] = rotateXYZ(0, v < 0.5 ? -radii[1] : radii[1], 0, rot);
      return {
        pos: [center[0] + x, center[1] + y, center[2] + z],
        center: [center[0] + cx, center[1] + cy, center[2] + cz],
      };
    });
  }

  addCylinder(center, rBot, rTop, height, rot = [0, 0, 0], rows = 6, cols = 14) {
    this.addQuadGrid(rows, cols, (u, v) => {
      const theta = (u - 0.5) * Math.PI * 2;
      const r = lerp(rBot, rTop, v);
      const ly = (v - 0.5) * height;
      const lx = Math.sin(theta) * r;
      const lz = Math.cos(theta) * r;
      const [rx, ry, rz] = rotateXYZ(lx, ly, lz, rot);
      const [cx, cy, cz] = rotateXYZ(0, ly, 0, rot);
      return {
        pos: [center[0] + rx, center[1] + ry, center[2] + rz],
        center: [center[0] + cx, center[1] + cy, center[2] + cz],
      };
    });
  }

  addBox(center, halfExtents, rot = [0, 0, 0]) {
    const [hx, hy, hz] = halfExtents;
    // Build as smooth beveled 6-segment cylinder-box or crisp subdivided box
    const faces = [
      { n: [0, 0, 1], u: [1, 0, 0], v: [0, 1, 0] },
      { n: [0, 0, -1], u: [-1, 0, 0], v: [0, 1, 0] },
      { n: [1, 0, 0], u: [0, 0, -1], v: [0, 1, 0] },
      { n: [-1, 0, 0], u: [0, 0, 1], v: [0, 1, 0] },
      { n: [0, 1, 0], u: [1, 0, 0], v: [0, 0, -1] },
      { n: [0, -1, 0], u: [1, 0, 0], v: [0, 0, 1] },
    ];
    for (const f of faces) {
      const base = this.positions.length / 3;
      const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
      for (const [cu, cv] of corners) {
        const lx = (f.n[0] + f.u[0] * cu + f.v[0] * cv) * hx;
        const ly = (f.n[1] + f.u[1] * cu + f.v[1] * cv) * hy;
        const lz = (f.n[2] + f.u[2] * cu + f.v[2] * cv) * hz;
        const [rx, ry, rz] = rotateXYZ(lx, ly, lz, rot);
        this.addVertex(center[0] + rx, center[1] + ry, center[2] + rz, (cu + 1) * 0.45 + 0.05, (cv + 1) * 0.45 + 0.05);
      }
      this.addTriangle(base, base + 1, base + 2);
      this.addTriangle(base, base + 2, base + 3);
    }
  }

  addTorusArc(center, majorR, minorR, arcRad, rot = [0, 0, 0], segsMajor = 18, segsMinor = 10) {
    this.addQuadGrid(
      segsMajor,
      segsMinor,
      (u, v) => {
        const phi = (u - 0.5) * Math.PI * 2;
        const theta = (v - 0.5) * arcRad;
        const ringR = majorR + Math.cos(phi) * minorR;
        const lx = Math.cos(theta) * ringR;
        const ly = Math.sin(theta) * ringR;
        const lz = Math.sin(phi) * minorR;
        const [rx, ry, rz] = rotateXYZ(lx, ly, lz, rot);
        const [cx, cy, cz] = rotateXYZ(Math.cos(theta) * majorR, Math.sin(theta) * majorR, 0, rot);
        return {
          pos: [center[0] + rx, center[1] + ry, center[2] + rz],
          center: [center[0] + cx, center[1] + cy, center[2] + cz],
        };
      },
      { capBottom: arcRad < Math.PI * 1.99, capTop: arcRad < Math.PI * 1.99 },
    );
  }

  toPrimitive() {
    const vCount = this.positions.length / 3;
    const acc = new Float32Array(vCount * 3);
    for (let i = 0; i < this.indices.length; i += 3) {
      const ia = this.indices[i], ib = this.indices[i + 1], ic = this.indices[i + 2];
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

    const bucket = new Map();
    for (let v = 0; v < vCount; v += 1) {
      const key = `${Math.round(this.positions[v * 3] * 2000)}_${Math.round(this.positions[v * 3 + 1] * 2000)}_${Math.round(this.positions[v * 3 + 2] * 2000)}`;
      let sum = bucket.get(key);
      if (!sum) {
        sum = [0, 0, 0, []];
        bucket.set(key, sum);
      }
      sum[0] += acc[v * 3]; sum[1] += acc[v * 3 + 1]; sum[2] += acc[v * 3 + 2];
      sum[3].push(v);
    }
    for (const [sx, sy, sz, verts] of bucket.values()) {
      const len = Math.hypot(sx, sy, sz) || 1;
      for (const v of verts) {
        this.normals[v * 3] = sx / len;
        this.normals[v * 3 + 1] = sy / len;
        this.normals[v * 3 + 2] = sz / len;
      }
    }

    return {
      materialName: this.materialName,
      baseColorHex: this.baseColorHex,
      roughness: this.roughness,
      metallic: this.metallic,
      emissiveHex: this.emissiveHex,
      emissiveIntensity: this.emissiveIntensity,
      opacity: this.opacity,
      positions: Float32Array.from(this.positions),
      normals: Float32Array.from(this.normals),
      uvs: Float32Array.from(this.uvs),
      indices: Uint16Array.from(this.indices),
    };
  }
}

function rotateXYZ(x, y, z, [rx, ry, rz]) {
  let ny = y * Math.cos(rx) - z * Math.sin(rx);
  let nz = y * Math.sin(rx) + z * Math.cos(rx);
  let nx = x;
  const x2 = nx * Math.cos(ry) + nz * Math.sin(ry);
  const z2 = -nx * Math.sin(ry) + nz * Math.cos(ry);
  nx = x2; nz = z2;
  const x3 = nx * Math.cos(rz) - ny * Math.sin(rz);
  const y3 = nx * Math.sin(rz) + ny * Math.cos(rz);
  return [x3, y3, nz];
}

/** Builds all 14 weapons & props. */
export function buildAllWeapons() {
  const specs = {};

  // 1. toy_hammer
  {
    const handle = new StaticPartBuilder('HammerHandle', '#F59F00', 0.42, 0.0);
    handle.addCylinder([0, 0.16, 0], 0.036, 0.042, 0.44);
    handle.addEllipsoid([0, -0.06, 0], [0.052, 0.032, 0.052]);
    const head = new StaticPartBuilder('HammerHead', '#FF5252', 0.32, 0.05);
    head.addCylinder([0, 0.42, 0], 0.145, 0.145, 0.36, [0, 0, Math.PI / 2], 8, 18);
    const rings = new StaticPartBuilder('HammerTrim', '#FFD43B', 0.25, 0.15);
    rings.addCylinder([-0.17, 0.42, 0], 0.156, 0.156, 0.05, [0, 0, Math.PI / 2], 4, 18);
    rings.addCylinder([0.17, 0.42, 0], 0.156, 0.156, 0.05, [0, 0, Math.PI / 2], 4, 18);
    specs.toy_hammer = { parts: [handle, head, rings], sockets: [{ name: 'socket_impact', pos: [0, 0.42, 0] }] };
  }

  // 2. lollipop_bat
  {
    const stick = new StaticPartBuilder('CandyStick', '#FFFDFB', 0.45, 0.0);
    stick.addCylinder([0, 0.18, 0], 0.028, 0.028, 0.48);
    const candy = new StaticPartBuilder('LollipopSwirl', '#FF6B9C', 0.20, 0.05);
    candy.addEllipsoid([0, 0.56, 0], [0.22, 0.22, 0.065], [0, 0, 0], 12, 18);
    const swirl = new StaticPartBuilder('CandyStripe', '#74C0FC', 0.22, 0.05);
    swirl.addTorusArc([0, 0.56, 0], 0.12, 0.032, Math.PI * 2, [0, 0, 0], 18, 8);
    const rim = new StaticPartBuilder('CandyRim', '#FFD43B', 0.22, 0.05);
    rim.addTorusArc([0, 0.56, 0], 0.20, 0.024, Math.PI * 2, [0, 0, 0], 20, 8);
    specs.lollipop_bat = { parts: [stick, candy, swirl, rim], sockets: [{ name: 'socket_impact', pos: [0, 0.56, 0] }] };
  }

  // 3. plastic_shovel
  {
    const grip = new StaticPartBuilder('ShovelYellow', '#FFD43B', 0.35, 0.0);
    grip.addCylinder([0, -0.02, 0], 0.05, 0.05, 0.035, [Math.PI / 2, 0, 0]);
    grip.addTorusArc([0, -0.02, 0], 0.075, 0.020, Math.PI, [0, 0, Math.PI], 12, 8);
    const shaft = new StaticPartBuilder('ShovelTeal', '#22B8CF', 0.35, 0.0);
    shaft.addCylinder([0, 0.24, 0], 0.030, 0.034, 0.46);
    shaft.addBox([0, 0.58, 0.02], [0.145, 0.165, 0.028], [-0.12, 0, 0]);
    specs.plastic_shovel = { parts: [grip, shaft], sockets: [{ name: 'socket_impact', pos: [0, 0.58, 0.02] }] };
  }

  // 4. frying_pan
  {
    const grip = new StaticPartBuilder('PanWoodGrip', '#8B5E3C', 0.55, 0.0);
    grip.addCylinder([0, 0.04, 0], 0.032, 0.036, 0.26);
    const iron = new StaticPartBuilder('PanCastIron', '#2B303A', 0.42, 0.78);
    iron.addCylinder([0, 0.20, 0], 0.022, 0.026, 0.12);
    iron.addCylinder([0, 0.44, 0.01], 0.22, 0.24, 0.065, [Math.PI / 2, 0, 0], 4, 20);
    iron.addTorusArc([0, 0.44, 0.04], 0.23, 0.024, Math.PI * 2, [0, 0, 0], 22, 8);
    specs.frying_pan = { parts: [grip, iron], sockets: [{ name: 'socket_impact', pos: [0, 0.44, 0] }] };
  }

  // 5. racket
  {
    const handle = new StaticPartBuilder('RacketGrip', '#495057', 0.68, 0.0);
    handle.addCylinder([0, 0.06, 0], 0.030, 0.032, 0.24);
    const frame = new StaticPartBuilder('RacketFrame', '#FF8787', 0.30, 0.15);
    frame.addCylinder([0, 0.26, 0], 0.020, 0.024, 0.18);
    frame.addTorusArc([0, 0.54, 0], 0.20, 0.022, Math.PI * 2, [0, 0, 0], 24, 8);
    const strings = new StaticPartBuilder('RacketStrings', '#F8F9FA', 0.40, 0.0);
    for (let i = -2; i <= 2; i += 1) {
      strings.addCylinder([i * 0.06, 0.54, 0], 0.004, 0.004, 0.34, [0, 0, 0], 2, 6);
      strings.addCylinder([0, 0.54 + i * 0.06, 0], 0.004, 0.004, 0.34, [0, 0, Math.PI / 2], 2, 6);
    }
    specs.racket = { parts: [handle, frame, strings], sockets: [{ name: 'socket_impact', pos: [0, 0.54, 0] }] };
  }

  // 6. sticky_plunger
  {
    const wood = new StaticPartBuilder('PlungerStick', '#D4A574', 0.55, 0.0);
    wood.addCylinder([0, 0.18, 0], 0.026, 0.028, 0.50);
    const cup = new StaticPartBuilder('PlungerRubber', '#FA5252', 0.38, 0.0);
    cup.addCylinder([0, 0.48, 0], 0.045, 0.145, 0.13, [0, 0, 0], 6, 18);
    cup.addTorusArc([0, 0.545, 0], 0.145, 0.018, Math.PI * 2, [Math.PI / 2, 0, 0], 18, 8);
    specs.sticky_plunger = { parts: [wood, cup], sockets: [{ name: 'socket_impact', pos: [0, 0.54, 0] }] };
  }

  // 7. freeze_gun
  {
    const body = new StaticPartBuilder('CryoWhite', '#F1F5F9', 0.28, 0.1);
    body.addBox([0, 0.08, 0.08], [0.065, 0.075, 0.20]);
    body.addBox([0, -0.02, -0.02], [0.040, 0.09, 0.048], [-0.22, 0, 0]);
    const ice = new StaticPartBuilder('CryoIce', '#4DABF7', 0.18, 0.1, { emissiveHex: '#74C0FC', emissiveIntensity: 0.28 });
    ice.addCylinder([0, 0.17, 0.04], 0.048, 0.048, 0.18, [Math.PI / 2, 0, 0]);
    ice.addCylinder([0, 0.08, 0.32], 0.055, 0.078, 0.10, [Math.PI / 2, 0, 0]);
    specs.freeze_gun = { parts: [body, ice], sockets: [{ name: 'socket_muzzle', pos: [0, 0.08, 0.38] }] };
  }

  // 8. taser_gun
  {
    const yellow = new StaticPartBuilder('TaserYellow', '#FFD43B', 0.32, 0.05);
    yellow.addBox([0, 0.07, 0.06], [0.058, 0.068, 0.16]);
    yellow.addBox([0, -0.02, -0.02], [0.038, 0.085, 0.046], [-0.25, 0, 0]);
    const dark = new StaticPartBuilder('TaserGrip', '#343A40', 0.55, 0.2);
    dark.addBox([0, 0.07, 0.23], [0.042, 0.045, 0.03]);
    const prongs = new StaticPartBuilder('TaserCopper', '#67E8F9', 0.18, 0.85, { emissiveHex: '#22D3EE', emissiveIntensity: 0.35 });
    prongs.addCylinder([-0.022, 0.07, 0.28], 0.008, 0.005, 0.08, [Math.PI / 2, 0, 0]);
    prongs.addCylinder([0.022, 0.07, 0.28], 0.008, 0.005, 0.08, [Math.PI / 2, 0, 0]);
    specs.taser_gun = { parts: [yellow, dark, prongs], sockets: [{ name: 'socket_muzzle', pos: [0, 0.07, 0.32] }] };
  }

  // 9. plunger_crossbow
  {
    const wood = new StaticPartBuilder('CrossbowWood', '#B4693E', 0.52, 0.0);
    wood.addBox([0, 0.06, 0.04], [0.042, 0.045, 0.24]);
    wood.addBox([0, -0.02, -0.04], [0.034, 0.085, 0.04], [-0.24, 0, 0]);
    const bow = new StaticPartBuilder('CrossbowLimbs', '#38BDF8', 0.32, 0.1);
    bow.addTorusArc([0, 0.08, 0.14], 0.24, 0.022, Math.PI * 0.72, [Math.PI / 2, 0, -Math.PI / 2], 16, 8);
    const dart = new StaticPartBuilder('MiniPlunger', '#FA5252', 0.35, 0.0);
    dart.addCylinder([0, 0.10, 0.18], 0.012, 0.012, 0.18, [Math.PI / 2, 0, 0]);
    dart.addCylinder([0, 0.10, 0.29], 0.015, 0.048, 0.05, [Math.PI / 2, 0, 0]);
    specs.plunger_crossbow = { parts: [wood, bow, dart], sockets: [{ name: 'socket_muzzle', pos: [0, 0.10, 0.32] }] };
  }

  // 10. water_blaster
  {
    const orange = new StaticPartBuilder('BlasterOrange', '#FF6B35', 0.30, 0.05);
    orange.addBox([0, 0.07, 0.08], [0.062, 0.072, 0.22]);
    orange.addBox([0, -0.02, -0.03], [0.038, 0.09, 0.046], [-0.22, 0, 0]);
    const tank = new StaticPartBuilder('BlasterTank', '#22D3EE', 0.18, 0.0, { opacity: 0.9 });
    tank.addEllipsoid([0, 0.18, 0.02], [0.072, 0.072, 0.12]);
    const nozzle = new StaticPartBuilder('BlasterYellow', '#FFD43B', 0.30, 0.1);
    nozzle.addCylinder([0, 0.07, 0.33], 0.042, 0.056, 0.08, [Math.PI / 2, 0, 0]);
    specs.water_blaster = { parts: [orange, tank, nozzle], sockets: [{ name: 'socket_muzzle', pos: [0, 0.07, 0.38] }] };
  }

  // 11. bomb
  {
    const body = new StaticPartBuilder('BombShell', '#2B303A', 0.42, 0.35);
    body.addEllipsoid([0, 0.20, 0], [0.20, 0.20, 0.20], [0, 0, 0], 12, 16);
    const cap = new StaticPartBuilder('BombCollar', '#868E96', 0.35, 0.7);
    cap.addCylinder([0, 0.39, 0], 0.068, 0.058, 0.055);
    const fuse = new StaticPartBuilder('BombFuse', '#D97706', 0.72, 0.0);
    fuse.addCylinder([0, 0.46, 0], 0.018, 0.016, 0.11, [0.15, 0, 0.18]);
    const spark = new StaticPartBuilder('BombSpark', '#FFD43B', 0.15, 0.0, { emissiveHex: '#FF922B', emissiveIntensity: 0.75 });
    spark.addEllipsoid([0.02, 0.52, 0.01], [0.045, 0.045, 0.045], [0, 0, 0], 6, 8);
    specs.bomb = { parts: [body, cap, fuse, spark], sockets: [{ name: 'socket_center', pos: [0, 0.20, 0] }] };
  }

  // 12. banana
  {
    const yellow = new StaticPartBuilder('BananaPeel', '#FFD43B', 0.36, 0.0);
    yellow.addTorusArc([0, 0.07, 0], 0.19, 0.052, Math.PI * 0.85, [Math.PI / 2, 0, 0.2], 16, 10);
    const tip = new StaticPartBuilder('BananaStem', '#5C4033', 0.65, 0.0);
    tip.addCylinder([-0.14, 0.07, 0.13], 0.018, 0.012, 0.06, [0.3, 0, 0.8]);
    specs.banana = { parts: [yellow, tip], sockets: [] };
  }

  // 13. water_balloon (Prop)
  {
    const balloon = new StaticPartBuilder('BalloonBlue', '#38BDF8', 0.14, 0.0, { opacity: 0.88 });
    balloon.addEllipsoid([0, 0.20, 0], [0.175, 0.21, 0.175], [0, 0, 0], 12, 16);
    const knot = new StaticPartBuilder('BalloonKnot', '#0284C7', 0.35, 0.0);
    knot.addCylinder([0, 0.42, 0], 0.022, 0.036, 0.045);
    specs.water_balloon = { parts: [balloon, knot], sockets: [] };
  }

  // 14. giant_candy (Prop)
  {
    const core = new StaticPartBuilder('CandyCore', '#FF6B9C', 0.22, 0.05);
    core.addEllipsoid([0, 0.34, 0], [0.28, 0.28, 0.28], [0, 0, 0], 12, 18);
    const stripe = new StaticPartBuilder('CandySwirl', '#FFFDFB', 0.22, 0.0);
    stripe.addTorusArc([0, 0.34, 0], 0.275, 0.038, Math.PI * 2, [0.4, 0.3, 0], 20, 8);
    const wrap = new StaticPartBuilder('CandyWrapper', '#FFD43B', 0.28, 0.25);
    wrap.addCylinder([-0.34, 0.34, 0], 0.06, 0.18, 0.16, [0, 0, Math.PI / 2]);
    wrap.addCylinder([0.34, 0.34, 0], 0.18, 0.06, 0.16, [0, 0, Math.PI / 2]);
    specs.giant_candy = { parts: [core, stripe, wrap], sockets: [{ name: 'socket_center', pos: [0, 0.34, 0] }] };
  }

  return specs;
}

/** Builds all 5 socket accessories. */
export function buildAllAccessories() {
  const specs = {};

  // 1. crown (attaches to socket_head)
  {
    const gold = new StaticPartBuilder('CrownGold', '#FFD43B', 0.26, 0.45, { emissiveHex: '#F59F00', emissiveIntensity: 0.12 });
    gold.addTorusArc([0, 0.03, 0], 0.165, 0.032, Math.PI * 2, [Math.PI / 2, 0, 0], 24, 10);
    for (let i = 0; i < 5; i += 1) {
      const a = (i / 5) * Math.PI * 2;
      gold.addCylinder([Math.sin(a) * 0.155, 0.10, Math.cos(a) * 0.155], 0.040, 0.008, 0.11, [0, 0, 0], 4, 10);
      gold.addEllipsoid([Math.sin(a) * 0.155, 0.16, Math.cos(a) * 0.155], [0.022, 0.022, 0.022], [0, 0, 0], 6, 8);
    }
    const gem = new StaticPartBuilder('CrownGem', '#F43F5E', 0.10, 0.15);
    gem.addEllipsoid([0, 0.04, 0.185], [0.032, 0.038, 0.022], [0, 0, 0], 6, 10);
    specs.crown = { parts: [gold, gem] };
  }

  // 2. bowtie (attaches to socket_neck)
  {
    const bow = new StaticPartBuilder('BowtieFabric', '#F43F5E', 0.48, 0.0);
    bow.addEllipsoid([-0.08, 0.005, 0], [0.088, 0.056, 0.032], [0, 0.22, 0.22], 10, 14);
    bow.addEllipsoid([0.08, 0.005, 0], [0.088, 0.056, 0.032], [0, -0.22, -0.22], 10, 14);
    bow.addBox([-0.035, -0.065, -0.005], [0.018, 0.048, 0.008], [0, 0, -0.24]);
    bow.addBox([0.035, -0.065, -0.005], [0.018, 0.048, 0.008], [0, 0, 0.24]);
    const knot = new StaticPartBuilder('BowtieKnot', '#FFFDF5', 0.40, 0.0);
    knot.addEllipsoid([0, 0, 0.014], [0.040, 0.040, 0.032], [0, 0, 0], 8, 12);
    specs.bowtie = { parts: [bow, knot] };
  }

  // 3. headphones (attaches to socket_head, arch spans down around ears)
  {
    const band = new StaticPartBuilder('HeadphonesBand', '#A855F7', 0.34, 0.1);
    band.addTorusArc([0, -0.34, 0], 0.49, 0.034, Math.PI, [0, 0, Math.PI / 2], 24, 10);
    const cups = new StaticPartBuilder('HeadphonesCups', '#1E293B', 0.62, 0.08);
    cups.addCylinder([-0.49, -0.36, 0], 0.125, 0.125, 0.085, [0, 0, Math.PI / 2], 4, 18);
    cups.addCylinder([0.49, -0.36, 0], 0.125, 0.125, 0.085, [0, 0, Math.PI / 2], 4, 18);
    const accent = new StaticPartBuilder('HeadphonesRing', '#38BDF8', 0.24, 0.2, { emissiveHex: '#38BDF8', emissiveIntensity: 0.25 });
    accent.addTorusArc([-0.535, -0.36, 0], 0.095, 0.014, Math.PI * 2, [0, Math.PI / 2, 0], 18, 8);
    accent.addTorusArc([0.535, -0.36, 0], 0.095, 0.014, Math.PI * 2, [0, Math.PI / 2, 0], 18, 8);
    specs.headphones = { parts: [band, cups, accent] };
  }

  // 4. sprout (attaches to socket_head)
  {
    const stem = new StaticPartBuilder('SproutStem', '#2B8A3E', 0.55, 0.0);
    stem.addCylinder([0, 0.09, 0], 0.022, 0.016, 0.18);
    const leaves = new StaticPartBuilder('SproutLeaves', '#51CF66', 0.45, 0.0, { emissiveHex: '#51CF66', emissiveIntensity: 0.1 });
    leaves.addEllipsoid([-0.072, 0.175, 0], [0.098, 0.024, 0.052], [0, 0, 0.40], 8, 12);
    leaves.addEllipsoid([0.072, 0.175, 0], [0.098, 0.024, 0.052], [0, 0, -0.40], 8, 12);
    specs.sprout = { parts: [stem, leaves] };
  }

  // 5. sunglasses (attaches to socket_eyes)
  {
    const lens = new StaticPartBuilder('SunglassLens', '#0F172A', 0.08, 0.15);
    lens.addBox([-0.15, 0, 0], [0.095, 0.052, 0.016], [0, -0.14, 0]);
    lens.addBox([0.15, 0, 0], [0.095, 0.052, 0.016], [0, 0.14, 0]);
    const frame = new StaticPartBuilder('SunglassFrame', '#6366F1', 0.30, 0.1);
    frame.addBox([0, 0.018, 0.005], [0.075, 0.016, 0.016]);
    frame.addBox([-0.26, 0.018, -0.14], [0.012, 0.016, 0.15]);
    frame.addBox([0.26, 0.018, -0.14], [0.012, 0.016, 0.15]);
    specs.sunglasses = { parts: [lens, frame] };
  }

  return specs;
}
