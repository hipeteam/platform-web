import * as THREE from 'three';

/**
 * List of standard texture slot names on Three.js materials that may hold GPU textures.
 */
const TEXTURE_SLOT_NAMES = [
  'map',
  'normalMap',
  'roughnessMap',
  'metalnessMap',
  'emissiveMap',
  'alphaMap',
  'bumpMap',
  'displacementMap',
  'envMap',
  'lightMap',
  'aoMap',
  'specularMap',
  'clearcoatMap',
  'clearcoatNormalMap',
  'clearcoatRoughnessMap',
  'sheenColorMap',
  'sheenRoughnessMap',
  'transmissionMap',
  'thicknessMap',
  'gradientMap',
] as const;

/**
 * Safely dispose a Three.js material and all attached texture maps to free VRAM.
 */
export function disposeMaterial(mat: THREE.Material | null | undefined): void {
  if (!mat) return;

  const matRecord = mat as unknown as Record<string, unknown>;

  TEXTURE_SLOT_NAMES.forEach((slot) => {
    const tex = matRecord[slot];
    if (tex && typeof tex === 'object' && 'dispose' in tex && typeof (tex as { dispose: () => void }).dispose === 'function') {
      try {
        (tex as { dispose: () => void }).dispose();
      } catch {
        // ignore disposal errors
      }
      matRecord[slot] = null;
    }
  });

  try {
    mat.dispose();
  } catch {
    // ignore
  }
}

/**
 * Recursively dispose all geometries, materials, and textures within an Object3D hierarchy.
 */
export function disposeObject3D(root: THREE.Object3D | null | undefined): void {
  if (!root) return;

  root.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (mesh.geometry) {
      try {
        mesh.geometry.dispose();
      } catch {
        // ignore
      }
    }

    if (mesh.material) {
      if (Array.isArray(mesh.material)) {
        mesh.material.forEach((m) => disposeMaterial(m));
      } else {
        disposeMaterial(mesh.material);
      }
    }
  });

  if (root.children) {
    while (root.children.length > 0) {
      const child = root.children[0];
      root.remove(child);
    }
  }
}

/**
 * Thoroughly cleans and disposes an entire Three.js Scene, its environment/background,
 * and all attached geometries, materials, and textures.
 */
export function disposeScene(scene: THREE.Scene | null | undefined): void {
  if (!scene) return;

  if (scene.environment && typeof scene.environment === 'object' && 'dispose' in scene.environment) {
    try {
      (scene.environment as { dispose: () => void }).dispose();
    } catch {
      // ignore
    }
    scene.environment = null;
  }

  if (scene.background && typeof scene.background === 'object' && 'dispose' in scene.background) {
    try {
      (scene.background as { dispose: () => void }).dispose();
    } catch {
      // ignore
    }
    scene.background = null;
  }

  disposeObject3D(scene);

  try {
    scene.clear();
  } catch {
    // ignore
  }
}

/**
 * Safely disposes a WebGLRenderer and forces GPU context release.
 */
export function disposeRenderer(
  renderer: THREE.WebGLRenderer | null | undefined,
  forceContextLoss = true
): void {
  if (!renderer) return;

  try {
    renderer.dispose();
  } catch {
    // ignore
  }

  if (forceContextLoss) {
    try {
      renderer.forceContextLoss();
    } catch {
      // ignore
    }
  }
}

let webglAvailabilityCache: boolean | null = null;

/** Drop the probe cache so a 3D retry can try a fresh GPU context. */
export function resetWebGLAvailabilityCache(): void {
  webglAvailabilityCache = null;
}

/**
 * Tests if the current browser environment supports WebGL / WebGL2.
 * Releases the probe context immediately so the check does not exhaust GPU slots.
 */
export function isWebGLAvailable(): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;
  if (webglAvailabilityCache !== null) return webglAvailabilityCache;
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    webglAvailabilityCache = Boolean(gl);
    if (gl) {
      const lose = gl.getExtension('WEBGL_lose_context');
      lose?.loseContext();
    }
    return webglAvailabilityCache;
  } catch {
    webglAvailabilityCache = false;
    return false;
  }
}

/**
 * Attaches WebGL context loss listeners to prevent page crash and allow graceful fallback.
 * Calling event.preventDefault() is required by WebGL specifications to permit context restoration.
 */
export function setupWebGLContextLossHandlers(
  canvas: HTMLCanvasElement | null | undefined,
  onLost: (event: Event) => void,
  onRestored?: (event: Event) => void
): () => void {
  if (!canvas) return () => {};

  const handleLost = (e: Event) => {
    e.preventDefault();
    onLost(e);
  };

  const handleRestored = (e: Event) => {
    if (onRestored) onRestored(e);
  };

  canvas.addEventListener('webglcontextlost', handleLost, false);
  if (onRestored) {
    canvas.addEventListener('webglcontextrestored', handleRestored, false);
  }

  return () => {
    canvas.removeEventListener('webglcontextlost', handleLost);
    if (onRestored) {
      canvas.removeEventListener('webglcontextrestored', handleRestored);
    }
  };
}
