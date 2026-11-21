import * as THREE from 'three';

const FUZZ_CHUNK = `
#ifndef FUZZ_CHUNK
#define FUZZ_CHUNK

uniform float fuzzDensity;
uniform float fuzzSpeed;
uniform float fuzzScale;
uniform float time;
uniform bool reducedMotion;

vec3 fuzzNormal(vec3 normal, vec3 worldPos) {
  if (reducedMotion) return normal;

  float noise = 0.0;
  vec3 p = worldPos * fuzzScale + time * fuzzSpeed;

  noise += 0.50 * sin(p.x * 1.0 + p.y * 1.0 + p.z * 1.0);
  noise += 0.25 * sin(p.x * 2.0 + p.y * 2.0 + p.z * 2.0);
  noise += 0.125 * sin(p.x * 4.0 + p.y * 4.0 + p.z * 4.0);
  noise += 0.0625 * sin(p.x * 8.0 + p.y * 8.0 + p.z * 8.0);

  vec3 tangent = normalize(cross(normal, vec3(0.0, 1.0, 0.0)));
  if (length(tangent) < 0.1) tangent = normalize(cross(normal, vec3(1.0, 0.0, 0.0)));
  vec3 bitangent = cross(normal, tangent);

  return normalize(normal + tangent * noise * fuzzDensity * 0.02 + bitangent * noise * fuzzDensity * 0.02);
}

float fuzzAlpha(vec3 worldPos, vec3 viewDir, vec3 normal) {
  if (reducedMotion) return 1.0;

  float fresnel = pow(1.0 - max(dot(viewDir, normal), 0.0), 3.0);
  float noise = sin(worldPos.x * fuzzScale + time * fuzzSpeed) * 0.5 + 0.5;

  return 1.0 - fresnel * noise * fuzzDensity * 0.15;
}

#endif
`;

const SUBSURFACE_CHUNK = `
#ifndef SUBSURFACE_CHUNK
#define SUBSURFACE_CHUNK

uniform float subsurfaceStrength;
uniform float subsurfaceScale;
uniform float subsurfaceColor;
uniform float time;
uniform bool reducedMotion;

vec3 subsurfaceScattering(vec3 normal, vec3 viewDir, vec3 lightDir, vec3 worldPos, vec3 baseColor) {
  if (reducedMotion || subsurfaceStrength <= 0.0) return vec3(0.0);

  float ndl = max(dot(normal, lightDir), 0.0);
  float ndv = max(dot(normal, viewDir), 0.0);

  float wrap = (ndl + subsurfaceScale) / (1.0 + subsurfaceScale);

  float curvature = length(fwidth(worldPos));
  float thickness = 1.0 / (1.0 + curvature * 100.0);

  vec3 sssColor = baseColor * vec3(1.0, 0.95, 0.9) + vec3(0.1, 0.05, 0.02);

  float transmission = pow(1.0 - ndv, 2.0) * thickness * subsurfaceStrength;

  return sssColor * wrap * transmission * 0.3;
}

float subsurfaceThickness(vec3 worldPos, vec3 normal) {
  if (reducedMotion) return 1.0;

  float curvature = length(fwidth(worldPos));
  return 1.0 / (1.0 + curvature * 50.0);
}

#endif
`;

const STITCHING_CHUNK = `
#ifndef STITCHING_CHUNK
#define STITCHING_CHUNK

uniform float stitchScale;
uniform float stitchDepth;
uniform float stitchColor;
uniform bool reducedMotion;

float stitchPattern(vec2 uv) {
  vec2 grid = uv * stitchScale;
  vec2 cell = fract(grid);

  float line1 = smoothstep(0.45, 0.5, abs(cell.x - cell.y));
  float line2 = smoothstep(0.45, 0.5, abs(cell.x + cell.y - 1.0));

  float stitch = max(line1, line2);

  vec2 cellId = floor(grid);
  float hash = fract(sin(dot(cellId, vec2(127.1, 311.7))) * 43758.5453);
  stitch *= 0.7 + hash * 0.3;

  return stitch;
}

vec3 stitchNormal(vec3 normal, vec2 uv) {
  if (reducedMotion) return normal;

  float stitch = stitchPattern(uv);
  float bump = stitch * stitchDepth * 0.01;

  vec2 deriv = vec2(
    stitchPattern(uv + vec2(0.001, 0.0)) - stitchPattern(uv - vec2(0.001, 0.0)),
    stitchPattern(uv + vec2(0.0, 0.001)) - stitchPattern(uv - vec2(0.0, 0.001))
  );

  return normalize(normal + vec3(deriv, 0.0) * bump);
}

vec3 stitchColor(vec3 baseColor, vec2 uv) {
  float stitch = stitchPattern(uv);
  vec3 threadColor = mix(baseColor * 0.6, baseColor * 1.3, stitchColor);
  return mix(baseColor, threadColor, stitch * 0.4);
}

#endif
`;

