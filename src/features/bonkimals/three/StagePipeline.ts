import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

export interface PipelineTelemetry {
  fps: number;
  dpr: number;
  isLowTierGpu: boolean;
  isMobile: boolean;
}

export class StagePipeline {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene: THREE.Scene;
  readonly camera: THREE.PerspectiveCamera;
  private readonly composer: EffectComposer;
  private readonly renderPass: RenderPass;
  private readonly bloomPass: UnrealBloomPass;
  private readonly outputPass: OutputPass;
  private readonly envTarget: THREE.WebGLRenderTarget;
  private readonly lights: THREE.Light[] = [];

  private currentDpr: number;
  private readonly maxDpr: number;
  private readonly isMobile: boolean;
  private lowTierGpu = false;
  private fpsSamples = 0;
  private fpsAccumTime = 0;
  private currentFps = 60;
  private lastAdaptAt = 0;

  constructor(canvas: HTMLCanvasElement, isDark: boolean, reducedMotion: boolean) {
    this.isMobile = typeof navigator !== 'undefined' && /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent);
    const nativeDpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
    this.maxDpr = Math.min(nativeDpr, this.isMobile ? 1.5 : 2.0);
    this.currentDpr = this.maxDpr;

    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.AgXToneMapping;
    // Calibrated soft studio exposure to prevent washed-out sheen / blown-out textures
    this.renderer.toneMappingExposure = isDark ? 0.94 : 0.92;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.setPixelRatio(this.currentDpr);

    this.scene = new THREE.Scene();
    const sky = isDark ? '#231942' : '#fce1d4';
    this.scene.background = new THREE.Color(sky);
    this.scene.fog = new THREE.Fog(sky, 22, 56);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const roomEnv = new RoomEnvironment();
    this.envTarget = pmrem.fromScene(roomEnv, 0.04);
    this.scene.environment = this.envTarget.texture;
    this.scene.environmentIntensity = isDark ? 0.58 : 0.70;
    roomEnv.dispose();
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(38, 1, 0.1, 120);

    // Cozy studio pastel 3-point lighting: soft balanced ambient + directional key + gentle rim
    const hemi = new THREE.HemisphereLight(isDark ? 0xffe8cc : 0xfff8eb, isDark ? 0x3b2d54 : 0x94a3b8, isDark ? 0.85 : 0.92);
    const key = new THREE.DirectionalLight(0xfff5e4, 1.18);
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
    const rim = new THREE.DirectionalLight(0xfff2dc, 0.52);
    rim.position.set(-8, 6, -8);

    this.lights.push(hemi, key, rim);
    this.scene.add(hemi, key, rim);

    // Post-processing: RenderPass -> subtle UnrealBloomPass -> OutputPass (AgX)
    this.composer = new EffectComposer(this.renderer);
    this.renderPass = new RenderPass(this.scene, this.camera);
    this.bloomPass = new UnrealBloomPass(new THREE.Vector2(1, 1), reducedMotion ? 0 : 0.2, 0.42, 0.9);
    this.bloomPass.enabled = !reducedMotion;
    this.outputPass = new OutputPass();
    this.composer.addPass(this.renderPass);
    this.composer.addPass(this.bloomPass);
    this.composer.addPass(this.outputPass);
  }

  resize(width: number, height: number): void {
    const w = Math.max(1, width);
    const h = Math.max(1, height);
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
      this.bloomPass.enabled = !nextLowTier;
    }

    return {
      fps: this.currentFps,
      dpr: this.currentDpr,
      isLowTierGpu: this.lowTierGpu,
      isMobile: this.isMobile,
    };
  }

  render(): void {
    this.composer.render();
  }

  dispose(): void {
    this.lights.forEach((l) => {
      this.scene.remove(l);
      l.dispose();
    });
    this.scene.environment = null;
    this.envTarget.dispose();
    this.renderPass.dispose();
    this.bloomPass.dispose();
    this.outputPass.dispose();
    this.composer.dispose();
    this.renderer.dispose();
  }
}
