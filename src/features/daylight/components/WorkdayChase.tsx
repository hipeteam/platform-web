import { Box } from '@mui/material';
import { useEffect, useRef, useState } from 'react';
import {
  AnimationAction,
  AnimationMixer,
  AmbientLight,
  Box3,
  BoxGeometry,
  CircleGeometry,
  DirectionalLight,
  Group,
  LoopOnce,
  LoopRepeat,
  Material,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  PerspectiveCamera,
  Quaternion,
  Scene,
  SRGBColorSpace,
  Texture,
  Timer,
  Vector3,
  WebGLRenderer,
} from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { resolveAssetUrl } from '@/lib/assets';

export type WorkdayChaseStage =
  | 'before'
  | 'preparation'
  | 'morning'
  | 'lunch_prepare'
  | 'lunch_eat'
  | 'lunch_nap'
  | 'afternoon'
  | 'pre_finish'
  | 'after';

interface WorkdayChaseProps {
  stage: WorkdayChaseStage;
  dark?: boolean;
  size?: number;
}

interface AnimatedCharacter {
  mixer: AnimationMixer;
  actions: Map<string, AnimationAction>;
  currentAction?: AnimationAction;
}

const MAN_MODEL_URL = resolveAssetUrl('assets/daylight/chase/quaternius-man.glb');
const DOG_MODEL_URL = resolveAssetUrl('assets/daylight/chase/quaternius-husky.glb');
const MAN_OUTFIT = {
  shirt: '#2878a8',
  pants: '#1d293b',
  skin: '#d39a74',
  hair: '#1e293b',
  socks: '#4db6ac',
};

function styleManOutfit(model: Group) {
  model.traverse((object) => {
    if (!(object instanceof Mesh)) return;
    const materials = Array.isArray(object.material) ? object.material : [object.material];
    materials.forEach((material) => {
      if (!(material instanceof MeshStandardMaterial)) return;
      const color = MAN_OUTFIT[material.name.toLowerCase() as keyof typeof MAN_OUTFIT];
      if (!color) return;
      material.color.set(color);
      material.metalness = 0.02;
      material.roughness = material.name.toLowerCase() === 'skin' ? 0.82 : 0.76;
    });
  });
}

function addTechBackpack(model: Group) {
  const torso = model.getObjectByName('Torso');
  if (!torso) return;

  const backpack = new Group();
  backpack.name = 'TechBackpack';

  const shell = new Mesh(
    new BoxGeometry(0.0044, 0.008, 0.0024),
    new MeshStandardMaterial({ color: '#17263b', roughness: 0.88, metalness: 0.01 }),
  );
  shell.position.set(0, -0.003, -0.0031);
  backpack.add(shell);

  const flap = new Mesh(
    new BoxGeometry(0.0041, 0.002, 0.0025),
    new MeshStandardMaterial({ color: '#22364c', roughness: 0.84, metalness: 0.01 }),
  );
  flap.position.set(0, 0.001, -0.0031);
  backpack.add(flap);

  // A small cyan side tag reads as a laptop/tech bag detail at progress-bar scale.
  const techTag = new Mesh(
    new BoxGeometry(0.00022, 0.0012, 0.0013),
    new MeshStandardMaterial({ color: '#50d7d0', emissive: '#0b6565', emissiveIntensity: 0.24, roughness: 0.48 }),
  );
  techTag.position.set(-0.0023, -0.0028, -0.0031);
  backpack.add(techTag);
  torso.add(backpack);
}

function fitCharacter(model: Group, targetHeight: number, root: Group, x: number) {
  const bounds = new Box3().setFromObject(model);
  const dimensions = bounds.getSize(new Vector3());
  const center = bounds.getCenter(new Vector3());
  const scale = targetHeight / Math.max(dimensions.y, 0.001);
  model.scale.setScalar(scale);
  model.position.set(-center.x * scale, -bounds.min.y * scale, -center.z * scale);
  root.position.set(x, 0, 0);
  // Quaternius models face forward on local +Z; turn them into the right-facing chase profile.
  root.rotation.y = Math.PI / 2;
  root.add(model);
}

