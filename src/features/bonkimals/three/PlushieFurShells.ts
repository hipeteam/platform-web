import * as THREE from 'three';

export type FurShellTier = 'desktop' | 'mobile' | 'disabled';

export interface FurShellTelemetryOptions {
  reducedMotion?: boolean;
  isMobile?: boolean;
  isLowTierGpu?: boolean;
  hardwareConcurrency?: number;
  maxTextureSize?: number;
  avgFps?: number;
  actorCount?: number;
  forceEnable?: boolean;
}

export interface FurShellConfig {
  enabled: boolean;
  shellCount: number;
  furLength: number;
  furDroop: number;
  tier: FurShellTier;
}

export interface InstancedFurShellHandle {
  mesh: THREE.SkinnedMesh;
  geometry: THREE.InstancedBufferGeometry;
  material: THREE.MeshStandardMaterial;
  setShellCount: (count: number) => void;
  setVisible: (visible: boolean) => void;
  update: (timeSec: number) => void;
  dispose: () => void;
}

export function resolveFurShellConfig(options: FurShellTelemetryOptions = {}): FurShellConfig {
  const {
    reducedMotion = false,
    isMobile = false,
    isLowTierGpu = false,
    hardwareConcurrency,
    maxTextureSize,
    avgFps,
    actorCount = 1,
    forceEnable = false,
  } = options;

  const lowCpu = hardwareConcurrency !== undefined && hardwareConcurrency <= 2;
  const lowTex = maxTextureSize !== undefined && maxTextureSize < 4096;
  const lowFps = avgFps !== undefined && avgFps < 45;

  // Phase D: disable fur shells by default for clean matte plush silhouettes without glare/noise
  if (!forceEnable || reducedMotion || isLowTierGpu || lowCpu || lowTex || lowFps) {
    return { enabled: false, shellCount: 0, furLength: 0, furDroop: 0, tier: 'disabled' };
  }

  if (isMobile || actorCount >= 8) {
    return { enabled: true, shellCount: 3, furLength: 0.008, furDroop: 0.002, tier: 'mobile' };
  }

  return { enabled: true, shellCount: 5, furLength: 0.010, furDroop: 0.0025, tier: 'desktop' };
}

export function computeLighterSheenColor(hex: string): THREE.Color {
  const base = new THREE.Color(hex);
  const warmTint = new THREE.Color('#FFF2DC');
  const lighter = base.clone().lerp(warmTint, 0.56);
  const hsl = { h: 0, s: 0, l: 0 };
  lighter.getHSL(hsl);
  lighter.setHSL(hsl.h, Math.min(1, hsl.s * 0.85), Math.max(hsl.l, 0.72));
  return lighter;
}

