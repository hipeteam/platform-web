import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import type { GraphicsQuality } from '../lib/bonkimalsSettings';

export interface PipelineTelemetry {
  fps: number;
  dpr: number;
  isLowTierGpu: boolean;
  isMobile: boolean;
  isSoftwareGpu: boolean;
}

export function detectSoftwareGPU(): boolean {
  if (typeof navigator === 'undefined') return false;
  if (navigator.webdriver === true) return true;
  if (typeof document === 'undefined') return false;
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl2') || canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
  if (!gl) return false;
  const webglCtx = gl as WebGLRenderingContext;
  const debugInfo = webglCtx.getExtension('WEBGL_debug_renderer_info');
  if (!debugInfo) return false;
  const renderer = webglCtx.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL);
  if (!renderer) return false;
  const rendererLower = renderer.toLowerCase();
  return (
    rendererLower.includes('swiftshader') ||
    rendererLower.includes('llvmpipe') ||
    rendererLower.includes('software')
  );
}

export interface StagePipelineOptions {
  onContextLost?: () => void;
  onContextRestored?: () => void;
  onFatalError?: (message: string) => void;
}

export class StagePipeline {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene: THREE.Scene;
  readonly camera: THREE.PerspectiveCamera;
  private readonly canvas: HTMLCanvasElement;
  private readonly options: StagePipelineOptions;
  private readonly composer: EffectComposer;
  private readonly renderPass: RenderPass;
  private readonly bloomPass: UnrealBloomPass;
  private readonly outputPass: OutputPass;
  private readonly keyLight: THREE.DirectionalLight;
  private readonly lights: THREE.Light[] = [];

  private currentDpr: number;
  private maxDpr: number;
  private presetMaxDpr = 1.5;
  private qualityPreset: GraphicsQuality = 'medium';
  private readonly isMobile: boolean;
  private readonly isSoftwareGpu: boolean;
  private lowTierGpu = false;
  private fpsSamples = 0;
  private fpsAccumTime = 0;
  private currentFps = 60;
  private lastAdaptAt = 0;
  private lastWidth = 1;
  private lastHeight = 1;
  private contextLost = false;
  private disposed = false;
  private fatalReported = false;
  private contextLostTimer: ReturnType<typeof setTimeout> | null = null;

  private readonly handleContextLost = (event: Event) => {
    event.preventDefault();
    if (this.disposed || this.contextLost) return;
    this.contextLost = true;
    this.options.onContextLost?.();
    if (this.contextLostTimer) clearTimeout(this.contextLostTimer);
    this.contextLostTimer = setTimeout(() => {
      if (!this.disposed && this.contextLost) {
        this.reportFatal('WebGL context lost and did not restore');
      }
    }, 1500);
  };

  private readonly handleContextRestored = () => {
    if (this.disposed) return;
    if (this.contextLostTimer) {
      clearTimeout(this.contextLostTimer);
      this.contextLostTimer = null;
    }
    this.contextLost = false;
    this.fatalReported = false;
    this.resize(this.lastWidth, this.lastHeight);
    this.options.onContextRestored?.();
  };

  constructor(
    canvas: HTMLCanvasElement,
    isDark: boolean,
    _reducedMotion: boolean,
    options: StagePipelineOptions = {},
  ) {
    this.canvas = canvas;
    this.options = options;
    this.isMobile = typeof navigator !== 'undefined' && /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent);
    this.isSoftwareGpu = detectSoftwareGPU();
    const nativeDpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
    this.maxDpr = this.isSoftwareGpu ? 1.0 : Math.min(nativeDpr, this.isMobile ? 1.5 : 2.0);
    this.currentDpr = this.maxDpr;

    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.shadowMap.enabled = !this.isSoftwareGpu;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.AgXToneMapping;
    // Warm, bright, cozy exposure inspired by Birdie Bash & Party Animals
    this.renderer.toneMappingExposure = 1.18;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.setPixelRatio(this.currentDpr);

    canvas.addEventListener('webglcontextlost', this.handleContextLost);
    canvas.addEventListener('webglcontextrestored', this.handleContextRestored);

    this.scene = new THREE.Scene();
    // Keep bright, warm sky backdrop in both light and dark UI modes (avoid dark void navy)
    const sky = isDark ? '#f5d9cf' : '#fce1d4';
    this.scene.background = new THREE.Color(sky);
    this.scene.fog = new THREE.Fog(sky, 24, 60);
    // Disable RoomEnvironment IBL to avoid specular/sheen glare on matte plushies
    this.scene.environment = null;

    this.camera = new THREE.PerspectiveCamera(38, 1, 0.1, 120);

    // Bright warm pastel lighting inspired by Birdie Bash & Party Animals
    const hemi = new THREE.HemisphereLight(0xfffaf0, isDark ? 0xc4b5d8 : 0xdbeafe, 1.15);
    const key = new THREE.DirectionalLight(0xfff8eb, 1.28);
    key.position.set(6, 14, 9);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.near = 1;
    key.shadow.camera.far = 40;
    key.shadow.camera.left = -10;
    key.shadow.camera.right = 10;
    key.shadow.camera.top = 10;
    key.shadow.camera.bottom = -10;
    key.shadow.bias = -0.0008;
    this.keyLight = key;

    // Soft cool rim light from behind to separate plushie silhouettes (Party Animals toy-box look)
    const rim = new THREE.DirectionalLight(0xc7e6ff, 0.45);
    rim.position.set(-7, 8, -9);
    rim.castShadow = false;