function makeGroundShadow(width: number, opacity: number) {
  const shadow = new Mesh(
    new CircleGeometry(1, 32),
    new MeshBasicMaterial({ color: 0x0f172a, transparent: true, opacity, depthWrite: false }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.scale.set(width, 0.2, 1);
  shadow.position.y = 0.018;
  shadow.renderOrder = 1;
  return shadow;
}

function chooseClip(character: AnimatedCharacter, candidates: string[], repeat: boolean, speed = 1) {
  const key = candidates.find((candidate) => character.actions.has(candidate));
  const next = key ? character.actions.get(key) : undefined;
  if (!next) return;
  next.setEffectiveTimeScale(speed);
  if (next === character.currentAction) return;

  const previous = character.currentAction;
  next.reset();
  next.setLoop(repeat ? LoopRepeat : LoopOnce, repeat ? Infinity : 1);
  next.clampWhenFinished = !repeat;
  next.fadeIn(previous ? 0.24 : 0);
  next.play();
  previous?.fadeOut(0.24);
  character.currentAction = next;
}

function syncCharacterAnimations(
  man: AnimatedCharacter | undefined,
  dog: AnimatedCharacter | undefined,
  stage: WorkdayChaseStage,
) {
  const lunchPrep = stage === 'lunch_prepare';
  const lunchEating = stage === 'lunch_eat';
  const lunchNap = stage === 'lunch_nap';
  const resting = stage === 'before' || lunchEating || lunchNap;
  const finished = stage === 'after';
  const loop = !finished;

  if (man) {
    if (finished) {
      chooseClip(man, ['Man_Clapping', 'Man_Idle'], false);
    } else if (stage === 'preparation') {
      chooseClip(man, ['Man_Walk', 'Man_Idle'], true, 0.72);
    } else if (lunchPrep) {
      chooseClip(man, ['Man_Walk', 'Man_Idle'], true, 0.88);
    } else if (lunchEating || lunchNap) {
      chooseClip(man, ['Man_Sitting', 'Man_Idle'], true, lunchNap ? 0.2 : 0.82);
    } else {
      chooseClip(man, resting ? ['Man_Idle'] : ['Man_Run'], loop, stage === 'morning' ? 1.08 : 1);
    }
  }
  if (dog) {
    if (stage === 'before' || stage === 'preparation') {
      chooseClip(dog, ['Idle_2', 'Idle'], true);
    } else if (lunchPrep) {
      chooseClip(dog, ['Walk', 'Idle_2'], true, 0.86);
    } else if (lunchNap) {
      chooseClip(dog, ['Idle_2_HeadLow', 'Idle_2', 'Idle'], true, 0.72);
    } else if (resting || finished) {
      chooseClip(dog, ['Idle_2', 'Idle'], true);
    } else {
      chooseClip(dog, ['Gallop', 'Walk'], true, 1.12);
    }
  }
}

/** A single WebGL scene renders licensed, rigged low-poly characters from Quaternius. */
export function WorkdayChase({ stage, dark = false, size = 152 }: WorkdayChaseProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stageRef = useRef(stage);
  const darkRef = useRef(dark);
  const syncRef = useRef<() => void>(() => undefined);
  const [fallback, setFallback] = useState(false);
  stageRef.current = stage;
  darkRef.current = dark;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;

    let renderer: WebGLRenderer;
    try {
      renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' });
    } catch {
      setFallback(true);
      return undefined;
    }

    setFallback(false);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(size, Math.round(size * 0.62), false);
    renderer.outputColorSpace = SRGBColorSpace;
    renderer.setClearColor(0x000000, 0);

    const scene = new Scene();
    scene.background = null;
    scene.add(new AmbientLight(0xffffff, 1.35));

    const keyLight = new DirectionalLight(0xfff4dd, 2.2);
    keyLight.position.set(-3.5, 5, 5);
    scene.add(keyLight);

    const fillLight = new DirectionalLight(0xb9d8ff, 0.8);
    fillLight.position.set(3, 2.4, -3);
    scene.add(fillLight);

    const camera = new PerspectiveCamera(20, size / (size * 0.62), 0.1, 30);
    camera.position.set(0, 1.7, 5.6);
    camera.lookAt(0, 0.62, 0);

    const manRoot = new Group();
    const dogRoot = new Group();
    scene.add(manRoot, dogRoot);
    const manShadow = makeGroundShadow(0.42, darkRef.current ? 0.33 : 0.2);
    const dogShadow = makeGroundShadow(0.32, darkRef.current ? 0.33 : 0.2);
    // Keep the person centered on the progress marker, with the dog trailing behind.
    manShadow.position.x = 0;
    dogShadow.position.x = -1.08;
    scene.add(manShadow, dogShadow);

    const timer = new Timer();
    timer.connect(document);
    const loader = new GLTFLoader();
    loader.setCrossOrigin('anonymous');
    let man: AnimatedCharacter | undefined;
    let dog: AnimatedCharacter | undefined;
    let manHead: Object3D | undefined;
    let manHeadBaseQuaternion: Quaternion | undefined;
    const headTiltAxis = new Vector3(1, 0, 0);
    const headTilt = new Quaternion();
    let disposed = false;
    let visible = true;
    let frame = 0;
    let lastFrameAt = 0;
    let failedLoads = 0;
    let settledLoads = 0;
    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let motionAllowed = !motionQuery.matches;

    const render = () => {
      if (!disposed) renderer.render(scene, camera);
    };

    const updateAnimation = () => {
      if (!motionAllowed) {
        syncCharacterAnimations(man, dog, stageRef.current);
        man?.mixer.update(0.12);
        dog?.mixer.update(0.12);
        if (stageRef.current === 'lunch_nap' && manHead && manHeadBaseQuaternion) {
          manHead.quaternion.copy(manHeadBaseQuaternion).multiply(headTilt.setFromAxisAngle(headTiltAxis, 0.18));
        }
        if (man) {
          man.mixer.timeScale = 0;
          if (man.currentAction) man.currentAction.paused = true;
        }
        if (dog) {
          dog.mixer.timeScale = 0;
          if (dog.currentAction) dog.currentAction.paused = true;
        }
        render();
        return;
      }
      if (man) {
        man.mixer.timeScale = 1;
        if (man.currentAction) man.currentAction.paused = false;
      }
      if (dog) {
        dog.mixer.timeScale = 1;
        if (dog.currentAction) dog.currentAction.paused = false;
      }
      syncCharacterAnimations(man, dog, stageRef.current);
      render();
    };
    syncRef.current = updateAnimation;

    const loadCharacter = (url: string, root: Group, targetHeight: number, x: number, kind: 'man' | 'dog') => {
      loader.load(url, (gltf) => {
        if (disposed) return;
        settledLoads += 1;
        if (kind === 'man') {
          styleManOutfit(gltf.scene);
          addTechBackpack(gltf.scene);
          manHead = gltf.scene.getObjectByName('Head');
          manHeadBaseQuaternion = manHead?.quaternion.clone();
        }
        fitCharacter(gltf.scene, targetHeight, root, x);
        const mixer = new AnimationMixer(gltf.scene);
        const character: AnimatedCharacter = {
          mixer,
          actions: new Map(gltf.animations.map((clip) => [clip.name.split('|').pop() ?? clip.name, mixer.clipAction(clip)])),
        };
        if (kind === 'man') man = character;
        else dog = character;
        if (failedLoads > 0 && settledLoads === 2) setFallback(true);
        updateAnimation();
      }, undefined, () => {
        failedLoads += 1;
        settledLoads += 1;
        if (!disposed && settledLoads === 2 && failedLoads > 0) setFallback(true);
      });
    };

    loadCharacter(MAN_MODEL_URL, manRoot, 1.28, 0, 'man');
    loadCharacter(DOG_MODEL_URL, dogRoot, 0.66, -1.08, 'dog');

    const tick = (now: number) => {
      if (disposed) return;
      if (!visible || document.hidden || !motionAllowed) {
        frame = 0;
        return;
      }
      if (now - lastFrameAt >= 1000 / 60) {
        timer.update(now);
        const delta = Math.min(timer.getDelta(), 0.05);
        man?.mixer.update(delta);
        dog?.mixer.update(delta);
        if (stageRef.current === 'lunch_nap' && manHead) {
          const nod = Math.sin(now / 1000 * 1.45) * 0.035;
          if (manHeadBaseQuaternion) {
            manHead.quaternion.copy(manHeadBaseQuaternion).multiply(headTilt.setFromAxisAngle(headTiltAxis, 0.18 + nod));
          }
        }
        renderer.render(scene, camera);
        lastFrameAt = now;
      }
      frame = window.requestAnimationFrame(tick);
    };
    const startLoop = () => {
      if (!disposed && visible && !document.hidden && motionAllowed && !frame) {
        timer.reset();
        frame = window.requestAnimationFrame(tick);
      }
    };
    startLoop();

    const handleMotionChange = () => {
      motionAllowed = !motionQuery.matches;
      updateAnimation();
      if (motionAllowed) startLoop();
      else if (frame) {
        window.cancelAnimationFrame(frame);
        frame = 0;
      }
    };
    const handleVisibilityChange = () => {
      if (!document.hidden && visible) startLoop();
      else if (frame) {
        window.cancelAnimationFrame(frame);
        frame = 0;
      }
    };
    motionQuery.addEventListener('change', handleMotionChange);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    const observer = typeof IntersectionObserver === 'undefined'
      ? undefined
      : new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        if (visible) startLoop();
        else if (frame) {
          window.cancelAnimationFrame(frame);
          frame = 0;
        }
      }, { rootMargin: '80px' });
    observer?.observe(canvas);

    return () => {
      disposed = true;
      syncRef.current = () => undefined;
      window.cancelAnimationFrame(frame);
      motionQuery.removeEventListener('change', handleMotionChange);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      observer?.disconnect();
      timer.dispose();
      scene.traverse((object) => {
        if (object instanceof Mesh) {
          object.geometry.dispose();
          const materials = Array.isArray(object.material) ? object.material : [object.material];
          materials.forEach((material: Material) => {
            Object.values(material).forEach((value) => {
              if (value instanceof Texture) value.dispose();
            });
            material.dispose();
          });
        }
      });
      man?.mixer.stopAllAction();
      dog?.mixer.stopAllAction();
      renderer.dispose();
    };
  }, [size]);

  useEffect(() => {
    // Stage changes update animation state without rebuilding the loaded models or renderer.
    stageRef.current = stage;
    syncRef.current();
  }, [stage]);

  return (
    <Box
      aria-hidden="true"
      sx={{ width: size, height: size * 0.62, display: 'flex', alignItems: 'flex-end', justifyContent: 'center', overflow: 'visible' }}
    >
      {fallback ? (
        <FallbackChase dark={dark} size={size} stage={stage} />
      ) : (
        <Box sx={{ position: 'relative', width: size, height: size * 0.62 }}>
          <canvas ref={canvasRef} style={{ display: 'block', width: size, height: size * 0.62 }} />
          {stage === 'lunch_nap' && (
            <Box
              component="span"
              sx={{
                position: 'absolute',
                top: 2,
                left: '72%',
                color: dark ? '#c4b5fd' : '#7c3aed',
                fontSize: '.72rem',
                lineHeight: 1,
                fontWeight: 900,
                textShadow: dark ? '0 1px 6px rgba(15,23,42,.9)' : '0 1px 4px rgba(255,255,255,.95)',
                '@keyframes chaseNapZzz': {
                  '0%, 100%': { opacity: 0.65, transform: 'translateY(3px) scale(.92)' },
                  '50%': { opacity: 1, transform: 'translateY(-3px) scale(1.04)' },
                },
                animation: 'chaseNapZzz 1.8s ease-in-out infinite',
                '@media (prefers-reduced-motion: reduce)': { animation: 'none' },
              }}
            >
              Zzz
            </Box>
          )}
        </Box>
      )}
    </Box>
  );
}

