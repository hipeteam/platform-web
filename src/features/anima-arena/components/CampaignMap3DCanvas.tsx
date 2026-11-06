import React, { useEffect, useRef } from 'react';
import { Box } from '@mui/material';
import * as THREE from 'three';
import type { CampaignMapNode } from './CampaignIslandMap';
import {
  disposeScene,
  disposeRenderer,
  isWebGLAvailable,
  setupWebGLContextLossHandlers,
} from '../services/threeDisposeUtils';
import {
  ISLAND_LAYOUT,
  applyGroundPbr,
  biomeGroundKind,
  createCanopyTree,
  createOrganicIsland,
  createSkyDome,
  createSoftCloud,
  createWavySea,
  layoutCampaignWaypoints,
} from '../services/organicScenery';

interface CampaignMap3DCanvasProps {
  nodes: CampaignMapNode[];
  selectedNodeId: number;
  unlockedThroughId: number;
  onSelectNode: (nodeId: number) => void;
}

type StageVisualStatus = 'completed' | 'current' | 'locked' | 'boss';

function createStageBadgeTexture(stageNum: number, status: StageVisualStatus): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, 256, 256);
    const glow = ctx.createRadialGradient(128, 128, 60, 128, 128, 126);
    if (status === 'completed') {
      glow.addColorStop(0, 'rgba(250, 204, 21, 0.95)');
      glow.addColorStop(1, 'rgba(180, 83, 9, 0)');
    } else if (status === 'current') {
      glow.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
      glow.addColorStop(0.45, 'rgba(74, 222, 128, 0.7)');
      glow.addColorStop(1, 'rgba(22, 163, 74, 0)');
    } else if (status === 'boss') {
      glow.addColorStop(0, 'rgba(252, 165, 165, 0.95)');
      glow.addColorStop(1, 'rgba(127, 29, 29, 0)');
    } else {
      glow.addColorStop(0, 'rgba(148, 163, 184, 0.35)');
      glow.addColorStop(1, 'rgba(15, 23, 42, 0)');
    }
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(128, 128, 124, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.arc(128, 128, 78, 0, Math.PI * 2);
    if (status === 'completed') {
      ctx.fillStyle = '#ca8a04';
    } else if (status === 'current') {
      ctx.fillStyle = '#16a34a';
    } else if (status === 'boss') {
      ctx.fillStyle = '#b91c1c';
    } else {
      ctx.fillStyle = '#334155';
    }
    ctx.fill();
    ctx.lineWidth = 10;
    ctx.strokeStyle = status === 'locked' ? '#64748b' : '#fffbeb';
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(0,0,0,0.45)';
    ctx.shadowBlur = 8;
    if (status === 'completed') {
      ctx.font = '800 72px Georgia, serif';
      ctx.fillStyle = '#fef08a';
      ctx.fillText('★', 128, 118);
      ctx.font = '700 36px sans-serif';
      ctx.fillText(String(stageNum), 128, 168);
    } else if (status === 'locked') {
      ctx.font = '700 54px sans-serif';
      ctx.fillStyle = '#94a3b8';
      ctx.fillText('•', 128, 112);
      ctx.font = '700 40px sans-serif';
      ctx.fillText(String(stageNum), 128, 158);
    } else {
      ctx.font = '800 92px sans-serif';
      ctx.fillStyle = '#ffffff';
      ctx.fillText(String(stageNum), 128, 136);
    }
    ctx.shadowBlur = 0;
  }
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

function nodeStatus(
  idx: number,
  unlocked: number,
  kind?: string
): StageVisualStatus {
  if (idx < unlocked) return 'completed';
  if (kind === 'final' || kind === 'boss') return idx <= unlocked ? 'boss' : 'locked';
  if (idx === unlocked) return 'current';
  return 'locked';
}

