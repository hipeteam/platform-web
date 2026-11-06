import React, { useEffect, useRef, useState } from 'react';
import { Box } from '@mui/material';
import * as THREE from 'three';
import type { BeastElement, BeastRarity, BeastVariant } from '../types/beast.types';
import { BEAST_CATALOG } from '../services/beastCatalog';
import {
  createBeast3DInstance,
  registerBeast3DViewport,
  ELEMENT_3D_COLORS,
  type Beast3DInstance,
} from '../services/threeModelCache';
import {
  disposeScene,
  isWebGLAvailable,
  setupWebGLContextLossHandlers,
} from '../services/threeDisposeUtils';

export interface MythicBeastVisualProps {
  speciesId: string;
  element?: BeastElement;
  stage?: 1 | 2 | 3;
  level?: number;
  rarity?: BeastRarity;
  isShiny?: boolean;
  variant?: BeastVariant;
  size?: number;
  isHurt?: boolean;
  isAttacking?: boolean;
  isFainted?: boolean;
  isWalking?: boolean;
  isOpponent?: boolean;
  facingDirection?: 'left' | 'right';
  undiscovered?: boolean;
  /** Skip per-unit WebGL when the parent arena already fell back to 2D. */
  force2D?: boolean;
}

let viewportCounter = 0;

