import * as THREE from 'three';
import fuzzChunk from './chunks/fuzz.glsl?raw';
import subsurfaceChunk from './chunks/subsurface.glsl?raw';
import stitchingChunk from './chunks/stitching.glsl?raw';
import rimChunk from './chunks/rim.glsl?raw';

export interface PlushieMaterialParams {
  color?: THREE.ColorRepresentation;
  roughness?: number;
  metalness?: number;
  transmission?: number;
  fuzzDensity?: number;
  fuzzSpeed?: number;
  fuzzScale?: number;
  subsurfaceStrength?: number;
  subsurfaceScale?: number;
  stitchScale?: number;
  stitchDepth?: number;
  stitchColor?: number;
  rimPower?: number;
  rimIntensity?: number;
  rimColor?: THREE.ColorRepresentation;
  reducedMotion?: boolean;
}

const defaultParams: Required<PlushieMaterialParams> = {
  color: 0xffb6c1,
  roughness: 0.85,
  metalness: 0.05,
  transmission: 0.1,
  fuzzDensity: 1.0,
  fuzzSpeed: 0.3,
  fuzzScale: 8.0,
  subsurfaceStrength: 0.4,
  subsurfaceScale: 0.5,
  stitchScale: 12.0,
  stitchDepth: 1.0,
  stitchColor: 0.5,
  rimPower: 4.0,
  rimIntensity: 0.6,
  rimColor: 0xffebf0,
  reducedMotion: false,
};

const vertexShader = `
  varying vec3 vWorldPos;
  varying vec3 vNormal;
  varying vec2 vUv;
  varying vec3 vViewDir;
  
  void main() {
    vUv = uv;
    vNormal = normalize(normalMatrix * normal);
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vWorldPos = worldPos.xyz;
    vViewDir = normalize(cameraPosition - vWorldPos);
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const fragmentShader = `
  ${fuzzChunk}
  ${subsurfaceChunk}
  ${stitchingChunk}
  ${rimChunk}
  
  uniform vec3 diffuse;
  uniform float roughness;
  uniform float metalness;
  uniform float transmission;
  uniform float opacity;
  
  varying vec3 vWorldPos;
  varying vec3 vNormal;
  varying vec2 vUv;
  varying vec3 vViewDir;
  
  struct Light {
    vec3 direction;
    vec3 color;
    float intensity;
  };
  
  #define MAX_LIGHTS 4
  uniform Light lights[MAX_LIGHTS];
  uniform int numLights;
  uniform vec3 ambientColor;
  
  void main() {
    vec3 normal = vNormal;
    vec3 viewDir = vViewDir;
    vec3 worldPos = vWorldPos;
    vec2 uv = vUv;
    
    normal = fuzzNormal(normal, worldPos);
    normal = stitchNormal(normal, uv);
    
    vec3 baseColor = stitchColor(diffuse, uv);
    
    vec3 lighting = ambientColor * baseColor * 0.3;
    
    for (int i = 0; i < MAX_LIGHTS; i++) {
      if (i >= numLights) break;
      
      vec3 lightDir = normalize(lights[i].direction);
      vec3 lightColor = lights[i].color * lights[i].intensity;
      
      float ndl = max(dot(normal, lightDir), 0.0);
      
      float wrap = (ndl + 0.3) / 1.3;
      lighting += baseColor * lightColor * wrap * (1.0 - metalness);
      
      vec3 halfDir = normalize(lightDir + viewDir);
      float ndh = max(dot(normal, halfDir), 0.0);
      float spec = pow(ndh, 2.0 / max(roughness, 0.01)) * metalness * 0.5;
      lighting += lightColor * spec;
      
      lighting += subsurfaceScattering(normal, viewDir, lightDir, worldPos, baseColor);
    }
    
    lighting += rimLighting(normal, viewDir, baseColor);
    
    float alpha = opacity * fuzzAlpha(worldPos, viewDir, normal);
    
    vec3 transmissionColor = baseColor * transmission * 0.2;
    lighting += transmissionColor;
    
    lighting = lighting / (lighting + vec3(1.0));
    
    lighting = pow(lighting, vec3(1.0 / 2.2));
    
    gl_FragColor = vec4(lighting, alpha);
  }
