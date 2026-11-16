import { useState, useCallback } from 'react';

export type RenderMode = '3d-glb' | '3d-geo';

const STORAGE_KEY = 'happy_club_render_mode';

function detectWebGLSupport(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
    return !!gl;
  } catch {
    return false;
  }
}

export function normalizeStoredRenderMode(raw: string | null): RenderMode {
  if (raw === '3d-geo' || raw === '2.5d') return '3d-geo';
  return '3d-glb';
}

export function useRenderMode(): {
  renderMode: RenderMode;
  setRenderMode: (mode: RenderMode) => void;
  toggleRenderMode: () => void;
  webglSupported: boolean;
} {
  const [webglSupported] = useState<boolean>(() => detectWebGLSupport());
  const [renderMode, setRenderModeState] = useState<RenderMode>(() => {
    if (typeof window === 'undefined') return '3d-glb';
    try {
      return normalizeStoredRenderMode(localStorage.getItem(STORAGE_KEY));
    } catch {
      return '3d-glb';
    }
  });

  const setRenderMode = useCallback((mode: RenderMode) => {
    setRenderModeState(mode);
    try { localStorage.setItem(STORAGE_KEY, mode); } catch { /* ignore */ }
  }, []);

  const toggleRenderMode = useCallback(() => {
    setRenderMode(renderMode === '3d-glb' ? '3d-geo' : '3d-glb');
  }, [renderMode, setRenderMode]);

  return { renderMode, setRenderMode, toggleRenderMode, webglSupported };
}