const RIM_CHUNK = `
#ifndef RIM_CHUNK
#define RIM_CHUNK

uniform float rimPower;
uniform float rimIntensity;
uniform vec3 rimColor;
uniform bool reducedMotion;

vec3 rimLighting(vec3 normal, vec3 viewDir, vec3 baseColor) {
  if (reducedMotion) return vec3(0.0);

  float rim = 1.0 - max(dot(normal, viewDir), 0.0);
  rim = pow(rim, rimPower);

  vec3 rimContribution = rimColor * rim * rimIntensity;
  rimContribution += baseColor * rim * rimIntensity * 0.2;

  return rimContribution;
}

float rimFactor(vec3 normal, vec3 viewDir) {
  if (reducedMotion) return 0.0;
  float rim = 1.0 - max(dot(normal, viewDir), 0.0);
  return pow(rim, rimPower);
}

#endif
`;

export interface PlushieMaterialParams {
  baseColor?: THREE.Color | string | null;
  map?: THREE.Texture | null;
  fuzzDensity?: number;
  fuzzSpeed?: number;
  fuzzScale?: number;
  subsurfaceStrength?: number;
  subsurfaceScale?: number;
  stitchScale?: number;
  stitchDepth?: number;
  rimPower?: number;
  rimIntensity?: number;
  rimColor?: THREE.Color | string | null;
  reducedMotion?: boolean;
  // Forwarded standard material props
  roughness?: number;
  metalness?: number;
  envMapIntensity?: number;
  emissive?: THREE.Color | string | null;
  emissiveIntensity?: number;
  transparent?: boolean;
  opacity?: number;
}

const FUZZ_DEFAULTS: Required<Pick<PlushieMaterialParams, 'fuzzDensity' | 'fuzzSpeed' | 'fuzzScale'>> = {
  fuzzDensity: 0.5,
  fuzzSpeed: 1.0,
  fuzzScale: 2.0,
};
const SUBSURFACE_DEFAULTS: Required<Pick<PlushieMaterialParams, 'subsurfaceStrength' | 'subsurfaceScale'>> = {
  subsurfaceStrength: 0.15,
  subsurfaceScale: 0.5,
};
const STITCH_DEFAULTS: Required<Pick<PlushieMaterialParams, 'stitchScale' | 'stitchDepth'>> = {
  stitchScale: 4.0,
  stitchDepth: 0.5,
};
const RIM_DEFAULTS: Required<Pick<PlushieMaterialParams, 'rimPower' | 'rimIntensity'>> = {
  rimPower: 2.0,
  rimIntensity: 0.1,
};

/**
 * PlushieMaterial — MeshStandardMaterial extended with toy-shader chunks:
 * fuzz (fur surface noise), subsurface (soft scatter), stitching (seam detail),
 * rim (soft toy rim light). All uniforms respect reducedMotion.
 */
export class PlushieMaterial extends THREE.MeshStandardMaterial {
  declare uniforms: {
    fuzzDensity: THREE.Uniform<number>;
    fuzzSpeed: THREE.Uniform<number>;
    fuzzScale: THREE.Uniform<number>;
    time: THREE.Uniform<number>;
    reducedMotion: THREE.Uniform<boolean>;
    subsurfaceStrength: THREE.Uniform<number>;
    subsurfaceScale: THREE.Uniform<number>;
    stitchScale: THREE.Uniform<number>;
    stitchDepth: THREE.Uniform<number>;
    rimPower: THREE.Uniform<number>;
    rimIntensity: THREE.Uniform<number>;
    rimColor: THREE.Uniform<THREE.Color>;
  };

