import { useEffect, useState, useCallback } from 'react';

export type RenderMode = '2.5d' | '3d';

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

export function useRenderMode(): {
  renderMode: RenderMode;
  setRenderMode: (mode: RenderMode) => void;
  toggleRenderMode: () => void;
  webglSupported: boolean;
} {
  const [webglSupported] = useState<boolean>(() => detectWebGLSupport());
  const [renderMode, setRenderModeState] = useState<RenderMode>(() => {
    if (typeof window === 'undefined') return '2.5d';
    const hasGl = detectWebGLSupport();
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored === '2.5d') return '2.5d';
      if (stored === '3d' && hasGl) return '3d';
    } catch {
      // ignore
    }
    return hasGl ? '3d' : '2.5d';
  });

  useEffect(() => {
    if (renderMode === '3d' && !webglSupported) {
      setRenderModeState('2.5d');
    }
  }, [renderMode, webglSupported]);

  const setRenderMode = useCallback((mode: RenderMode) => {
    if (mode === '3d' && !webglSupported) {
      setRenderModeState('2.5d');
      try { localStorage.setItem(STORAGE_KEY, '2.5d'); } catch { /* ignore */ }
      return;
    }
    setRenderModeState(mode);
    try { localStorage.setItem(STORAGE_KEY, mode); } catch { /* ignore */ }
  }, [webglSupported]);

  const toggleRenderMode = useCallback(() => {
    setRenderMode(renderMode === '2.5d' ? '3d' : '2.5d');
  }, [renderMode, setRenderMode]);

  return { renderMode, setRenderMode, toggleRenderMode, webglSupported };
}
