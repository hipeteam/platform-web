import React from 'react';
import * as THREE from 'three';
import { createPlushie3DMesh, type Plushie3DRig, type PlushieMeshStyle } from './plushie3DBuilder';
import { PLUSHIES, type HCPlushieAccessory } from '../theme';
import type { PlushieExpression } from '../components/PlushieAvatar';
import { Box } from '@mui/material';
import { PlushieAnimationController } from './animation/PlushieAnimationController';

interface Plushie360Preview3DProps {
  plushieId: string;
  customColor?: string | null;
  accessory?: HCPlushieAccessory;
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
  pitchDeg: _pitchDeg,
  onYawChange,
  onPitchChange,
  vi = true,
  reducedMotion = false,
}: Plushie360Preview3DProps) {
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const rigRef = React.useRef<Plushie3DRig | null>(null);
  const controllerRef = React.useRef<PlushieAnimationController | null>(null);
  const sceneRef = React.useRef<THREE.Scene | null>(null);
  const cameraRef = React.useRef<THREE.PerspectiveCamera | null>(null);
  const rendererRef = React.useRef<THREE.WebGLRenderer | null>(null);
  const timeRef = React.useRef(0);
  const lastTimeRef = React.useRef(0);
  const animationIdRef = React.useRef<number | null>(null);
  const isDraggingRef = React.useRef(false);
  const lastPosRef = React.useRef({ x: 0, y: 0 });

  // Initialize Three.js scene
  React.useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    // Renderer
    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      preserveDrawingBuffer: false,
    });
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(size, size, false);
    renderer.setPixelRatio(window.devicePixelRatio || 1);
    renderer.setClearColor(0x000000, 0);
    rendererRef.current = renderer;

    // Scene
    const scene = new THREE.Scene();
    sceneRef.current = scene;

    // Camera
    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
    camera.position.set(0, 0.5, 3);
    camera.lookAt(0, 0.5, 0);
    cameraRef.current = camera;

    // Lighting - Cozy Toybox Studio
    const hemiLight = new THREE.HemisphereLight(0xfff8e7, 0x334155, 1.1);
    scene.add(hemiLight);

    const dirLight = new THREE.DirectionalLight(0xffffff, 1.2);
    dirLight.position.set(3, 5, 3);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.width = 1024;
    dirLight.shadow.mapSize.height = 1024;
    dirLight.shadow.camera.near = 0.1;
    dirLight.shadow.camera.far = 20;
    dirLight.shadow.camera.left = -5;
    dirLight.shadow.camera.right = 5;
    dirLight.shadow.camera.top = 5;
    dirLight.shadow.camera.bottom = -5;
    dirLight.shadow.bias = -0.001;
    scene.add(dirLight);

    // Ground plane for shadows
    const groundGeo = new THREE.PlaneGeometry(10, 10);
    const groundMat = new THREE.ShadowMaterial({ opacity: 0.15 });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -1.2;
    ground.receiveShadow = true;
    scene.add(ground);

    // Turntable base
    const baseGeo = new THREE.CylinderGeometry(1.2, 1.2, 0.08, 32);
    const baseMat = new THREE.MeshPhysicalMaterial({
      color: 0xFFD43B,
      roughness: 0.3,
      metalness: 0.1,
      clearcoat: 0.2,
    });
    const base = new THREE.Mesh(baseGeo, baseMat);
    base.position.y = -1.16;
    base.receiveShadow = true;
    scene.add(base);

    const ringGeo = new THREE.RingGeometry(1.2, 1.35, 64);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xFFD43B,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.3,
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = -1.12;
    scene.add(ring);

    // Create plushie rig
    const plushie = PLUSHIES.find((p) => p.id === plushieId) ?? PLUSHIES[0];
    const rig = createPlushie3DMesh(plushie, customColor, meshStyle);
    rigRef.current = rig;
    controllerRef.current = new PlushieAnimationController(rig);
    controllerRef.current.setReducedMotion(reducedMotion);
    controllerRef.current.setAccessory(accessory);
    scene.add(rig.group);

    // Animation loop
    const animate = (timestamp: number) => {
      const delta = (timestamp - lastTimeRef.current) / 1000;
      lastTimeRef.current = timestamp;
      timeRef.current = timestamp;

      // Update animation controller
      if (controllerRef.current && rigRef.current) {
        controllerRef.current.update(delta, {
          expression,
          speed: expression === 'walk' || expression === 'panic' ? 1 : 0,
          yawRad: (yawDeg * Math.PI) / 180,
          angularVel: 0,
        });
      }

      if (rigRef.current) {
        rigRef.current.update(timestamp / 1000, {
          expression: 'idle', // Controller handles animation state
          speed: expression === 'walk' || expression === 'panic' ? 1 : 0,
          yawRad: (yawDeg * Math.PI) / 180,
          angularVel: 0,
        });
      }

      renderer.render(scene, camera);
      animationIdRef.current = requestAnimationFrame(animate);
    };

    lastTimeRef.current = performance.now();
    animationIdRef.current = requestAnimationFrame(animate);

    // Update accessory when it changes
    if (controllerRef.current && accessory) {
      controllerRef.current.setAccessory(accessory);
    }
    if (rigRef.current && accessory) {
      rigRef.current.setAccessory(accessory);
    }

    // Cleanup
    return () => {
      if (animationIdRef.current) cancelAnimationFrame(animationIdRef.current);
      renderer.dispose();
      rig.dispose();
      groundGeo.dispose();
      groundMat.dispose();
      baseGeo.dispose();
      baseMat.dispose();
      ringGeo.dispose();
      ringMat.dispose();
      hemiLight.dispose();
      dirLight.dispose();
      ground.dispose();
      base.dispose();
      ring.dispose();
    };
  }, [plushieId, customColor, expression, meshStyle, size, yawDeg, accessory, reducedMotion]);

  // Handle pointer events for manual rotation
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
    
    onPitchChange((prev) => {
      const next = Math.max(-15, Math.min(25, prev - dy * 0.8));
      return Math.round(next);
    });
  };

  const handlePointerUp = () => {
    isDraggingRef.current = false;
  };

  // Resize handler
  React.useEffect(() => {
    const canvas = canvasRef.current;
    const renderer = rendererRef.current;
    const camera = cameraRef.current;
    if (!canvas || !renderer || !camera) return;
    
    const handleResize = () => {
      const width = size;
      const height = size;
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
    };
    
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [size]);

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