function FallbackChase({ dark, size, stage }: { dark: boolean; size: number; stage: WorkdayChaseStage }) {
  const running = ['morning', 'afternoon', 'pre_finish'].includes(stage);
  const preparing = stage === 'preparation' || stage === 'lunch_prepare';
  const napping = stage === 'lunch_nap';
  return (
    <svg width={size} height={size * 0.62} viewBox="0 0 160 100" role="img" aria-label="A runner with a dog following">
      <ellipse cx="81" cy="92" rx="16" ry="3" fill={dark ? '#0f172a' : '#334155'} opacity=".22" />
      <ellipse cx="36" cy="92" rx="23" ry="3" fill={dark ? '#0f172a' : '#334155'} opacity=".22" />
      <path d="M8 91H152" stroke={dark ? '#cbd5e1' : '#64748b'} strokeOpacity=".35" strokeWidth="2" strokeLinecap="round" />
      <g transform={running ? 'translate(-18 0)' : 'translate(-7 0)'}>
        <g fill="#d99161" stroke="#8d5137" strokeWidth="1.5">
          <path d="M32 65q18-14 38-3 8 5 4 14-4 8-21 9-20 1-25-8-3-6 4-12z" />
          <path d="M68 65q6-11 16-7 8 5 5 15-3 7-12 7l-10-4z" />
          <path d="M72 62q-2-10 3-11 7 1 7 12M82 61q4-10 9-7 4 5-1 13" />
        </g>
        <path d="M33 67q-14-12-19-4-3 5 4 7M41 80l-4 8 2 4M59 80l3 8-1 4" fill="none" stroke="#9c5638" strokeWidth="4" strokeLinecap="round" />
        <circle cx="90" cy="69" r="2" fill="#1f2937" />
      </g>
      <g transform={running ? 'translate(-30 0)' : preparing ? 'translate(-30 0)' : 'translate(-30 8)'}>
        <circle cx="109" cy="28" r="9" fill="#edc1a5" />
        <path d="M102 26q4-13 15-5l3 8-8-3-7 4z" fill="#49352f" />
        <path d="M107 38l-5 24 17 1-4-24z" fill={stage === 'after' ? '#10b981' : '#4381cc'} stroke="#315a9b" strokeWidth="1.5" />
        <g fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path d="M103 44l-12 13M115 44l10 8M107 60l-8 16 3 12M114 60l8 13-1 15" stroke="#27364b" strokeWidth="5" />
        </g>
      </g>
      {running && <g fill={dark ? '#e2e8f0' : '#64748b'} opacity=".7"><circle cx="21" cy="80" r="2" /><circle cx="14" cy="74" r="1.4" /><circle cx="8" cy="82" r="1" /></g>}
      {preparing && <path d="M74 24q-5-5 0-9m6 9q-5-5 0-9" fill="none" stroke={dark ? '#bae6fd' : '#0284c7'} strokeWidth="2" strokeLinecap="round" />}
      {napping && <text x="94" y="20" fill={dark ? '#c4b5fd' : '#7c3aed'} fontSize="10" fontWeight="700">Zzz</text>}
    </svg>
  );
}
