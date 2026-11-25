import * as THREE from 'three';

export interface MapThemePalette {
  deckColor: number;
  rimColor: number;
  floorColor: number;
  accentColor: number;
  skyLight: string;
  skyDark: string;
  waterColor: number;
  waterVisible: boolean;
}

export const MAP_THEME_PALETTES: Record<string, MapThemePalette> = {
  gummy_spring_box: {
    deckColor: 0xffe8d6,
    rimColor: 0xff8fab,
    floorColor: 0xfff3e0,
    accentColor: 0x51cf66,
    skyLight: '#fce1d4',
    skyDark: '#231942',
    waterColor: 0x38bdf8,
    waterVisible: false,
  },
  tet_candy_tray: {
    deckColor: 0xfde2e4,
    rimColor: 0xd90429,
    floorColor: 0xfff1d0,
    accentColor: 0xffd43b,
    skyLight: '#ffe5d9',
    skyDark: '#2b193d',
    waterColor: 0x38bdf8,
    waterVisible: false,
  },
  steaming_dimsum_table: {
    deckColor: 0xe6ccb2,
    rimColor: 0xb08968,
    floorColor: 0xf3d5b5,
    accentColor: 0xe2e8f0,
    skyLight: '#f8edeb',
    skyDark: '#1f243b',
    waterColor: 0x38bdf8,
    waterVisible: true,
  },
  floating_ducky_tub: {
    deckColor: 0xbae6fd,
    rimColor: 0xfbbf24,
    floorColor: 0xfef3c7,
    accentColor: 0x38bdf8,
    skyLight: '#e0f2fe',
    skyDark: '#0f2942',
    waterColor: 0x0ea5e9,
    waterVisible: true,
  },
  boba_milk_tea_factory: {
    deckColor: 0xf3e5d8,
    rimColor: 0x8b5e3c,
    floorColor: 0xfbeee0,
    accentColor: 0x3b2314,
    skyLight: '#faedcd',
    skyDark: '#261c2c',
    waterColor: 0xd4a373,
    waterVisible: false,
  },
  toy_train_station: {
    deckColor: 0xdbeafe,
    rimColor: 0xef4444,
    floorColor: 0xf1f5f9,
    accentColor: 0xf59e0b,
    skyLight: '#ede9fe',
    skyDark: '#1e1b4b',
    waterColor: 0x38bdf8,
    waterVisible: false,
  },
  velvet_valley: {
    deckColor: 0xede9fe,
    rimColor: 0x8b5cf6,
    floorColor: 0xf5f3ff,
    accentColor: 0xc084fc,
    skyLight: '#f3e8ff',
    skyDark: '#1e1638',
    waterColor: 0x818cf8,
    waterVisible: true,
  },
  sweet_canyon: {
    deckColor: 0xfce7f3,
    rimColor: 0xec4899,
    floorColor: 0xfff1f2,
    accentColor: 0xf59e0b,
    skyLight: '#ffe4e6',
    skyDark: '#2c1733',
    waterColor: 0xf472b6,
    waterVisible: false,
  },
  marshmallow_maze: {
    deckColor: 0xf8fafc,
    rimColor: 0xf472b6,
    floorColor: 0xffffff,
    accentColor: 0x7dd3fc,
    skyLight: '#f0f9ff',
    skyDark: '#1e293b',
    waterColor: 0x38bdf8,
    waterVisible: false,
  },
  gummy_plains: {
    deckColor: 0xecfccb,
    rimColor: 0x51cf66,
    floorColor: 0xf7fee7,
    accentColor: 0x4dabf7,
    skyLight: '#ecfeff',
    skyDark: '#172536',
    waterColor: 0x38bdf8,
    waterVisible: false,
  },
  cotton_peaks: {
    deckColor: 0xe0f2fe,
    rimColor: 0x7dd3fc,
    floorColor: 0xe8f6ff,
    accentColor: 0x38bdf8,
    skyLight: '#e6f4ff',
    skyDark: '#172038',
    waterColor: 0x0284c7,
    waterVisible: true,
  },
  bouncy_arena: {
    deckColor: 0xfef3c7,
    rimColor: 0xf97316,
    floorColor: 0xfffbeb,
    accentColor: 0x22c55e,
    skyLight: '#ffedd5',
    skyDark: '#291d36',
    waterColor: 0x38bdf8,
    waterVisible: true,
  },
};

export function resolveMapThemePalette(mapId: string): MapThemePalette {
  return MAP_THEME_PALETTES[mapId] ?? MAP_THEME_PALETTES.gummy_spring_box;
}

