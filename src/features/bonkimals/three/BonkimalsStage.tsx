import React from 'react';
import * as THREE from 'three';
import { Box } from '@mui/material';
import { useTheme } from '@mui/material/styles';
import { createPlushie3DMesh, type Plushie3DRig, type PlushieMeshStyle } from './plushie3DBuilder';
import { PlushieRigV2 } from './PlushieRigV2';
import { loadPlushieGlb, preloadAllPlushieGlbs } from './plushieGlbLoader';
import { preloadAllWeaponsAndAccessories } from './WeaponAttachmentLoader';
import { PLUSHIES } from '../theme';
import { useReducedMotion } from '../lib/useReducedMotion';
import { spatialAudio } from '../engine/audio';
import { StagePipeline, detectSoftwareGPU } from './StagePipeline';
import { StageCamera } from './StageCamera';
import { ArenaRenderer, KNOCKOUT_FLOOR_SURFACE_Y } from './ArenaRenderer';
import { VfxSystem } from './VfxSystem';
import { createSoftShadowTexture, StageActorManager } from './StageActorManager';
import {
  type BonkimalsDiorama3DProps,
  type LobbyLineupEntry,
  type PodiumWinnerEntry,
} from './dioramaTypes';
import { CAMERA_DRAG_THRESHOLD_PX } from '../hooks/useBonkimalsInput';

const PODIUM_SLOTS: ReadonlyArray<{
  rank: number;
  x: number;
  z: number;
  height: number;
  color: number;
  emissive: number;
  clip: string;
}> = [
  { rank: 1, x: 0, z: 0.15, height: 0.85, color: 0xfbbf24, emissive: 0xd97706, clip: 'celebrate_1' },
  { rank: 2, x: -1.65, z: -0.1, height: 0.55, color: 0xcbd5e1, emissive: 0x64748b, clip: 'celebrate_2' },
  { rank: 3, x: 1.65, z: -0.2, height: 0.35, color: 0xd97706, emissive: 0x92400e, clip: 'celebrate_3' },
];