export function createInstancedFurShellPass(
  baseMesh: THREE.SkinnedMesh,
  shellConfig: FurShellConfig,
  options: { baseHex: string; customColorHex?: string | null },
): InstancedFurShellHandle | null {
  if (!shellConfig.enabled || shellConfig.shellCount <= 0) return null;

  const baseGeo = baseMesh.geometry;
  const instancedGeo = new THREE.InstancedBufferGeometry();
  const index = baseGeo.getIndex();
  if (index) instancedGeo.setIndex(index);
  for (const attrName of Object.keys(baseGeo.attributes)) {
    instancedGeo.setAttribute(attrName, baseGeo.attributes[attrName]);
  }
  instancedGeo.morphAttributes = baseGeo.morphAttributes;
  instancedGeo.morphTargetsRelative = baseGeo.morphTargetsRelative;
  instancedGeo.boundingBox = baseGeo.boundingBox;
  instancedGeo.boundingSphere = baseGeo.boundingSphere;

  const maxShells = Math.max(1, shellConfig.shellCount);
  const ratios = new Float32Array(maxShells);
  for (let i = 0; i < maxShells; i += 1) ratios[i] = (i + 1) / maxShells;
  instancedGeo.setAttribute('aShellRatio', new THREE.InstancedBufferAttribute(ratios, 1));
  instancedGeo.instanceCount = shellConfig.shellCount;

  const activeHex = options.customColorHex ?? options.baseHex;
  const baseMat = baseMesh.material instanceof THREE.MeshStandardMaterial ? baseMesh.material : null;
  const uFurTime = { value: 0 };
  const uFurLength = { value: shellConfig.furLength };
  const uFurDroop = { value: shellConfig.furDroop };
  const uUseCustomColor = { value: options.customColorHex ? 1.0 : 0.0 };
  const uCustomColor = { value: new THREE.Color(activeHex) };
  const uDefaultBaseColor = { value: new THREE.Color(options.baseHex) };
  const uIsWhiteBase = { value: new THREE.Color(options.baseHex).r > 0.88 ? 1.0 : 0.0 };

  const shellMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#ffffff'),
    map: baseMat?.map ?? null,
    roughness: 0.96,
    metalness: 0.0,
    transparent: true,
    depthWrite: false,
    emissive: computeLighterSheenColor(activeHex),
    emissiveIntensity: 0.02,
  });

  shellMat.customProgramCacheKey = () => 'bonkimals-instanced-fur-shell-v2';
  shellMat.onBeforeCompile = (shader) => {
    shader.uniforms.uFurTime = uFurTime;
    shader.uniforms.uFurLength = uFurLength;
    shader.uniforms.uFurDroop = uFurDroop;
    shader.uniforms.uUseCustomColor = uUseCustomColor;
    shader.uniforms.uCustomColor = uCustomColor;
    shader.uniforms.uDefaultBaseColor = uDefaultBaseColor;
    shader.uniforms.uIsWhiteBase = uIsWhiteBase;

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        attribute float aShellRatio;
        uniform float uFurLength;
        uniform float uFurDroop;
        uniform float uFurTime;
        varying float vShellRatio;
        varying vec3 vShellLocalPos;`,
      )
      .replace(
        '#include <skinning_vertex>',
        `#include <skinning_vertex>
        vec3 shellN = length( objectNormal ) > 0.0001 ? normalize( objectNormal ) : vec3( 0.0, 1.0, 0.0 );
        float sway = sin( uFurTime * 2.2 + position.y * 8.0 + position.x * 6.0 ) * 0.0022 * aShellRatio;
        transformed += shellN * ( aShellRatio * uFurLength );
        transformed.y -= pow( aShellRatio, 1.6 ) * uFurDroop;
        transformed.x += sway;
        vShellRatio = aShellRatio;
        vShellLocalPos = position;`,
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        varying float vShellRatio;
        varying vec3 vShellLocalPos;
        uniform float uUseCustomColor;
        uniform vec3 uCustomColor;
        uniform vec3 uDefaultBaseColor;
        uniform float uIsWhiteBase;
        float furStrandHash( vec3 p ) {
          p = fract( p * 0.3183099 + 0.1 );
          p *= 17.0;
          return fract( p.x * p.y * p.z * ( p.x + p.y + p.z ) );
        }`,
      )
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
        }
        float strand = furStrandHash( floor( vShellLocalPos * 145.0 ) );
        float tipMask = smoothstep( vShellRatio * 0.82, vShellRatio * 0.82 + 0.18, strand );
        diffuseColor.rgb *= mix( 0.96, 1.12, vShellRatio );
        diffuseColor.a *= tipMask * ( 1.0 - vShellRatio * 0.58 ) * 0.42;`,
      );
  };

  const shellMesh = new THREE.SkinnedMesh(instancedGeo, shellMat);
  shellMesh.name = `${baseMesh.name}_FurShells`;
  shellMesh.frustumCulled = false;
  shellMesh.castShadow = false;
  shellMesh.receiveShadow = true;
  shellMesh.bind(baseMesh.skeleton, baseMesh.bindMatrix);
  if (baseMesh.morphTargetInfluences && baseMesh.morphTargetDictionary) {
    shellMesh.morphTargetInfluences = baseMesh.morphTargetInfluences;
    shellMesh.morphTargetDictionary = baseMesh.morphTargetDictionary;
  }

  return {
    mesh: shellMesh,
    geometry: instancedGeo,
    material: shellMat,
    setShellCount: (count: number) => {
      const clamped = Math.max(0, Math.min(maxShells, Math.round(count)));
      instancedGeo.instanceCount = clamped;
      shellMesh.visible = clamped > 0;
    },
    setVisible: (visible: boolean) => {
      shellMesh.visible = visible && instancedGeo.instanceCount > 0;
    },
    update: (timeSec: number) => {
      uFurTime.value = timeSec;
    },
    dispose: () => {
      instancedGeo.dispose();
      shellMat.dispose();
    },
  };
}