export const CampaignMap3DCanvas: React.FC<CampaignMap3DCanvasProps> = ({
  nodes,
  selectedNodeId,
  unlockedThroughId,
  onSelectNode,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const selectedRef = useRef(selectedNodeId);
  const unlockedRef = useRef(unlockedThroughId);
  const onSelectRef = useRef(onSelectNode);
  const nodesRef = useRef(nodes);

  selectedRef.current = selectedNodeId;
  unlockedRef.current = unlockedThroughId;
  onSelectRef.current = onSelectNode;
  nodesRef.current = nodes;

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    let isDisposed = false;
    let animFrameId = 0;
    let isElementVisible = true;
    let lastFrameAt = 0;
    let lastElapsed = 0;
    const frameInterval = 1000 / 30;
    const positions = layoutCampaignWaypoints(Math.max(nodes.length, 1));

    if (!isWebGLAvailable()) {
      return;
    }

    const unbindLoss = setupWebGLContextLossHandlers(
      canvas,
      () => {
        if (animFrameId !== 0) {
          cancelAnimationFrame(animFrameId);
          animFrameId = 0;
        }
      },
      () => {
        updateRenderState();
      }
    );

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0xb9d4ea, 0.012);
    scene.add(createSkyDome());

    const camera = new THREE.PerspectiveCamera(
      36,
      container.clientWidth / Math.max(1, container.clientHeight),
      0.1,
      220
    );
    const currentLookAt = new THREE.Vector3(0, 1.2, 0);
    camera.position.set(0, 12.5, 18);

    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    renderer.setSize(container.clientWidth, container.clientHeight, false);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.outputColorSpace = THREE.SRGBColorSpace;

    scene.add(new THREE.HemisphereLight(0xfff4e5, 0x6b8f71, 1.05));
    const sun = new THREE.DirectionalLight(0xfff1d6, 1.55);
    sun.position.set(12, 22, 10);
    scene.add(sun);
    const fill = new THREE.DirectionalLight(0xa8d4ff, 0.35);
    fill.position.set(-16, 8, -10);
    scene.add(fill);

    const sea = createWavySea(0x4f8fb8);
    scene.add(sea.mesh);

    const clouds: { group: THREE.Group; speed: number }[] = [];
    for (let c = 0; c < 10; c++) {
      const cloud = createSoftCloud(c + 2);
      cloud.position.set(-22 + c * 4.6, 3.2 + (c % 3) * 0.8, -8 + (c % 4) * 3.5);
      cloud.scale.setScalar(1.3 + (c % 3) * 0.25);
      scene.add(cloud);
      clouds.push({ group: cloud, speed: 0.22 + (c % 3) * 0.08 });
    }

    const islandsGroup = new THREE.Group();
    scene.add(islandsGroup);
    ISLAND_LAYOUT.forEach((spec) => {
      const isle = createOrganicIsland({
        radius: spec.radius,
        height: spec.height,
        seed: spec.seed,
        turf: spec.turf,
        rock: spec.rock,
        groundKind: biomeGroundKind(spec.biome),
      });
      isle.position.copy(spec.pos);
      islandsGroup.add(isle);

      if (spec.biome === 'forest' || spec.biome === 'meadow' || spec.biome === 'thunder') {
        const leaf = spec.biome === 'thunder' ? 0x365314 : spec.biome === 'meadow' ? 0x65a30d : 0x2f6b32;
        for (let t = 0; t < 7; t++) {
          const tree = createCanopyTree(1.1 + (t % 3) * 0.25, leaf);
          const ang = (t / 7) * Math.PI * 2 + 0.2;
          const dist = spec.radius * 0.38 + (t % 3) * 0.28;
          tree.position.set(
            spec.pos.x + Math.cos(ang) * dist,
            spec.pos.y + spec.height * 0.18,
            spec.pos.z + Math.sin(ang) * dist
          );
          islandsGroup.add(tree);
        }
      }
    });

    const curve = new THREE.CatmullRomCurve3(positions);
    const pathGeo = new THREE.TubeGeometry(curve, 120, 0.055, 8, false);
    const pathColors = new Float32Array(pathGeo.attributes.position.count * 3);
    pathGeo.setAttribute('color', new THREE.BufferAttribute(pathColors, 3));
    const pathMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.55,
      metalness: 0.08,
    });
    applyGroundPbr(pathMat, 'dirt', 6);
    const pathMesh = new THREE.Mesh(pathGeo, pathMat);
    scene.add(pathMesh);

    const gold = new THREE.Color(0xeab308);
    const moss = new THREE.Color(0x4ade80);
    const stone = new THREE.Color(0x64748b);
    const paintPath = (unlocked: number) => {
      const pos = pathGeo.attributes.position;
      const col = pathGeo.attributes.color;
      const last = Math.max(1, positions.length - 1);
      for (let i = 0; i < pos.count; i++) {
        const t = i / Math.max(1, pos.count - 1);
        const along = t * last;
        const done = along <= unlocked;
        const c = done ? (along < unlocked ? gold : moss) : stone;
        col.setXYZ(i, c.r, c.g, c.b);
      }
      col.needsUpdate = true;
    };
    paintPath(unlockedRef.current);

    interface WaypointEntity {
      nodeId: number;
      dais: THREE.Mesh;
      badge: THREE.Mesh;
      badgeMat: THREE.MeshBasicMaterial;
      pillar: THREE.Mesh;
      pulse: THREE.Mesh;
      stars: THREE.Group;
      mist: THREE.Mesh;
      flag: THREE.Group;
      textures: Record<StageVisualStatus, THREE.CanvasTexture>;
      lastStatus: StageVisualStatus | null;
    }
    const waypointEntities: WaypointEntity[] = [];
    const interactiveMeshes: THREE.Mesh[] = [];
    const waypointsGroup = new THREE.Group();
    scene.add(waypointsGroup);

    positions.forEach((pos, idx) => {
      const wp = new THREE.Group();
      wp.position.copy(pos);
      const textures = {
        completed: createStageBadgeTexture(idx + 1, 'completed'),
        current: createStageBadgeTexture(idx + 1, 'current'),
        locked: createStageBadgeTexture(idx + 1, 'locked'),
        boss: createStageBadgeTexture(idx + 1, 'boss'),
      };

      const daisMat = new THREE.MeshStandardMaterial({ color: 0x8d7b68, roughness: 0.62 });
      applyGroundPbr(daisMat, 'rock', 2);
      const dais = new THREE.Mesh(
        new THREE.SphereGeometry(0.55, 20, 14),
        daisMat
      );
      dais.scale.set(1, 0.32, 1);
      dais.userData = { nodeId: idx };
      wp.add(dais);
      interactiveMeshes.push(dais);

      const badgeMat = new THREE.MeshBasicMaterial({
        map: textures.locked,
        transparent: true,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const badge = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.95), badgeMat);
      badge.position.y = 0.95;
      badge.userData = { nodeId: idx };
      wp.add(badge);
      interactiveMeshes.push(badge);

      const pillar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18, 0.42, 5.6, 20, 1, true),
        new THREE.MeshBasicMaterial({
          color: 0xbbf7d0,
          transparent: true,
          opacity: 0.38,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      pillar.position.y = 2.9;
      pillar.visible = false;
      wp.add(pillar);

      const pulse = new THREE.Mesh(
        new THREE.RingGeometry(0.7, 0.95, 28),
        new THREE.MeshBasicMaterial({
          color: 0x86efac,
          transparent: true,
          opacity: 0.7,
          side: THREE.DoubleSide,
        })
      );
      pulse.rotation.x = -Math.PI / 2;
      pulse.position.y = 0.06;
      pulse.visible = false;
      wp.add(pulse);

      const stars = new THREE.Group();
      stars.position.y = 1.55;
      const starMat = new THREE.MeshStandardMaterial({
        color: 0xfacc15,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.7,
      });
      for (let s = -1; s <= 1; s++) {
        const star = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), starMat);
        star.position.set(s * 0.28, 0.08 - Math.abs(s) * 0.05, 0);
        stars.add(star);
      }
      stars.visible = false;
      wp.add(stars);

      const flag = new THREE.Group();
      const pole = new THREE.Mesh(
        new THREE.CylinderGeometry(0.025, 0.03, 0.7, 6),
        new THREE.MeshStandardMaterial({ color: 0x6b5344, roughness: 0.7 })
      );
      pole.position.set(0.42, 0.55, 0);
      const cloth = new THREE.Mesh(
        new THREE.PlaneGeometry(0.32, 0.2),
        new THREE.MeshStandardMaterial({ color: 0xfacc15, side: THREE.DoubleSide, roughness: 0.55 })
      );
      cloth.position.set(0.58, 0.78, 0);
      flag.add(pole, cloth);
      flag.visible = false;
      wp.add(flag);

      const mist = new THREE.Mesh(
        new THREE.SphereGeometry(0.85, 16, 12),
        new THREE.MeshLambertMaterial({
          color: 0xcbd5e1,
          transparent: true,
          opacity: 0.28,
          depthWrite: false,
        })
      );
      mist.position.y = 0.55;
      mist.visible = false;
      wp.add(mist);

      waypointsGroup.add(wp);
      waypointEntities.push({
        nodeId: idx,
        dais,
        badge,
        badgeMat,
        pillar,
        pulse,
        stars,
        mist,
        flag,
        textures,
        lastStatus: null,
      });
    });

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let hoveredNodeId: number | null = null;
    let isInteracting = false;
    let dragStartX = 0;
    let dragStartY = 0;
    let cameraOrbitAngle = 0.18;
    let cameraPitch = 0.08;

    const onPointerDown = (x: number, y: number) => {
      isInteracting = true;
      dragStartX = x;
      dragStartY = y;
    };
    const onPointerMove = (clientX: number, clientY: number) => {
      const rect = canvas.getBoundingClientRect();
      pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      if (isInteracting) {
        cameraOrbitAngle = THREE.MathUtils.clamp(cameraOrbitAngle - (clientX - dragStartX) * 0.005, -0.8, 0.8);
        cameraPitch = THREE.MathUtils.clamp(cameraPitch + (clientY - dragStartY) * 0.004, -0.28, 0.4);
        dragStartX = clientX;
        dragStartY = clientY;
      }
      raycaster.setFromCamera(pointer, camera);
      const hit = raycaster.intersectObjects(interactiveMeshes)[0];
      hoveredNodeId = typeof hit?.object.userData.nodeId === 'number' ? hit.object.userData.nodeId : null;
      canvas.style.cursor = hoveredNodeId !== null ? 'pointer' : isInteracting ? 'grabbing' : 'default';
    };

    const handleMouseDown = (e: MouseEvent) => onPointerDown(e.clientX, e.clientY);
    const handleMouseMove = (e: MouseEvent) => onPointerMove(e.clientX, e.clientY);
    const handleMouseUp = () => {
      isInteracting = false;
    };
    const handleClick = () => {
      if (hoveredNodeId !== null) onSelectRef.current(hoveredNodeId);
    };
    const handleTouchStart = (e: TouchEvent) => {
      if (e.touches[0]) onPointerDown(e.touches[0].clientX, e.touches[0].clientY);
    };
    const handleTouchMove = (e: TouchEvent) => {
      if (e.touches[0]) onPointerMove(e.touches[0].clientX, e.touches[0].clientY);
    };
    const handleTouchEnd = () => {
      if (hoveredNodeId !== null) onSelectRef.current(hoveredNodeId);
      isInteracting = false;
    };

    canvas.addEventListener('mousedown', handleMouseDown);
    window.addEventListener('mouseup', handleMouseUp);
    canvas.addEventListener('mousemove', handleMouseMove);
    canvas.addEventListener('click', handleClick);
    canvas.addEventListener('touchstart', handleTouchStart, { passive: true });
    canvas.addEventListener('touchmove', handleTouchMove, { passive: true });
    canvas.addEventListener('touchend', handleTouchEnd);

    const clock = new THREE.Clock();
    const animate = (now: number) => {
      animFrameId = 0;
      if (isDisposed || !isElementVisible || document.hidden) return;
      if (lastFrameAt > 0 && now - lastFrameAt < frameInterval) {
        animFrameId = requestAnimationFrame(animate);
        return;
      }
      const deltaSeconds = lastElapsed === 0 ? 0 : Math.min(0.1, (now - lastElapsed) / 1000);
      lastFrameAt = now;
      lastElapsed = now;
      const elapsed = clock.getElapsedTime();
      const unlocked = unlockedRef.current;
      const selected = selectedRef.current;
      paintPath(unlocked);

      const focus = positions[selected] || positions[0];
      const cameraEase = 1 - Math.pow(1 - 0.045, deltaSeconds * 60);
      const badgeEase = 1 - Math.pow(1 - 0.16, deltaSeconds * 60);
      currentLookAt.lerp(new THREE.Vector3(focus.x * 0.7, focus.y + 0.4, focus.z * 0.7), cameraEase);
      camera.position.lerp(
        new THREE.Vector3(
          currentLookAt.x + Math.sin(cameraOrbitAngle) * 7.5,
          11.4 + cameraPitch * 6,
          currentLookAt.z + Math.cos(cameraOrbitAngle) * 16.2
        ),
        cameraEase
      );
      camera.lookAt(currentLookAt);

      waypointEntities.forEach((wp) => {
        const kind = nodesRef.current[wp.nodeId]?.kind;
        const status = nodeStatus(wp.nodeId, unlocked, kind);
        if (wp.lastStatus !== status) {
          wp.badgeMat.map = wp.textures[status];
          wp.badgeMat.needsUpdate = true;
          wp.lastStatus = status;
        }
        wp.badge.quaternion.copy(camera.quaternion);
        const daisMat = wp.dais.material as THREE.MeshStandardMaterial;
        if (status === 'completed') {
          daisMat.color.setHex(0xca8a04);
          daisMat.emissive.setHex(0xf59e0b);
          daisMat.emissiveIntensity = 0.25;
        } else if (status === 'current') {
          daisMat.color.setHex(0x4ade80);
          daisMat.emissive.setHex(0x86efac);
          daisMat.emissiveIntensity = 0.45;
        } else if (status === 'boss') {
          daisMat.color.setHex(0xef4444);
          daisMat.emissive.setHex(0xf97316);
          daisMat.emissiveIntensity = 0.4;
        } else {
          daisMat.color.setHex(0x475569);
          daisMat.emissive.setHex(0x000000);
          daisMat.emissiveIntensity = 0;
        }

        const highlight = wp.nodeId === selected || wp.nodeId === hoveredNodeId;
        wp.badge.scale.setScalar(THREE.MathUtils.lerp(wp.badge.scale.x, highlight ? 1.18 : 1, badgeEase));
        wp.pillar.visible = status === 'current' || status === 'boss';
        wp.pulse.visible = status === 'current';
        wp.stars.visible = status === 'completed';
        wp.flag.visible = status === 'completed';
        wp.mist.visible = status === 'locked';
        if (wp.pillar.visible) wp.pillar.rotation.y = elapsed * 0.6;
        if (wp.pulse.visible) {
          const s = 1 + Math.sin(elapsed * 2.8) * 0.12;
          wp.pulse.scale.set(s, s, s);
        }
        if (wp.stars.visible) wp.stars.rotation.y = elapsed * 0.9;
        if (wp.mist.visible) {
          wp.mist.scale.setScalar(1 + Math.sin(elapsed + wp.nodeId) * 0.06);
        }
      });

      clouds.forEach((c) => {
        c.group.position.x += c.speed * 0.72 * deltaSeconds;
        if (c.group.position.x > 24) c.group.position.x = -24;
      });
      sea.update(elapsed);
      islandsGroup.position.y = Math.sin(elapsed * 0.45) * 0.06;
      renderer.render(scene, camera);
      animFrameId = requestAnimationFrame(animate);
    };

    const updateRenderState = () => {
      const shouldRender = isElementVisible && !document.hidden && !isDisposed;
      if (shouldRender && animFrameId === 0) {
        lastFrameAt = 0;
        lastElapsed = 0;
        animFrameId = requestAnimationFrame(animate);
      } else if (!shouldRender && animFrameId !== 0) {
        cancelAnimationFrame(animFrameId);
        animFrameId = 0;
      }
    };
    const visibilityObserver = typeof IntersectionObserver === 'undefined'
      ? null
      : new IntersectionObserver(([entry]) => {
        isElementVisible = Boolean(entry?.isIntersecting && entry.intersectionRatio > 0);
        updateRenderState();
      }, { threshold: 0.01 });
    visibilityObserver?.observe(container);
    document.addEventListener('visibilitychange', updateRenderState);
    updateRenderState();

    const handleResize = () => {
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (w > 0 && h > 0) {
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h, false);
      }
    };
    window.addEventListener('resize', handleResize);

    return () => {
      isDisposed = true;
      unbindLoss?.();
      cancelAnimationFrame(animFrameId);
      window.removeEventListener('resize', handleResize);
      document.removeEventListener('visibilitychange', updateRenderState);
      visibilityObserver?.disconnect();
      window.removeEventListener('mouseup', handleMouseUp);
      canvas.removeEventListener('mousedown', handleMouseDown);
      canvas.removeEventListener('mousemove', handleMouseMove);
      canvas.removeEventListener('click', handleClick);
      canvas.removeEventListener('touchstart', handleTouchStart);
      canvas.removeEventListener('touchmove', handleTouchMove);
      canvas.removeEventListener('touchend', handleTouchEnd);
      disposeScene(scene);
      disposeRenderer(renderer, true);
    };
  }, [nodes.length]);

  return (
    <Box
      ref={containerRef}
      sx={{
        position: 'relative',
        width: '100%',
        height: '100%',
        minHeight: { xs: 380, sm: 440 },
        maxHeight: { sm: 520 },
        overflow: 'hidden',
        userSelect: 'none',
        touchAction: 'none',
      }}
    >
      <canvas ref={canvasRef} style={{ width: '100%', height: '100%', display: 'block' }} />
    </Box>
  );
};
