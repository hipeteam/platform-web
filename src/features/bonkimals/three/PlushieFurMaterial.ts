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
  sssWrap?: number;
  sssStrength?: number;
  stitchNormalMap?: THREE.Texture | null;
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

export function createPlushieFurMaterial(options: PlushieFurMaterialOptions): THREE.MeshPhysicalMaterial {
  const {
    baseHex,
    customColorHex = null,
    sourceMaterial = null,
    sssWrap = 0.48,
    sssStrength = 0.32,
    stitchNormalMap = null,
  } = options;

  const activeHex = customColorHex ?? baseHex;
  const sheenColor = computeLighterSheenColor(activeHex);
  const srcStd = sourceMaterial instanceof THREE.MeshStandardMaterial ? sourceMaterial : null;
  const normalMap = stitchNormalMap ?? srcStd?.normalMap ?? getFallbackStitchNormalTexture();

  const defaultCol = new THREE.Color(baseHex);
  const customCol = new THREE.Color(activeHex);
  const isWhiteBase = defaultCol.r > 0.88 && defaultCol.g > 0.88 && defaultCol.b > 0.85 ? 1.0 : 0.0;

  const mat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#ffffff'),
    map: srcStd?.map ?? null,
    normalMap: normalMap ?? null,
    normalScale: new THREE.Vector2(0.78, 0.78),
    roughnessMap: srcStd?.roughnessMap ?? null,
    roughness: 0.90,
    metalness: 0.0,
    specularIntensity: 0.04,
    sheen: 0.45,
    sheenRoughness: 0.86,
    sheenColor,
    clearcoat: 0.0,
    vertexColors: Boolean(srcStd?.vertexColors),
    emissive: new THREE.Color('#000000'),
    emissiveIntensity: 0.0,
  });

  const uSssWrap = { value: sssWrap };
  const uSssStrength = { value: sssStrength };
  const uUseCustomColor = { value: customColorHex ? 1.0 : 0.0 };
  const uCustomColor = { value: customCol };
  const uDefaultBaseColor = { value: defaultCol };
  const uIsWhiteBase = { value: isWhiteBase };

  mat.customProgramCacheKey = () => 'bonkimals-plushie-fur-v2';
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uSssWrap = uSssWrap;
    shader.uniforms.uSssStrength = uSssStrength;
    shader.uniforms.uUseCustomColor = uUseCustomColor;
    shader.uniforms.uCustomColor = uCustomColor;
    shader.uniforms.uDefaultBaseColor = uDefaultBaseColor;
    shader.uniforms.uIsWhiteBase = uIsWhiteBase;

    const patchedLightsPars = THREE.ShaderChunk.lights_physical_pars_fragment.replace(
      'float dotNL = saturate( dot( geometryNormal, directLight.direction ) );',
      `float rawNL = dot( geometryNormal, directLight.direction );
      float dotNL = saturate( rawNL );
      float wrapNL = clamp( ( rawNL + uSssWrap ) / ( 1.0 + uSssWrap ), 0.0, 1.0 );
      float furRimSss = pow( 1.0 - saturate( dot( geometryNormal, geometryViewDir ) ), 2.2 );
      reflectedLight.directDiffuse += directLight.color * material.diffuseColor * ( wrapNL * ( 1.0 - dotNL ) * ( uSssStrength + furRimSss * 0.28 ) ) * 0.31830988618;`,
    );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uSssWrap;
        uniform float uSssStrength;
        uniform float uUseCustomColor;
        uniform vec3 uCustomColor;
        uniform vec3 uDefaultBaseColor;
        uniform float uIsWhiteBase;`,
      )
      .replace('#include <lights_physical_pars_fragment>', patchedLightsPars)
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
        if ( uUseCustomColor > 0.5 ) {
          float texDist = length( diffuseColor.rgb - uDefaultBaseColor );
          float baseLuma = max( 0.08, dot( uDefaultBaseColor, vec3( 0.299, 0.587, 0.114 ) ) );
          float pixLuma = dot( diffuseColor.rgb, vec3( 0.299, 0.587, 0.114 ) );
          float pinkChroma = max( 0.0, diffuseColor.r - max( diffuseColor.g, diffuseColor.b ) );
          float matchWeight = uIsWhiteBase > 0.5
            ? ( 1.0 - smoothstep( 0.04, 0.16, pinkChroma ) ) * smoothstep( 0.45, 0.72, pixLuma )
            : ( 1.0 - smoothstep( 0.09, 0.36, texDist ) );
          diffuseColor.rgb = mix( diffuseColor.rgb, uCustomColor * clamp( pixLuma / baseLuma, 0.72, 1.18 ), matchWeight );
        }`,
      );
  };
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
      mat.emissiveIntensity = 0.04;
    }
    mat.needsUpdate = true;
  }
}
