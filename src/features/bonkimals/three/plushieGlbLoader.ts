import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { PLUSHIES, type PlushieDef } from '../theme';
import type { Plushie3DRig, Plushie3DState } from './plushie3DBuilder';
import {
  applyMattePlushFurShader,
  buildSculptedPlushieRig,
  populateSculptedAccessoryGroup,
  recolorSculptedGeometry,
} from './corgiSculptBuilder';
import {
  SPECIES_VISUAL_DEFAULTS,
  projectPointOntoSpeciesSurface,
  resolveSpeciesId,
} from './plushieSculptMath';

interface StarUserData {
  baseY: number;
  speed: number;
  phase: number;
  radius: number;
}

const glbPromiseCache = new Map<string, Promise<GLTF>>();
const resolvedGlbCache = new Map<string, GLTF>();
let loaderInstance: GLTFLoader | null = null;

function getGlbLoader(): GLTFLoader {
  if (!loaderInstance) {
    loaderInstance = new GLTFLoader();
    loaderInstance.setMeshoptDecoder(MeshoptDecoder);
  }
  return loaderInstance;
}

export function getPlushieGlbUrl(plushieId: string): string {
  const sid = resolveSpeciesId(plushieId);
  return `/assets/bonkimals/models/${sid}.glb`;
}

export function loadPlushieGlb(plushieId: string): Promise<GLTF> {
  const sid = resolveSpeciesId(plushieId);
  const existing = glbPromiseCache.get(sid);
  if (existing) return existing;

  const url = getPlushieGlbUrl(sid);
  const promise = new Promise<GLTF>((resolve, reject) => {
    getGlbLoader().load(
      url,
      (gltf) => {
        resolvedGlbCache.set(sid, gltf);
        resolve(gltf);
      },
      undefined,
      (err) => {
        glbPromiseCache.delete(sid);
        reject(err);
      },
    );
  });

  glbPromiseCache.set(sid, promise);
  return promise;
}

export function preloadAllPlushieGlbs(): void {
  if (typeof window === 'undefined') return;
  PLUSHIES.forEach((p) => {
    void loadPlushieGlb(p.id).catch(() => {
      // ignore offline preload failure; fallback rig handles it
    });
  });
}

function attachSmileAndDetails(
  sid: ReturnType<typeof resolveSpeciesId>,
  parent: THREE.Object3D,
  ownedGeometries: THREE.BufferGeometry[],
  ownedMaterials: THREE.Material[],
): void {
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
    parent.add(new THREE.Mesh(frogGeo, smileMat));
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
      parent.add(new THREE.Mesh(tubeGeo, smileMat));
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
    parent.add(tooth);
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
      parent.add(fang);
    });
  }
}

