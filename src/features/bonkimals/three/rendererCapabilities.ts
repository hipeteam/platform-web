export type GraphicsBackend = 'webgpu' | 'webgl2' | 'fallback-2d';

export interface GraphicsCapabilities {
  preferred: GraphicsBackend;
  hasWebGpu: boolean;
  hasWebGl2: boolean;
}

/**
 * Phase 10.4: Detect WebGPU availability with automatic fallback to WebGL2 / 2D.
 */
export function detectGraphicsCapabilities(
  nav: { gpu?: unknown } | undefined = typeof navigator !== 'undefined' ? (navigator as { gpu?: unknown }) : undefined,
  doc: Document | undefined = typeof document !== 'undefined' ? document : undefined,
): GraphicsCapabilities {
  const hasWebGpu = Boolean(nav && typeof nav.gpu === 'object' && nav.gpu !== null);
  let hasWebGl2 = false;
  if (doc) {
    try {
      const canvas = doc.createElement('canvas');
      hasWebGl2 = Boolean(canvas.getContext('webgl2'));
    } catch {
      hasWebGl2 = false;
    }
  }
  const preferred: GraphicsBackend = hasWebGpu ? 'webgpu' : hasWebGl2 ? 'webgl2' : 'fallback-2d';
  return { preferred, hasWebGpu, hasWebGl2 };
}