    this.lights.push(hemi, key, rim);
    this.scene.add(hemi, key, rim);

    // Post-processing: RenderPass -> OutputPass (AgX); bloom disabled to eliminate glow/glare
    this.composer = new EffectComposer(this.renderer);
    this.renderPass = new RenderPass(this.scene, this.camera);
    this.bloomPass = new UnrealBloomPass(new THREE.Vector2(1, 1), 0, 0.42, 0.9);
    this.bloomPass.enabled = false;
    this.outputPass = new OutputPass();
    this.composer.addPass(this.renderPass);
    this.composer.addPass(this.bloomPass);
    this.composer.addPass(this.outputPass);
  }

  private reportFatal(message: string): void {
    if (this.fatalReported || this.disposed) return;
    this.fatalReported = true;
    this.options.onFatalError?.(message);
  }

  setQualityPreset(quality: GraphicsQuality, width?: number, height?: number): void {
    this.qualityPreset = quality;
    const shadowsEnabled = quality !== 'low' && !this.isSoftwareGpu;
    this.presetMaxDpr = quality === 'low' ? 1.0 : quality === 'medium' ? 1.5 : 2.0;

    if (this.renderer.shadowMap.enabled !== shadowsEnabled) {
      this.renderer.shadowMap.enabled = shadowsEnabled;
      this.renderer.shadowMap.needsUpdate = true;
    }
    this.keyLight.castShadow = shadowsEnabled;

    const nativeDpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
    const cap = this.isSoftwareGpu ? 1.0 : (this.isMobile ? Math.min(1.5, this.presetMaxDpr) : this.presetMaxDpr);
    this.maxDpr = Math.min(nativeDpr, cap);
    this.currentDpr = Math.min(this.maxDpr, Math.max(0.75, this.maxDpr));
    this.resize(width ?? this.lastWidth, height ?? this.lastHeight);
  }

  getQualityPreset(): GraphicsQuality {
    return this.qualityPreset;
  }

  resize(width: number, height: number): void {
    const w = Math.max(1, Number.isFinite(width) ? Math.round(width) : 1);
    const h = Math.max(1, Number.isFinite(height) ? Math.round(height) : 1);
    this.lastWidth = w;
    this.lastHeight = h;
    if (this.disposed || this.contextLost) return;

    const nativeDpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
    const cap = this.isSoftwareGpu ? 1.0 : (this.isMobile ? Math.min(1.5, this.presetMaxDpr) : this.presetMaxDpr);
    this.maxDpr = Math.min(nativeDpr, cap);
    this.currentDpr = Math.min(this.maxDpr, Math.max(0.75, this.currentDpr));

    this.renderer.setPixelRatio(this.currentDpr);
    this.renderer.setSize(w, h, false);
    this.composer.setPixelRatio(this.currentDpr);
    this.composer.setSize(w, h);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  recordFrameAndAdapt(dt: number, nowSec: number, width: number, height: number): PipelineTelemetry | null {
    this.fpsSamples += 1;
    this.fpsAccumTime += dt;
    if (this.fpsAccumTime < 0.75) return null;

    this.currentFps = this.fpsSamples / this.fpsAccumTime;
    this.fpsSamples = 0;
    this.fpsAccumTime = 0;

    let changed = false;
    if (nowSec - this.lastAdaptAt > 1.2) {
      if (this.currentFps < 55 && this.currentDpr > 0.75) {
        this.currentDpr = Math.max(0.75, Number((this.currentDpr - 0.25).toFixed(2)));
        this.lastAdaptAt = nowSec;
        changed = true;
      } else if (this.currentFps >= 58.5 && this.currentDpr < this.maxDpr && nowSec - this.lastAdaptAt > 3.5) {
        this.currentDpr = Math.min(this.maxDpr, Number((this.currentDpr + 0.25).toFixed(2)));
        this.lastAdaptAt = nowSec;
        changed = true;
      }
      if (changed) {
        this.resize(width, height);
      }
    }

    const nextLowTier = this.currentFps < 46 && this.currentDpr <= 1.0;
    if (nextLowTier !== this.lowTierGpu) {
      this.lowTierGpu = nextLowTier;
    }

    return {
      fps: this.currentFps,
      dpr: this.currentDpr,
      isLowTierGpu: this.lowTierGpu,
      isMobile: this.isMobile,
      isSoftwareGpu: this.isSoftwareGpu,
    };
  }

  render(): boolean {
    if (this.disposed || this.contextLost) return false;
    try {
      const gl = this.renderer.getContext();
      if (gl && typeof gl.isContextLost === 'function' && gl.isContextLost()) {
        this.contextLost = true;
        this.options.onContextLost?.();
        return false;
      }
      if (this.bloomPass.enabled) {
        this.composer.render();
      } else {
        this.renderer.render(this.scene, this.camera);
      }
      return true;
    } catch (err) {
      this.reportFatal(err instanceof Error ? err.message : 'WebGL render failed');
      return false;
    }
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    if (this.contextLostTimer) {
      clearTimeout(this.contextLostTimer);
      this.contextLostTimer = null;
    }
    this.canvas.removeEventListener('webglcontextlost', this.handleContextLost);
    this.canvas.removeEventListener('webglcontextrestored', this.handleContextRestored);
    this.lights.forEach((l) => {
      this.scene.remove(l);
      l.dispose();
    });
    this.scene.environment = null;
    this.renderPass.dispose();
    this.bloomPass.dispose();
    this.outputPass.dispose();
    this.composer.dispose();
    this.renderer.dispose();
  }
}