export function BonkimalsStage({
  mode,
  meshStyle = '3d-glb',
  plushieId = 'bo',
  customColor = null,
  accessory = 'none',
  gameMode = 'plushie_knockout',
  mapId = 'steaming_dimsum_table',
  renderFrameRef,
  cameraYawRef,
  cameraSensitivity = 1.0,
  graphicsQuality = 'medium',
  targetFps = '60',
  arenaScale = 1.0,
  paused = false,
  spectateTargetId = null,
  lobbyPlayers,
  podiumWinners,
  onPlushieInteract,
  onStageReady,
  onWebglError,
}: BonkimalsDiorama3DProps): React.JSX.Element {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const reduced = useReducedMotion();

  const containerRef = React.useRef<HTMLDivElement | null>(null);
  const canvasRef = React.useRef<HTMLCanvasElement | null>(null);
  const overlayRef = React.useRef<HTMLDivElement | null>(null);
  const pipelineRef = React.useRef<StagePipeline | null>(null);

  const modeRef = React.useRef(mode);
  modeRef.current = mode;
  const meshStyleRef = React.useRef<PlushieMeshStyle>(meshStyle);
  meshStyleRef.current = meshStyle;
  const gameModeRef = React.useRef(gameMode);
  gameModeRef.current = gameMode;
  const mapIdRef = React.useRef(mapId);
  mapIdRef.current = mapId;
  const lobbySelRef = React.useRef({ plushieId, customColor, accessory });
  lobbySelRef.current = { plushieId, customColor, accessory };
  const cameraYawPropRef = React.useRef(cameraYawRef);
  cameraYawPropRef.current = cameraYawRef;
  const cameraSensRef = React.useRef(cameraSensitivity);
  cameraSensRef.current = cameraSensitivity;
  const qualityRef = React.useRef(graphicsQuality);
  qualityRef.current = graphicsQuality;
  const targetFpsRef = React.useRef(targetFps);
  targetFpsRef.current = targetFps;
  const arenaScaleRef = React.useRef(arenaScale);
  arenaScaleRef.current = arenaScale;
  const pausedRef = React.useRef(paused);
  pausedRef.current = paused;
  const spectateTargetIdRef = React.useRef<string | null>(spectateTargetId);
  spectateTargetIdRef.current = spectateTargetId;
  const lobbyPlayersRef = React.useRef<LobbyLineupEntry[] | undefined>(lobbyPlayers);
  lobbyPlayersRef.current = lobbyPlayers;
  const podiumWinnersRef = React.useRef<PodiumWinnerEntry[] | undefined>(podiumWinners);
  podiumWinnersRef.current = podiumWinners;
  const onPlushieInteractRef = React.useRef(onPlushieInteract);
  onPlushieInteractRef.current = onPlushieInteract;
  const onStageReadyRef = React.useRef(onStageReady);
  onStageReadyRef.current = onStageReady;
  const onWebglErrorRef = React.useRef(onWebglError);
  onWebglErrorRef.current = onWebglError;

  const lobbyYawRef = React.useRef(0.28);
  const lobbyVelRef = React.useRef(0);
  const titleInteractTimerRef = React.useRef(0);
  const draggingRef = React.useRef({ active: false, startX: 0, startY: 0, lastX: 0, moved: false });

  React.useEffect(() => {
    if (paused && typeof document !== 'undefined' && document.pointerLockElement === canvasRef.current) {
      try {
        document.exitPointerLock?.();
      } catch {
        // ignore pointer lock release errors
      }
    }
  }, [paused]);

  React.useEffect(() => {
    const p = pipelineRef.current;
    const c = containerRef.current;
    if (p && c) {
      p.setQualityPreset(graphicsQuality, c.clientWidth, c.clientHeight);
    }
  }, [graphicsQuality]);

  React.useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    let disposed = false;
    let fatalError = false;
    let readyNotified = false;
    let initialAssetSettled = meshStyleRef.current !== '3d-glb';

    let pipeline: StagePipeline;
    try {
      pipeline = new StagePipeline(canvas, isDark, reduced, {
        onFatalError: (reason) => {
          fatalError = true;
          onWebglErrorRef.current?.(reason);
        },
      });
      pipeline.setQualityPreset(qualityRef.current, container.clientWidth, container.clientHeight);
      pipelineRef.current = pipeline;
    } catch (err) {
      onWebglErrorRef.current?.(
        err instanceof Error ? err.message : 'WebGL initialization failed',
      );
      return;
    }

    const { scene, camera } = pipeline;
    const stageCam = new StageCamera();
    const arena = new ArenaRenderer(scene, isDark);
    const vfx = new VfxSystem(scene);
    vfx.setReducedMotion(reduced);

    preloadAllPlushieGlbs();
    preloadAllWeaponsAndAccessories();

    const readyCapTimer = setTimeout(() => {
      initialAssetSettled = true;
    }, 1000);
    if (!initialAssetSettled) {
      void loadPlushieGlb(lobbySelRef.current.plushieId, 0)
        .catch(() => undefined)
        .finally(() => {
          initialAssetSettled = true;
        });
    }

    const shadowTex = createSoftShadowTexture();
    const shadowGeo = new THREE.CircleGeometry(0.55, 24);
    const lobbyShadowMat = new THREE.MeshBasicMaterial({ map: shadowTex, color: 0x0f172a, transparent: true, opacity: 0.45, depthWrite: false });
    const lobbyShadow = new THREE.Mesh(shadowGeo, lobbyShadowMat);
    lobbyShadow.rotation.x = -Math.PI / 2;
    lobbyShadow.position.set(0, 0.006, 0);
    lobbyShadow.visible = false;
    scene.add(lobbyShadow);

    // 3D Locker Turntable Pad (visible in 'title' mode, top surface flush at Y = 0.0)
    const turntableGroup = new THREE.Group();
    const turntableGeo = new THREE.CylinderGeometry(1.22, 1.36, 0.14, 48);
    const turntableMat = new THREE.MeshPhysicalMaterial({ color: 0xfff3e0, roughness: 0.42, clearcoat: 0.25 });
    const turntablePad = new THREE.Mesh(turntableGeo, turntableMat);
    turntablePad.position.set(0, -0.07, 0);
    turntablePad.receiveShadow = true;
    const turntableRimGeo = new THREE.TorusGeometry(1.25, 0.055, 12, 48);
    const turntableRimMat = new THREE.MeshPhysicalMaterial({ color: 0xfbbf24, roughness: 0.28, metalness: 0.35, clearcoat: 0.6 });
    const turntableRim = new THREE.Mesh(turntableRimGeo, turntableRimMat);
    turntableRim.rotation.x = Math.PI / 2;
    turntableRim.position.set(0, -0.01, 0);
    turntableGroup.add(turntablePad, turntableRim);
    turntableGroup.visible = false;
    scene.add(turntableGroup);

    // 3D Championship Podium Blocks (visible in 'podium' mode, base flush at Y = 0.0)
    const podiumGroup = new THREE.Group();
    const podiumGeos: THREE.BufferGeometry[] = [];
    const podiumMats: THREE.Material[] = [];
    PODIUM_SLOTS.forEach((slot) => {
      const geo = new THREE.BoxGeometry(1.28, slot.height, 1.15);
      const mat = new THREE.MeshPhysicalMaterial({
        color: slot.color,
        emissive: slot.emissive,
        emissiveIntensity: 0.14,
        roughness: 0.32,
        metalness: 0.28,
        clearcoat: 0.45,
      });
      podiumGeos.push(geo);
      podiumMats.push(mat);
      const block = new THREE.Mesh(geo, mat);
      block.position.set(slot.x, slot.height * 0.5, slot.z);
      block.castShadow = true;
      block.receiveShadow = true;
      podiumGroup.add(block);
    });
    podiumGroup.visible = false;
    scene.add(podiumGroup);
    let lastPodiumConfettiAt = -10;
    const projVec = new THREE.Vector3();

    const actorMgr = new StageActorManager(scene, shadowGeo, shadowTex);
    let lobbyRig: Plushie3DRig | null = null;
    let lobbyRigKey = '';
    let prevMode = modeRef.current;
    let prevPhase = '';
    let isLowTierGpu = false;
    let isMobileTelemetry = false;
    const isSoftwareGpu = detectSoftwareGPU();

    spatialAudio.startBgm(prevMode === 'match' ? 'brawl' : 'lobby');
    if (prevMode !== 'match') {
      spatialAudio.setFinalSeconds(null);
    }

    const unlockOnce = () => { void spatialAudio.unlock(); };
    window.addEventListener('pointerdown', unlockOnce, { once: true, passive: true });
    window.addEventListener('keydown', unlockOnce, { once: true, passive: true });

    const syncCameraYaw = () => {
      if (cameraYawPropRef.current) {
        cameraYawPropRef.current.current = stageCam.getOrbitYaw();
      }
    };

    const orbitDrag = {
      active: false,
      button: -1,
      startX: 0,
      startY: 0,
      lastX: 0,
      lastY: 0,
      engaged: false,
    };

    const onStagePointerDown = (e: PointerEvent) => {
      if (modeRef.current !== 'match' || pausedRef.current) return;
      if (e.pointerType === 'touch') return;
      if (e.button === 2 || e.button === 1) {
        orbitDrag.active = true;
        orbitDrag.button = e.button;
        orbitDrag.startX = e.clientX;
        orbitDrag.startY = e.clientY;
        orbitDrag.lastX = e.clientX;
        orbitDrag.lastY = e.clientY;
        orbitDrag.engaged = false;
      }
    };

    const onStagePointerMove = (e: PointerEvent) => {
      if (modeRef.current !== 'match' || pausedRef.current) return;
      const isPointerLocked = typeof document !== 'undefined' && document.pointerLockElement === canvas;
      if (isPointerLocked) {
        stageCam.applyOrbitDelta(e.movementX, e.movementY, cameraSensRef.current);
        syncCameraYaw();
        return;
      }
      if (!orbitDrag.active) return;
      if (!orbitDrag.engaged) {
        const dist = Math.hypot(e.clientX - orbitDrag.startX, e.clientY - orbitDrag.startY);
        if (dist < CAMERA_DRAG_THRESHOLD_PX) return;
        orbitDrag.engaged = true;
      }
      const dx = e.clientX - orbitDrag.lastX;
      const dy = e.clientY - orbitDrag.lastY;
      orbitDrag.lastX = e.clientX;
      orbitDrag.lastY = e.clientY;
      stageCam.applyOrbitDelta(dx, dy, cameraSensRef.current);
      syncCameraYaw();
    };

    const resetOrbitDrag = (e?: PointerEvent) => {
      if (e && orbitDrag.active && e.button !== orbitDrag.button) return;
      orbitDrag.active = false;
      orbitDrag.engaged = false;
      orbitDrag.button = -1;
    };

    const onOrbitKeyDown = (e: KeyboardEvent) => {
      if (modeRef.current !== 'match' || pausedRef.current) return;
      if (e.code === 'Backquote' || e.code === 'Home') {
        stageCam.resetOrbit();
        syncCameraYaw();
      }
    };

    const onOrbitBlur = () => resetOrbitDrag();

    container.addEventListener('pointerdown', onStagePointerDown, { passive: true });
    window.addEventListener('pointermove', onStagePointerMove, { passive: true });
    window.addEventListener('pointerup', resetOrbitDrag, { passive: true });
    window.addEventListener('pointercancel', resetOrbitDrag, { passive: true });
    window.addEventListener('blur', onOrbitBlur, { passive: true });
    window.addEventListener('keydown', onOrbitKeyDown, { passive: true });

    const updateSize = () => pipeline.resize(container.clientWidth, container.clientHeight);
    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(container);

    let rafId: ReturnType<typeof requestAnimationFrame> | ReturnType<typeof setTimeout> = 0;
    let lastTime = performance.now();
    let lastImpactPulseSeq = 0;
    let prevAliveCount = 0;
    const shakeVec = new THREE.Vector3();

    const animate = (now: number) => {
      if (disposed || fatalError) return;
      
      // Skip render loop when paused (Pause Modal open)
      if (pausedRef.current) {
        rafId = requestAnimationFrame(animate);
        return;
      }

      // Target FPS throttling (e.g. 30 FPS cap saves ~45% GPU budget on mobile)
      const fpsChoice = targetFpsRef.current ?? (qualityRef.current === 'low' ? '30' : '60');
      const minIntervalMs = fpsChoice === '30' || fpsChoice === 30 ? (1000 / 30) - 1.5 : 0;
      if (minIntervalMs > 0 && (now - lastTime) < minIntervalMs) {
        rafId = requestAnimationFrame(animate);
        return;
      }

      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      const t = now / 1000;
      const activeMode = modeRef.current;
      const activeStyle = meshStyleRef.current;

      try {
        if (activeMode !== prevMode) {
          prevMode = activeMode;
          if (activeMode === 'match') {
            stageCam.startMatchIntro(reduced);
            spatialAudio.startBgm('brawl');
          } else {
            if (activeMode === 'lobby' || activeMode === 'title') {
              vfx.clearAllParticles();
            }
            spatialAudio.startBgm('lobby');
            spatialAudio.setFinalSeconds(null);
          }
        }

        const telemetry = pipeline.recordFrameAndAdapt(dt, t, container.clientWidth, container.clientHeight);
        if (telemetry) {
          isLowTierGpu = telemetry.isLowTierGpu;
          isMobileTelemetry = telemetry.isMobile;
          actorMgr.updateTelemetry({ reducedMotion: reduced, isLowTierGpu, isMobile: isMobileTelemetry, avgFps: telemetry.fps });
        }

        if (activeMode === 'title') {
          // Mode 1: 3D Locker Turntable — user's single plushie at (0, 0, 0) on spotlight podium pad
          actorMgr.clearAll();
          vfx.pruneDizzyStars(new Set());
          podiumGroup.visible = false;
          turntableGroup.visible = true;
          stageCam.updateTitle(camera, t, reduced);
          arena.updateForLobbyOrTitle(isDark, mapIdRef.current);
          const floorY = KNOCKOUT_FLOOR_SURFACE_Y;
          lobbyShadow.visible = true;

          const sel = lobbySelRef.current;
          const desiredKey = `title:${sel.plushieId}:${sel.customColor ?? 'default'}:${activeStyle}`;
          if (!lobbyRig || lobbyRigKey !== desiredKey) {
            if (lobbyRig) { scene.remove(lobbyRig.group); lobbyRig.dispose(); }
            const def = PLUSHIES.find((p) => p.id === sel.plushieId) ?? PLUSHIES[0];
            lobbyRig = activeStyle === '3d-glb'
              ? new PlushieRigV2(def, sel.customColor, { reducedMotion: reduced, isLowTierGpu, isMobile: isMobileTelemetry })
              : createPlushie3DMesh(def, sel.customColor, activeStyle);
            lobbyRig.group.scale.setScalar(1.0);
            lobbyRig.group.position.set(0, floorY, 0);
            scene.add(lobbyRig.group);
            lobbyRigKey = desiredKey;
          }
          lobbyRig.setAccessory(sel.accessory);
          lobbyShadow.position.set(0, floorY + 0.005, 0);
          if (!draggingRef.current.active && Math.abs(lobbyVelRef.current) > 0.001) {
            lobbyYawRef.current += lobbyVelRef.current * dt;
            lobbyVelRef.current *= Math.pow(0.04, dt);
          }
          lobbyRig.group.rotation.y = lobbyYawRef.current;

          if (titleInteractTimerRef.current > 0) {
            titleInteractTimerRef.current = Math.max(0, titleInteractTimerRef.current - dt);
          }
          const isWaving = titleInteractTimerRef.current > 0;
          const bounceY = isWaving && !reduced ? Math.abs(Math.sin(titleInteractTimerRef.current * 8.5)) * 0.14 : 0;
          lobbyRig.group.position.set(0, floorY - 0.11 + bounceY, 0);
          const titleAction = isWaving ? 'celebrate' : 'idle';
          if (lobbyRig instanceof PlushieRigV2) {
            lobbyRig.updateFrame({
              dt,
              timeSec: t,
              actionState: titleAction,
              speed: 0,
              yaw: lobbyYawRef.current,
              reducedMotion: reduced,
              floorY,
            });
          } else {
            lobbyRig.update(t, { expression: isWaving ? 'victory' : 'idle', speed: 0, yawRad: lobbyYawRef.current, angularVel: lobbyVelRef.current });
          }
        } else if (activeMode === 'lobby') {
          // Mode 2: 3D Party Lineup — render up to 8 players/bots on the selected 3D arena (Y = 0.0)
          turntableGroup.visible = false;
          podiumGroup.visible = false;
          vfx.pruneDizzyStars(new Set());
          stageCam.updateLobby(camera);
          arena.updateForLobbyOrTitle(isDark, mapIdRef.current);
          const floorY = KNOCKOUT_FLOOR_SURFACE_Y;
          const lineup = (lobbyPlayersRef.current ?? []).slice(0, 8);

          if (lineup.length > 0) {
            lobbyShadow.visible = false;
            if (lobbyRig) { scene.remove(lobbyRig.group); lobbyRig.dispose(); lobbyRig = null; lobbyRigKey = ''; }

            const seen = new Set<string>();
            const count = lineup.length;
            const useTwoRows = count > 4;
            const frontCount = useTwoRows ? Math.ceil(count / 2) : count;
            const backCount = useTwoRows ? count - frontCount : 0;

            lineup.forEach((entry, idx) => {
              const actorId = `lobby_${entry.id}`;
              seen.add(actorId);
              const badgePrefix = entry.isHost ? '👑 ' : '';
              const readySuffix = entry.isReady ? ' ✓' : '';
              const displayName = `${badgePrefix}${entry.name}${readySuffix}`;
              const actor = actorMgr.getOrCreateActor(
                actorId,
                entry.plushieId,
                entry.color,
                entry.accessory,
                displayName,
                Boolean(entry.isMe),
                true,
                activeStyle,
                overlayRef.current,
                { reducedMotion: reduced, isLowTierGpu, isMobile: isMobileTelemetry, actorCount: count },
              );
              // Keep overhead badge text synced as host/ready status toggles
              if (actor.labelEl?.firstElementChild && actor.labelEl.firstElementChild.textContent !== displayName) {
                actor.labelEl.firstElementChild.textContent = displayName;
              }
              const isBackRow = useTwoRows && idx >= frontCount;
              const rowIdx = isBackRow ? idx - frontCount : idx;
              const rowLen = isBackRow ? backCount : frontCount;
              const maxHalfSpan = 1.32;
              const rowSpacing = rowLen <= 1 ? 0 : Math.min(1.12, (maxHalfSpan * 2) / (rowLen - 1));
              const rowHalfSpan = ((rowLen - 1) * rowSpacing) * 0.5;
              const lx = -rowHalfSpan + rowIdx * rowSpacing;
              const norm = maxHalfSpan > 0.01 ? lx / maxHalfSpan : 0;
              const lz = useTwoRows ? (isBackRow ? -0.35 : 0.55) : 0.05 + norm * norm * 0.25;
              const yaw = -norm * 0.16;
              actor.rig.group.position.set(lx, floorY - 0.10, lz);
              actor.rig.group.rotation.set(0, yaw, 0);
              actor.shadow.position.set(lx, floorY + 0.008, lz);
              actor.shadow.visible = true;

              const actState = entry.isReady ? 'celebrate' : 'idle';
              if (actor.rigV2) {
                actor.rigV2.updateFrame({
                  dt,
                  timeSec: t + idx * 0.35,
                  actionState: actState,
                  speed: 0,
                  yaw,
                  reducedMotion: reduced,
                  floorY,
                });
              } else {
                actor.rig.update(t + idx * 0.35, { expression: entry.isReady ? 'victory' : 'idle', speed: 0, yawRad: yaw, angularVel: 0 });
              }

              if (actor.labelEl) {
                projVec.set(lx, floorY + 1.52, lz).project(camera);
                const hw = container.clientWidth / 2;
                const hh = container.clientHeight / 2;
                actor.labelEl.style.transform = `translate3d(${Math.round(projVec.x * hw + hw)}px,${Math.round(-projVec.y * hh + hh)}px,0) translate(-50%,-100%)`;
                actor.labelEl.style.opacity = '1';
              }
            });
            Array.from(actorMgr.actors.keys()).forEach((id) => {
              if (!seen.has(id)) actorMgr.removeActor(id);
            });
          } else {
            // Backward-compatible single-plushie lobby fallback when lobbyPlayers is not supplied
            actorMgr.clearAll();
            lobbyShadow.visible = true;
            const sel = lobbySelRef.current;
            const desiredKey = `lobby:${sel.plushieId}:${sel.customColor ?? 'default'}:${activeStyle}`;
            if (!lobbyRig || lobbyRigKey !== desiredKey) {
              if (lobbyRig) { scene.remove(lobbyRig.group); lobbyRig.dispose(); }
              const def = PLUSHIES.find((p) => p.id === sel.plushieId) ?? PLUSHIES[0];
              lobbyRig = activeStyle === '3d-glb'
                ? new PlushieRigV2(def, sel.customColor, { reducedMotion: reduced, isLowTierGpu, isMobile: isMobileTelemetry })
                : createPlushie3DMesh(def, sel.customColor, activeStyle);
              lobbyRig.group.scale.setScalar(0.95);
              lobbyRig.group.position.set(0, floorY, 0);
              scene.add(lobbyRig.group);
              lobbyRigKey = desiredKey;
            }
            lobbyRig.setAccessory(sel.accessory);
            lobbyShadow.position.set(0, floorY + 0.005, 0);
            if (!draggingRef.current.active && Math.abs(lobbyVelRef.current) > 0.001) {
              lobbyYawRef.current += lobbyVelRef.current * dt;
              lobbyVelRef.current *= Math.pow(0.04, dt);
            }
            lobbyRig.group.rotation.y = lobbyYawRef.current;
            if (lobbyRig instanceof PlushieRigV2) {
              lobbyRig.updateFrame({ dt, timeSec: t, actionState: 'idle', speed: 0, yaw: lobbyYawRef.current, reducedMotion: reduced, floorY });
            } else {
              lobbyRig.update(t, { expression: 'idle', speed: 0, yawRad: lobbyYawRef.current, angularVel: lobbyVelRef.current });
            }
          }
        } else if (activeMode === 'podium') {
          // Mode 4: 3D Championship Podium — 1st (Gold), 2nd (Silver), 3rd (Bronze) with crowns & confetti
          turntableGroup.visible = false;
          podiumGroup.visible = true;
          lobbyShadow.visible = false;
          if (lobbyRig) { scene.remove(lobbyRig.group); lobbyRig.dispose(); lobbyRig = null; lobbyRigKey = ''; }
          vfx.pruneDizzyStars(new Set());
          stageCam.updatePodium(camera, t, reduced);
          arena.updateForLobbyOrTitle(isDark, mapIdRef.current);

          if (!reduced && t - lastPodiumConfettiAt > 2.4) {
            lastPodiumConfettiAt = t;
            vfx.spawnConfettiBurst(0, 2.7, 0.1, 32);
          }

          const winners = (podiumWinnersRef.current ?? []).slice(0, 3);
          const fallbackWinners: PodiumWinnerEntry[] =
            winners.length > 0
              ? winners
              : [
                  {
                    id: 'champ',
                    name: 'Champion',
                    plushieId: lobbySelRef.current.plushieId,
                    color: lobbySelRef.current.customColor,
                    accessory: 'crown',
                    rank: 1,
                    crowns: 3,
                    score: 300,
                    isMe: true,
                  },
                ];

          const seen = new Set<string>();
          fallbackWinners.forEach((winner, idx) => {
            const slot = PODIUM_SLOTS[Math.min(idx, PODIUM_SLOTS.length - 1)];
            const actorId = `podium_${winner.id}`;
            seen.add(actorId);
            const acc =
              slot.rank === 1 && winner.crowns > 0
                ? 'crown'
                : winner.crowns <= 0 && winner.accessory === 'crown'
                  ? 'none'
                  : (winner.accessory ?? 'none');
            const label = `#${winner.rank} ${winner.name} 👑${winner.crowns}`;
            const actor = actorMgr.getOrCreateActor(
              actorId,
              winner.plushieId,
              winner.color ?? null,
              acc,
              label,
              Boolean(winner.isMe),
              true,
              activeStyle,
              overlayRef.current,
              { reducedMotion: reduced, isLowTierGpu, isMobile: isMobileTelemetry, actorCount: fallbackWinners.length },
            );
            if (actor.labelEl?.firstElementChild && actor.labelEl.firstElementChild.textContent !== label) {
              actor.labelEl.firstElementChild.textContent = label;
            }
            const topY = KNOCKOUT_FLOOR_SURFACE_Y + slot.height;
            actor.rig.group.position.set(slot.x, topY - 0.11, slot.z);
            actor.rig.group.rotation.set(0, -slot.x * 0.12, 0);
            actor.shadow.position.set(slot.x, topY + 0.008, slot.z);
            actor.shadow.visible = true;

            if (actor.rigV2) {
              actor.rigV2.updateFrame({
                dt,
                timeSec: t + idx * 0.4,
                actionState: 'celebrate',
                speed: 0,
                yaw: -slot.x * 0.12,
                reducedMotion: reduced,
                floorY: topY,
              });
            } else {
              actor.rig.update(t + idx * 0.4, { expression: 'victory', speed: 0, yawRad: -slot.x * 0.12, angularVel: 0 });
            }

            if (actor.labelEl) {
              const labelY = topY + (acc === 'crown' ? 1.92 : 1.62);
              projVec.set(slot.x, labelY, slot.z).project(camera);
              const hw = container.clientWidth / 2;
              const hh = container.clientHeight / 2;
              actor.labelEl.style.transform = `translate3d(${Math.round(projVec.x * hw + hw)}px,${Math.round(-projVec.y * hh + hh)}px,0) translate(-50%,-100%)`;
              actor.labelEl.style.opacity = '1';
            }
          });
          Array.from(actorMgr.actors.keys()).forEach((id) => {
            if (!seen.has(id)) actorMgr.removeActor(id);
          });
          vfx.update(dt);
        } else {
          turntableGroup.visible = false;
          podiumGroup.visible = false;
          lobbyShadow.visible = false;
          if (lobbyRig) { scene.remove(lobbyRig.group); lobbyRig.dispose(); lobbyRig = null; lobbyRigKey = ''; }

          const frame = renderFrameRef?.current;
          const simScale = vfx.consumeHitStop(dt) * stageCam.getKoTimeScale();
          const simDt = dt * simScale;

          if (frame?.roundTimeRemaining !== undefined || frame?.remainingSec !== undefined) {
            spatialAudio.setFinalSeconds(frame.roundTimeRemaining ?? frame.remainingSec);
          }
          if (frame?.phase === 'FINISHED' && prevPhase !== 'FINISHED') {
            vfx.spawnConfettiBurst(0, 2.8, 0, 42);
            spatialAudio.playImpactSfx('crowd_cheer');
          }
          if (frame?.phase === 'COUNTDOWN' || frame?.phase === 'countdown') {
            vfx.resetSlowMo();
          }
          const aliveNow = (frame?.players ?? []).filter(
            (pl) => !pl.eliminated && pl.actionState !== 'ghost' && pl.actionState !== 'eliminated',
          ).length;
          if (
            prevAliveCount >= 2 &&
            aliveNow <= 1 &&
            (frame?.phase === 'SCRAMBLE' || frame?.phase === 'scramble' || frame?.phase === 'RESOLVE' || frame?.phase === 'round_end')
          ) {
            vfx.triggerFinalKoSlowMo(0.75, 0.25);
          }
          prevAliveCount = aliveNow;
          prevPhase = frame?.phase ?? '';

          arena.updateMatch(frame, gameModeRef.current, mapIdRef.current, isDark, simDt, t, reduced, vfx, arenaScaleRef.current);
          const desiredSpectateId = spectateTargetIdRef.current ?? null;
          if (stageCam.getSpectateTarget() !== desiredSpectateId) {
            stageCam.setSpectateTarget(desiredSpectateId);
          }
          if (frame?.impactPulse && frame.impactPulse.seq !== lastImpactPulseSeq) {
            lastImpactPulseSeq = frame.impactPulse.seq;
            if (frame.impactPulse.hitStopSec > 0) {
              vfx.triggerHitStop(frame.impactPulse.hitStopSec);
            }
            if (frame.impactPulse.trauma > 0) {
              vfx.addTrauma(frame.impactPulse.trauma);
            }
          }
          const framing = actorMgr.syncMatchPlayers(
            frame?.players ?? [], frame?.isOnline === true, activeStyle, dt, simDt, t, reduced,
            camera, container, overlayRef.current,
            { reducedMotion: reduced, isLowTierGpu, isMobile: isMobileTelemetry, actorCount: frame?.players.length ?? 1 },
            vfx, stageCam, gameModeRef.current,
            mapIdRef.current,
          );
          vfx.update(dt);
          vfx.getShakeOffset(shakeVec);
          stageCam.updateMatch(camera, dt, framing, shakeVec);
          if (cameraYawPropRef.current) {
            cameraYawPropRef.current.current = stageCam.getOrbitYaw();
          }
        }

        if (
          Number.isFinite(camera.position.x) &&
          Number.isFinite(camera.position.y) &&
          Number.isFinite(camera.position.z)
        ) {
          try {
            spatialAudio.setListenerPosition(camera.position.x, camera.position.y, camera.position.z);
          } catch {
            // Audio context issues must never halt the 3D render loop
          }
        }

        const rendered = pipeline.render();
        if (rendered && initialAssetSettled && !readyNotified) {
          readyNotified = true;
          onStageReadyRef.current?.();
        }
      } catch (err) {
        fatalError = true;
        onWebglErrorRef.current?.(
          err instanceof Error ? err.message : '3D stage frame failed',
        );
        return;
      }

      if (!disposed && !fatalError) {
        if (isSoftwareGpu) {
          rafId = setTimeout(() => animate(performance.now()), 35);
        } else {
          rafId = requestAnimationFrame(animate);
        }
      }
    };

    rafId = isSoftwareGpu ? setTimeout(() => animate(performance.now()), 35) : requestAnimationFrame(animate);

    return () => {
      disposed = true;
      pipelineRef.current = null;
      clearTimeout(readyCapTimer);
      if (typeof rafId === 'number') {
        clearTimeout(rafId);
        cancelAnimationFrame(rafId);
      }
      ro.disconnect();
      window.removeEventListener('pointerdown', unlockOnce);
      window.removeEventListener('keydown', unlockOnce);
      container.removeEventListener('pointerdown', onStagePointerDown);
      window.removeEventListener('pointermove', onStagePointerMove);
      window.removeEventListener('pointerup', resetOrbitDrag);
      window.removeEventListener('pointercancel', resetOrbitDrag);
      window.removeEventListener('blur', onOrbitBlur);
      window.removeEventListener('keydown', onOrbitKeyDown);
      spatialAudio.stopBgm();
      if (lobbyRig) { scene.remove(lobbyRig.group); lobbyRig.dispose(); }
      actorMgr.clearAll();
      scene.remove(lobbyShadow, turntableGroup, podiumGroup);
      turntableGeo.dispose();
      turntableMat.dispose();
      turntableRimGeo.dispose();
      turntableRimMat.dispose();
      podiumGeos.forEach((g) => g.dispose());
      podiumMats.forEach((m) => m.dispose());
      shadowGeo.dispose();
      lobbyShadowMat.dispose();
      shadowTex?.dispose();
      vfx.dispose();
      arena.dispose();
      pipeline.dispose();
    };
  }, [isDark, reduced, renderFrameRef]);

  const isTurntableMode = mode === 'title' || (mode === 'lobby' && !(lobbyPlayers && lobbyPlayers.length > 0));

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isTurntableMode) return;
    draggingRef.current = { active: true, startX: e.clientX, startY: e.clientY, lastX: e.clientX, moved: false };
    lobbyVelRef.current = 0;
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isTurntableMode || !draggingRef.current.active) return;
    const dx = e.clientX - draggingRef.current.lastX;
    if (Math.hypot(e.clientX - draggingRef.current.startX, e.clientY - draggingRef.current.startY) > 6) {
      draggingRef.current.moved = true;
    }
    draggingRef.current.lastX = e.clientX;
    lobbyYawRef.current += dx * 0.012;
    lobbyVelRef.current = dx * 0.54;
  };

  const onPointerUp = () => {
    if (draggingRef.current.active && !draggingRef.current.moved && mode === 'title') {
      titleInteractTimerRef.current = 1.35;
      onPlushieInteractRef.current?.();
    }
    draggingRef.current.active = false;
  };

  const onDoubleClick = () => {
    if (mode !== 'match' || paused) return;
    const canvas = canvasRef.current;
    if (!canvas || typeof document === 'undefined') return;
    if (document.pointerLockElement === canvas) {
      try {
        document.exitPointerLock?.();
      } catch {
        // ignore pointer-lock release errors
      }
    } else {
      try {
        void canvas.requestPointerLock?.();
      } catch {
        // ignore pointer-lock restrictions
      }
    }
  };

  return (
    <Box
      ref={containerRef}
      data-testid={`bonkimals-diorama-${mode}`}
      onDoubleClick={onDoubleClick}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      sx={{
        position: 'relative', width: '100%', height: '100%', overflow: 'hidden',
        cursor: isTurntableMode ? 'grab' : 'default',
        '&:active': { cursor: isTurntableMode ? 'grabbing' : 'default' },
        touchAction: isTurntableMode ? 'none' : 'auto',
      }}
    >
      <canvas ref={canvasRef} style={{ width: '100%', height: '100%', display: 'block' }} />
      <Box ref={overlayRef} sx={{ position: 'absolute', inset: 0, pointerEvents: 'none', overflow: 'hidden' }} />
    </Box>
  );
}
