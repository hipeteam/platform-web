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
import { ArenaRenderer, getFloorSurfaceYByMapId } from './ArenaRenderer';
import { VfxSystem } from './VfxSystem';
import { createSoftShadowTexture, StageActorManager } from './StageActorManager';
import { shortestAngleDiff, worldToScene, type BonkimalsDiorama3DProps } from './dioramaTypes';
import { CAMERA_DRAG_THRESHOLD_PX } from '../hooks/useBonkimalsInput';

const DEMO_BOTS = [
  { id: 'demo_bo', plushieId: 'bo', phase: 0 },
  { id: 'demo_miu', plushieId: 'miu', phase: 1.5 },
  { id: 'demo_mochi', plushieId: 'mochi', phase: 3.1 },
  { id: 'demo_xu', plushieId: 'bong', phase: 4.6 },
];

export function BonkimalsStage({
  mode,
  meshStyle = '3d-glb',
  plushieId = 'bo',
  customColor = null,
  accessory = 'none',
  gameMode = 'plushie_knockout',
  mapId = 'bouncy_arena',
  renderFrameRef,
  cameraYawRef,
  cameraSensitivity = 1.0,
  graphicsQuality = 'medium',
  targetFps = '60',
  arenaScale = 1.0,
  paused = false,
  spectateTargetId = null,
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
  const onStageReadyRef = React.useRef(onStageReady);
  onStageReadyRef.current = onStageReady;
  const onWebglErrorRef = React.useRef(onWebglError);
  onWebglErrorRef.current = onWebglError;

  const lobbyYawRef = React.useRef(0.32);
  const lobbyVelRef = React.useRef(0);
  const draggingRef = React.useRef({ active: false, lastX: 0 });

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
    lobbyShadow.position.set(0, 0.065, 0.55); // Will be updated with floorY in lobby render
    lobbyShadow.visible = false;
    scene.add(lobbyShadow);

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

        if (activeMode === 'lobby') {
          actorMgr.clearAll();
          vfx.pruneDizzyStars(new Set());
          stageCam.updateLobby(camera);
          arena.updateForLobbyOrTitle(isDark, mapIdRef.current);
          const floorY = getFloorSurfaceYByMapId(mapIdRef.current);
          lobbyShadow.visible = true;

          const sel = lobbySelRef.current;
          const desiredKey = `${sel.plushieId}:${sel.customColor ?? 'default'}:${activeStyle}`;
          if (!lobbyRig || lobbyRigKey !== desiredKey) {
            if (lobbyRig) { scene.remove(lobbyRig.group); lobbyRig.dispose(); }
            const def = PLUSHIES.find((p) => p.id === sel.plushieId) ?? PLUSHIES[0];
            lobbyRig = activeStyle === '3d-glb'
              ? new PlushieRigV2(def, sel.customColor, { reducedMotion: reduced, isLowTierGpu, isMobile: isMobileTelemetry })
              : createPlushie3DMesh(def, sel.customColor, activeStyle);
            lobbyRig.group.scale.setScalar(0.8);
            lobbyRig.group.position.set(0, floorY, 0.55);
            scene.add(lobbyRig.group);
            lobbyRigKey = desiredKey;
          }
          lobbyRig.setAccessory(sel.accessory);
          lobbyShadow.position.set(0, floorY + 0.005, 0.55);
          if (!draggingRef.current.active && Math.abs(lobbyVelRef.current) > 0.001) {
            lobbyYawRef.current += lobbyVelRef.current * dt;
            lobbyVelRef.current *= Math.pow(0.04, dt);
          }
          lobbyRig.group.rotation.y = lobbyYawRef.current;
          if (lobbyRig instanceof PlushieRigV2) {
            lobbyRig.updateFrame({ dt, timeSec: t, actionState: 'idle', speed: 0, yaw: lobbyYawRef.current, reducedMotion: reduced });
          } else {
            lobbyRig.update(t, { expression: 'idle', speed: 0, yawRad: lobbyYawRef.current, angularVel: lobbyVelRef.current });
          }
        } else if (activeMode === 'title') {
          lobbyShadow.visible = false;
          if (lobbyRig) { scene.remove(lobbyRig.group); lobbyRig.dispose(); lobbyRig = null; lobbyRigKey = ''; }
          stageCam.updateTitle(camera, t, reduced);
          arena.updateForLobbyOrTitle(isDark, mapIdRef.current);

          const seen = new Set<string>();
          const floorY = getFloorSurfaceYByMapId(mapIdRef.current);
          DEMO_BOTS.forEach((bot, idx) => {
            seen.add(bot.id);
            const actor = actorMgr.getOrCreateActor(
              bot.id, bot.plushieId, null, 'none', '', false, false, activeStyle, null,
              { reducedMotion: reduced, isLowTierGpu, isMobile: isMobileTelemetry },
            );
            const angle = t * (0.85 + idx * 0.12) + bot.phase;
            const tx = 6 + Math.cos(angle) * (2.6 + (idx % 2) * 1.1);
            const ty = 4 + Math.sin(angle * 1.3) * 1.9;
            const dx = tx - actor.x;
            const dy = ty - actor.y;
            actor.x += dx * Math.min(1, dt * 10);
            actor.y += dy * Math.min(1, dt * 10);
            const speed = Math.hypot(dx, dy) / Math.max(dt, 0.016);
            actor.yaw += shortestAngleDiff(actor.yaw, Math.atan2(dx, dy)) * Math.min(1, dt * 12);
            const pos = worldToScene(actor.x, actor.y);
            actor.rig.group.position.set(pos.sx, floorY, pos.sz);
            actor.rig.group.rotation.y = actor.yaw;
            actor.shadow.position.set(pos.sx, floorY + 0.005, pos.sz);
            if (actor.rigV2) {
              actor.rigV2.updateFrame({ dt, timeSec: t, actionState: 'walk', speed: reduced ? 0 : Math.min(1.8, speed * 0.25), vx: dx / dt, vz: dy / dt, yaw: actor.yaw, reducedMotion: reduced });
            } else {
              actor.rig.update(t, { expression: 'walk', speed: reduced ? 0 : Math.min(1.8, speed * 0.25), yawRad: actor.yaw, angularVel: 0 });
            }
          });
          Array.from(actorMgr.actors.keys()).forEach((id) => { if (!seen.has(id)) actorMgr.removeActor(id); });
        } else {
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
      scene.remove(lobbyShadow);
      shadowGeo.dispose();
      lobbyShadowMat.dispose();
      shadowTex?.dispose();
      vfx.dispose();
      arena.dispose();
      pipeline.dispose();
    };
  }, [isDark, reduced, renderFrameRef]);

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (mode !== 'lobby') return;
    draggingRef.current = { active: true, lastX: e.clientX };
    lobbyVelRef.current = 0;
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (mode !== 'lobby' || !draggingRef.current.active) return;
    const dx = e.clientX - draggingRef.current.lastX;
    draggingRef.current.lastX = e.clientX;
    lobbyYawRef.current += dx * 0.012;
    lobbyVelRef.current = dx * 0.54;
  };

  const onPointerUp = () => { draggingRef.current.active = false; };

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
        cursor: mode === 'lobby' ? 'grab' : 'default',
        '&:active': { cursor: mode === 'lobby' ? 'grabbing' : 'default' },
        touchAction: mode === 'lobby' ? 'none' : 'auto',
      }}
    >
      <canvas ref={canvasRef} style={{ width: '100%', height: '100%', display: 'block' }} />
      <Box ref={overlayRef} sx={{ position: 'absolute', inset: 0, pointerEvents: 'none', overflow: 'hidden' }} />
    </Box>
  );
}