`;

export class PlushieMaterial extends THREE.Material {
  public readonly isPlushieMaterial = true;
  
  private _params: Required<PlushieMaterialParams>;
  private _uniforms!: {
    diffuse: THREE.IUniform<THREE.Color>;
    roughness: THREE.IUniform<number>;
    metalness: THREE.IUniform<number>;
    transmission: THREE.IUniform<number>;
    opacity: THREE.IUniform<number>;
    fuzzDensity: THREE.IUniform<number>;
    fuzzSpeed: THREE.IUniform<number>;
    fuzzScale: THREE.IUniform<number>;
    subsurfaceStrength: THREE.IUniform<number>;
    subsurfaceScale: THREE.IUniform<number>;
    stitchScale: THREE.IUniform<number>;
    stitchDepth: THREE.IUniform<number>;
    stitchColor: THREE.IUniform<number>;
    rimPower: THREE.IUniform<number>;
    rimIntensity: THREE.IUniform<number>;
    rimColor: THREE.IUniform<THREE.Color>;
    time: THREE.IUniform<number>;
    reducedMotion: THREE.IUniform<boolean>;
    lights: THREE.IUniform<Array<{ direction: THREE.Vector3; color: THREE.Color; intensity: number }>>;
    numLights: THREE.IUniform<number>;
    ambientColor: THREE.IUniform<THREE.Color>;
  };
  private _shader!: { 
    vertexShader: string; 
    fragmentShader: string; 
    uniforms: Record<string, THREE.IUniform<unknown>>; 
    defines: Record<string, unknown>; 
    extensions: Record<string, unknown>; 
  };
  
  constructor(params: PlushieMaterialParams = {}) {
    super();
    
    this._params = { ...defaultParams, ...params };
    this._initUniforms();
    this._initShader();
    
    this.transparent = true;
    this.depthWrite = true;
    this.side = THREE.DoubleSide;
  }
  
  private _initUniforms(): void {
    this._uniforms = {
      diffuse: { value: new THREE.Color(this._params.color) },
      roughness: { value: this._params.roughness },
      metalness: { value: this._params.metalness },
      transmission: { value: this._params.transmission },
      opacity: { value: 1.0 },
      
      fuzzDensity: { value: this._params.fuzzDensity },
      fuzzSpeed: { value: this._params.fuzzSpeed },
      fuzzScale: { value: this._params.fuzzScale },
      
      subsurfaceStrength: { value: this._params.subsurfaceStrength },
      subsurfaceScale: { value: this._params.subsurfaceScale },
      
      stitchScale: { value: this._params.stitchScale },
      stitchDepth: { value: this._params.stitchDepth },
      stitchColor: { value: this._params.stitchColor },
      
      rimPower: { value: this._params.rimPower },
      rimIntensity: { value: this._params.rimIntensity },
      rimColor: { value: new THREE.Color(this._params.rimColor) },
      
      time: { value: 0 },
      reducedMotion: { value: this._params.reducedMotion },
      
      lights: { value: [] },
      numLights: { value: 0 },
      ambientColor: { value: new THREE.Color(0x404040) },
    };
  }
  
  private _initShader(): void {
    this._shader = {
      vertexShader,
      fragmentShader,
      uniforms: this._uniforms,
      defines: {},
      extensions: {
        derivatives: true,
      },
    };
  }
  
  get params(): Required<PlushieMaterialParams> {
    return { ...this._params };
  }
  
  setParams(params: Partial<PlushieMaterialParams>): void {
    this._params = { ...this._params, ...params };
    this._syncUniforms();
  }
  
  private _syncUniforms(): void {
    this._uniforms.diffuse.value.set(this._params.color);
    this._uniforms.roughness.value = this._params.roughness;
    this._uniforms.metalness.value = this._params.metalness;
    this._uniforms.transmission.value = this._params.transmission;
    this._uniforms.fuzzDensity.value = this._params.fuzzDensity;
    this._uniforms.fuzzSpeed.value = this._params.fuzzSpeed;
    this._uniforms.fuzzScale.value = this._params.fuzzScale;
    this._uniforms.subsurfaceStrength.value = this._params.subsurfaceStrength;
    this._uniforms.subsurfaceScale.value = this._params.subsurfaceScale;
    this._uniforms.stitchScale.value = this._params.stitchScale;
    this._uniforms.stitchDepth.value = this._params.stitchDepth;
    this._uniforms.stitchColor.value = this._params.stitchColor;
    this._uniforms.rimPower.value = this._params.rimPower;
    this._uniforms.rimIntensity.value = this._params.rimIntensity;
    this._uniforms.rimColor.value.set(this._params.rimColor);
    this._uniforms.reducedMotion.value = this._params.reducedMotion;
  }
  
  updateTime(delta: number): void {
    this._uniforms.time.value += delta;
  }
  
  setReducedMotion(enabled: boolean): void {
    this._params.reducedMotion = enabled;
    this._uniforms.reducedMotion.value = enabled;
  }
  
  setLights(lights: Array<{ direction: THREE.Vector3; color: THREE.Color; intensity: number }>, ambient: THREE.Color): void {
    this._uniforms.lights.value = lights.map(l => ({
      direction: l.direction.clone(),
      color: l.color.clone(),
      intensity: l.intensity,
    }));
    this._uniforms.numLights.value = lights.length;
    this._uniforms.ambientColor.value.copy(ambient);
  }
  
  get shader(): { 
    vertexShader: string; 
    fragmentShader: string; 
    uniforms: Record<string, THREE.IUniform<unknown>>; 
    defines: Record<string, unknown>; 
    extensions: Record<string, unknown>; 
  } {
    return this._shader;
  }
  
  clone(): this {
    const material = new PlushieMaterial(this._params) as this;
    material.copy(this);
    return material;
  }
  
  copy(source: this): this {
    super.copy(source);
    this._params = { ...source._params };
    this._syncUniforms();
    return this;
  }
  
  dispose(): void {
    super.dispose();
    Object.values(this._uniforms).forEach(u => {
      const val = u.value;
      if (val && typeof val === 'object' && 'dispose' in val && typeof val.dispose === 'function') {
        val.dispose();
      }
    });
  }
}

export function createPlushieMaterial(params: PlushieMaterialParams = {}): PlushieMaterial {
  return new PlushieMaterial(params);
}

export function createPlushieMaterialForSpecies(
  species: string,
  color: THREE.ColorRepresentation,
  accessory: string = 'none',
  reducedMotion: boolean = false
): PlushieMaterial {
  const speciesParams: Record<string, Partial<PlushieMaterialParams>> = {
    bunny: { fuzzDensity: 1.2, subsurfaceStrength: 0.5, stitchScale: 14 },
    bear: { fuzzDensity: 1.0, subsurfaceStrength: 0.4, roughness: 0.9 },
    cat: { fuzzDensity: 0.9, subsurfaceStrength: 0.35, stitchScale: 10 },
    dog: { fuzzDensity: 1.1, subsurfaceStrength: 0.45, stitchScale: 12 },
    fox: { fuzzDensity: 1.15, subsurfaceStrength: 0.4, roughness: 0.8 },
    panda: { fuzzDensity: 0.8, subsurfaceStrength: 0.3, stitchScale: 16 },
    lion: { fuzzDensity: 1.3, subsurfaceStrength: 0.5, roughness: 0.75 },
    raccoon: { fuzzDensity: 1.0, subsurfaceStrength: 0.35, stitchScale: 11 },
  };
  
  const baseParams = speciesParams[species] || {};
  
  const accessoryParams: Record<string, Partial<PlushieMaterialParams>> = {
    crown: { metalness: 0.3, rimIntensity: 0.8, rimColor: 0xffd700 },
    sunglasses: { metalness: 0.4, roughness: 0.3, transmission: 0.0 },
    headphones: { roughness: 0.7, metalness: 0.1 },
    sprout: { subsurfaceStrength: 0.6, rimColor: 0x8fbc8f },
    ribbon: { roughness: 0.6, rimIntensity: 0.7, rimColor: 0xff69b4 },
    none: {},
  };
  
  return new PlushieMaterial({
    ...baseParams,
    ...accessoryParams[accessory],
    color,
    reducedMotion,
  });
}