export const MythicBeastVisual: React.FC<MythicBeastVisualProps> = ({
  speciesId,
  element: elementProp,
  stage: stageProp,
  level = 1,
  rarity: rarityProp,
  isShiny = false,
  variant: variantProp,
  size = 120,
  isHurt = false,
  isAttacking = false,
  isFainted = false,
  isWalking = false,
  isOpponent = false,
  facingDirection,
  undiscovered = false,
  force2D = false,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const beastRef = useRef<Beast3DInstance | null>(null);
  const [webglUnavailable, setWebglUnavailable] = useState(() => force2D || !isWebGLAvailable());
  const stateFlagsRef = useRef({
    isHurt,
    isAttacking,
    isFainted,
    isWalking,
    shouldFaceLeft: facingDirection ? facingDirection === 'left' : isOpponent,
  });

  stateFlagsRef.current = {
    isHurt,
    isAttacking,
    isFainted,
    isWalking,
    shouldFaceLeft: facingDirection ? facingDirection === 'left' : isOpponent,
  };

  const species = BEAST_CATALOG[speciesId];
  const element: BeastElement = elementProp || (species ? species.element : 'fire');
  const stage = stageProp || (species ? species.stage : 1);
  const rarity = rarityProp || (species ? species.rarity : 'Rare');
  const variant: BeastVariant = variantProp || (isShiny ? 'shiny' : 'normal');

  // Update 3D animation state reactively
  useEffect(() => {
    const inst = beastRef.current;
    if (!inst) return;
    inst.setHurtFlash(isHurt);
    if (isFainted) {
      inst.setState('death');
    } else if (isAttacking) {
      inst.setState('attack');
    } else if (isHurt) {
      inst.setState('hurt');
    } else if (isWalking) {
      inst.setState('walk');
    } else {
      inst.setState('idle');
    }
  }, [isHurt, isAttacking, isFainted, isWalking]);

  useEffect(() => {
    if (force2D) {
      setWebglUnavailable(true);
      return;
    }
    const canvas = canvasRef.current;
    if (!canvas) return;
    setWebglUnavailable(false);
    if (!isWebGLAvailable()) {
      setWebglUnavailable(true);
      return;
    }
    const ctx2d = canvas.getContext('2d');
    if (!ctx2d) return;

    const unbindLoss = setupWebGLContextLossHandlers(
      canvas,
      () => setWebglUnavailable(true),
      () => setWebglUnavailable(false)
    );

    const dpr = typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 2) : 1;
    canvas.width = Math.round(size * dpr);
    canvas.height = Math.round(size * dpr);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 50);
    camera.position.set(0, 1.85, 4.35);
    camera.lookAt(0, 1.0, 0);

    // 3D Studio Lighting for the GLB Model
    const elemCol = ELEMENT_3D_COLORS[element] || ELEMENT_3D_COLORS.fire;
    const hemiLight = new THREE.HemisphereLight(0xffffff, elemCol.emissive, 1.65);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xffffff, 2.2);
    keyLight.position.set(3, 6, 5);
    scene.add(keyLight);

    const rimLight = new THREE.PointLight(elemCol.light, 2.5, 8);
    rimLight.position.set(-2.5, 2.5, -2.0);
    scene.add(rimLight);

    let isDisposed = false;
    const vpId = `beast_vp_${++viewportCounter}`;

    createBeast3DInstance({
      speciesId,
      element,
      stage,
      level,
      rarity,
      isShiny,
      variant,
      targetHeight: 2.05,
    }).then((inst) => {
      if (isDisposed) {
        inst.dispose();
        return;
      }
      beastRef.current = inst;
      scene.add(inst.group);

      // Apply current animation state immediately
      const flags = stateFlagsRef.current;
      inst.setHurtFlash(flags.isHurt);
      if (flags.isFainted) inst.setState('death');
      else if (flags.isAttacking) inst.setState('attack');
      else if (flags.isHurt) inst.setState('hurt');
      else if (flags.isWalking) inst.setState('walk');
      else inst.setState('idle');
    });

    const unregister = registerBeast3DViewport({
      id: vpId,
      canvas,
      ctx2d,
      scene,
      camera,
      onTick: (dt, elapsed) => {
        const inst = beastRef.current;
        if (!inst) return;
        const flags = stateFlagsRef.current;
        const baseYaw = flags.shouldFaceLeft ? -0.58 : 0.58;
        const idleTurntable = Math.sin(elapsed * 1.3) * 0.22;
        inst.group.rotation.y = baseYaw + idleTurntable;
        inst.update(dt, elapsed);
      },
    });

    return () => {
      isDisposed = true;
      unbindLoss();
      unregister();
      if (beastRef.current) {
        beastRef.current.dispose();
        beastRef.current = null;
      }
      disposeScene(scene);
    };
  }, [speciesId, element, stage, level, rarity, isShiny, variant, size, force2D]);

  return (
    <Box
      sx={{
        width: size,
        height: size,
        position: 'relative',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        transform: isAttacking
          ? isOpponent
            ? 'translateX(-28px) scale(1.12)'
            : 'translateX(28px) scale(1.12)'
          : isHurt
          ? isOpponent
            ? 'translateX(14px) scale(0.95)'
            : 'translateX(-14px) scale(0.95)'
          : 'none',
        transition: 'transform 0.2s cubic-bezier(0.34, 1.56, 0.64, 1)',
      }}
    >
      {webglUnavailable ? (
        <Box
          role="img"
          aria-label={undiscovered ? 'Bóng dáng linh thú chưa khám phá' : `${species?.name || speciesId} — hình minh họa thay thế 3D`}
          sx={{
            width: '82%',
            height: '82%',
            display: 'grid',
            placeItems: 'center',
            borderRadius: '50%',
            border: `1px solid ${elemFallbackColor(element)}66`,
            bgcolor: `${elemFallbackColor(element)}18`,
            fontSize: Math.max(28, size * 0.48),
            filter: isFainted ? 'grayscale(1)' : 'none',
            ...(undiscovered ? { filter: 'brightness(0) opacity(0.78)', textShadow: '0 0 12px rgba(196,181,253,0.65)' } : {}),
          }}
        >
          {archetypeGlyph(species?.archetype)}
        </Box>
      ) : (
        <canvas
          ref={canvasRef}
          aria-hidden={!undiscovered}
          role={undiscovered ? 'img' : undefined}
          aria-label={undiscovered ? 'Bóng dáng linh thú chưa khám phá' : undefined}
          style={{
            width: size,
            height: size,
            display: 'block',
            pointerEvents: 'none',
            ...(undiscovered ? { filter: 'brightness(0) opacity(0.78)' } : {}),
          }}
        />
      )}
      {undiscovered && (
        <Box
          aria-hidden="true"
          sx={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', color: '#e9d5ff', fontSize: Math.max(18, size * 0.34), fontWeight: 900, textShadow: '0 0 12px rgba(168,85,247,0.9)', pointerEvents: 'none' }}
        >
          ?
        </Box>
      )}
    </Box>
  );
};

function archetypeGlyph(archetype?: string): string {
  switch (archetype) {
    case 'dragon': return '🐉';
    case 'phoenix': return '🦅';
    case 'wolf': return '🐺';
    case 'fox': return '🦊';
    case 'rabbit':
    case 'rodent': return '🐾';
    case 'turtle': return '🐢';
    case 'raptor': return '🦖';
    case 'slime': return '💧';
    case 'golem': return '🪨';
    case 'aberrant': return '🌑';
    default: return '✨';
  }
}

function elemFallbackColor(element: BeastElement): string {
  return `#${(ELEMENT_3D_COLORS[element]?.light ?? 0xcbd5e1).toString(16).padStart(6, '0')}`;
}