function decorateLoadedGlbScene(
  glbScene: THREE.Object3D,
  plushieId: string,
  customColor: string | null | undefined,
  ownedGeometries: THREE.BufferGeometry[],
  ownedMaterials: THREE.Material[],
): { leftEye: THREE.Mesh | null; rightEye: THREE.Mesh | null; snoutMesh: THREE.Mesh | null } {
  const sid = resolveSpeciesId(plushieId);
  const spec = SPECIES_VISUAL_DEFAULTS[sid];
  const baseHex = customColor ?? spec.defaultBaseHex;

  let leftEye: THREE.Mesh | null = null;
  let rightEye: THREE.Mesh | null = null;
  let snoutMesh: THREE.Mesh | null = null;

  glbScene.traverse((obj) => {
    if (obj.name === 'LeftEye' && obj instanceof THREE.Mesh) {
      leftEye = obj;
    } else if (obj.name === 'RightEye' && obj instanceof THREE.Mesh) {
      rightEye = obj;
    } else if (obj.name === 'Snout' && obj instanceof THREE.Mesh) {
      snoutMesh = obj;
    }

    if (obj instanceof THREE.Mesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;

      if (obj.name === 'Body') {
        if (customColor) {
          const clonedGeo = obj.geometry.clone();
          recolorSculptedGeometry(clonedGeo, sid, baseHex);
          obj.geometry = clonedGeo;
          ownedGeometries.push(clonedGeo);
        }

        const furMat = new THREE.MeshPhysicalMaterial({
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
        applyMattePlushFurShader(furMat);
        obj.material = furMat;
        ownedMaterials.push(furMat);
      } else {
        const srcMat = Array.isArray(obj.material) ? obj.material[0] : obj.material;
        if (srcMat) {
          const clonedMat = srcMat.clone();
          if (clonedMat instanceof THREE.MeshStandardMaterial) {
            if (obj.name === 'LeftEye' || obj.name === 'RightEye' || obj.name === 'Snout') {
              clonedMat.roughness = 0.08;
            }
          }
          obj.material = clonedMat;
          ownedMaterials.push(clonedMat);
        }
      }
    }
  });

  // Add warm amber iris crescent & upper lid inside GLB eyes + crisp smile
  const amberGeo = new THREE.SphereGeometry(0.056, 18, 14, 0, Math.PI * 2, Math.PI * 0.45, Math.PI * 0.55);
  amberGeo.scale(0.95, 1.1, 0.6);
  const lidGeo = new THREE.TorusGeometry(0.064, 0.011, 8, 18, Math.PI);
  const amberMat = new THREE.MeshPhysicalMaterial({
    color: 0x6b3410,
    emissive: 0x451f06,
    emissiveIntensity: 0.2,
    roughness: 0.15,
    clearcoat: 0.8,
  });
  const lidMat = new THREE.MeshPhysicalMaterial({ color: 0x3b2114, roughness: 0.55 });
  ownedGeometries.push(amberGeo, lidGeo);
  ownedMaterials.push(amberMat, lidMat);

  [leftEye, rightEye].forEach((eyeObj) => {
    if (!eyeObj) return;
    const meshEye = eyeObj as THREE.Mesh;
    const amber = new THREE.Mesh(amberGeo, amberMat);
    amber.position.set(0, -0.003, 0.004);
    const lid = new THREE.Mesh(lidGeo, lidMat);
    lid.position.set(0, 0.008, 0.022);
    meshEye.add(amber, lid);
  });

  attachSmileAndDetails(sid, glbScene, ownedGeometries, ownedMaterials);
  return { leftEye, rightEye, snoutMesh };
}

/**
 * Creates a Plushie3DRig backed by pre-generated `.glb` assets from `/assets/bonkimals/models/<id>.glb`
 * loaded through Three.js GLTFLoader. Falls back gracefully to procedural SDF sculpt if loading fails.
 */
export function createGlbPlushieRig(
  plushie: PlushieDef,
  customColor?: string | null,
): Plushie3DRig {
  const sid = resolveSpeciesId(plushie.id);
  const spec = SPECIES_VISUAL_DEFAULTS[sid];
  const cachedGlb = resolvedGlbCache.get(sid);

  const ownedGeometries: THREE.BufferGeometry[] = [];
  const ownedMaterials: THREE.Material[] = [];

  const group = new THREE.Group();
  const anchorGeo = new THREE.BufferGeometry();
  const dummyMat = new THREE.MeshBasicMaterial({ visible: false });
  ownedGeometries.push(anchorGeo);
  ownedMaterials.push(dummyMat);

  const torso = new THREE.Mesh(anchorGeo, dummyMat);
  torso.name = 'GlbTorsoPivot';
  group.add(torso);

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
  const snout = new THREE.Mesh(anchorGeo, dummyMat);
  let activeLeftEye: THREE.Mesh = new THREE.Mesh(anchorGeo, dummyMat);
  let activeRightEye: THREE.Mesh = new THREE.Mesh(anchorGeo, dummyMat);
  let activeSnout: THREE.Mesh = snout;
  group.add(head, belly, leftArm, rightArm, leftFoot, rightFoot, tail, leftBlush, rightBlush, snout, activeLeftEye, activeRightEye);

  // Accessory anchor
  const accessoryGroup = new THREE.Group();
  torso.add(accessoryGroup);
  let currentAccessory = 'none';

  const baseHex = customColor ?? spec.defaultBaseHex;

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

  let disposed = false;
  let fallbackRig: Plushie3DRig | null = null;
  let activeMixer: THREE.AnimationMixer | null = null;
  let activeClips = new Map<string, THREE.AnimationClip>();

  const registerAnimationsAndBones = (gltf: GLTF, root: THREE.Object3D) => {
    if (disposed) return;
    activeMixer?.uncacheRoot(root);
    activeMixer = new THREE.AnimationMixer(root);
    activeClips = new Map<string, THREE.AnimationClip>();
    (gltf.animations ?? []).forEach((clip) => {
      if (clip?.name) activeClips.set(clip.name, clip);
    });
    rig.mixer = activeMixer;
    rig.clips = activeClips;

    // Bind canonical 6-bone skeleton + secondary ear/tail bones
    const boundBones: NonNullable<Plushie3DRig['bones']> = {};
    const canonicalNames = [
      'torso', 'head', 'left_arm', 'right_arm', 'left_foot', 'right_foot',
      'ear_left', 'ear_right', 'tail',
    ] as const;
    root.traverse((obj) => {
      for (const bName of canonicalNames) {
        if (obj.name === bName && (obj instanceof THREE.Bone || !boundBones[bName])) {
          boundBones[bName] = obj;
        }
      }
    });
    rig.bones = boundBones;
  };

  const attachGltf = (gltf: GLTF) => {
    if (disposed) return;
    const cloned = gltf.scene.clone(true);
    const { leftEye, rightEye, snoutMesh } = decorateLoadedGlbScene(
      cloned,
      sid,
      customColor,
      ownedGeometries,
      ownedMaterials,
    );
    if (leftEye) activeLeftEye = leftEye;
    if (rightEye) activeRightEye = rightEye;
    if (snoutMesh) activeSnout = snoutMesh;
    torso.add(cloned);
    registerAnimationsAndBones(gltf, cloned);
  };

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
    leftEye: activeLeftEye,
    rightEye: activeRightEye,
    leftBlush,
    rightBlush,
    backAccessory: null,
    accessoryGroup,
    dizzyStars,
    mixer,
    clips,
    bones: {},
    update: (timeSec: number, state: Plushie3DState) => {
      if (activeMixer) {
        rig.mixer = activeMixer;
        rig.clips = activeClips;
      }
      if (fallbackRig) {
        fallbackRig.setAccessory(currentAccessory);
        fallbackRig.update(timeSec, state);
        return;
      }

      const { expression, speed } = state;
      const hasRealClips = activeClips.size > 0;
      if (!hasRealClips) {
        const isMoving = speed > 0.15;
        const walkPhase = timeSec * (4 + speed * 4.2);

        const breath = 1 + Math.sin(timeSec * 2.8) * 0.014;
        const hop = isMoving ? Math.abs(Math.sin(walkPhase)) * 0.075 : 0;
        const waddle = isMoving ? Math.sin(walkPhase) * 0.11 : 0;

        torso.position.y = hop;
        torso.scale.set(breath, 2 - breath, breath);
        group.rotation.z = waddle;
        group.rotation.x = expression === 'dash' ? 0.26 : expression === 'victory' ? -0.1 : 0;
      }

      const blink = Math.sin(timeSec * 1.45) > 0.975;
      const expr = String(expression);
      let eyeScaleY = blink ? 0.14 : 1.0;
      if (expr === 'victory' || expr === 'celebrate') {
        eyeScaleY = 0.18;
      } else if (expr === 'stunned' || expr === 'ragdoll' || expr === 'tumbling') {
        eyeScaleY = 0.32 + Math.abs(Math.sin(timeSec * 14)) * 0.35;
      } else if (expr === 'dash' || expr === 'dashing' || expr === 'slapping' || expr === 'slap' || expr === 'skill') {
        eyeScaleY = 0.65;
      }
      activeLeftEye.scale.y = eyeScaleY;
      activeRightEye.scale.y = eyeScaleY;

      if (expr === 'skill' || expr === 'celebrate' || expr === 'victory') {
        activeSnout.scale.setScalar(1.18);
      } else if (expr === 'stunned' || expr === 'ragdoll' || expr === 'tumbling') {
        const tremble = 1 + Math.sin(timeSec * 22) * 0.08;
        activeSnout.scale.set(tremble, 2 - tremble, tremble);
      } else {
        activeSnout.scale.setScalar(1.0);
      }

      if (expr === 'stunned' || expr === 'ragdoll' || expr === 'tumbling') {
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
    playAnimation: (name: string, loop = true, crossfade = 0.15) => {
      const m = rig.mixer;
      const clip = rig.clips.get(name);
      if (!clip || !m) return;
      const action = m.clipAction(clip);
      action.setLoop(loop ? THREE.LoopRepeat : THREE.LoopOnce, loop ? Infinity : 1);
      action.clampWhenFinished = !loop;
      action.reset().fadeIn(crossfade).play();
    },
    stopAnimation: (name: string, crossfade = 0.15) => {
      const m = rig.mixer;
      const clip = rig.clips.get(name);
      if (!clip || !m) return;
      m.clipAction(clip).fadeOut(crossfade);
    },
    dispose: () => {
      disposed = true;
      if (fallbackRig) fallbackRig.dispose();
      activeMixer?.uncacheRoot(group);
      mixer.uncacheRoot(group);
      ownedGeometries.forEach((g) => g.dispose());
      ownedMaterials.forEach((m) => m.dispose());
    },
  };

  if (cachedGlb) {
    attachGltf(cachedGlb);
  } else {
    void loadPlushieGlb(sid)
      .then((gltf) => {
        attachGltf(gltf);
      })
      .catch(() => {
        if (disposed) return;
        fallbackRig = buildSculptedPlushieRig(plushie, customColor);
        fallbackRig.setAccessory(currentAccessory);
        torso.add(fallbackRig.group);
      });
  }

  return rig;
}