export function createInteractiveHazardObject(
  hazardType: string,
  ownedGeometries: THREE.BufferGeometry[],
  ownedMaterials: THREE.Material[],
): THREE.Object3D {
  const grp = new THREE.Group();
  grp.userData.hazardType = hazardType;

  const track = <T extends THREE.BufferGeometry>(g: T): T => {
    ownedGeometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    ownedMaterials.push(m);
    return m;
  };

  switch (hazardType) {
    case 'steamer': {
      // Cozy low-profile bamboo steamer vent (total height <= 0.34m) so arena center stays clear
      const base = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.46, 0.54, 0.14, 18)),
        trackMat(new THREE.MeshPhysicalMaterial({ color: 0xc29b6c, roughness: 0.65 })),
      );
      base.position.y = 0.07;
      const ventGrate = new THREE.Mesh(
        track(new THREE.RingGeometry(0.14, 0.36, 16)),
        trackMat(new THREE.MeshStandardMaterial({ color: 0x8b5e3c, roughness: 0.75, side: THREE.DoubleSide })),
      );
      ventGrate.rotation.x = -Math.PI / 2;
      ventGrate.position.y = 0.145;
      const plume = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.28, 0.36, 0.20, 14)),
        trackMat(new THREE.MeshPhysicalMaterial({ color: 0xf8fafc, roughness: 0.9, transparent: true, opacity: 0.28, depthWrite: false })),
      );
      plume.position.y = 0.24;
      grp.add(base, ventGrate, plume);
      break;
    }
    case 'moving_lid': {
      // Low-profile bamboo steamer tray lid so it never blocks camera sightlines
      const lid = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.95, 1.0, 0.14, 24)),
        trackMat(new THREE.MeshPhysicalMaterial({ color: 0xd4a373, roughness: 0.55, clearcoat: 0.18 })),
      );
      lid.position.y = 0.07;
      const handle = new THREE.Mesh(
        track(new THREE.TorusGeometry(0.16, 0.035, 8, 16)),
        trackMat(new THREE.MeshPhysicalMaterial({ color: 0x8b5e3c, roughness: 0.45 })),
      );
      handle.position.y = 0.17;
      lid.castShadow = true;
      lid.receiveShadow = true;
      grp.add(lid, handle);
      break;
    }
    case 'tilt_platform': {
      const ring = new THREE.Mesh(
        track(new THREE.TorusGeometry(4.5, 0.12, 10, 48)),
        trackMat(new THREE.MeshPhysicalMaterial({ color: 0xf59e0b, roughness: 0.32, emissive: 0xd97706, emissiveIntensity: 0.25 })),
      );
      ring.rotation.x = Math.PI / 2;
      grp.add(ring);
      break;
    }
    case 'conveyor_belt': {
      const belt = new THREE.Mesh(
        track(new THREE.BoxGeometry(2.2, 0.14, 1.2)),
        trackMat(new THREE.MeshPhysicalMaterial({ color: 0x334155, roughness: 0.65 })),
      );
      const arrow = new THREE.Mesh(
        track(new THREE.ConeGeometry(0.22, 0.4, 4)),
        trackMat(new THREE.MeshBasicMaterial({ color: 0xfbbf24 })),
      );
      arrow.rotation.z = -Math.PI / 2;
      arrow.position.y = 0.12;
      arrow.name = 'conveyor_arrow';
      grp.add(belt, arrow);
      break;
    }
    case 'toy_train': {
      const body = new THREE.Mesh(
        track(new THREE.BoxGeometry(1.7, 0.68, 0.92)),
        trackMat(new THREE.MeshPhysicalMaterial({ color: 0xef4444, roughness: 0.35, clearcoat: 0.4 })),
      );
      body.castShadow = true;
      const cab = new THREE.Mesh(
        track(new THREE.BoxGeometry(0.75, 0.55, 0.88)),
        trackMat(new THREE.MeshPhysicalMaterial({ color: 0xfacc15, roughness: 0.35 })),
      );
      cab.position.set(-0.45, 0.56, 0);
      const stack = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.11, 0.14, 0.42, 10)),
        trackMat(new THREE.MeshPhysicalMaterial({ color: 0x1e293b, roughness: 0.4 })),
      );
      stack.position.set(0.55, 0.48, 0);
      grp.add(body, cab, stack);
      break;
    }
    case 'wave_surge': {
      const wave = new THREE.Mesh(
        track(new THREE.BoxGeometry(12.4, 0.95, 1.1)),
        trackMat(new THREE.MeshPhysicalMaterial({ color: 0x38bdf8, roughness: 0.18, transparent: true, opacity: 0.62, clearcoat: 0.8 })),
      );
      grp.add(wave);
      break;
    }
    case 'wind_fan': {
      const cowl = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.62, 0.62, 0.36, 18, 1, true)),
        trackMat(new THREE.MeshPhysicalMaterial({ color: 0x94a3b8, roughness: 0.4, side: THREE.DoubleSide })),
      );
      cowl.rotation.z = Math.PI / 2;
      const blades = new THREE.Group();
      blades.name = 'fan_blades';
      const bladeGeo = track(new THREE.BoxGeometry(0.06, 0.95, 0.18));
      const bladeMat = trackMat(new THREE.MeshPhysicalMaterial({ color: 0x38bdf8, roughness: 0.3 }));
      for (let i = 0; i < 3; i += 1) {
        const b = new THREE.Mesh(bladeGeo, bladeMat);
        b.rotation.x = (i / 3) * Math.PI;
        blades.add(b);
      }
      grp.add(cowl, blades);
      break;
    }
    case 'trapdoor': {
      const frame = new THREE.Mesh(
        track(new THREE.BoxGeometry(1.3, 0.1, 1.3)),
        trackMat(new THREE.MeshPhysicalMaterial({ color: 0xf59e0b, roughness: 0.5 })),
      );
      const panel = new THREE.Mesh(
        track(new THREE.BoxGeometry(1.12, 0.14, 1.12)),
        trackMat(new THREE.MeshPhysicalMaterial({ color: 0x475569, roughness: 0.45 })),
      );
      panel.name = 'trap_panel';
      grp.add(frame, panel);
      break;
    }
    default: {
      const box = new THREE.Mesh(
        track(new THREE.BoxGeometry(1.0, 0.8, 1.0)),
        trackMat(new THREE.MeshPhysicalMaterial({ color: 0xf472b6, roughness: 0.45 })),
      );
      box.castShadow = true;
      grp.add(box);
      break;
    }
  }
  return grp;
}
