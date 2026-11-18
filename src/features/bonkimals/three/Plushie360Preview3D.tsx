import React from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Box } from '@mui/material';
import { createPlushie3DMesh, type Plushie3DRig, type PlushieMeshStyle } from './plushie3DBuilder';
import { PlushieRigV2 } from './PlushieRigV2';
import { PLUSHIES, type HCPlushieAccessory } from '../theme';
import type { PlushieExpression } from '../components/PlushieAvatar';

interface Plushie360Preview3DProps {
  plushieId: string;
  customColor?: string | null;
  accessory?: HCPlushieAccessory | 'bowtie';
  expression?: PlushieExpression;
  meshStyle?: PlushieMeshStyle;
  size?: number;
  yawDeg: number;
  pitchDeg: number;
  onYawChange: (deg: number | ((prev: number) => number)) => void;
  onPitchChange: (deg: number | ((prev: number) => number)) => void;
  vi?: boolean;
  reducedMotion?: boolean;
}

export function Plushie360Preview3D({
  plushieId,
  customColor,
  accessory = 'none',
  expression = 'idle',
  meshStyle = '3d-glb',
  size = 210,
  yawDeg,
  pitchDeg,
  onYawChange,
  onPitchChange,
  vi = true,
  reducedMotion = false,
}: Plushie360Preview3DProps): React.JSX.Element {
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const sceneRef = React.useRef<THREE.Scene | null>(null);
  const rendererRef = React.useRef<THREE.WebGLRenderer | null>(null);
  const cameraRef = React.useRef<THREE.PerspectiveCamera | null>(null);
  const rigRef = React.useRef<Plushie3DRig | null>(null);
  const rigV2Ref = React.useRef<PlushieRigV2 | null>(null);

  const yawRef = React.useRef(yawDeg);
  yawRef.current = yawDeg;
  const pitchRef = React.useRef(pitchDeg);
  pitchRef.current = pitchDeg;
  const exprRef = React.useRef(expression);
  exprRef.current = expression;
  const accRef = React.useRef(accessory);
  accRef.current = accessory;
  const reducedRef = React.useRef(reducedMotion);
  reducedRef.current = reducedMotion;

  const isDraggingRef = React.useRef(false);
  const lastPosRef = React.useRef({ x: 0, y: 0 });
  const smoothYawRef = React.useRef((yawDeg * Math.PI) / 180);
  const smoothPitchRef = React.useRef((pitchDeg * Math.PI) / 180);

  // Initialize stable WebGL studio scene once per size/reducedMotion
  React.useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: false });
    } catch {
      return;
    }

    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.AgXToneMapping;
    renderer.toneMappingExposure = 0.92;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(size, size, false);
    renderer.setClearColor(0x000000, 0);
    rendererRef.current = renderer;

    const scene = new THREE.Scene();
    sceneRef.current = scene;

    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    scene.environmentIntensity = 0.70;
    roomEnv.dispose();
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 100);
    camera.position.set(0, 1.05, 3.35);
    camera.lookAt(0, 0.78, 0);
    cameraRef.current = camera;

    const hemiLight = new THREE.HemisphereLight(0xfff8e7, 0x475569, 0.82);
    const dirLight = new THREE.DirectionalLight(0xfff5e4, 1.3);
    dirLight.position.set(3, 5, 3.5);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.set(1024, 1024);
    dirLight.shadow.bias = -0.001;
    const rimLight = new THREE.DirectionalLight(0xfff2dc, 0.45);
    rimLight.position.set(-3, 3, -3);
    scene.add(hemiLight, dirLight, rimLight);

    const groundGeo = new THREE.PlaneGeometry(8, 8);
    const groundMat = new THREE.ShadowMaterial({ opacity: 0.16 });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.01;
    ground.receiveShadow = true;

    const baseGeo = new THREE.CylinderGeometry(0.95, 1.02, 0.08, 32);
    const baseMat = new THREE.MeshPhysicalMaterial({ color: 0xffd43b, roughness: 0.28, metalness: 0.1, clearcoat: 0.25 });
    const base = new THREE.Mesh(baseGeo, baseMat);
    base.position.y = -0.04;
    base.receiveShadow = true;

    const ringGeo = new THREE.RingGeometry(0.96, 1.08, 48);
    const ringMat = new THREE.MeshBasicMaterial({ color: 0xffd43b, side: THREE.DoubleSide, transparent: true, opacity: 0.36 });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.005;
    scene.add(ground, base, ring);

    let rafId = 0;
    let lastTime = performance.now();

    const animate = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const targetYawRad = (yawRef.current * Math.PI) / 180;
      const targetPitchRad = (pitchRef.current * Math.PI) / 180;
      const smoothAlpha = 1 - Math.exp(-14 * dt);
      smoothYawRef.current += (targetYawRad - smoothYawRef.current) * smoothAlpha;
      smoothPitchRef.current += (targetPitchRad - smoothPitchRef.current) * smoothAlpha;

      const rig = rigRef.current;
      const rigV2 = rigV2Ref.current;
      if (rig) {
        rig.setAccessory(accRef.current);
        rig.group.rotation.y = smoothYawRef.current;
        rig.group.rotation.x = smoothPitchRef.current * 0.45;
      }
      if (rigV2) {
        const expr = exprRef.current;
        const speed = expr === 'walk' || expr === 'panic' ? 1.0 : 0;
        rigV2.updateFrame({
          dt,
          timeSec: now / 1000,
          actionState: expr,
          speed,
          yaw: smoothYawRef.current,
          reducedMotion: reducedRef.current,
        });
      } else if (rig) {
        const expr = exprRef.current;
        rig.update(now / 1000, {
          expression: expr,
          speed: expr === 'walk' || expr === 'panic' ? 1.0 : 0,
          yawRad: smoothYawRef.current,
          angularVel: 0,
        });
      }

      renderer.render(scene, camera);
      rafId = requestAnimationFrame(animate);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      scene.environment = null;
      envTarget.dispose();
      groundGeo.dispose();
      groundMat.dispose();
      baseGeo.dispose();
      baseMat.dispose();
      ringGeo.dispose();
      ringMat.dispose();
      hemiLight.dispose();
      dirLight.dispose();
      rimLight.dispose();
      renderer.dispose();
      rendererRef.current = null;
      sceneRef.current = null;
      cameraRef.current = null;
    };
  }, [size]);

  // Swap plushie rig cleanly when species, custom color, or mesh style changes
  React.useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;

    const plushie = PLUSHIES.find((p) => p.id === plushieId) ?? PLUSHIES[0];

    // Per-skinType environment tuning: smooth species need lower env to let clearcoat pop,
    // feather slightly lower than fur, fur keeps default.
    const skinType = plushie.skinType ?? 'fur';
    if (scene.environmentIntensity !== undefined) {
      scene.environmentIntensity = skinType === 'smooth' ? 0.60 : skinType === 'feather' ? 0.65 : 0.70;
    }

    const rigV2 =
      meshStyle === '3d-glb'
        ? new PlushieRigV2(plushie, customColor, { reducedMotion })
        : null;
    const rig: Plushie3DRig = rigV2 ?? createPlushie3DMesh(plushie, customColor, meshStyle);
    rig.setAccessory(accRef.current);
    rig.group.position.set(0, 0.02, 0);
    scene.add(rig.group);
    rigRef.current = rig;
    rigV2Ref.current = rigV2;

    return () => {
      scene.remove(rig.group);
      rig.dispose();
      if (rigRef.current === rig) rigRef.current = null;
      if (rigV2Ref.current === rigV2) rigV2Ref.current = null;
    };
  }, [plushieId, customColor, meshStyle, reducedMotion]);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    isDraggingRef.current = true;
    lastPosRef.current = { x: e.clientX, y: e.clientY };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDraggingRef.current) return;
    const dx = e.clientX - lastPosRef.current.x;
    const dy = e.clientY - lastPosRef.current.y;
    lastPosRef.current = { x: e.clientX, y: e.clientY };
    onYawChange((prev) => {
      const next = (prev + dx * 1.2) % 360;
      return next < 0 ? next + 360 : Math.round(next);
    });
    onPitchChange((prev) => Math.round(Math.max(-15, Math.min(25, prev - dy * 0.8))));
  };

  const handlePointerUp = () => {
    isDraggingRef.current = false;
  };

  return (
    <Box
      sx={{
        position: 'relative',
        width: size,
        height: size,
        cursor: isDraggingRef.current ? 'grabbing' : 'grab',
        borderRadius: 2,
        overflow: 'hidden',
      }}
    >
      <canvas
        ref={canvasRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onPointerLeave={handlePointerUp}
        style={{ width: size, height: size, touchAction: 'none', display: 'block' }}
        aria-label={vi ? `Xem trước 3D thú bông ${plushieId}` : `3D preview of ${plushieId}`}
      />
    </Box>
  );
}
