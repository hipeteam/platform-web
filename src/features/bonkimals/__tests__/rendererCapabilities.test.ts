import { describe, expect, it } from 'vitest';
import { detectGraphicsCapabilities } from '../three/rendererCapabilities';

describe('Phase 10.4 WebGPU Feature Detection', () => {
  it('prefers webgpu when navigator.gpu is available', () => {
    const caps = detectGraphicsCapabilities({ gpu: {} }, undefined);
    expect(caps.hasWebGpu).toBe(true);
    expect(caps.preferred).toBe('webgpu');
  });

  it('falls back cleanly when navigator.gpu is absent', () => {
    const caps = detectGraphicsCapabilities({}, undefined);
    expect(caps.hasWebGpu).toBe(false);
    expect(caps.preferred).toBe('fallback-2d');
  });
});