  constructor(params: PlushieMaterialParams = {}) {
    const {
      baseColor = null,
      fuzzDensity = FUZZ_DEFAULTS.fuzzDensity,
      fuzzSpeed = FUZZ_DEFAULTS.fuzzSpeed,
      fuzzScale = FUZZ_DEFAULTS.fuzzScale,
      subsurfaceStrength = SUBSURFACE_DEFAULTS.subsurfaceStrength,
      subsurfaceScale = SUBSURFACE_DEFAULTS.subsurfaceScale,
      stitchScale = STITCH_DEFAULTS.stitchScale,
      stitchDepth = STITCH_DEFAULTS.stitchDepth,
      rimPower = RIM_DEFAULTS.rimPower,
      rimIntensity = RIM_DEFAULTS.rimIntensity,
      rimColor = null,
      reducedMotion = false,
      map = null,
      roughness = 0.92,
      metalness = 0.0,
      envMapIntensity = 0.0,
      emissive = null,
      emissiveIntensity = 0.0,
      transparent = false,
      opacity = 1.0,
    } = params;

    super({
      color: baseColor ? (typeof baseColor === 'string' ? new THREE.Color(baseColor) : baseColor) : new THREE.Color('#ffffff'),
      map,
      roughness,
      metalness,
      envMapIntensity,
      emissive: emissive ? (typeof emissive === 'string' ? new THREE.Color(emissive) : emissive) : new THREE.Color('#000000'),
      emissiveIntensity,
      transparent,
      opacity,
    });

    this.type = 'PlushieMaterial';
    this.uniforms = {
      fuzzDensity: new THREE.Uniform(fuzzDensity),
      fuzzSpeed: new THREE.Uniform(fuzzSpeed),
      fuzzScale: new THREE.Uniform(fuzzScale),
      time: new THREE.Uniform(0),
      reducedMotion: new THREE.Uniform(!!reducedMotion),
      subsurfaceStrength: new THREE.Uniform(subsurfaceStrength),
      subsurfaceScale: new THREE.Uniform(subsurfaceScale),
      stitchScale: new THREE.Uniform(stitchScale),
      stitchDepth: new THREE.Uniform(stitchDepth),
      rimPower: new THREE.Uniform(rimPower),
      rimIntensity: new THREE.Uniform(rimIntensity),
      rimColor: new THREE.Uniform(
        rimColor ? (typeof rimColor === 'string' ? new THREE.Color(rimColor) : rimColor) : new THREE.Color('#ffffff'),
      ),
    };

    this.onBeforeCompile = (shader) => {
      // Inject chunk declarations before common
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <common>',
        `#include <common>
${FUZZ_CHUNK}
${SUBSURFACE_CHUNK}
${STITCHING_CHUNK}
${RIM_CHUNK}
`,
      );

      // Inject uniforms
      shader.uniforms.fuzzDensity = this.uniforms.fuzzDensity;
      shader.uniforms.fuzzSpeed = this.uniforms.fuzzSpeed;
      shader.uniforms.fuzzScale = this.uniforms.fuzzScale;
      shader.uniforms.time = this.uniforms.time;
      shader.uniforms.reducedMotion = this.uniforms.reducedMotion;
      shader.uniforms.subsurfaceStrength = this.uniforms.subsurfaceStrength;
      shader.uniforms.subsurfaceScale = this.uniforms.subsurfaceScale;
      shader.uniforms.stitchScale = this.uniforms.stitchScale;
      shader.uniforms.stitchDepth = this.uniforms.stitchDepth;
      shader.uniforms.rimPower = this.uniforms.rimPower;
      shader.uniforms.rimIntensity = this.uniforms.rimIntensity;
      shader.uniforms.rimColor = this.uniforms.rimColor;

      // Modify diffuseColor with stitch color + subsurface + rim
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <dithering_fragment>',
        `#include <dithering_fragment>
          #ifndef PLUSHIEMATERIAL_APPLIED
          #define PLUSHIEMATERIAL_APPLIED
          vec3 plushBase = diffuseColor.rgb;
          vec3 plushNormal = normal;
          vec2 plushUV = vUv;
          vec3 plushViewDir = normalize( -vViewPosition );
          vec3 plushLightDir = normalize( -vViewPosition );

          // Stitch normal/color
          plushNormal = stitchNormal(plushNormal, plushUV);
          plushBase = stitchColor(plushBase, plushUV);

          // Fuzz normal perturbation
          plushNormal = fuzzNormal(plushNormal, vWorldPosition);

          // Subsurface scattering
          vec3 plushSSS = subsurfaceScattering(plushNormal, plushViewDir, plushLightDir, vWorldPosition, plushBase);

          // Rim light
          vec3 plushRim = rimLighting(plushNormal, plushViewDir, plushBase);

          diffuseColor.rgb = plushBase + plushSSS + plushRim;
          #endif
        `,
      );
    };
  }

  setReducedMotion(enabled: boolean): void {
    this.uniforms.reducedMotion.value = enabled;
  }

  setTime(t: number): void {
    this.uniforms.time.value = t;
  }

  copy(source: this): this {
    super.copy(source);
    if (source instanceof PlushieMaterial) {
      this.uniforms.fuzzDensity.value = source.uniforms.fuzzDensity.value;
      this.uniforms.fuzzSpeed.value = source.uniforms.fuzzSpeed.value;
      this.uniforms.fuzzScale.value = source.uniforms.fuzzScale.value;
      this.uniforms.time.value = source.uniforms.time.value;
      this.uniforms.reducedMotion.value = source.uniforms.reducedMotion.value;
      this.uniforms.subsurfaceStrength.value = source.uniforms.subsurfaceStrength.value;
      this.uniforms.subsurfaceScale.value = source.uniforms.subsurfaceScale.value;
      this.uniforms.stitchScale.value = source.uniforms.stitchScale.value;
      this.uniforms.stitchDepth.value = source.uniforms.stitchDepth.value;
      this.uniforms.rimPower.value = source.uniforms.rimPower.value;
      this.uniforms.rimIntensity.value = source.uniforms.rimIntensity.value;
      this.uniforms.rimColor.value.copy(source.uniforms.rimColor.value);
    }
    return this;
  }
}

export function createPlushieMaterial(params: PlushieMaterialParams = {}): PlushieMaterial {
  return new PlushieMaterial(params);
}
