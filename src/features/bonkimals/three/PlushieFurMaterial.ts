import * as THREE from 'three';
import {
  computeLighterSheenColor,
  createInstancedFurShellPass,
  resolveFurShellConfig,
  type FurShellConfig,
  type FurShellTelemetryOptions,
  type FurShellTier,
  type InstancedFurShellHandle,
} from './PlushieFurShells';

export {
  computeLighterSheenColor,
  createInstancedFurShellPass,
  resolveFurShellConfig,
  type FurShellConfig,
  type FurShellTelemetryOptions,
  type FurShellTier,
  type InstancedFurShellHandle,
};

export interface PlushieFurMaterialOptions {
  baseHex: string;
  customColorHex?: string | null;
  sourceMaterial?: THREE.Material | null;
  stitchNormalMap?: THREE.Texture | null;
  vertexColors?: boolean;
}

let cachedFallbackStitchNormal: THREE.CanvasTexture | null = null;

export function getFallbackStitchNormalTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  if (cachedFallbackStitchNormal) return cachedFallbackStitchNormal;
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const img = ctx.createImageData(size, size);
  for (let py = 0; py < size; py += 1) {
    for (let px = 0; px < size; px += 1) {
      const dx = Math.cos(px * 0.75 + Math.sin(py * 0.4) * 1.3) * 0.14;
      const dy = Math.sin(py * 0.85) * 0.14;
      const len = Math.hypot(dx, dy, 1.0);
      const idx = (py * size + px) * 4;
      img.data[idx] = Math.round(((-dx / len) * 0.5 + 0.5) * 255);
      img.data[idx + 1] = Math.round(((-dy / len) * 0.5 + 0.5) * 255);
      img.data[idx + 2] = Math.round(((1.0 / len) * 0.5 + 0.5) * 255);
      img.data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  cachedFallbackStitchNormal = tex;
  return tex;
}

export function createPlushieFurMaterial(options: PlushieFurMaterialOptions): THREE.MeshStandardMaterial {
  const {
    baseHex,
    customColorHex = null,
    sourceMaterial = null,
    stitchNormalMap = null,
    vertexColors,
  } = options;

  const activeHex = customColorHex ?? baseHex;
  const srcStd = sourceMaterial instanceof THREE.MeshStandardMaterial ? sourceMaterial : null;
  const normalMap = stitchNormalMap ?? srcStd?.normalMap ?? getFallbackStitchNormalTexture();

  const defaultCol = new THREE.Color(baseHex);
  const customCol = new THREE.Color(activeHex);
  const isWhiteBase = defaultCol.r > 0.88 && defaultCol.g > 0.88 && defaultCol.b > 0.85 ? 1.0 : 0.0;
  const hasVertexColors = vertexColors ?? Boolean(srcStd?.vertexColors);

  const mat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#ffffff'),
    map: srcStd?.map ?? null,
    normalMap: normalMap ?? null,
    normalScale: new THREE.Vector2(0.3, 0.3),
    roughnessMap: srcStd?.roughnessMap ?? null,
    roughness: 0.9,
    metalness: 0.0,
    sheen: 0.78,
    sheenRoughness: 0.5,
    sheenColor: new THREE.Color(computeLighterSheenColor(activeHex)),
    envMapIntensity: 0.0,
    vertexColors: hasVertexColors,
    emissive: new THREE.Color('#000000'),
    emissiveIntensity: 0.0,
  });

  // Skip fragment recolor shader when geometry vertexColors are already recolored directly
  if (customColorHex && !hasVertexColors) {
    const uCustomColor = { value: customCol };
    const uDefaultBaseColor = { value: defaultCol };
    const uIsWhiteBase = { value: isWhiteBase };

    mat.customProgramCacheKey = () => 'bonkimals-plushie-matte-tint-v1';
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uCustomColor = uCustomColor;
      shader.uniforms.uDefaultBaseColor = uDefaultBaseColor;
      shader.uniforms.uIsWhiteBase = uIsWhiteBase;

      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
          uniform vec3 uCustomColor;
          uniform vec3 uDefaultBaseColor;
          uniform float uIsWhiteBase;`,
        )
        .replace(
          '#include <map_fragment>',
          `#include <map_fragment>
          float texDist = length( diffuseColor.rgb - uDefaultBaseColor );
          float baseLuma = max( 0.08, dot( uDefaultBaseColor, vec3( 0.299, 0.587, 0.114 ) ) );
          float pixLuma = dot( diffuseColor.rgb, vec3( 0.299, 0.587, 0.114 ) );
          float pinkChroma = max( 0.0, diffuseColor.r - max( diffuseColor.g, diffuseColor.b ) );
          float matchWeight = uIsWhiteBase > 0.5
            ? ( 1.0 - smoothstep( 0.04, 0.16, pinkChroma ) ) * smoothstep( 0.45, 0.72, pixLuma )
            : ( 1.0 - smoothstep( 0.09, 0.36, texDist ) );
          diffuseColor.rgb = mix( diffuseColor.rgb, uCustomColor * clamp( pixLuma / baseLuma, 0.72, 1.18 ), matchWeight );`,
        );
    };
  }
  return mat;
}

export function setFurMaterialGhostState(mat: THREE.Material, isGhost: boolean): void {
  if (mat instanceof THREE.MeshStandardMaterial) {
    mat.transparent = isGhost;
    mat.opacity = isGhost ? 0.48 : 1.0;
    if (isGhost) {
      mat.emissive.setHex(0x38bdf8);
      mat.emissiveIntensity = 0.24;
    } else {
      mat.emissive.setHex(0x000000);
      mat.emissiveIntensity = 0.0;
    }
    mat.needsUpdate = true;
  }
}
